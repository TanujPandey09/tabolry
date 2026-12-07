import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";
import type { Prisma, SubscriptionStatus } from "@prisma/client";

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();

    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") || "subscriptions";
    const status = searchParams.get("status")?.trim();
    const search = searchParams.get("search")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    // Summary aggregates (always authoritative)
    const [paidSubsAgg, paidUsageAgg, activeSubsCount, overdueInvoicesCount] = await Promise.all([
      prisma.subscriptionPayment.aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.payPerUseInvoice.aggregate({
        where: { status: "PAID" },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      prisma.subscription.count({ where: { status: "ACTIVE" } }),
      prisma.payPerUseInvoice.count({ where: { status: "OVERDUE" } }),
    ]);

    const summary = {
      totalSubscriptionCollectionsInr: Number(paidSubsAgg._sum.amount ?? 0),
      subscriptionPaymentsCount: paidSubsAgg._count._all,
      totalUsageCollectionsInr: Number(paidUsageAgg._sum.totalAmount ?? 0),
      paidUsageInvoicesCount: paidUsageAgg._count._all,
      activePayingSubscriptions: activeSubsCount,
      overdueInvoicesCount,
    };

    if (tab === "payments") {
      const where: Prisma.SubscriptionPaymentWhereInput = {};
      if (status && status !== "ALL") where.status = status;
      if (search) {
        where.OR = [
          { externalPaymentId: { contains: search, mode: "insensitive" } },
          { restaurant: { name: { contains: search, mode: "insensitive" } } },
        ];
      }

      const [payments, totalCount, invoices] = await Promise.all([
        prisma.subscriptionPayment.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            restaurant: { select: { id: true, name: true, slug: true } },
            plan: { select: { name: true, code: true } },
          },
        }),
        prisma.subscriptionPayment.count({ where }),
        prisma.payPerUseInvoice.findMany({
          orderBy: { periodStart: "desc" },
          take: 25,
          include: {
            restaurant: { select: { id: true, name: true, slug: true } },
          },
        }),
      ]);

      return NextResponse.json({
        tab,
        summary,
        payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
        invoices: invoices.map((inv) => ({
          ...inv,
          subtotal: Number(inv.subtotal),
          taxAmount: Number(inv.taxAmount),
          totalAmount: Number(inv.totalAmount),
        })),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        },
      });
    }

    if (tab === "usage") {
      const where: Prisma.BillingUsageEventWhereInput = {};
      if (search) {
        where.restaurant = { name: { contains: search, mode: "insensitive" } };
      }

      const [events, totalCount] = await Promise.all([
        prisma.billingUsageEvent.findMany({
          where,
          orderBy: { occurredAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            restaurant: { select: { id: true, name: true, slug: true } },
            invoice: { select: { invoiceNumber: true, status: true } },
          },
        }),
        prisma.billingUsageEvent.count({ where }),
      ]);

      return NextResponse.json({
        tab,
        summary,
        usageEvents: events.map((e) => ({
          ...e,
          unitPrice: Number(e.unitPrice),
          amount: Number(e.amount),
        })),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        },
      });
    }

    // Default tab: subscriptions
    const where: Prisma.SubscriptionWhereInput = {};
    if (
      status &&
      ["TRIALING", "ACTIVE", "EXPIRED", "SUSPENDED", "CANCELLED"].includes(status)
    ) {
      where.status = status as SubscriptionStatus;
    }
    if (search) {
      where.restaurant = {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { slug: { contains: search, mode: "insensitive" } },
        ],
      };
    }

    const [subscriptions, totalCount] = await Promise.all([
      prisma.subscription.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          restaurant: { select: { id: true, name: true, slug: true, billingModel: true, status: true } },
          plan: { select: { id: true, name: true, code: true, monthlyPrice: true, yearlyPrice: true } },
        },
      }),
      prisma.subscription.count({ where }),
    ]);

    return NextResponse.json({
      tab: "subscriptions",
      summary,
      subscriptions: subscriptions.map((s) => ({
        ...s,
        plan: {
          ...s.plan,
          monthlyPrice: Number(s.plan.monthlyPrice),
          yearlyPrice: Number(s.plan.yearlyPrice),
        },
      })),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
