import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export function generateSessionToken(): string {
  return Buffer.from(crypto.randomBytes(18)).toString("base64url");
}

export interface SessionBillSummary {
  subtotal: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  orderCount: number;
  unpaidOrderCount: number;
}

/**
 * Concurrency-safe lookup or creation of the single ACTIVE TableSession for a table.
 * If a caller supplies an old/closed sessionToken, it never reopens or exposes that
 * historical session — it cleanly attaches to the current active session or starts a new one.
 */
export async function findOrCreateActiveTableSession(
  db: DbClient,
  params: {
    restaurantId: string;
    tableId: string;
    sessionToken?: string | null;
  }
): Promise<{ id: string; sessionToken: string }> {
  const { restaurantId, tableId, sessionToken } = params;

  if (sessionToken) {
    const matching = await db.tableSession.findFirst({
      where: {
        restaurantId,
        tableId,
        sessionToken,
        status: "ACTIVE",
      },
      select: { id: true, sessionToken: true },
    });
    if (matching) return matching;
  }

  const existing = await db.tableSession.findFirst({
    where: {
      restaurantId,
      tableId,
      status: "ACTIVE",
    },
    orderBy: { openedAt: "desc" },
    select: { id: true, sessionToken: true },
  });
  if (existing) return existing;

  try {
    const created = await db.tableSession.create({
      data: {
        restaurantId,
        tableId,
        sessionToken: generateSessionToken(),
        status: "ACTIVE",
        customerCount: 1,
      },
      select: { id: true, sessionToken: true },
    });
    return created;
  } catch (error) {
    // Handle concurrent creation race (unique partial index P2002)
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const winner = await db.tableSession.findFirst({
        where: { restaurantId, tableId, status: "ACTIVE" },
        orderBy: { openedAt: "desc" },
        select: { id: true, sessionToken: true },
      });
      if (winner) return winner;
    }
    throw error;
  }
}

/**
 * Authoritatively recalculates a TableSession's running bill from all non-cancelled orders.
 * Keeps subtotal & totalAmount accurate across additional rounds, cancellations, and refunds.
 */
export async function recalculateTableSessionTotals(
  db: DbClient,
  sessionId: string
): Promise<SessionBillSummary> {
  const orders = await db.order.findMany({
    where: {
      sessionId,
      status: { not: "CANCELLED" },
    },
    select: {
      subtotal: true,
      totalAmount: true,
      paymentStatus: true,
    },
  });

  let subtotal = 0;
  let totalAmount = 0;
  let paidAmount = 0;
  let unpaidOrderCount = 0;

  for (const ord of orders) {
    const sub = Number(ord.subtotal);
    const tot = Number(ord.totalAmount);
    subtotal += sub;
    totalAmount += tot;
    if (ord.paymentStatus === "PAID") {
      paidAmount += tot;
    } else if (ord.paymentStatus === "PENDING") {
      unpaidOrderCount += 1;
    }
  }

  const pendingAmount = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
  const roundedSubtotal = Number(subtotal.toFixed(2));
  const roundedTotal = Number(totalAmount.toFixed(2));
  const roundedPaid = Number(paidAmount.toFixed(2));

  await db.tableSession.update({
    where: { id: sessionId },
    data: {
      subtotal: new Decimal(roundedSubtotal.toFixed(2)),
      totalAmount: new Decimal(roundedTotal.toFixed(2)),
    },
  });

  return {
    subtotal: roundedSubtotal,
    totalAmount: roundedTotal,
    paidAmount: roundedPaid,
    pendingAmount,
    orderCount: orders.length,
    unpaidOrderCount,
  };
}
