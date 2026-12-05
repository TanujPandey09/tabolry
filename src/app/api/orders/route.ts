import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantContext, handleApiError, ApiError } from "@/lib/tenant";
import type { Prisma, OrderStatus, OrderType, PaymentStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

const ORDER_STATUS_SCHEMA = z.enum([
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "SERVED",
  "COMPLETED",
  "CANCELLED",
]);
const PAYMENT_STATUS_SCHEMA = z.enum(["PENDING", "PAID", "REFUNDED"]);
const ORDER_TYPE_SCHEMA = z.enum(["DINE_IN", "TAKEAWAY", "ROOM_DELIVERY"]);

function serializeOrder(
  o: {
    id: string;
    orderNumber: string;
    orderType: OrderType;
    customerName: string | null;
    customerPhone: string | null;
    deliveryAddress: string | null;
    deliveryLandmark: string | null;
    deliveryNotes: string | null;
    deliveryFee: Prisma.Decimal;
    estimatedPrepTime: number | null;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: string;
    subtotal: Prisma.Decimal;
    taxAmount: Prisma.Decimal;
    totalAmount: Prisma.Decimal;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    table: { id: string; tableNumber: string; label: string | null } | null;
    sessionId: string | null;
    sessionToken: string | null;
    session: {
      id: string;
      sessionToken: string;
      status: string;
      openedAt: Date;
      closedAt: Date | null;
      table: { tableNumber: string; label: string | null };
    } | null;
    items: Array<{
      id: string;
      name: string;
      variantLabel: string | null;
      addonsSnapshot: Prisma.JsonValue;
      price: Prisma.Decimal;
      quantity: number;
      subtotal: Prisma.Decimal;
      notes: string | null;
    }>;
  }
) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    orderType: o.orderType,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    deliveryAddress: o.deliveryAddress,
    deliveryLandmark: o.deliveryLandmark,
    deliveryNotes: o.deliveryNotes,
    deliveryFee: Number(o.deliveryFee),
    estimatedPrepTime: o.estimatedPrepTime,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    subtotal: Number(o.subtotal),
    taxAmount: Number(o.taxAmount),
    totalAmount: Number(o.totalAmount),
    notes: o.notes,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    table: o.table,
    sessionId: o.sessionId,
    sessionToken: o.sessionToken,
    session: o.session,
    items: o.items.map((i) => ({
      ...i,
      price: Number(i.price),
      subtotal: Number(i.subtotal),
    })),
  };
}

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope")?.trim();
    const status = searchParams.get("status")?.trim();
    const paymentStatus = searchParams.get("paymentStatus")?.trim();
    const orderType = searchParams.get("orderType")?.trim();
    const tableId = searchParams.get("tableId")?.trim();
    const q = searchParams.get("q")?.trim();

    const where: Prisma.OrderWhereInput = {
      restaurantId: ctx.restaurant.id,
    };

    if (scope === "active") {
      // Live workspace orders:
      // 1) Any non-terminal order (PENDING, CONFIRMED, PREPARING, OUT_FOR_DELIVERY, SERVED)
      //    UNLESS its table session is already CLOSED/SETTLED
      // 2) Any order inside an ACTIVE TableSession (including COMPLETED/CANCELLED rounds in that session)
      // 3) Any standalone off-premise order still awaiting payment
      where.OR = [
        {
          session: { status: "ACTIVE" },
        },
        {
          sessionId: null,
          status: { notIn: ["COMPLETED", "CANCELLED"] },
        },
        {
          sessionId: null,
          status: { not: "CANCELLED" },
          paymentStatus: { not: "PAID" },
        },
      ];
    }

    if (status && status !== "ALL") {
      const parsedStatus = ORDER_STATUS_SCHEMA.safeParse(status);
      if (!parsedStatus.success) {
        throw new ApiError(400, "Invalid order status filter.", "INVALID_FILTER");
      }
      where.status = parsedStatus.data as OrderStatus;
    }

    if (paymentStatus && paymentStatus !== "ALL") {
      const parsedPay = PAYMENT_STATUS_SCHEMA.safeParse(paymentStatus);
      if (!parsedPay.success) {
        throw new ApiError(400, "Invalid payment status filter.", "INVALID_FILTER");
      }
      where.paymentStatus = parsedPay.data as PaymentStatus;
    }

    if (orderType && orderType !== "ALL") {
      const parsedType = ORDER_TYPE_SCHEMA.safeParse(orderType);
      if (!parsedType.success) {
        throw new ApiError(400, "Invalid order channel filter.", "INVALID_FILTER");
      }
      where.orderType = parsedType.data as OrderType;
    }

    if (tableId && tableId !== "ALL") {
      where.tableId = tableId;
    }

    if (q) {
      where.AND = [
        {
          OR: [
            { orderNumber: { contains: q, mode: "insensitive" } },
            { customerName: { contains: q, mode: "insensitive" } },
            { customerPhone: { contains: q, mode: "insensitive" } },
            { table: { tableNumber: { contains: q, mode: "insensitive" } } },
            { table: { label: { contains: q, mode: "insensitive" } } },
          ],
        },
      ];
    }

    const takeLimit = scope === "active" ? 400 : 60;

    const includeSpec = {
      table: {
        select: { id: true, tableNumber: true, label: true },
      },
      session: {
        select: {
          id: true,
          sessionToken: true,
          status: true,
          openedAt: true,
          closedAt: true,
          table: {
            select: { tableNumber: true, label: true },
          },
        },
      },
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
    } satisfies Prisma.OrderInclude;

    const [orders, recentKitchenCompleted] = await Promise.all([
      prisma.order.findMany({
        where,
        take: takeLimit,
        include: includeSpec,
        orderBy: { createdAt: "desc" },
      }),
      scope === "active"
        ? prisma.order.findMany({
            where: {
              restaurantId: ctx.restaurant.id,
              status: { in: ["SERVED", "OUT_FOR_DELIVERY", "COMPLETED"] },
              updatedAt: { gte: new Date(Date.now() - 2 * 60 * 60 * 1000) },
            },
            take: 30,
            include: includeSpec,
            orderBy: { updatedAt: "desc" },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      orders: orders.map(serializeOrder),
      ...(scope === "active"
        ? { recentKitchenCompleted: recentKitchenCompleted.map(serializeOrder) }
        : {}),
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
