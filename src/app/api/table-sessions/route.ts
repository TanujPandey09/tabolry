import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";

const createSessionSchema = z.object({
  tableId: z.string().min(1, "Table ID is required"),
  customerCount: z.number().int().min(1).max(50).default(1),
});

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ACTIVE";
    const tableId = searchParams.get("tableId")?.trim() || undefined;

    const where: {
      restaurantId: string;
      status?: "ACTIVE" | "SETTLED" | "CLOSED";
      tableId?: string;
    } = {
      restaurantId: ctx.restaurant.id,
    };

    if (status !== "ALL") {
      where.status = status as "ACTIVE" | "SETTLED" | "CLOSED";
    }
    if (tableId) {
      where.tableId = tableId;
    }

    const sessions = await prisma.tableSession.findMany({
      where,
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true, isActive: true },
        },
        _count: {
          select: { orders: true },
        },
      },
      orderBy: { openedAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      sessions: sessions.map((s) => ({
        id: s.id,
        sessionToken: s.sessionToken,
        status: s.status,
        openedAt: s.openedAt,
        closedAt: s.closedAt,
        subtotal: Number(s.subtotal),
        totalAmount: Number(s.totalAmount),
        customerCount: s.customerCount,
        notes: s.notes,
        table: s.table,
        orderCount: s._count.orders,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER", "STAFF"]);
    const body = await request.json();
    const data = createSessionSchema.parse(body);

    // Verify table belongs to this restaurant and is active
    const table = await prisma.restaurantTable.findFirst({
      where: { id: data.tableId, restaurantId: ctx.restaurant.id, isActive: true },
    });

    if (!table) {
      throw new ApiError(404, "Active table not found.", "TABLE_NOT_FOUND");
    }

    // Check if there's already an active session for this table
    const existing = await prisma.tableSession.findFirst({
      where: { tableId: data.tableId, status: "ACTIVE" },
    });

    if (existing) {
      throw new ApiError(
        409,
        "An active dining session already exists for this table.",
        "SESSION_ACTIVE"
      );
    }

    const session = await prisma.tableSession.create({
      data: {
        restaurantId: ctx.restaurant.id,
        tableId: data.tableId,
        sessionToken: Buffer.from(crypto.randomBytes(16)).toString("base64url"),
        status: "ACTIVE",
        customerCount: data.customerCount,
      },
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true },
        },
      },
    });

    return NextResponse.json(
      {
        session: {
          id: session.id,
          sessionToken: session.sessionToken,
          status: session.status,
          openedAt: session.openedAt,
          table: session.table,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
