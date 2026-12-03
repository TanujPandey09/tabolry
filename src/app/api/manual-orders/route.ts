import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";
import { createOrderSchema } from "@/lib/validations/order";
import { Decimal } from "@prisma/client/runtime/library";
import { validateAndNormalizeIndianPhone } from "@/lib/phone";
import { createOrderTrackingToken } from "@/lib/order-token";

const manualOrderSchema = createOrderSchema.extend({
  staffNotes: z.string().max(500).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER", "STAFF"]);

    const body = await request.json();
    const parsed = manualOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      restaurantSlug,
      tableToken,
      sessionToken,
      idempotencyKey,
      orderType = "DINE_IN",
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryLandmark,
      deliveryNotes,
      paymentMethod,
      notes,
      staffNotes,
      items,
    } = parsed.data;

    // Verify restaurant context matches
    if (restaurantSlug !== ctx.restaurant.slug) {
      throw new ApiError(403, "Cannot create order for a different restaurant.", "TENANT_MISMATCH");
    }

    // Idempotency
    if (idempotencyKey) {
      const existing = await prisma.order.findFirst({
        where: { idempotencyKey },
        select: { id: true, orderNumber: true, status: true },
      });
      if (existing) {
        return NextResponse.json(
          {
            error: "Order already submitted",
            orderId: existing.id,
            orderNumber: existing.orderNumber,
            status: existing.status,
          },
          { status: 409 }
        );
      }
    }

    // Table session management for dine-in manual orders
    let tableId: string | null = null;
    let tableNumber: string | null = null;
    let sessionId: string | null = null;
    let sessionTokenOut: string | null = null;

    if (orderType === "DINE_IN") {
      let resolvedTableId: string | null = null;
      let resolvedTableNumber: string | null = null;

      if (tableToken) {
        const qrCode = await prisma.qRCode.findFirst({
          where: {
            restaurantId: ctx.restaurant.id,
            token: tableToken,
            type: "TABLE",
            isActive: true,
          },
          include: {
            table: {
              select: { id: true, tableNumber: true, isActive: true },
            },
          },
        });

        if (!qrCode || !qrCode.table || !qrCode.table.isActive) {
          return NextResponse.json(
            { error: "Invalid or inactive table QR code" },
            { status: 400 }
          );
        }

        resolvedTableId = qrCode.table.id;
        resolvedTableNumber = qrCode.table.tableNumber;
      } else if (sessionToken) {
        // Join existing session by token
        const existingSession = await prisma.tableSession.findFirst({
          where: {
            restaurantId: ctx.restaurant.id,
            sessionToken,
            status: "ACTIVE",
          },
          include: { table: true },
        });
        if (!existingSession) {
          return NextResponse.json(
            { error: "Invalid or inactive session token." },
            { status: 400 }
          );
        }
        sessionId = existingSession.id;
        sessionTokenOut = existingSession.sessionToken;
        tableId = existingSession.tableId;
        tableNumber = existingSession.table.tableNumber;
      }

      if (!resolvedTableId && !tableId) {
        return NextResponse.json(
          { error: "A table selection is required for dine-in orders." },
          { status: 400 }
        );
      }

      if (resolvedTableId) {
        tableId = resolvedTableId;
        tableNumber = resolvedTableNumber;

        // Find or create active session
        const existingSession = await prisma.tableSession.findFirst({
          where: {
            restaurantId: ctx.restaurant.id,
            tableId,
            status: "ACTIVE",
          },
          orderBy: { openedAt: "desc" },
        });

        if (existingSession) {
          sessionId = existingSession.id;
          sessionTokenOut = existingSession.sessionToken;
        } else {
          const newSession = await prisma.tableSession.create({
            data: {
              restaurantId: ctx.restaurant.id,
              tableId,
              sessionToken: Buffer.from(crypto.randomBytes(16)).toString("base64url"),
              status: "ACTIVE",
              customerCount: 1,
            },
          });
          sessionId = newSession.id;
          sessionTokenOut = newSession.sessionToken;
        }
      }
    }

    // Validate delivery/takeaway requirements
    if ((orderType === "ROOM_DELIVERY" || orderType === "TAKEAWAY") && !customerName?.trim()) {
      return NextResponse.json(
        { error: "Customer name is required for " + orderType.toLowerCase() + " orders." },
        { status: 400 }
      );
    }
    if ((orderType === "ROOM_DELIVERY" || orderType === "TAKEAWAY") && !customerPhone?.trim()) {
      return NextResponse.json(
        { error: "Customer mobile number is required for " + orderType.toLowerCase() + " orders." },
        { status: 400 }
      );
    }

    // Fetch menu items
    const uniqueItemIds = [...new Set(items.map((i) => i.menuItemId))];
    const dbItems = await prisma.menuItem.findMany({
      where: {
        id: { in: uniqueItemIds },
        restaurantId: ctx.restaurant.id,
      },
    });

    if (dbItems.length !== uniqueItemIds.length) {
      return NextResponse.json(
        { error: "One or more items do not belong to this restaurant" },
        { status: 400 }
      );
    }

    const unavailable = dbItems.filter((i) => !i.isAvailable);
    if (unavailable.length > 0) {
      return NextResponse.json(
        {
          error: `Sorry, "${unavailable[0].name}" is currently sold out`,
          unavailableItem: unavailable[0].name,
        },
        { status: 400 }
      );
    }

    const dbItemMap = new Map(dbItems.map((i) => [i.id, i]));

    // Compute prices
    let subtotalNum = 0;
    const orderItemsData = items.map((cartItem) => {
      const itemRecord = dbItemMap.get(cartItem.menuItemId)!;
      const priceNum = Number(itemRecord.price);
      const itemSubtotal = priceNum * cartItem.quantity;
      subtotalNum += itemSubtotal;

      return {
        menuItemId: itemRecord.id,
        name: itemRecord.name,
        price: itemRecord.price,
        quantity: cartItem.quantity,
        subtotal: new Decimal(itemSubtotal.toFixed(2)),
        notes: cartItem.notes || null,
      };
    });

    // Phone validation
    let validatedPhone: string | null = null;
    if (customerPhone && customerPhone.trim() !== "") {
      const phoneRes = validateAndNormalizeIndianPhone(customerPhone);
      if (!phoneRes.isValid) {
        return NextResponse.json(
          { error: phoneRes.error || "Please enter a valid Indian mobile number." },
          { status: 400 }
        );
      }
      validatedPhone = phoneRes.normalized;
    }

    // Delivery validation
    if (orderType === "ROOM_DELIVERY") {
      if (!ctx.restaurant.isDeliveryEnabled) {
        return NextResponse.json(
          { error: "Delivery is currently disabled for this restaurant." },
          { status: 400 }
        );
      }
      if (!deliveryAddress || deliveryAddress.trim().length < 3) {
        return NextResponse.json(
          { error: "Please provide a delivery address." },
          { status: 400 }
        );
      }
    }

    const deliveryFeeNum =
      orderType === "ROOM_DELIVERY" ? Number(ctx.restaurant.deliveryFee || 0) : 0;
    const subtotal = new Decimal(subtotalNum.toFixed(2));
    const taxAmount = new Decimal("0.00");
    const deliveryFeeDecimal = new Decimal(deliveryFeeNum.toFixed(2));
    const totalAmount = new Decimal((subtotalNum + deliveryFeeNum).toFixed(2));

    // Generate order number
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaysOrderCount = await prisma.order.count({
      where: {
        restaurantId: ctx.restaurant.id,
        createdAt: { gte: startOfToday },
      },
    });
    const orderNumber = `ORD-${101 + todaysOrderCount}`;

    // Create order in transaction
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          restaurantId: ctx.restaurant.id,
          tableId: orderType === "DINE_IN" ? tableId : null,
          sessionId: orderType === "DINE_IN" ? sessionId : null,
          sessionToken: orderType === "DINE_IN" ? sessionTokenOut : null,
          idempotencyKey,
          orderNumber,
          orderType,
          customerName: customerName?.trim() || null,
          customerPhone: validatedPhone || null,
          deliveryAddress: orderType === "ROOM_DELIVERY" ? deliveryAddress?.trim() || null : null,
          deliveryLandmark: orderType === "ROOM_DELIVERY" ? deliveryLandmark?.trim() || null : null,
          deliveryNotes: orderType === "ROOM_DELIVERY" ? deliveryNotes?.trim() || null : null,
          deliveryFee: deliveryFeeDecimal,
          estimatedPrepTime: ctx.restaurant.estimatedPrepTimeMin || 20,
          status: "PENDING",
          paymentStatus: "PENDING",
          paymentMethod,
          subtotal,
          taxAmount,
          totalAmount,
          notes: [
            notes?.trim(),
            staffNotes?.trim(),
            `Manual order by staff: ${ctx.user.name} (${ctx.user.email})`,
          ]
            .filter(Boolean)
            .join(" | ") || null,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          table: {
            select: { id: true, tableNumber: true, label: true },
          },
          items: true,
        },
      });

      if (orderType === "DINE_IN" && sessionId) {
        await tx.tableSession.update({
          where: { id: sessionId },
          data: {
            subtotal: { increment: order.subtotal },
            totalAmount: { increment: order.totalAmount },
          },
        });
      }

      return order;
    });

    const trackingToken = createOrderTrackingToken(result.id);

    return NextResponse.json(
      {
        success: true,
        trackingToken,
        sessionToken: orderType === "DINE_IN" ? sessionTokenOut : null,
        order: {
          id: result.id,
          trackingToken,
          orderNumber: result.orderNumber,
          orderType: result.orderType,
          customerName: result.customerName,
          customerPhone: result.customerPhone,
          deliveryAddress: result.deliveryAddress,
          deliveryLandmark: result.deliveryLandmark,
          deliveryNotes: result.deliveryNotes,
          deliveryFee: Number(result.deliveryFee),
          estimatedPrepTime: result.estimatedPrepTime,
          restaurantName: ctx.restaurant.name,
          currency: ctx.restaurant.currency,
          status: result.status,
          paymentStatus: result.paymentStatus,
          paymentMethod: result.paymentMethod,
          subtotal: Number(result.subtotal),
          totalAmount: Number(result.totalAmount),
          table: result.table,
          tableNumber,
          sessionId: orderType === "DINE_IN" ? sessionId : null,
          notes: result.notes,
          createdAt: result.createdAt,
          items: result.items.map((i) => ({
            id: i.id,
            name: i.name,
            price: Number(i.price),
            quantity: i.quantity,
            subtotal: Number(i.subtotal),
            notes: i.notes,
          })),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
