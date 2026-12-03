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

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ctx = await requireRestaurantContext();
    const access = getRestaurantAccess(ctx.restaurant);

    const [invoices, currentBill] = await Promise.all([
      prisma.payPerUseInvoice.findMany({
        where: { restaurantId: ctx.restaurant.id },
        orderBy: [{ periodStart: "desc" }, { createdAt: "desc" }],
        take: 24,
      }),
      ctx.restaurant.billingModel === "PAY_PER_USE"
        ? getCurrentPayPerUseBill(ctx.restaurant.id)
        : Promise.resolve(null),
    ]);

    const subscription = ctx.restaurant.subscription;

    return NextResponse.json({
      billingModel: ctx.restaurant.billingModel,
      access,
      gatewayConfigured: isRazorpayConfigured(),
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
