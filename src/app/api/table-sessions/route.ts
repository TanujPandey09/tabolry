import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  requireRestaurantRole,
  handleApiError,
  ApiError,
} from "@/lib/tenant";
import { resolveTimeZoneRange } from "@/lib/timezone-range";

export const dynamic = "force-dynamic";

const createSessionSchema = z.object({
  tableId: z.string().min(1, "Table ID is required"),
  customerCount: z.number().int().min(1).max(50).default(1),
});

export interface HistoryOrderPayload {
  id: string;
  orderNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    variantLabel: string | null;
    addonsSnapshot: unknown;
    price: number;
    quantity: number;
    subtotal: number;
    notes: string | null;
  }>;
}

export interface HistoryTransactionPayload {
  id: string;
  kind: "SESSION" | "ORDER";
  reference: string;
  channel: "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";
  tableNumber: string | null;
  tableLabel: string | null;
  displayLabel: string;
  status: string; // e.g. "SETTLED", "CLOSED", "COMPLETED", "CANCELLED"
  openedAt: string;
  closedAt: string;
  roundCount: number;
  eligibleRoundCount: number;
  cancelledRoundCount: number;
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  finalAmount: number;
  confirmedPaidAmount: number;
  paymentMethods: string[];
  paymentVerified: boolean;
  notes: string | null;
  orders: HistoryOrderPayload[];
}

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const view = searchParams.get("view")?.trim();

    if (view === "history") {
      const preset = searchParams.get("preset");
      const from = searchParams.get("from");
      const to = searchParams.get("to");
      const q = searchParams.get("q")?.trim() || "";
      const channel = searchParams.get("channel")?.trim() || "ALL";
      const paymentMethod = searchParams.get("paymentMethod")?.trim() || "ALL";
      const txStatus = searchParams.get("txStatus")?.trim() || "ALL";
      const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
      const limit = Math.min(
        50,
        Math.max(1, Number(searchParams.get("limit") || "20") || 20)
      );

      const timeZone =
        (ctx.restaurant as { timezone?: string | null }).timezone || "Asia/Kolkata";
      const range = resolveTimeZoneRange({ preset, from, to, timeZone });

      const includeSessions = channel === "ALL" || channel === "DINE_IN";
      const includeOffPremiseOrders =
        channel === "ALL" ||
        channel === "TAKEAWAY" ||
        channel === "ROOM_DELIVERY" ||
        channel === "DINE_IN";

      // 1) Query candidate closed dining sessions in the timezone window
      const sessionWhere: Prisma.TableSessionWhereInput = {
        restaurantId: ctx.restaurant.id,
        status: { in: ["SETTLED", "CLOSED"] },
        OR: [
          { closedAt: { gte: range.start, lte: range.end } },
          { closedAt: null, openedAt: { gte: range.start, lte: range.end } },
        ],
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { sessionToken: { contains: q, mode: "insensitive" } },
                    { id: { contains: q, mode: "insensitive" } },
                    { table: { tableNumber: { contains: q, mode: "insensitive" } } },
                    { table: { label: { contains: q, mode: "insensitive" } } },
                    {
                      orders: {
                        some: {
                          OR: [
                            { orderNumber: { contains: q, mode: "insensitive" } },
                            { customerName: { contains: q, mode: "insensitive" } },
                            { customerPhone: { contains: q, mode: "insensitive" } },
                          ],
                        },
                      },
                    },
                  ],
                },
              ],
            }
          : {}),
      };

      // 2) Query candidate finalized off-premise (or standalone) orders in the timezone window
      const standaloneOrderWhere: Prisma.OrderWhereInput = {
        restaurantId: ctx.restaurant.id,
        sessionId: null,
        status: { in: ["COMPLETED", "CANCELLED"] },
        updatedAt: { gte: range.start, lte: range.end },
        ...(channel !== "ALL" &&
        (channel === "DINE_IN" ||
          channel === "TAKEAWAY" ||
          channel === "ROOM_DELIVERY")
          ? { orderType: channel }
          : {}),
        ...(q
          ? {
              AND: [
                {
                  OR: [
                    { orderNumber: { contains: q, mode: "insensitive" } },
                    { customerName: { contains: q, mode: "insensitive" } },
                    { customerPhone: { contains: q, mode: "insensitive" } },
                    { table: { tableNumber: { contains: q, mode: "insensitive" } } },
                  ],
                },
              ],
            }
          : {}),
      };

      const [sessionCandidates, standaloneCandidates] = await Promise.all([
        includeSessions
          ? prisma.tableSession.findMany({
              where: sessionWhere,
              select: {
                id: true,
                openedAt: true,
                closedAt: true,
                status: true,
                orders: {
                  select: {
                    id: true,
                    status: true,
                    paymentStatus: true,
                    paymentMethod: true,
                    totalAmount: true,
                  },
                },
              },
              orderBy: [{ closedAt: "desc" }, { openedAt: "desc" }],
              take: 1000,
            })
          : Promise.resolve([]),
        includeOffPremiseOrders
          ? prisma.order.findMany({
              where: standaloneOrderWhere,
              select: {
                id: true,
                status: true,
                paymentStatus: true,
                paymentMethod: true,
                totalAmount: true,
                updatedAt: true,
                createdAt: true,
              },
              orderBy: { updatedAt: "desc" },
              take: 1000,
            })
          : Promise.resolve([]),
      ]);

      type IndexEntry = {
        kind: "SESSION" | "ORDER";
        id: string;
        sortAt: number;
        completedOrders: number;
        cancelledOrders: number;
        confirmedPaid: number;
      };

      const entries: IndexEntry[] = [];

      for (const s of sessionCandidates) {
        const eligible = s.orders.filter((o) => o.status !== "CANCELLED");
        const cancelled = s.orders.filter((o) => o.status === "CANCELLED");
        const paidOrders = eligible.filter((o) => o.paymentStatus === "PAID");
        const methods = new Set(eligible.map((o) => o.paymentMethod));

        if (
          paymentMethod !== "ALL" &&
          !methods.has(paymentMethod as "CASH_AT_COUNTER" | "UPI_ONLINE" | "CARD")
        ) {
          continue;
        }

        const isCancelledSession = eligible.length === 0 && cancelled.length > 0;
        if (txStatus === "SETTLED" && isCancelledSession) continue;
        if (txStatus === "CANCELLED" && !isCancelledSession) continue;

        const confirmedPaid = paidOrders.reduce(
          (sum, o) => sum + Number(o.totalAmount || 0),
          0
        );

        entries.push({
          kind: "SESSION",
          id: s.id,
          sortAt: (s.closedAt ?? s.openedAt).getTime(),
          completedOrders: eligible.length,
          cancelledOrders: cancelled.length,
          confirmedPaid,
        });
      }

      for (const o of standaloneCandidates) {
        if (
          paymentMethod !== "ALL" &&
          o.paymentMethod !== paymentMethod
        ) {
          continue;
        }

        const isCancelled = o.status === "CANCELLED";
        if (txStatus === "SETTLED" && isCancelled) continue;
        if (txStatus === "CANCELLED" && !isCancelled) continue;

        const confirmedPaid =
          !isCancelled && o.paymentStatus === "PAID"
            ? Number(o.totalAmount || 0)
            : 0;

        entries.push({
          kind: "ORDER",
          id: o.id,
          sortAt: o.updatedAt.getTime(),
          completedOrders: isCancelled ? 0 : 1,
          cancelledOrders: isCancelled ? 1 : 0,
          confirmedPaid,
        });
      }

      entries.sort((a, b) => b.sortAt - a.sortAt);

      let closedSessionsCount = 0;
      let completedOrdersCount = 0;
      let cancelledOrdersCount = 0;
      let confirmedCollections = 0;

      for (const e of entries) {
        if (e.kind === "SESSION") closedSessionsCount += 1;
        completedOrdersCount += e.completedOrders;
        cancelledOrdersCount += e.cancelledOrders;
        confirmedCollections += e.confirmedPaid;
      }

      const total = entries.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, totalPages);
      const offset = (safePage - 1) * limit;
      const pageEntries = entries.slice(offset, offset + limit);

      const pageSessionIds = pageEntries
        .filter((e) => e.kind === "SESSION")
        .map((e) => e.id);
      const pageOrderIds = pageEntries
        .filter((e) => e.kind === "ORDER")
        .map((e) => e.id);

      const [fullSessions, fullOrders] = await Promise.all([
        pageSessionIds.length > 0
          ? prisma.tableSession.findMany({
              where: { id: { in: pageSessionIds } },
              include: {
                table: {
                  select: { id: true, tableNumber: true, label: true },
                },
                orders: {
                  orderBy: { createdAt: "asc" },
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
            })
          : Promise.resolve([]),
        pageOrderIds.length > 0
          ? prisma.order.findMany({
              where: { id: { in: pageOrderIds } },
              include: {
                table: {
                  select: { id: true, tableNumber: true, label: true },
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
              },
            })
          : Promise.resolve([]),
      ]);

      const sessionMap = new Map(fullSessions.map((s) => [s.id, s]));
      const orderMap = new Map(fullOrders.map((o) => [o.id, o]));

      const transactions: HistoryTransactionPayload[] = [];

      for (const entry of pageEntries) {
        if (entry.kind === "SESSION") {
          const s = sessionMap.get(entry.id);
          if (!s) continue;

          const serializedOrders: HistoryOrderPayload[] = s.orders.map((o) => ({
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
            deliveryAddress: o.deliveryAddress,
            notes: o.notes,
            createdAt: o.createdAt.toISOString(),
            items: o.items.map((it) => ({
              id: it.id,
              name: it.name,
              variantLabel: it.variantLabel,
              addonsSnapshot: it.addonsSnapshot,
              price: Number(it.price),
              quantity: it.quantity,
              subtotal: Number(it.subtotal),
              notes: it.notes,
            })),
          }));

          const eligible = serializedOrders.filter((o) => o.status !== "CANCELLED");
          const cancelled = serializedOrders.filter((o) => o.status === "CANCELLED");
          const subtotal = eligible.reduce((sum, o) => sum + o.subtotal, 0);
          const taxAmount = eligible.reduce((sum, o) => sum + o.taxAmount, 0);
          const deliveryFee = eligible.reduce((sum, o) => sum + o.deliveryFee, 0);
          const finalAmount = eligible.reduce((sum, o) => sum + o.totalAmount, 0);
          const confirmedPaidAmount = eligible
            .filter((o) => o.paymentStatus === "PAID")
            .reduce((sum, o) => sum + o.totalAmount, 0);
          const paymentMethods = Array.from(
            new Set(eligible.map((o) => o.paymentMethod))
          );

          const isCancelledOnly = eligible.length === 0 && cancelled.length > 0;

          transactions.push({
            id: s.id,
            kind: "SESSION",
            reference: `SES-${s.id.slice(-6).toUpperCase()}`,
            channel: "DINE_IN",
            tableNumber: s.table.tableNumber,
            tableLabel: s.table.label,
            displayLabel: `Table ${s.table.tableNumber}`,
            status: isCancelledOnly ? "CANCELLED" : s.status,
            openedAt: s.openedAt.toISOString(),
            closedAt: (s.closedAt ?? s.openedAt).toISOString(),
            roundCount: serializedOrders.length,
            eligibleRoundCount: eligible.length,
            cancelledRoundCount: cancelled.length,
            subtotal: Number(subtotal.toFixed(2)),
            taxAmount: Number(taxAmount.toFixed(2)),
            deliveryFee: Number(deliveryFee.toFixed(2)),
            finalAmount: Number(finalAmount.toFixed(2)),
            confirmedPaidAmount: Number(confirmedPaidAmount.toFixed(2)),
            paymentMethods,
            paymentVerified:
              eligible.length > 0 &&
              eligible.every((o) => o.paymentStatus === "PAID"),
            notes: s.notes,
            orders: serializedOrders,
          });
        } else {
          const o = orderMap.get(entry.id);
          if (!o) continue;

          const serializedOrder: HistoryOrderPayload = {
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
            deliveryAddress: o.deliveryAddress,
            notes: o.notes,
            createdAt: o.createdAt.toISOString(),
            items: o.items.map((it) => ({
              id: it.id,
              name: it.name,
              variantLabel: it.variantLabel,
              addonsSnapshot: it.addonsSnapshot,
              price: Number(it.price),
              quantity: it.quantity,
              subtotal: Number(it.subtotal),
              notes: it.notes,
            })),
          };

          const isCancelled = o.status === "CANCELLED";
          const channelLabel =
            o.orderType === "ROOM_DELIVERY"
              ? "Delivery"
              : o.orderType === "TAKEAWAY"
                ? "Takeaway"
                : o.table
                  ? `Table ${o.table.tableNumber}`
                  : "Dine-in";

          transactions.push({
            id: o.id,
            kind: "ORDER",
            reference: o.orderNumber,
            channel: o.orderType,
            tableNumber: o.table?.tableNumber ?? null,
            tableLabel: o.table?.label ?? o.customerName ?? null,
            displayLabel: o.customerName
              ? `${channelLabel} · ${o.customerName}`
              : channelLabel,
            status: isCancelled ? "CANCELLED" : "COMPLETED",
            openedAt: o.createdAt.toISOString(),
            closedAt: o.updatedAt.toISOString(),
            roundCount: 1,
            eligibleRoundCount: isCancelled ? 0 : 1,
            cancelledRoundCount: isCancelled ? 1 : 0,
            subtotal: isCancelled ? 0 : serializedOrder.subtotal,
            taxAmount: isCancelled ? 0 : serializedOrder.taxAmount,
            deliveryFee: isCancelled ? 0 : serializedOrder.deliveryFee,
            finalAmount: isCancelled ? 0 : serializedOrder.totalAmount,
            confirmedPaidAmount:
              !isCancelled && o.paymentStatus === "PAID"
                ? serializedOrder.totalAmount
                : 0,
            paymentMethods: isCancelled ? [] : [o.paymentMethod],
            paymentVerified: !isCancelled && o.paymentStatus === "PAID",
            notes: o.notes,
            orders: [serializedOrder],
          });
        }
      }

      return NextResponse.json({
        timezone: range.timeZone,
        preset: range.preset,
        fromDateKey: range.fromDateKey,
        toDateKey: range.toDateKey,
        summary: {
          closedSessionsCount,
          completedOrdersCount,
          cancelledOrdersCount,
          confirmedCollections: Number(confirmedCollections.toFixed(2)),
        },
        pagination: {
          page: safePage,
          limit,
          total,
          totalPages,
        },
        transactions,
      });
    }

    // Default behavior (strictly preserved for existing callers)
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

    const table = await prisma.restaurantTable.findFirst({
      where: { id: data.tableId, restaurantId: ctx.restaurant.id, isActive: true },
    });

    if (!table) {
      throw new ApiError(404, "Active table not found.", "TABLE_NOT_FOUND");
    }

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
