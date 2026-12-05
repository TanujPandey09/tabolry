import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";
import {
  recordCompletedOrderUsage,
  recordRefundUsage,
} from "@/lib/pay-per-use-billing";
import { updateOrderStatusSchema } from "@/lib/validations/order";
import { recalculateTableSessionTotals } from "@/lib/table-session";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        table: { select: { id: true, tableNumber: true, label: true } },
        items: true,
      },
    });

    if (!order || order.restaurantId !== ctx.restaurant.id) {
      throw new ApiError(404, "Order not found");
    }

    return NextResponse.json({
      order: {
        ...order,
        deliveryFee: Number(order.deliveryFee),
        subtotal: Number(order.subtotal),
        taxAmount: Number(order.taxAmount),
        totalAmount: Number(order.totalAmount),
        items: order.items.map((i) => ({
          ...i,
          price: Number(i.price),
          subtotal: Number(i.subtotal),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER", "STAFF"]);
    const { id } = await params;

    const body = await request.json();
    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: {
          session: { select: { id: true, status: true } },
        },
      });

      if (!existing || existing.restaurantId !== ctx.restaurant.id) {
        throw new ApiError(404, "Order not found", "ORDER_NOT_FOUND");
      }

      if (existing.session && existing.session.status !== "ACTIVE") {
        throw new ApiError(
          409,
          "This order belongs to a closed table session and can no longer be modified.",
          "SESSION_CLOSED"
        );
      }

      const nextStatus = parsed.data.status;
      const nextPaymentStatus = parsed.data.paymentStatus;

      if (nextStatus !== undefined && nextStatus !== existing.status) {
        if (existing.status === "CANCELLED") {
          throw new ApiError(
            409,
            "Cancelled orders cannot be moved back into active service.",
            "ORDER_CANCELLED"
          );
        }
        if (existing.status === "COMPLETED") {
          throw new ApiError(
            409,
            "Completed orders cannot be moved backwards.",
            "ORDER_ALREADY_COMPLETED"
          );
        }
      }

      const effectiveStatus = nextStatus ?? existing.status;
      if (effectiveStatus === "CANCELLED" && nextPaymentStatus === "PAID") {
        throw new ApiError(
          400,
          "Cannot confirm payment on a cancelled order.",
          "INVALID_PAYMENT"
        );
      }

      const order = await tx.order.update({
        where: { id },
        data: parsed.data,
        include: {
          table: { select: { id: true, tableNumber: true, label: true } },
          session: {
            select: {
              id: true,
              sessionToken: true,
              status: true,
              openedAt: true,
              closedAt: true,
              table: { select: { tableNumber: true, label: true } },
            },
          },
          items: true,
        },
      });

      await recordCompletedOrderUsage({
        restaurant: ctx.restaurant,
        order,
        db: tx,
      });

      if (
        order.paymentStatus === "REFUNDED" &&
        existing.paymentStatus !== "REFUNDED"
      ) {
        await recordRefundUsage({
          restaurant: ctx.restaurant,
          orderId: order.id,
          db: tx,
        });
      }

      // Keep TableSession running bill accurate when an order is cancelled or updated
      if (order.sessionId) {
        await recalculateTableSessionTotals(tx, order.sessionId);
      }

      return order;
    });

    return NextResponse.json({
      success: true,
      order: {
        ...updated,
        deliveryFee: Number(updated.deliveryFee),
        subtotal: Number(updated.subtotal),
        taxAmount: Number(updated.taxAmount),
        totalAmount: Number(updated.totalAmount),
        items: updated.items.map((i) => ({
          ...i,
          price: Number(i.price),
          subtotal: Number(i.subtotal),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
