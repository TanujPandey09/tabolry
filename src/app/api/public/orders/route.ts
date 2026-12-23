import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createOrderSchema } from "@/lib/validations/order";
import { checkRateLimitDistributed } from "@/lib/rate-limit";
import { canUseFeature, getRestaurantAccess } from "@/lib/entitlements";
import { headers } from "next/headers";
import { Decimal } from "@prisma/client/runtime/library";
import { validateAndNormalizeIndianPhone } from "@/lib/phone";
import { createOrderTrackingToken } from "@/lib/order-token";
import {
  findOrCreateActiveTableSession,
  recalculateTableSessionTotals,
} from "@/lib/table-session";
import { resolveOrderLinePricing } from "@/lib/menu-variants";
import { formatScheduleWindow, isCategoryAvailableNow } from "@/lib/menu-schedule";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const reqHeaders = await headers();
    const ip =
      reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      reqHeaders.get("x-real-ip") ||
      "127.0.0.1";

    // Prank-order protection: max 5 orders per 15 minutes per IP
    const rl = await checkRateLimitDistributed(`public:orders:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many orders placed from this device. Please wait a few minutes or ask your server." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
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
      items,
    } = parsed.data;

    // Verify restaurant is active, published, and has a live subscription
    const restaurant = await prisma.restaurant.findUnique({
      where: { slug: restaurantSlug },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        isPublished: true,
        menuMode: true,
        currency: true,
        timezone: true,
        isDineInEnabled: true,
        isTakeawayEnabled: true,
        isDeliveryEnabled: true,
        minDeliveryAmount: true,
        deliveryFee: true,
        estimatedPrepTimeMin: true,
        billingModel: true,
        billingModelEffectiveAt: true,
        subscription: {
          select: { status: true, trialEndsAt: true, currentPeriodEnd: true, plan: true },
        },
        payPerUseInvoices: {
          where: { status: { in: ["PENDING", "OVERDUE"] } },
          orderBy: { periodEnd: "desc" },
          take: 3,
        },
      },
    });

    if (!restaurant || restaurant.status !== "ACTIVE" || !restaurant.isPublished) {
      return NextResponse.json(
        { error: "This restaurant is not currently accepting orders" },
        { status: 404 }
      );
    }

    // Tenant-scoped idempotency check to prevent duplicate submissions
    if (idempotencyKey) {
      const existing = await prisma.order.findFirst({
        where: { restaurantId: restaurant.id, idempotencyKey },
        select: { id: true, orderNumber: true, status: true, paymentStatus: true },
      });
      if (existing) {
        return NextResponse.json(
          {
            error: "Order already submitted",
            orderId: existing.id,
            orderNumber: existing.orderNumber,
            status: existing.status,
            paymentStatus: existing.paymentStatus,
          },
          { status: 409 }
        );
      }
    }

    const access = getRestaurantAccess(restaurant);
    if (!access.allowed) {
      return NextResponse.json(
        { error: "This restaurant is not currently accepting orders" },
        { status: 404 }
      );
    }

    if (restaurant.menuMode === "VIEW_ONLY") {
      return NextResponse.json(
        {
          error:
            "This restaurant uses a view-only digital menu. Please place your order with a server.",
        },
        { status: 403 }
      );
    }

    if (orderType === "DINE_IN" && !restaurant.isDineInEnabled) {
      return NextResponse.json(
        { error: "Dine-in table ordering is currently disabled for this restaurant." },
        { status: 403 }
      );
    }
    if (orderType === "TAKEAWAY" && !restaurant.isTakeawayEnabled) {
      return NextResponse.json(
        { error: "Takeaway ordering is currently disabled for this restaurant." },
        { status: 403 }
      );
    }
    if (orderType === "ROOM_DELIVERY" && !restaurant.isDeliveryEnabled) {
      return NextResponse.json(
        { error: "Delivery ordering is currently disabled for this restaurant." },
        { status: 403 }
      );
    }

    if (orderType === "ROOM_DELIVERY" && !canUseFeature(restaurant, "delivery")) {
      return NextResponse.json(
        { error: "Delivery ordering is not available for this restaurant." },
        { status: 403 }
      );
    }
    if (orderType === "TAKEAWAY" && !canUseFeature(restaurant, "digitalMenu")) {
      return NextResponse.json(
        { error: "Takeaway ordering is not available for this restaurant." },
        { status: 403 }
      );
    }
    if (orderType === "DINE_IN" && !canUseFeature(restaurant, "tableOrdering")) {
      return NextResponse.json(
        { error: "Table ordering is not available for this restaurant." },
        { status: 403 }
      );
    }

    // For delivery/takeaway, customer name and phone are required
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

    // Table session management for dine-in
    let tableId: string | null = null;
    let tableNumber: string | null = null;
    let sessionId: string | null = null;
    let sessionTokenOut: string | null = null;

    if (orderType === "DINE_IN") {
      // Resolve table from token
      let resolvedTableId: string | null = null;
      let resolvedTableNumber: string | null = null;

      if (tableToken) {
        const qrCode = await prisma.qRCode.findFirst({
          where: {
            restaurantId: restaurant.id,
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
      }

      if (!resolvedTableId) {
        return NextResponse.json(
          { error: "A table selection is required for dine-in orders." },
          { status: 400 }
        );
      }

      tableId = resolvedTableId;
      tableNumber = resolvedTableNumber;
    }

    // Fetch menu items from DB to verify prices and availability
    const uniqueItemIds = [...new Set(items.map((i) => i.menuItemId))];
    const dbItems = await prisma.menuItem.findMany({
      where: {
        id: { in: uniqueItemIds },
        restaurantId: restaurant.id,
      },
      include: {
        category: {
          select: {
            name: true,
            availableFrom: true,
            availableUntil: true,
          },
        },
      },
    });

    if (dbItems.length !== uniqueItemIds.length) {
      return NextResponse.json(
        { error: "One or more items do not belong to this restaurant" },
        { status: 400 }
      );
    }

    // Check availability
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

    // Check time-based category availability in the restaurant's configured timezone
    const outOfHours = dbItems.find(
      (i) =>
        i.category &&
        !isCategoryAvailableNow(
          i.category.availableFrom,
          i.category.availableUntil,
          restaurant.timezone || "Asia/Kolkata"
        )
    );
    if (outOfHours && outOfHours.category) {
      const windowLabel = formatScheduleWindow(
        outOfHours.category.availableFrom,
        outOfHours.category.availableUntil
      );
      return NextResponse.json(
        {
          error: windowLabel
            ? `"${outOfHours.name}" is only available during ${windowLabel}.`
            : `"${outOfHours.name}" is not available at this time.`,
          unavailableItem: outOfHours.name,
        },
        { status: 400 }
      );
    }

    const dbItemMap = new Map(dbItems.map((i) => [i.id, i]));

    // Compute prices & validate variants/add-ons securely on server
    let subtotalNum = 0;
    const orderItemsData: Array<{
      menuItemId: string;
      name: string;
      variantLabel: string | null;
      basePrice: Decimal;
      price: Decimal;
      quantity: number;
      subtotal: Decimal;
      variantSnapshot?: Prisma.InputJsonValue;
      addonsSnapshot?: Prisma.InputJsonValue;
      notes: string | null;
    }> = [];

    for (const cartItem of items) {
      const itemRecord = dbItemMap.get(cartItem.menuItemId)!;
      const pricing = resolveOrderLinePricing(itemRecord, {
        quantity: cartItem.quantity,
        variantId: cartItem.variantId,
        selectedAddons: cartItem.selectedAddons,
      });

      if (!pricing.ok) {
        return NextResponse.json({ error: pricing.error }, { status: 400 });
      }

      subtotalNum += pricing.subtotal;
      orderItemsData.push({
        menuItemId: itemRecord.id,
        name: itemRecord.name,
        variantLabel: pricing.variantLabel,
        basePrice: new Decimal(pricing.basePrice.toFixed(2)),
        price: new Decimal(pricing.unitPrice.toFixed(2)),
        quantity: cartItem.quantity,
        subtotal: new Decimal(pricing.subtotal.toFixed(2)),
        ...(pricing.variantSnapshot
          ? { variantSnapshot: pricing.variantSnapshot as unknown as Prisma.InputJsonValue }
          : {}),
        ...(pricing.addonsSnapshot.length > 0
          ? { addonsSnapshot: pricing.addonsSnapshot as unknown as Prisma.InputJsonValue }
          : {}),
        notes: cartItem.notes || null,
      });
    }

    // Phone validation & normalization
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
      if (!restaurant.isDeliveryEnabled) {
        return NextResponse.json(
          { error: "Delivery is currently disabled for this restaurant." },
          { status: 400 }
        );
      }
      if (!validatedPhone) {
        return NextResponse.json(
          { error: "A valid 10-digit mobile number is required for delivery." },
          { status: 400 }
        );
      }
      if (!deliveryAddress || deliveryAddress.trim().length < 3) {
        return NextResponse.json(
          { error: "Please provide your building name and room/flat number." },
          { status: 400 }
        );
      }
      const minAmount = Number(restaurant.minDeliveryAmount || 0);
      if (minAmount > 0 && subtotalNum < minAmount) {
        return NextResponse.json(
          { error: `Minimum order amount for delivery is ₹${minAmount.toFixed(0)}.` },
          { status: 400 }
        );
      }
    }

    // Takeaway validation
    if (orderType === "TAKEAWAY") {
      if (!validatedPhone) {
        return NextResponse.json(
          { error: "A valid 10-digit mobile number is required for takeaway." },
          { status: 400 }
        );
      }
    }

    const deliveryFeeNum =
      orderType === "ROOM_DELIVERY" ? Number(restaurant.deliveryFee || 0) : 0;
    const subtotal = new Decimal(subtotalNum.toFixed(2));
    const taxAmount = new Decimal("0.00");
    const deliveryFeeDecimal = new Decimal(deliveryFeeNum.toFixed(2));
    const totalAmount = new Decimal((subtotalNum + deliveryFeeNum).toFixed(2));

    if (subtotalNum > 25000) {
      return NextResponse.json(
        {
          error:
            "For large group or banquet orders above ₹25,000, please confirm directly with your server.",
        },
        { status: 400 }
      );
    }

    // Generate collision-free daily sequential order number per restaurant (e.g. ORD-101, ORD-102)
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todaysOrderCount = await prisma.order.count({
      where: {
        restaurantId: restaurant.id,
        createdAt: { gte: startOfToday },
      },
    });
    const orderNumber = `ORD-${101 + todaysOrderCount}`;

    // Atomically resolve/create table session, create order, and recalculate running bill
    const result = await prisma.$transaction(async (tx) => {
      if (orderType === "DINE_IN" && tableId) {
        const activeSession = await findOrCreateActiveTableSession(tx, {
          restaurantId: restaurant.id,
          tableId,
          sessionToken,
        });
        sessionId = activeSession.id;
        sessionTokenOut = activeSession.sessionToken;
      }

      const order = await tx.order.create({
        data: {
          restaurantId: restaurant.id,
          tableId: orderType === "DINE_IN" ? tableId : null,
          sessionId: orderType === "DINE_IN" ? sessionId : null,
          sessionToken: orderType === "DINE_IN" ? sessionTokenOut : null,
          idempotencyKey: idempotencyKey || null,
          orderNumber,
          orderType,
          customerName: customerName?.trim() || null,
          customerPhone: validatedPhone || null,
          deliveryAddress: orderType === "ROOM_DELIVERY" ? deliveryAddress?.trim() || null : null,
          deliveryLandmark: orderType === "ROOM_DELIVERY" ? deliveryLandmark?.trim() || null : null,
          deliveryNotes: orderType === "ROOM_DELIVERY" ? deliveryNotes?.trim() || null : null,
          deliveryFee: deliveryFeeDecimal,
          estimatedPrepTime: restaurant.estimatedPrepTimeMin || 20,
          status: "PENDING",
          paymentStatus: "PENDING",
          paymentMethod,
          subtotal,
          taxAmount,
          totalAmount,
          notes: notes?.trim() || null,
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

      // Authoritatively recalculate running session bill from all non-cancelled orders
      if (orderType === "DINE_IN" && sessionId) {
        await recalculateTableSessionTotals(tx, sessionId);
      }

      return order;
    }, { timeout: 15000, maxWait: 10000 });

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
          restaurantName: restaurant.name,
          currency: restaurant.currency,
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
            variantLabel: i.variantLabel,
            addonsSnapshot: i.addonsSnapshot,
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
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Order already submitted. Please check your active table orders." },
        { status: 409 }
      );
    }
    console.error("Failed to create public order:", error);
    return NextResponse.json(
      { error: "Internal server error while creating order" },
      { status: 500 }
    );
  }
}
