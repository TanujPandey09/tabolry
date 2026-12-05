import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  handleApiError,
  requireRestaurantContext,
} from "@/lib/tenant";
import { getRestaurantAccess } from "@/lib/entitlements";
import { BILLING_CONFIG, PUBLIC_PRICING } from "@/lib/billing-config";
import { getCurrentPayPerUseBill } from "@/lib/pay-per-use-billing";
import { isRazorpayConfigured } from "@/lib/billing";
import { resolveSubscriptionState } from "@/lib/subscription-state";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireRestaurantContext();
    const access = getRestaurantAccess(ctx.restaurant);

    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    const [
      invoices,
      currentBill,
      configuredTablesCount,
      occupiedTablesCount,
      completedOrdersThisPeriod,
      activeOrderTablesThisPeriod,
      activeSessionTablesThisPeriod,
    ] = await Promise.all([
      prisma.payPerUseInvoice.findMany({
        where: { restaurantId: ctx.restaurant.id },
        orderBy: [{ periodStart: "desc" }, { createdAt: "desc" }],
        take: 24,
      }),
      ctx.restaurant.billingModel === "PAY_PER_USE"
        ? getCurrentPayPerUseBill(ctx.restaurant.id)
        : Promise.resolve(null),
      prisma.restaurantTable.count({
        where: { restaurantId: ctx.restaurant.id, isActive: true },
      }),
      prisma.tableSession.count({
        where: { restaurantId: ctx.restaurant.id, status: "ACTIVE" },
      }),
      prisma.order.count({
        where: {
          restaurantId: ctx.restaurant.id,
          status: { in: ["SERVED", "COMPLETED"] },
          createdAt: { gte: monthStart, lte: monthEnd },
        },
      }),
      // Authoritative active tables for Standard/Trial: distinct tables with non-cancelled orders or sessions this month
      prisma.order.findMany({
        where: {
          restaurantId: ctx.restaurant.id,
          tableId: { not: null },
          status: { not: "CANCELLED" },
          createdAt: { gte: monthStart, lte: monthEnd },
        },
        select: { tableId: true },
        distinct: ["tableId"],
      }),
      prisma.tableSession.findMany({
        where: {
          restaurantId: ctx.restaurant.id,
          openedAt: { gte: monthStart, lte: monthEnd },
        },
        select: { tableId: true },
        distinct: ["tableId"],
      }),
    ]);

    const distinctActiveTableIds = new Set<string>();
    for (const row of activeOrderTablesThisPeriod) {
      if (row.tableId) distinctActiveTableIds.add(row.tableId);
    }
    for (const row of activeSessionTablesThisPeriod) {
      if (row.tableId) distinctActiveTableIds.add(row.tableId);
    }

    const subscription = ctx.restaurant.subscription;
    const unpaidInvoicesCount = invoices.filter(
      (i) => i.status === "PENDING" || i.status === "OVERDUE"
    ).length;
    const hasOverdueInvoice = invoices.some((i) => i.status === "OVERDUE");

    const resolvedState = resolveSubscriptionState(
      {
        billingModel: ctx.restaurant.billingModel,
        subscription: subscription
          ? {
              status: subscription.status,
              billingCycle: subscription.billingCycle,
              trialEndsAt: subscription.trialEndsAt,
              currentPeriodStart: subscription.currentPeriodStart,
              currentPeriodEnd: subscription.currentPeriodEnd,
              plan: subscription.plan
                ? {
                    code: subscription.plan.code,
                    name: subscription.plan.name,
                    monthlyPrice: Number(subscription.plan.monthlyPrice),
                    yearlyPrice: Number(subscription.plan.yearlyPrice),
                    maxTables: subscription.plan.maxTables,
                    includedCompletedOrders: subscription.plan.includedCompletedOrders,
                  }
                : null,
            }
          : null,
        access,
        unpaidInvoicesCount,
        hasOverdueInvoice,
      },
      now
    );

    return NextResponse.json({
      billingModel: ctx.restaurant.billingModel,
      access,
      resolvedState,
      gatewayConfigured: isRazorpayConfigured(),
      usage: {
        periodStart: monthStart.toISOString(),
        periodEnd: monthEnd.toISOString(),
        configuredTablesCount,
        occupiedTablesCount,
        billableActiveTablesCount: currentBill
          ? currentBill.activeTableCount
          : distinctActiveTableIds.size,
        completedOrdersCount: currentBill
          ? currentBill.completedOrderCount
          : completedOrdersThisPeriod,
      },
      pricing: {
        payPerUse: BILLING_CONFIG.payPerUse,
        standard: BILLING_CONFIG.standard,
        public: PUBLIC_PRICING,
      },
      rates: {
        tableRate: Number(
          ctx.restaurant.payPerUseRatePerTable ??
            BILLING_CONFIG.payPerUse.tableRate
        ),
        orderRate: Number(
          ctx.restaurant.payPerUseRatePerOrder ??
            BILLING_CONFIG.payPerUse.orderRate
        ),
      },
      subscription: subscription
        ? {
            id: subscription.id,
            status: subscription.status,
            billingCycle: subscription.billingCycle,
            trialEndsAt: subscription.trialEndsAt,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            paymentProvider: subscription.paymentProvider,
            plan: subscription.plan
              ? {
                  id: subscription.plan.id,
                  code: subscription.plan.code,
                  name: subscription.plan.name,
                  monthlyPrice: Number(subscription.plan.monthlyPrice),
                  yearlyPrice: Number(subscription.plan.yearlyPrice),
                  maxTables: subscription.plan.maxTables,
                  maxMenuItems: subscription.plan.maxMenuItems,
                  includedCompletedOrders:
                    subscription.plan.includedCompletedOrders,
                }
              : null,
          }
        : null,
      currentBill,
      invoices: invoices.map((invoice) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        periodStart: invoice.periodStart,
        periodEnd: invoice.periodEnd,
        dueDate: invoice.dueDate,
        activeTableCount: invoice.activeTableCount,
        completedOrderCount: invoice.completedOrderCount,
        tableAmount: Number(invoice.tableAmount),
        orderAmount: Number(invoice.orderAmount),
        subtotal: Number(invoice.subtotal),
        minimumApplied: invoice.minimumApplied,
        taxAmount: Number(invoice.taxAmount),
        totalAmount: Number(invoice.totalAmount),
        status: invoice.status,
        paidAt: invoice.paidAt,
        createdAt: invoice.createdAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
