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

const updateSessionSchema = z.object({
  action: z.enum(["close", "settle"]).optional(),
  markUnpaidAsPaid: z.boolean().optional(),
  status: z.enum(["ACTIVE", "SETTLED", "CLOSED"]).optional(),
  customerCount: z.number().int().min(1).max(50).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export async function GET(
  request: Request,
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
      (acc, o) => ({
        count: acc.count + 1,
        subtotal: acc.subtotal + Number(o.subtotal),
        total: acc.total + Number(o.totalAmount),
      }),
      { count: 0, subtotal: 0, total: 0 }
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
          subtotal: Number(o.subtotal),
          totalAmount: Number(o.totalAmount),
          customerName: o.customerName,
          createdAt: o.createdAt,
          items: o.items.map((i) => ({
            id: i.id,
            name: i.name,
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

    const session = await prisma.tableSession.findFirst({
      where: { id, restaurantId: ctx.restaurant.id },
    });

    if (!session) {
      throw new ApiError(404, "Session not found.", "SESSION_NOT_FOUND");
    }

    const targetStatus =
      data.status ??
      (data.action === "close"
        ? "CLOSED"
        : data.action === "settle"
          ? "SETTLED"
          : undefined);

    const updateData: Record<string, unknown> = {};
    if (targetStatus !== undefined) updateData.status = targetStatus;
    if (data.customerCount !== undefined) updateData.customerCount = data.customerCount;
    if (data.notes !== undefined) updateData.notes = data.notes;

    if (targetStatus === "SETTLED" || targetStatus === "CLOSED") {
      updateData.closedAt = new Date();
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.markUnpaidAsPaid === true && (targetStatus === "CLOSED" || targetStatus === "SETTLED")) {
        await tx.order.updateMany({
          where: {
            sessionId: id,
            status: { not: "CANCELLED" },
          },
          data: {
            paymentStatus: "PAID",
            status: "COMPLETED",
          },
        });
      }

      if (targetStatus === "SETTLED") {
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
            `Cannot settle session: ${unpaidCount} order(s) still pending payment.`,
            "UNPAID_ORDERS"
          );
        }
      }

      await recalculateTableSessionTotals(tx, id);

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
