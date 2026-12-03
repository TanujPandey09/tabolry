import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRestaurantAccess } from "@/lib/entitlements";
import { createOrderTrackingToken } from "@/lib/order-token";

export const dynamic = "force-dynamic";

/**
 * Public active table-session hydration endpoint.
 * Allows multiple diners scanning the same table QR, refreshing the page,
 * or opening a new tab to load the table's current ACTIVE session and running bill
 * without depending on sessionStorage.
 *
 * Security:
 * - Requires a valid active TABLE QR token matching the restaurant slug.
 * - Never returns SETTLED or CLOSED historical sessions.
 * - Omits sensitive customer PII (phone, delivery address).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug")?.trim();
    const tableToken = searchParams.get("tableToken")?.trim();

    if (!slug || !tableToken) {
      return NextResponse.json(
        { error: "Missing restaurant slug or table token." },
        { status: 400 }
      );
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
      select: {
        id: true,
        status: true,
        isPublished: true,
        menuMode: true,
        billingModel: true,
        billingModelEffectiveAt: true,
        subscription: {
          select: { status: true, trialEndsAt: true, currentPeriodEnd: true },
        },
        payPerUseInvoices: {
          where: { status: { in: ["PENDING", "OVERDUE"] } },
          orderBy: { periodEnd: "desc" },
          take: 3,
          select: { status: true, periodEnd: true },
        },
      },
    });

    if (
      !restaurant ||
      restaurant.status !== "ACTIVE" ||
      !restaurant.isPublished ||
      !getRestaurantAccess(restaurant).allowed
    ) {
      return NextResponse.json(
        { error: "Restaurant menu is not available." },
        { status: 404 }
      );
    }

    if (restaurant.menuMode === "VIEW_ONLY") {
      return NextResponse.json({ session: null }, { headers: { "Cache-Control": "no-store" } });
    }

    const qrCode = await prisma.qRCode.findFirst({
      where: {
        restaurantId: restaurant.id,
        token: tableToken,
        type: "TABLE",
        isActive: true,
      },
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true, isActive: true },
        },
      },
    });

    if (!qrCode || !qrCode.table || !qrCode.table.isActive) {
      return NextResponse.json(
        { error: "Invalid or inactive table QR code." },
        { status: 404 }
      );
    }

    const activeSession = await prisma.tableSession.findFirst({
      where: {
        restaurantId: restaurant.id,
        tableId: qrCode.table.id,
        status: "ACTIVE",
      },
      orderBy: { openedAt: "desc" },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          include: {
            items: {
              select: {
                id: true,
                name: true,
                variantLabel: true,
                addonsSnapshot: true,
                price: true,
                quantity: true,
                subtotal: true,
                notes: true,
              },
            },
          },
        },
      },
    });

    if (!activeSession) {
      return NextResponse.json(
        { session: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    let subtotal = 0;
    let totalAmount = 0;
    let paidAmount = 0;
    let unpaidOrderCount = 0;
    let eligibleOrderCount = 0;

    for (const ord of activeSession.orders) {
      if (ord.status === "CANCELLED") continue;
      eligibleOrderCount += 1;
      subtotal += Number(ord.subtotal);
      totalAmount += Number(ord.totalAmount);
      if (ord.paymentStatus === "PAID") {
        paidAmount += Number(ord.totalAmount);
      } else if (ord.paymentStatus === "PENDING") {
        unpaidOrderCount += 1;
      }
    }

    const pendingAmount = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));

    return NextResponse.json(
      {
        session: {
          id: activeSession.id,
          sessionToken: activeSession.sessionToken,
          status: activeSession.status,
          openedAt: activeSession.openedAt,
          tableNumber: qrCode.table.tableNumber,
          tableLabel: qrCode.table.label,
          runningBill: {
            subtotal: Number(subtotal.toFixed(2)),
            totalAmount: Number(totalAmount.toFixed(2)),
            paidAmount: Number(paidAmount.toFixed(2)),
            pendingAmount,
            orderCount: eligibleOrderCount,
            unpaidOrderCount,
          },
          orders: activeSession.orders.map((o) => ({
            id: o.id,
            trackingToken: createOrderTrackingToken(o.id),
            orderNumber: o.orderNumber,
            orderType: o.orderType,
            customerName: o.customerName,
            customerPhone: null, // Never expose phone numbers to other devices at the table
            deliveryFee: Number(o.deliveryFee),
            estimatedPrepTime: o.estimatedPrepTime,
            status: o.status,
            paymentStatus: o.paymentStatus,
            paymentMethod: o.paymentMethod,
            subtotal: Number(o.subtotal),
            totalAmount: Number(o.totalAmount),
            tableNumber: qrCode.table!.tableNumber,
            notes: o.notes,
            createdAt: o.createdAt,
            items: o.items.map((i) => ({
              id: i.id,
              name: i.name,
              variantLabel: i.variantLabel,
              addonsSnapshot: i.addonsSnapshot,
              price: Number(i.price),
              quantity: i.quantity,
              subtotal: Number(i.subtotal),
              notes: i.notes,
            })),
          })),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch public table session:", error);
    return NextResponse.json(
      { error: "Unable to load table session." },
      { status: 500 }
    );
  }
}
