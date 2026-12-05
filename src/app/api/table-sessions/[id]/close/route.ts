import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";
import { recalculateTableSessionTotals } from "@/lib/table-session";
import { recordCompletedOrderUsage } from "@/lib/pay-per-use-billing";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER", "STAFF"]);
    const { id } = await params;

    const updated = await prisma.$transaction(async (tx) => {
      const session = await tx.tableSession.findFirst({
        where: { id, restaurantId: ctx.restaurant.id },
        include: {
          orders: {
            where: { status: { not: "CANCELLED" } },
          },
        },
      });

      if (!session) {
        throw new ApiError(404, "Session not found.", "SESSION_NOT_FOUND");
      }

      if (session.status !== "ACTIVE") {
        throw new ApiError(
          409,
          "Session is already settled or closed.",
          "SESSION_NOT_ACTIVE"
        );
      }

      const unresolvedOrders = session.orders.filter((o) =>
        ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status)
      );
      if (unresolvedOrders.length > 0) {
        throw new ApiError(
          400,
          `Cannot settle session: ${unresolvedOrders.length} order(s) are still pending or in kitchen.`,
          "UNRESOLVED_ORDERS"
        );
      }

      const unpaidOrders = session.orders.filter(
        (o) => o.paymentStatus !== "PAID"
      );
      if (unpaidOrders.length > 0) {
        throw new ApiError(
          400,
          `Cannot settle session: ${unpaidOrders.length} order(s) still pending payment.`,
          "UNPAID_ORDERS"
        );
      }

      const ordersToComplete = session.orders.filter(
        (o) => o.status !== "COMPLETED"
      );
      if (ordersToComplete.length > 0) {
        await tx.order.updateMany({
          where: { id: { in: ordersToComplete.map((o) => o.id) } },
          data: { status: "COMPLETED" },
        });
        for (const ord of ordersToComplete) {
          await recordCompletedOrderUsage({
            restaurant: ctx.restaurant,
            order: {
              id: ord.id,
              tableId: ord.tableId,
              sessionId: ord.sessionId,
              status: "COMPLETED",
              paymentStatus: ord.paymentStatus,
            },
            db: tx,
          });
        }
      }

      await recalculateTableSessionTotals(tx, id);

      return tx.tableSession.update({
        where: { id },
        data: {
          status: "SETTLED",
          closedAt: new Date(),
        },
        include: {
          table: {
            select: { id: true, tableNumber: true, label: true },
          },
        },
      });
    });

    return NextResponse.json({
      session: {
        id: updated.id,
        status: updated.status,
        closedAt: updated.closedAt,
        subtotal: Number(updated.subtotal),
        totalAmount: Number(updated.totalAmount),
        table: updated.table,
      },
      message: "Table session settled successfully.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
