"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { ErrorState, SettingsSkeleton } from "@/components/ui/states";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  Receipt,
  ShieldCheck,
  Table2,
  TrendingUp,
  Zap,
} from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import {
  resolveSubscriptionState,
  type ResolvedSubscriptionState,
} from "@/lib/subscription-state";

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
  on?: (event: string, handler: () => void) => void;
};

function getRazorpay(): RazorpayConstructor | undefined {
  return (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
}

type BillingModel = "SUBSCRIPTION" | "PAY_PER_USE";
type InvoiceStatus =
  | "DRAFT"
  | "PENDING"
  | "PAID"
  | "OVERDUE"
  | "VOID"
  | "REFUNDED";

const INVOICE_BADGE_VARIANT: Record<
  InvoiceStatus,
  "success" | "warning" | "destructive" | "secondary" | "outline"
> = {
  PAID: "success",
  PENDING: "warning",
  OVERDUE: "destructive",
  DRAFT: "secondary",
  VOID: "outline",
  REFUNDED: "outline",
};

interface Invoice {
  id: string;
  invoiceNumber: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string | null;
  activeTableCount: number;
  completedOrderCount: number;
  tableAmount: number;
  orderAmount: number;
  subtotal: number;
  minimumApplied: boolean;
  taxAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  paidAt: string | null;
  createdAt: string;
}

interface BillingStatus {
  billingModel: BillingModel;
  access: {
    allowed: boolean;
    reason: string;
    message: string;
    graceEndsAt: string | null;
  };
  resolvedState?: ResolvedSubscriptionState;
  gatewayConfigured: boolean;
  usage?: {
    periodStart: string;
    periodEnd: string;
    configuredTablesCount: number;
    occupiedTablesCount: number;
    billableActiveTablesCount: number;
    completedOrdersCount: number;
  };
  pricing: {
    payPerUse: {
      tableRate: number;
      orderRate: number;
      minimumMonthly: number;
      taxPercent: number;
    };
    standard: {
      name: string;
      monthlyPrice: number;
      yearlyPrice: number;
      includedTables: number;
      includedCompletedOrders: number;
    };
  };
  rates: { tableRate: number; orderRate: number };
  subscription: {
    status: string;
    billingCycle: string;
    trialEndsAt: string | null;
    currentPeriodStart: string;
    currentPeriodEnd: string | null;
    paymentProvider: string | null;
    plan: {
      id: string;
      code: string;
      name: string;
      monthlyPrice: number;
      yearlyPrice: number;
      maxTables: number;
      maxMenuItems: number;
      includedCompletedOrders: number;
    } | null;
  } | null;
  currentBill: {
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
  } | null;
  invoices: Invoice[];
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (getRazorpay()) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(Boolean(getRazorpay()));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatPeriod(start: string, end: string) {
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export default function BillingPage() {
  const [data, setData] = React.useState<BillingStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [switching, setSwitching] = React.useState<BillingModel | null>(null);
  const [payingInvoiceId, setPayingInvoiceId] = React.useState<string | null>(null);

  const load = React.useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/status", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not load billing details.");
      }
      setData(json);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Could not load billing details."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "success") {
      toast.success("Payment received. Your billing has been updated.");
      window.history.replaceState({}, "", "/dashboard/billing");
      void load(true);
    }
  }, [load]);

  async function switchModel(model: BillingModel) {
    setSwitching(model);
    try {
      const res = await fetch("/api/billing/model", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingModel: model }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not switch billing model.");
      }
      toast.success(
        model === "PAY_PER_USE"
          ? "Switched to Pay Per Use billing."
          : "Switched to Standard subscription billing."
      );
      await load(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not switch billing model."
      );
    } finally {
      setSwitching(null);
    }
  }

  async function payInvoice(invoice: Invoice) {
    if (!data?.gatewayConfigured) {
      toast.error(
        "Online subscription payments are currently unavailable. Please contact support to settle this invoice."
      );
      return;
    }

    setPayingInvoiceId(invoice.id);
    try {
      const sdkLoaded = await loadRazorpayScript();
      const Razorpay = getRazorpay();
      if (!sdkLoaded || !Razorpay) {
        throw new Error("Could not load Razorpay Checkout. Check your connection.");
      }

      const res = await fetch("/api/billing/pay-per-use/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });
      const order = await res.json();
      if (!res.ok) {
        throw new Error(order.error || "Could not start payment.");
      }

      const rzp = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Tablory",
        image: "https://www.tablory.online/icons/icon-192.png",
        description: `Pay-per-use invoice ${invoice.invoiceNumber}`,
        order_id: order.orderId,
        prefill: {
          name: order.userName,
          email: order.userEmail,
        },
        theme: { color: "#E15A2B" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/billing/pay-per-use/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                invoiceId: invoice.id,
              }),
            });
            const verifyJson = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(verifyJson.error || "Payment verification failed.");
            }
            toast.success("Invoice paid successfully.");
            await load(true);
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Payment verification failed."
            );
          } finally {
            setPayingInvoiceId(null);
          }
        },
        modal: {
          ondismiss: () => setPayingInvoiceId(null),
        },
      });

      rzp.open();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start payment.");
      setPayingInvoiceId(null);
    }
  }

  if (loading) return <SettingsSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        message={error || "Could not load billing details."}
        onRetry={() => void load()}
      />
    );
  }

  const unpaidInvoices = data.invoices.filter(
    (invoice) => invoice.status === "PENDING" || invoice.status === "OVERDUE"
  );
  const hasOverdueInvoice = data.invoices.some((i) => i.status === "OVERDUE");

  const resolved =
    data.resolvedState ??
    resolveSubscriptionState({
      billingModel: data.billingModel,
      subscription: data.subscription,
      access: data.access,
      unpaidInvoicesCount: unpaidInvoices.length,
      hasOverdueInvoice,
    });

  const isPayPerUse = resolved.isPayPerUse;
  const usage = data.usage;
  const standardMonthly = data.pricing.standard.monthlyPrice;
  const standardYearly = data.pricing.standard.yearlyPrice;
  const standardIncludedTables = data.pricing.standard.includedTables;
  const standardIncludedOrders = data.pricing.standard.includedCompletedOrders;
  const annualSavings = Math.max(0, standardMonthly * 12 - standardYearly);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Billing & Subscription"
        description="Manage your Tablory plan, current period usage, and invoices."
        secondaryActions={
          <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
            <Link href="/dashboard/settings">Account Settings</Link>
          </Button>
        }
      />

      {/* Access / Overdue Warning Banner */}
      {!data.access.allowed && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">{data.access.message}</p>
            {data.access.graceEndsAt && (
              <p className="mt-1 text-xs text-amber-800">
                Grace period ended {formatDate(data.access.graceEndsAt)}.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 1. Current Subscription & Trial Status (Single consolidated status badge, compact 2x2 summary) */}
      <Card>
        <CardHeader className="pb-3 sm:pb-4">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div>
              <CardTitle className="text-base sm:text-lg text-[#18181B]">
                {resolved.headline}
              </CardTitle>
              <CardDescription className="mt-1 max-w-2xl text-xs sm:text-sm">
                {resolved.summary}
              </CardDescription>
            </div>
            <StatusBadge status={resolved.badgeStatus} label={resolved.badgeLabel} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid min-w-0 grid-cols-2 gap-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3.5 sm:gap-4 sm:p-4 lg:grid-cols-4">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">Entitlement</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#18181B]">
                {isPayPerUse ? "Pay Per Use" : data.pricing.standard.name}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">Billing model</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#18181B]">
                {isPayPerUse ? "Usage-based" : "Subscription"}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">Cycle</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#18181B]">
                {resolved.cycleDisplayName}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">
                {resolved.isTrial
                  ? "Trial ends"
                  : isPayPerUse
                    ? "Current period"
                    : "Period ends"}
              </p>
              <p className="mt-0.5 break-words text-sm font-semibold text-[#18181B]">
                {resolved.isTrial
                  ? formatDate(data.subscription?.trialEndsAt)
                  : isPayPerUse && usage
                    ? formatPeriod(usage.periodStart, usage.periodEnd)
                    : formatDate(data.subscription?.currentPeriodEnd)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Available Billing Plans */}
      <section aria-labelledby="plans-heading" className="space-y-3">
        <div>
          <h2 id="plans-heading" className="text-base font-bold text-[#18181B]">
            Available Billing Plans
          </h2>
          <p className="text-xs text-[#78716C]">
            Switch between predictable monthly billing and usage-based billing at any time.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Standard Subscription Plan */}
          <Card
            className={cn(
              "flex flex-col justify-between transition-colors",
              resolved.standardPlanBadge === "Current Plan"
                ? "border-[#E15A2B]/50 ring-1 ring-[#E15A2B]/20"
                : resolved.standardPlanBadge === "Trial Entitlement"
                  ? "border-amber-300/80"
                  : "border-[#E7E2DD]"
            )}
          >
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAF8F5] border border-[#E7E2DD] text-[#18181B]">
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <div>
                    <CardTitle className="text-base">
                      {data.pricing.standard.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Predictable flat pricing for growing restaurants.
                    </CardDescription>
                  </div>
                </div>
                {resolved.standardPlanBadge && (
                  <Badge
                    variant={
                      resolved.standardPlanBadge === "Current Plan"
                        ? "brand"
                        : "warning"
                    }
                  >
                    {resolved.standardPlanBadge}
                  </Badge>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-2xl font-bold tracking-tight text-[#18181B] tabular-nums">
                  ₹{standardMonthly}
                </span>
                <span className="text-xs font-medium text-[#78716C]">/ month</span>
                {standardYearly > 0 && (
                  <span className="text-xs text-[#57534E]">
                    · or ₹{standardYearly.toLocaleString("en-IN")}/year
                    {annualSavings > 0 ? ` (save ₹${annualSavings.toLocaleString("en-IN")})` : ""}
                  </span>
                )}
              </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-0">
              <ul className="space-y-2 text-sm text-[#57534E]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>{standardIncludedTables} active tables included</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>
                    {standardIncludedOrders} completed digital orders included
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>Unlimited digital menus, QR codes, and menu items</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>Live Orders, Kitchen Display, and analytics</span>
                </li>
              </ul>

              <div className="border-t border-[#E7E2DD] pt-4">
                {resolved.isPaidSubscription ? (
                  <p className="text-xs font-medium text-[#57534E]">
                    Your paid Standard subscription is active.
                  </p>
                ) : resolved.isTrial ? (
                  <p className="text-xs text-[#57534E]">
                    Included during your Free Trial ({resolved.trialDaysRemaining}{" "}
                    {resolved.trialDaysRemaining === 1 ? "day" : "days"} left). Paid
                    activation requires online billing checkout.
                  </p>
                ) : isPayPerUse &&
                  (data.subscription?.status === "ACTIVE" ||
                    data.subscription?.status === "TRIALING") ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void switchModel("SUBSCRIPTION")}
                    disabled={Boolean(switching)}
                    className="w-full sm:w-auto"
                  >
                    {switching === "SUBSCRIPTION" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    Switch to Standard
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!data.gatewayConfigured}
                    asChild={data.gatewayConfigured}
                    className="w-full sm:w-auto"
                  >
                    {data.gatewayConfigured ? (
                      <Link href="/contact">
                        Activate Standard
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    ) : (
                      <span>Online activation unavailable</span>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pay Per Use Plan */}
          <Card
            className={cn(
              "flex flex-col justify-between transition-colors",
              resolved.payPerUsePlanBadge === "Current Plan"
                ? "border-[#E15A2B]/50 ring-1 ring-[#E15A2B]/20"
                : "border-[#E7E2DD]"
            )}
          >
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FDF0E9] text-[#E15A2B]">
                    <Zap className="h-4 w-4" />
                  </span>
                  <div>
                    <CardTitle className="text-base">Pay Per Use</CardTitle>
                    <CardDescription className="text-xs">
                      Pay only for active tables and completed digital orders.
                    </CardDescription>
                  </div>
                </div>
                {resolved.payPerUsePlanBadge && (
                  <Badge variant="brand">{resolved.payPerUsePlanBadge}</Badge>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-2xl font-bold tracking-tight text-[#18181B] tabular-nums">
                  ₹{data.pricing.payPerUse.tableRate}
                </span>
                <span className="text-xs font-medium text-[#78716C]">
                  / active table / month
                </span>
                <span className="text-xs font-semibold text-[#18181B]">
                  + ₹{data.pricing.payPerUse.orderRate} / completed digital order
                </span>
              </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-0">
              <ul className="space-y-2 text-sm text-[#57534E]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>
                    ₹{data.pricing.payPerUse.minimumMonthly} minimum monthly bill after
                    trial
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>Unlimited configured tables (billed only when active)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>Free digital menus, QR codes, and menu items</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>Monthly itemized invoices with applicable GST</span>
                </li>
              </ul>

              <div className="border-t border-[#E7E2DD] pt-4">
                {isPayPerUse ? (
                  <p className="text-xs font-medium text-[#57534E]">
                    Your account is currently billed on Pay Per Use.
                  </p>
                ) : (
                  <Button
                    type="button"
                    variant="brand"
                    onClick={() => void switchModel("PAY_PER_USE")}
                    disabled={Boolean(switching)}
                    className="w-full sm:w-auto"
                  >
                    {switching === "PAY_PER_USE" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4" />
                    )}
                    Switch to Pay Per Use
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 3. Current Billing-Period Usage */}
      {usage && (
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Table2 className="h-4 w-4 text-[#E15A2B]" />
                  Current Billing-Period Usage
                </CardTitle>
                <CardDescription>
                  Usage recorded for {formatPeriod(usage.periodStart, usage.periodEnd)}.
                </CardDescription>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DD] bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#57534E]">
                <Calendar className="h-3.5 w-3.5 text-[#78716C]" />
                {formatPeriod(usage.periodStart, usage.periodEnd)}
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3 sm:p-3.5">
                <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">
                  Configured tables
                </p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums sm:text-xl">
                  {usage.configuredTablesCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78716C] hidden sm:block">
                  Total physical tables saved in Tables &amp; QR
                </p>
              </div>

              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3 sm:p-3.5">
                <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">
                  Occupied now
                </p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums sm:text-xl">
                  {usage.occupiedTablesCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78716C] hidden sm:block">
                  Open dining sessions in Live Service
                </p>
              </div>

              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3 sm:p-3.5">
                <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">
                  {isPayPerUse ? "Billable tables" : "Active tables"}
                </p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums sm:text-xl">
                  {usage.billableActiveTablesCount}
                  {!isPayPerUse && (
                    <span className="ml-1 text-xs font-medium text-[#78716C]">
                      / {standardIncludedTables}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78716C] hidden sm:block">
                  {isPayPerUse
                    ? "Tables with billable usage this period"
                    : "Distinct tables with orders or sessions this month"}
                </p>
              </div>

              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3 sm:p-3.5">
                <p className="text-[11px] font-medium text-[#78716C] sm:text-xs">
                  Completed orders
                </p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums sm:text-xl">
                  {usage.completedOrdersCount}
                  {!isPayPerUse && (
                    <span className="ml-1 text-xs font-medium text-[#78716C]">
                      / {standardIncludedOrders}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78716C] hidden sm:block">
                  Served or completed orders this billing month
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 4. Estimated Charges & Applicable Taxes */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-4 w-4 text-[#E15A2B]" />
            Estimated Charges &amp; Applicable Taxes
          </CardTitle>
          <CardDescription>
            {isPayPerUse
              ? "Live estimate for the current billing month. Final invoice is generated at month end."
              : resolved.isTrial
                ? "No charges during your Free Trial period."
                : "Predictable subscription rate for your current billing cycle."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isPayPerUse && data.currentBill ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3.5">
                <p className="text-xs text-[#78716C]">Active table charges</p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(data.currentBill.tableAmount)}
                </p>
                <p className="text-[11px] text-[#78716C]">
                  {data.currentBill.activeTableCount} × ₹{data.rates.tableRate}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3.5">
                <p className="text-xs text-[#78716C]">Completed order charges</p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(data.currentBill.orderAmount)}
                </p>
                <p className="text-[11px] text-[#78716C]">
                  {data.currentBill.completedOrderCount} × ₹{data.rates.orderRate}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3.5">
                <p className="text-xs text-[#78716C]">
                  Billable subtotal
                  {data.currentBill.minimumApplied ? " (₹99 min.)" : ""}
                </p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(data.currentBill.billableSubtotal)}
                </p>
                <p className="text-[11px] text-[#78716C]">
                  GST ({data.currentBill.taxPercent}%):{" "}
                  {formatCurrency(data.currentBill.taxAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E15A2B]/30 bg-[#FDF0E9]/60 p-3.5">
                <p className="text-xs font-semibold text-[#C94A1E]">
                  Estimated total (incl. GST)
                </p>
                <p className="mt-1 text-lg font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(data.currentBill.totalAmount)}
                </p>
                <p className="text-[11px] text-[#57534E]">
                  Updates automatically with usage
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#18181B]">
                  {resolved.isTrial
                    ? "₹0 due during Free Trial"
                    : `${data.pricing.standard.name} (${
                        data.subscription?.billingCycle === "YEARLY"
                          ? `₹${standardYearly.toLocaleString("en-IN")}/year`
                          : `₹${standardMonthly}/month`
                      })`}
                </p>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  {resolved.isTrial
                    ? `After ${formatDate(data.subscription?.trialEndsAt)}, continue on Standard (₹${standardMonthly}/month) or Pay Per Use (₹${data.pricing.payPerUse.minimumMonthly} monthly minimum before tax).`
                    : "Applicable taxes are shown on your official payment receipt."}
                </p>
              </div>
              <span className="text-base font-bold text-[#18181B] tabular-nums">
                {resolved.isTrial
                  ? "₹0"
                  : data.subscription?.billingCycle === "YEARLY"
                    ? formatCurrency(standardYearly)
                    : formatCurrency(standardMonthly)}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 5. Payment Management */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-4 w-4 text-[#E15A2B]" />
            Payment Management
          </CardTitle>
          <CardDescription>
            Subscription and platform invoice billing for your Tablory account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!data.gatewayConfigured ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Online subscription checkout is temporarily unavailable
                </p>
                <p className="text-xs text-amber-900">
                  Razorpay billing gateway is not configured in this environment. Online
                  invoice payment buttons are disabled until checkout is enabled. Contact{" "}
                  <a
                    href="mailto:tanujp09@gmail.com"
                    className="font-semibold underline underline-offset-2"
                  >
                    tanujp09@gmail.com
                  </a>{" "}
                  for billing assistance.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 text-sm">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
              <div>
                <p className="font-semibold text-[#18181B]">
                  Razorpay online billing enabled
                </p>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  Invoices and plan renewals are verified securely via Razorpay before any
                  paid status is activated.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-[#E7E2DD] bg-white px-4 py-3 text-xs text-[#57534E]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#78716C]" />
            <p>
              <strong className="text-[#18181B]">Separate from guest UPI payouts:</strong>{" "}
              Payments here are strictly for your Tablory software subscription. Your
              restaurant&apos;s customer food payments go directly to your merchant UPI ID
              configured in{" "}
              <Link
                href="/dashboard/profile"
                className="font-semibold text-[#C94A1E] underline-offset-2 hover:underline"
              >
                Restaurant Profile
              </Link>
              .
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 6. Invoice History */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4 text-[#E15A2B]" />
                Invoice History
              </CardTitle>
              <CardDescription>
                {unpaidInvoices.length > 0
                  ? `${unpaidInvoices.length} ${
                      unpaidInvoices.length === 1 ? "invoice" : "invoices"
                    } awaiting payment`
                  : "All recorded platform invoices are up to date."}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="tabular-nums">
              {data.invoices.length}{" "}
              {data.invoices.length === 1 ? "invoice" : "invoices"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {data.invoices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E7E2DD] bg-[#FAF8F5]/60 p-8 text-center text-sm text-[#78716C]">
              No invoices have been generated yet. Monthly Pay Per Use invoices appear here
              at the end of each billing cycle.
            </div>
          ) : (
            <div className="divide-y divide-[#E7E2DD] rounded-xl border border-[#E7E2DD]">
              {data.invoices.map((invoice) => {
                const canPay =
                  invoice.status === "PENDING" || invoice.status === "OVERDUE";
                return (
                  <div
                    key={invoice.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#18181B]">
                          {invoice.invoiceNumber}
                        </p>
                        <Badge variant={INVOICE_BADGE_VARIANT[invoice.status]}>
                          {invoice.status}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-[#57534E]">
                        {formatPeriod(invoice.periodStart, invoice.periodEnd)} ·{" "}
                        {invoice.activeTableCount} active tables ·{" "}
                        {invoice.completedOrderCount} completed orders
                      </p>
                      {invoice.paidAt && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#059669]">
                          Paid on {formatDate(invoice.paidAt)}
                        </p>
                      )}
                      {canPay && invoice.dueDate && (
                        <p className="mt-0.5 text-[11px] text-[#78716C]">
                          Due {formatDate(invoice.dueDate)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-bold text-[#18181B] tabular-nums">
                          {formatCurrency(invoice.totalAmount)}
                        </p>
                        <p className="text-[11px] text-[#78716C]">
                          incl. {formatCurrency(invoice.taxAmount)} GST
                        </p>
                      </div>
                      {canPay && (
                        <Button
                          size="sm"
                          variant="brand"
                          onClick={() => void payInvoice(invoice)}
                          disabled={
                            !data.gatewayConfigured || payingInvoiceId === invoice.id
                          }
                          title={
                            !data.gatewayConfigured
                              ? "Online payment gateway is currently unavailable"
                              : "Pay invoice with Razorpay"
                          }
                        >
                          {payingInvoiceId === invoice.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CreditCard className="h-3.5 w-3.5" />
                          )}
                          {data.gatewayConfigured ? "Pay now" : "Unavailable"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
