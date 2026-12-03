import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRestaurantContext, handleApiError, ApiError } from "@/lib/tenant";
import type { Prisma, OrderStatus, PaymentStatus } from "@prisma/client";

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

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim();
    const paymentStatus = searchParams.get("paymentStatus")?.trim();
    const tableId = searchParams.get("tableId")?.trim();

    const where: Prisma.OrderWhereInput = {
      restaurantId: ctx.restaurant.id,
    };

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

    if (tableId && tableId !== "ALL") {
      where.tableId = tableId;
    }

    const orders = await prisma.order.findMany({
      where,
      take: 60,
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true },
        },
        session: {
          select: {
            id: true,
            sessionToken: true,
            status: true,
            table: {
              select: { tableNumber: true },
            },
          },
        },
        items: {
          select: {
            id: true,
            name: true,
            price: true,
            quantity: true,
            subtotal: true,
            notes: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      orders: orders.map((o) => ({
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
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
