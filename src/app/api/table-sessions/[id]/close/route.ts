import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER", "STAFF"]);
    const { id } = await params;

    const session = await prisma.tableSession.findFirst({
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
        400,
        "Session is already settled or closed.",
        "SESSION_NOT_ACTIVE"
      );
    }

    // Check for unpaid orders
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

    // Calculate session totals from orders
    const sessionSubtotal = session.orders.reduce(
      (sum, o) => sum + Number(o.subtotal),
      0
    );
    const sessionTotal = session.orders.reduce(
      (sum, o) => sum + Number(o.totalAmount),
      0
    );

    const updated = await prisma.tableSession.update({
      where: { id },
      data: {
        status: "SETTLED",
        closedAt: new Date(),
        subtotal: new Decimal(sessionSubtotal),
        totalAmount: new Decimal(sessionTotal),
      },
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true },
        },
      },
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
