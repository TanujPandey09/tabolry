import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";
import { recalculateTableSessionTotals } from "@/lib/table-session";
import { recordCompletedOrderUsage } from "@/lib/pay-per-use-billing";

const updateSessionSchema = z.object({
  action: z.enum(["close", "settle", "CLOSE", "SETTLE"]).optional(),
  markUnpaidAsPaid: z.boolean().optional(),
  paymentMethod: z.enum(["CASH_AT_COUNTER", "UPI_ONLINE", "CARD"]).optional(),
  status: z.enum(["ACTIVE", "SETTLED", "CLOSED"]).optional(),
  customerCount: z.number().int().min(1).max(50).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    const { id } = await params;

    const session = await prisma.tableSession.findFirst({
      where: { id, restaurantId: ctx.restaurant.id },
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true, isActive: true },
        },
        orders: {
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
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!session) {
      throw new ApiError(404, "Session not found.", "SESSION_NOT_FOUND");
    }

    const orderSummary = session.orders.reduce(
      (acc, o) => {
        if (o.status === "CANCELLED") return acc;
        return {
          count: acc.count + 1,
          subtotal: acc.subtotal + Number(o.subtotal),
          total: acc.total + Number(o.totalAmount),
          paidTotal: acc.paidTotal + (o.paymentStatus === "PAID" ? Number(o.totalAmount) : 0),
        };
      },
      { count: 0, subtotal: 0, total: 0, paidTotal: 0 }
    );

    return NextResponse.json({
      session: {
        id: session.id,
        sessionToken: session.sessionToken,
        status: session.status,
        openedAt: session.openedAt,
        closedAt: session.closedAt,
        subtotal: Number(session.subtotal),
        totalAmount: Number(session.totalAmount),
        customerCount: session.customerCount,
        notes: session.notes,
        table: session.table,
        orderSummary,
        orders: session.orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          orderType: o.orderType,
          status: o.status,
          paymentStatus: o.paymentStatus,
          paymentMethod: o.paymentMethod,
          subtotal: Number(o.subtotal),
          taxAmount: Number(o.taxAmount),
          deliveryFee: Number(o.deliveryFee),
          totalAmount: Number(o.totalAmount),
          customerName: o.customerName,
          customerPhone: o.customerPhone,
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
    const data = updateSessionSchema.parse(body);

    const normalizedAction = data.action?.toLowerCase();
    const targetStatus =
      data.status ??
      (normalizedAction === "close"
        ? "CLOSED"
        : normalizedAction === "settle"
          ? "SETTLED"
          : undefined);

    const updated = await prisma.$transaction(async (tx) => {
      const session = await tx.tableSession.findFirst({
        where: { id, restaurantId: ctx.restaurant.id },
        include: {
          orders: {
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (!session) {
        throw new ApiError(404, "Session not found.", "SESSION_NOT_FOUND");
      }

      const isClosingOrSettling = targetStatus === "SETTLED" || targetStatus === "CLOSED";

      if (isClosingOrSettling && session.status !== "ACTIVE") {
        throw new ApiError(
          409,
          "This table session is already settled or closed.",
          "SESSION_ALREADY_CLOSED"
        );
      }

      if (isClosingOrSettling) {
        const unresolvedOrders = session.orders.filter((o) =>
          ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status)
        );
        if (unresolvedOrders.length > 0) {
          throw new ApiError(
            400,
            `Cannot close table: ${unresolvedOrders.length} active order(s) (${unresolvedOrders
              .map((o) => `#${o.orderNumber}`)
              .join(", ")}) are still in progress. Mark them served or cancel them first.`,
            "UNRESOLVED_ORDERS"
          );
        }

        if (data.markUnpaidAsPaid === true) {
          await tx.order.updateMany({
            where: {
              sessionId: id,
              status: { not: "CANCELLED" },
              paymentStatus: { not: "PAID" },
            },
            data: {
              paymentStatus: "PAID",
              ...(data.paymentMethod ? { paymentMethod: data.paymentMethod } : {}),
            },
          });
        }

        const unpaidCount = await tx.order.count({
          where: {
            sessionId: id,
            status: { not: "CANCELLED" },
            paymentStatus: { not: "PAID" },
          },
        });
        if (unpaidCount > 0) {
          throw new ApiError(
            400,
            `Cannot close session: ${unpaidCount} order(s) still have pending payment. Verify payment first.`,
            "UNPAID_ORDERS"
          );
        }

        // Transition all served non-cancelled orders to COMPLETED and record Pay-Per-Use usage
        const ordersToComplete = await tx.order.findMany({
          where: {
            sessionId: id,
            status: { notIn: ["COMPLETED", "CANCELLED"] },
          },
        });

        if (ordersToComplete.length > 0) {
          await tx.order.updateMany({
            where: {
              id: { in: ordersToComplete.map((o) => o.id) },
            },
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
                paymentStatus: "PAID",
              },
              db: tx,
            });
          }
        }
      }

      await recalculateTableSessionTotals(tx, id);

      const updateData: Record<string, unknown> = {};
      if (targetStatus !== undefined) updateData.status = targetStatus;
      if (data.customerCount !== undefined) updateData.customerCount = data.customerCount;
      if (data.notes !== undefined) updateData.notes = data.notes;
      if (isClosingOrSettling) updateData.closedAt = new Date();

      return tx.tableSession.update({
        where: { id },
        data: updateData,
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
        sessionToken: updated.sessionToken,
        status: updated.status,
        openedAt: updated.openedAt,
        closedAt: updated.closedAt,
        subtotal: Number(updated.subtotal),
        totalAmount: Number(updated.totalAmount),
        customerCount: updated.customerCount,
        notes: updated.notes,
        table: updated.table,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
