import { Prisma, type BillingUsageEventType } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/prisma";
import {
  BILLING_CONFIG,
  roundMoney,
  type BillingModelName,
} from "@/lib/billing-config";
import {
  getEffectiveBillingModel,
  type InvoiceAccessRecord,
  type SubscriptionAccessRecord,
} from "@/lib/entitlements";

type DbClient = Prisma.TransactionClient | typeof prisma;

type DecimalLike = Decimal | number | string | null | undefined;

export interface BillingRestaurantRecord {
  id: string;
  billingModel: BillingModelName;
  billingModelEffectiveAt: Date | string | null;
  payPerUseRatePerTable?: DecimalLike;
  payPerUseRatePerOrder?: DecimalLike;
  subscription: (SubscriptionAccessRecord & {
    plan?: {
      enableDigitalMenu?: boolean;
      enableTableOrdering?: boolean;
      enableDelivery?: boolean;
      enableManualOrders?: boolean;
    } | null;
  }) | null;
  payPerUseInvoices?: InvoiceAccessRecord[];
}

export interface UsageOrderRecord {
  id: string;
  tableId: string | null;
  sessionId?: string | null;
  status: string;
  paymentStatus: string;
}

export interface BillingPeriod {
  start: Date;
  end: Date;
  key: string;
}

export interface PayPerUseUsageSummary {
  activeTableCount: number;
  completedOrderCount: number;
  tableAmount: number;
  orderAmount: number;
  subtotal: number;
  minimumApplied: boolean;
  billableSubtotal: number;
  taxAmount: number;
  totalAmount: number;
  taxPercent: number;
}

function toDecimal(value: DecimalLike): Decimal | null {
  if (value === null || value === undefined) return null;
  return value instanceof Decimal ? value : new Decimal(value);
}

function toMoney(value: Decimal): Decimal {
  return new Decimal(value.toFixed(2));
}

function roundDecimal(value: Decimal): number {
  return roundMoney(Number(value.toString()));
}

function parseDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

function tableReference(tableId: string, periodKey: string): string {
  return `table:${tableId}:${periodKey}`;
}

function orderReference(orderId: string): string {
  return `order:${orderId}`;
}

function refundReference(orderId: string): string {
  return `order:${orderId}:refund`;
}

export function getBillingPeriod(date = new Date()): BillingPeriod {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1));
  const end = new Date(Date.UTC(year, month + 1, 1));
  const key = `${year}${String(month + 1).padStart(2, "0")}`;
  return { start, end, key };
}

export function getPreviousBillingPeriod(date = new Date()): BillingPeriod {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  const key = `${start.getUTCFullYear()}${String(start.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}`;
  return { start, end, key };
}

export function getRestaurantPayPerUseRates(
  restaurant: Pick<
    BillingRestaurantRecord,
    "payPerUseRatePerTable" | "payPerUseRatePerOrder"
  >
) {
  return {
    tableRate:
      toDecimal(restaurant.payPerUseRatePerTable) ??
      new Decimal(BILLING_CONFIG.payPerUse.tableRate),
    orderRate:
      toDecimal(restaurant.payPerUseRatePerOrder) ??
      new Decimal(BILLING_CONFIG.payPerUse.orderRate),
  };
}

function isPayPerUseEffective(restaurant: BillingRestaurantRecord): boolean {
  return getEffectiveBillingModel(restaurant) === "PAY_PER_USE";
}

function isTrialActiveForPeriod(
  subscription: BillingRestaurantRecord["subscription"],
  periodEnd: Date
): boolean {
  if (subscription?.status !== "TRIALING") return false;
  const trialEndsAt = parseDate(subscription.trialEndsAt);
  return Boolean(trialEndsAt && trialEndsAt > periodEnd);
}

export async function recordUsageEvent(
  input: {
    restaurantId: string;
    eventType: BillingUsageEventType;
    referenceId: string;
    quantity: number;
    unitPrice: DecimalLike;
    amount: DecimalLike;
    occurredAt?: Date;
    metadata?: Prisma.InputJsonValue;
  },
  db: DbClient = prisma
) {
  const period = getBillingPeriod(input.occurredAt ?? new Date());

  try {
    return await db.billingUsageEvent.create({
      data: {
        restaurantId: input.restaurantId,
        eventType: input.eventType,
        referenceId: input.referenceId,
        quantity: input.quantity,
        unitPrice: toMoney(toDecimal(input.unitPrice) ?? new Decimal(0)),
        amount: toMoney(toDecimal(input.amount) ?? new Decimal(0)),
        periodStart: period.start,
        periodEnd: period.end,
        occurredAt: input.occurredAt ?? new Date(),
        metadata: input.metadata,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await db.billingUsageEvent.findUnique({
        where: {
          restaurantId_eventType_referenceId: {
            restaurantId: input.restaurantId,
            eventType: input.eventType,
            referenceId: input.referenceId,
          },
        },
      });
      if (existing) return existing;
    }
    throw error;
  }
}

export async function recordTableUsage(input: {
  restaurant: BillingRestaurantRecord;
  tableId: string;
  orderId?: string;
  sessionId?: string | null;
  db?: DbClient;
}) {
  if (!isPayPerUseEffective(input.restaurant)) return null;

  const period = getBillingPeriod();
  const rates = getRestaurantPayPerUseRates(input.restaurant);
  const referenceId = tableReference(input.tableId, period.key);

  return recordUsageEvent(
    {
      restaurantId: input.restaurant.id,
      eventType: "ACTIVE_TABLE",
      referenceId,
      quantity: 1,
      unitPrice: rates.tableRate,
      amount: rates.tableRate,
      metadata: {
        tableId: input.tableId,
        orderId: input.orderId ?? null,
        sessionId: input.sessionId ?? null,
      },
    },
    input.db
  );
}

export async function recordCompletedOrderUsage(input: {
  restaurant: BillingRestaurantRecord;
  order: UsageOrderRecord;
  db?: DbClient;
}) {
  const { restaurant, order } = input;
  if (order.status !== "COMPLETED" || order.paymentStatus === "REFUNDED") {
    return [];
  }
  if (!isPayPerUseEffective(restaurant)) return [];

  const rates = getRestaurantPayPerUseRates(restaurant);
  const events = [];

  if (order.tableId) {
    const tableEvent = await recordTableUsage({
      restaurant,
      tableId: order.tableId,
      orderId: order.id,
      sessionId: order.sessionId,
      db: input.db,
    });
    if (tableEvent) events.push(tableEvent);
  }

  const orderEvent = await recordUsageEvent(
    {
      restaurantId: restaurant.id,
      eventType: "COMPLETED_ORDER",
      referenceId: orderReference(order.id),
      quantity: 1,
      unitPrice: rates.orderRate,
      amount: rates.orderRate,
      metadata: {
        orderId: order.id,
        tableId: order.tableId,
        sessionId: order.sessionId ?? null,
      },
    },
    input.db
  );
  events.push(orderEvent);

  return events;
}

export async function recordRefundUsage(input: {
  restaurant: BillingRestaurantRecord;
  orderId: string;
  db?: DbClient;
}) {
  const db = input.db ?? prisma;
  const original = await db.billingUsageEvent.findUnique({
    where: {
      restaurantId_eventType_referenceId: {
        restaurantId: input.restaurant.id,
        eventType: "COMPLETED_ORDER",
        referenceId: orderReference(input.orderId),
      },
    },
  });

  if (!original) return null;

  return recordUsageEvent(
    {
      restaurantId: input.restaurant.id,
      eventType: "CREDIT",
      referenceId: refundReference(input.orderId),
      quantity: -1,
      unitPrice: original.unitPrice,
      amount: original.amount.negated(),
      metadata: {
        orderId: input.orderId,
        originalEventId: original.id,
      },
    },
    db
  );
}

export async function getPayPerUseUsageSummary(
  restaurantId: string,
  periodStart: Date,
  periodEnd: Date,
  db: DbClient = prisma
): Promise<PayPerUseUsageSummary> {
  const events = await db.billingUsageEvent.findMany({
    where: {
      restaurantId,
      periodStart: { gte: periodStart, lt: periodEnd },
    },
    select: {
      eventType: true,
      referenceId: true,
      quantity: true,
      amount: true,
    },
  });

  let activeTableCount = 0;
  let completedOrderCount = 0;
  let tableAmount = new Decimal(0);
  let orderAmount = new Decimal(0);
  const seenTables = new Set<string>();

  for (const event of events) {
    if (event.eventType === "ACTIVE_TABLE") {
      seenTables.add(event.referenceId);
      tableAmount = tableAmount.add(event.amount);
    } else {
      completedOrderCount += event.quantity;
      orderAmount = orderAmount.add(event.amount);
    }
  }

  activeTableCount = seenTables.size;
  completedOrderCount = Math.max(0, completedOrderCount);

  const subtotal = tableAmount.add(orderAmount);
  const minimum = new Decimal(BILLING_CONFIG.payPerUse.minimumMonthly);
  const billableSubtotal = subtotal.greaterThanOrEqualTo(minimum)
    ? subtotal
    : minimum;
  const minimumApplied = billableSubtotal.greaterThan(subtotal);
  const taxAmount = billableSubtotal.mul(
    new Decimal(BILLING_CONFIG.payPerUse.taxPercent).div(100)
  );

  return {
    activeTableCount,
    completedOrderCount,
    tableAmount: roundDecimal(toMoney(tableAmount)),
    orderAmount: roundDecimal(toMoney(orderAmount)),
    subtotal: roundDecimal(toMoney(subtotal)),
    minimumApplied,
    billableSubtotal: roundDecimal(toMoney(billableSubtotal)),
    taxAmount: roundDecimal(toMoney(taxAmount)),
    totalAmount: roundDecimal(toMoney(billableSubtotal.add(taxAmount))),
    taxPercent: BILLING_CONFIG.payPerUse.taxPercent,
  };
}

function makeInvoiceNumber(restaurantId: string, period: BillingPeriod): string {
  return `PPU-${period.key}-${restaurantId.slice(-6).toUpperCase()}`;
}

export async function generateMonthlyPayPerUseInvoice(input: {
  restaurantId: string;
  periodStart: Date;
  periodEnd: Date;
}) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: input.restaurantId },
    select: {
      id: true,
      billingModel: true,
      billingModelEffectiveAt: true,
      payPerUseRatePerTable: true,
      payPerUseRatePerOrder: true,
      subscription: {
        select: {
          status: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
        },
      },
      payPerUseInvoices: {
        where: { status: { in: ["PENDING", "OVERDUE"] } },
        orderBy: { periodEnd: "desc" },
        take: 3,
      },
    },
  });

  if (!restaurant) {
    throw new Error(`Restaurant ${input.restaurantId} not found`);
  }
  if (!isPayPerUseEffective(restaurant)) {
    return null;
  }
  if (isTrialActiveForPeriod(restaurant.subscription, input.periodEnd)) {
    return null;
  }

  const period: BillingPeriod = {
    start: input.periodStart,
    end: input.periodEnd,
    key: `${input.periodStart.getUTCFullYear()}${String(
      input.periodStart.getUTCMonth() + 1
    ).padStart(2, "0")}`,
  };

  return prisma.$transaction(async (tx) => {
    const existing = await tx.payPerUseInvoice.findUnique({
      where: {
        restaurantId_periodStart_periodEnd: {
          restaurantId: restaurant.id,
          periodStart: period.start,
          periodEnd: period.end,
        },
      },
    });
    if (existing) return existing;

    const summary = await getPayPerUseUsageSummary(
      restaurant.id,
      period.start,
      period.end,
      tx
    );

    const invoice = await tx.payPerUseInvoice.create({
      data: {
        restaurantId: restaurant.id,
        invoiceNumber: makeInvoiceNumber(restaurant.id, period),
        periodStart: period.start,
        periodEnd: period.end,
        activeTableCount: summary.activeTableCount,
        completedOrderCount: summary.completedOrderCount,
        tableAmount: new Decimal(summary.tableAmount.toFixed(2)),
        orderAmount: new Decimal(summary.orderAmount.toFixed(2)),
        subtotal: new Decimal(summary.billableSubtotal.toFixed(2)),
        minimumApplied: summary.minimumApplied,
        taxAmount: new Decimal(summary.taxAmount.toFixed(2)),
        totalAmount: new Decimal(summary.totalAmount.toFixed(2)),
        status: "PENDING",
        dueDate: period.end,
      },
    });

    await tx.billingUsageEvent.updateMany({
      where: {
        restaurantId: restaurant.id,
        invoiceId: null,
        periodStart: { gte: period.start, lt: period.end },
      },
      data: { invoiceId: invoice.id },
    });

    return invoice;
  });
}

export async function generateMonthlyPayPerUseInvoices(
  date = new Date()
): Promise<
  Array<{
    restaurantId: string;
    invoiceId: string | null;
    error?: string;
  }>
> {
  const period = getPreviousBillingPeriod(date);
  const restaurants = await prisma.restaurant.findMany({
    where: { billingModel: "PAY_PER_USE" },
    select: { id: true },
  });

  const results: Array<{
    restaurantId: string;
    invoiceId: string | null;
    error?: string;
  }> = [];

  for (const restaurant of restaurants) {
    try {
      const invoice = await generateMonthlyPayPerUseInvoice({
        restaurantId: restaurant.id,
        periodStart: period.start,
        periodEnd: period.end,
      });
      results.push({
        restaurantId: restaurant.id,
        invoiceId: invoice?.id ?? null,
      });
    } catch (error) {
      results.push({
        restaurantId: restaurant.id,
        invoiceId: null,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return results;
}

export async function getCurrentPayPerUseBill(
  restaurantId: string,
  date = new Date()
): Promise<PayPerUseUsageSummary | null> {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId },
    select: {
      id: true,
      billingModel: true,
      billingModelEffectiveAt: true,
      subscription: {
        select: {
          status: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
        },
      },
    },
  });

  if (!restaurant || !isPayPerUseEffective(restaurant)) return null;

  const period = getBillingPeriod(date);
  return getPayPerUseUsageSummary(restaurant.id, period.start, period.end);
}

export async function markPayPerUseInvoicePaid(input: {
  invoiceId: string;
  restaurantId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  paidAmount?: DecimalLike;
}) {
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.payPerUseInvoice.findFirst({
      where: {
        id: input.invoiceId,
        restaurantId: input.restaurantId,
      },
    });

    if (!invoice) {
      throw new Error("Pay-per-use invoice not found");
    }
    if (invoice.status === "PAID") return invoice;
    if (invoice.status === "VOID" || invoice.status === "REFUNDED") {
      throw new Error(`Cannot pay an invoice with status ${invoice.status}`);
    }

    const paidAmount =
      toDecimal(input.paidAmount) ?? invoice.totalAmount;
    if (paidAmount.lessThan(invoice.totalAmount)) {
      throw new Error("Paid amount is less than the invoice total");
    }

    const updated = await tx.payPerUseInvoice.update({
      where: { id: invoice.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        razorpayOrderId: input.razorpayOrderId ?? invoice.razorpayOrderId,
        razorpayPaymentId:
          input.razorpayPaymentId ?? invoice.razorpayPaymentId,
      },
    });

    await tx.restaurant.update({
      where: { id: input.restaurantId },
      data: { payPerUseLastBilledAt: new Date() },
    });

    return updated;
  });
}

export async function markOverduePayPerUseInvoices(date = new Date()) {
  const result = await prisma.payPerUseInvoice.updateMany({
    where: {
      status: "PENDING",
      dueDate: { lt: date },
    },
    data: { status: "OVERDUE" },
  });

  return result.count;
}
