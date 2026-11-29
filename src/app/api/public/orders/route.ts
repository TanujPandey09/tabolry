import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createOrderSchema } from "@/lib/validations/order";
import { checkRateLimitDistributed } from "@/lib/rate-limit";
import { isSubscriptionLive } from "@/lib/trial-guard";
import { headers } from "next/headers";
import { Decimal } from "@prisma/client/runtime/library";
import { validateAndNormalizeIndianPhone } from "@/lib/phone";
import { createOrderTrackingToken } from "@/lib/order-token";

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
      orderType = "DINE_IN",
      customerName,
      customerPhone,
      deliveryAddress,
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
        currency: true,
        isDeliveryEnabled: true,
        minDeliveryAmount: true,
        deliveryFee: true,
        estimatedPrepTimeMin: true,
        subscription: {
          select: { status: true, trialEndsAt: true, currentPeriodEnd: true },
        },
      },
    });

    if (
      !restaurant ||
      restaurant.status !== "ACTIVE" ||
      !restaurant.isPublished ||
      !isSubscriptionLive(restaurant.subscription)
    ) {
      return NextResponse.json(
        { error: "This restaurant is not currently accepting orders" },
        { status: 404 }
      );
    }

    // If table token provided, resolve table
    let tableId: string | null = null;
    let tableNumber: string | null = null;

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

      tableId = qrCode.table.id;
      tableNumber = qrCode.table.tableNumber;
    }

    // Fetch menu items from DB to verify prices and availability (deduplicate repeated dishes with separate notes)
    const uniqueItemIds = [...new Set(items.map((i) => i.menuItemId))];
    const dbItems = await prisma.menuItem.findMany({
      where: {
        id: { in: uniqueItemIds },
        restaurantId: restaurant.id,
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

    const dbItemMap = new Map(dbItems.map((i) => [i.id, i]));

    // Compute prices securely on server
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

    // Hostel / Room Delivery validation
    if (orderType === "ROOM_DELIVERY") {
      if (!restaurant.isDeliveryEnabled) {
        return NextResponse.json(
          { error: "Room/hostel delivery is currently disabled for this restaurant." },
          { status: 400 }
        );
      }
      if (!validatedPhone) {
        return NextResponse.json(
          { error: "A valid 10-digit mobile number is required so delivery staff can call your room." },
          { status: 400 }
        );
      }
      if (!deliveryAddress || deliveryAddress.trim().length < 3) {
        return NextResponse.json(
          { error: "Please provide your Hostel/Building name and Room/Door number." },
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

    const deliveryFeeNum = orderType === "ROOM_DELIVERY" ? Number(restaurant.deliveryFee || 0) : 0;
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

    const order = await prisma.order.create({
      data: {
        restaurantId: restaurant.id,
        tableId,
        orderNumber,
        orderType,
        customerName: customerName || null,
        customerPhone: validatedPhone || null,
        deliveryAddress: deliveryAddress || null,
        deliveryNotes: deliveryNotes || null,
        deliveryFee: deliveryFeeDecimal,
        estimatedPrepTime: restaurant.estimatedPrepTimeMin || 20,
        status: "PENDING",
        paymentStatus: paymentMethod === "UPI_ONLINE" ? "PENDING" : "PENDING",
        paymentMethod,
        subtotal,
        taxAmount,
        totalAmount,
        notes: notes || null,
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

    const trackingToken = createOrderTrackingToken(order.id);

    return NextResponse.json(
      {
        success: true,
        trackingToken,
        order: {
          id: order.id,
          trackingToken,
          orderNumber: order.orderNumber,
          orderType: order.orderType,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          deliveryAddress: order.deliveryAddress,
          deliveryNotes: order.deliveryNotes,
          deliveryFee: Number(order.deliveryFee),
          estimatedPrepTime: order.estimatedPrepTime,
          restaurantName: restaurant.name,
          currency: restaurant.currency,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          subtotal: Number(order.subtotal),
          totalAmount: Number(order.totalAmount),
          table: order.table,
          tableNumber,
          notes: order.notes,
          createdAt: order.createdAt,
          items: order.items.map((i) => ({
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
    console.error("Failed to create public order:", error);
    return NextResponse.json(
      { error: "Internal server error while creating order" },
      { status: 500 }
    );
  }
}
