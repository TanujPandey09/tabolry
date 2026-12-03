"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Loader2,
  Receipt,
  TrendingUp,
  Zap,
} from "@/components/ui/icons";
import { formatCurrency } from "@/lib/utils";

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
  on?: (event: string, handler: () => void) => void;
};

function getRazorpay(): RazorpayConstructor | undefined {
  return (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
}

const STATUS_VARIANT: Record<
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

type BillingModel = "SUBSCRIPTION" | "PAY_PER_USE";
type InvoiceStatus =
  | "DRAFT"
  | "PENDING"
  | "PAID"
  | "OVERDUE"
  | "VOID"
  | "REFUNDED";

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
  gatewayConfigured: boolean;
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
  const [payingInvoiceId, setPayingInvoiceId] = React.useState<string | null>(
    null
  );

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
          ? "Switched to pay-per-use billing."
          : "Switched to subscription billing."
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
      toast.error("Razorpay is not configured yet. Add payment credentials first.");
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

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#E15A2B]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <p className="text-sm font-bold text-red-800">
          {error || "Could not load billing details."}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => void load()}
        >
          Try again
        </Button>
      </div>
    );
  }

  const isPayPerUse = data.billingModel === "PAY_PER_USE";
  const subscriptionLive =
    data.subscription?.status === "ACTIVE" ||
    data.subscription?.status === "TRIALING";
  const unpaidInvoices = data.invoices.filter(
    (invoice) => invoice.status === "PENDING" || invoice.status === "OVERDUE"
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Billing
          </h1>
          <p className="text-sm text-stone-500">
            Choose predictable subscription billing or pay only for the tables
            and completed orders you actually use.
          </p>
        </div>
        <Badge variant={data.access.allowed ? "success" : "destructive"}>
          {data.access.allowed ? (
            <CheckCircle2 className="mr-1 h-3 w-3" />
          ) : (
            <AlertTriangle className="mr-1 h-3 w-3" />
          )}
          {data.access.allowed ? "Account active" : "Action required"}
        </Badge>
      </div>

      {!data.access.allowed && (
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="text-sm text-amber-900">
            <p className="font-bold">{data.access.message}</p>
            {data.access.graceEndsAt && (
              <p className="mt-1 text-xs">
                Grace period ends{" "}
                {new Date(data.access.graceEndsAt).toLocaleDateString("en-IN")}.
              </p>
            )}
          </div>
        </div>
      )}

      {!data.gatewayConfigured && (
        <div className="flex gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600">
          <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-stone-500" />
          <p>
            Online payments are not configured yet. Add Razorpay credentials to
            pay invoices and activate subscriptions.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className={`relative rounded-2xl border p-5 ${
            isPayPerUse
              ? "border-[#E15A2B]/40 bg-[#E15A2B]/[0.04] shadow-sm"
              : "border-stone-200 bg-white"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E15A2B]/10 text-[#E15A2B]">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Pay Per Use
                  </h2>
                  <p className="text-xs text-stone-500">
                    Best when your order volume changes month to month.
                  </p>
                </div>
              </div>
            </div>
            {isPayPerUse && <Badge variant="brand">Current</Badge>}
          </div>

          <div className="mt-4 flex items-end gap-1">
            <span className="text-2xl font-black tracking-tight text-stone-900">
              ₹{data.pricing.payPerUse.tableRate}
            </span>
            <span className="pb-1 text-xs font-medium text-stone-500">
              / active table / month
            </span>
          </div>
          <div className="mt-1 text-sm font-semibold text-stone-700">
            + ₹{data.pricing.payPerUse.orderRate} per completed digital order
          </div>
          <ul className="mt-4 space-y-2 text-sm text-stone-600">
            <li>Free digital menus, QR codes, and menu items</li>
            <li>
              ₹{data.pricing.payPerUse.minimumMonthly} minimum monthly bill after
              trial
            </li>
            <li>Taxes calculated separately</li>
            <li>Monthly invoices with per-table usage details</li>
          </ul>

          <div className="mt-5">
            {isPayPerUse ? (
              <p className="text-xs font-semibold text-stone-500">
                Your account is billed per active table and completed order.
              </p>
            ) : (
              <Button
                className="w-full sm:w-auto"
                variant="outline"
                onClick={() => void switchModel("PAY_PER_USE")}
                disabled={Boolean(switching)}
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
        </div>

        <div
          className={`relative rounded-2xl border p-5 ${
            !isPayPerUse
              ? "border-[#E15A2B]/40 bg-[#E15A2B]/[0.04] shadow-sm"
              : "border-stone-200 bg-white"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900/5 text-stone-800">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    {data.pricing.standard.name} Subscription
                  </h2>
                  <p className="text-xs text-stone-500">
                    Predictable billing for growing restaurants.
                  </p>
                </div>
              </div>
            </div>
            {!isPayPerUse && <Badge variant="brand">Current</Badge>}
          </div>

          <div className="mt-4 flex items-end gap-1">
            <span className="text-2xl font-black tracking-tight text-stone-900">
              ₹{data.pricing.standard.monthlyPrice}
            </span>
            <span className="pb-1 text-xs font-medium text-stone-500">
              / month
            </span>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-stone-600">
            <li>
              {data.pricing.standard.includedTables} active tables included
            </li>
            <li>
              {data.pricing.standard.includedCompletedOrders} completed orders
              included
            </li>
            <li>Unlimited menus, QR codes, and menu items</li>
            <li>Advanced analytics and priority support</li>
          </ul>

          <div className="mt-5">
            {!isPayPerUse ? (
              <Link href="/dashboard/settings#billing">
                <Button variant="outline" className="w-full sm:w-auto">
                  Manage subscription
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : subscriptionLive ? (
              <Button
                className="w-full sm:w-auto"
                onClick={() => void switchModel("SUBSCRIPTION")}
                disabled={Boolean(switching)}
              >
                {switching === "SUBSCRIPTION" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Switch to Subscription
              </Button>
            ) : (
              <Link href="/dashboard/settings#billing">
                <Button className="w-full sm:w-auto">
                  Choose a plan
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {data.subscription && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-stone-500" />
              <h2 className="text-sm font-bold text-stone-900">
                Subscription details
              </h2>
            </div>
            <Badge
              variant={
                data.subscription.status === "ACTIVE"
                  ? "success"
                  : data.subscription.status === "TRIALING"
                    ? "warning"
                    : "secondary"
              }
            >
              {data.subscription.status}
            </Badge>
          </div>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-stone-500">Plan</p>
              <p className="font-semibold text-stone-900">
                {data.subscription.plan?.name || "No plan"}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">
                {data.subscription.status === "TRIALING"
                  ? "Trial ends"
                  : "Current period ends"}
              </p>
              <p className="font-semibold text-stone-900">
                {formatDate(
                  data.subscription.status === "TRIALING"
                    ? data.subscription.trialEndsAt
                    : data.subscription.currentPeriodEnd
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Billing cycle</p>
              <p className="font-semibold text-stone-900">
                {data.subscription.billingCycle}
              </p>
            </div>
          </div>
        </div>
      )}

      {isPayPerUse && data.currentBill && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-stone-900">
                This month&apos;s usage
              </h2>
              <p className="text-xs text-stone-500">
                Estimate updates as orders are completed. The final invoice is
                generated at month end.
              </p>
            </div>
            <Badge variant="secondary">
              {data.currentBill.activeTableCount} tables ·{" "}
              {data.currentBill.completedOrderCount} orders
            </Badge>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Table charges</p>
              <p className="mt-1 text-lg font-bold text-stone-900">
                {formatCurrency(data.currentBill.tableAmount)}
              </p>
              <p className="text-[11px] text-stone-500">
                {data.currentBill.activeTableCount} × ₹{data.rates.tableRate}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Order charges</p>
              <p className="mt-1 text-lg font-bold text-stone-900">
                {formatCurrency(data.currentBill.orderAmount)}
              </p>
              <p className="text-[11px] text-stone-500">
                {data.currentBill.completedOrderCount} × ₹
                {data.rates.orderRate}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <p className="text-xs text-stone-500">
                Subtotal
                {data.currentBill.minimumApplied ? " (minimum applied)" : ""}
              </p>
              <p className="mt-1 text-lg font-bold text-stone-900">
                {formatCurrency(data.currentBill.billableSubtotal)}
              </p>
              <p className="text-[11px] text-stone-500">
                GST {data.currentBill.taxPercent}% ·{" "}
                {formatCurrency(data.currentBill.taxAmount)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E15A2B]/20 bg-[#E15A2B]/[0.05] p-3">
              <p className="text-xs font-semibold text-[#C94A1E]">
                Estimated total
              </p>
              <p className="mt-1 text-lg font-black text-stone-900">
                {formatCurrency(data.currentBill.totalAmount)}
              </p>
              <p className="text-[11px] text-stone-500">
                Final amount may change with usage
              </p>
            </div>
          </div>
        </div>
      )}

      {isPayPerUse && (
        <div className="rounded-2xl border border-stone-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 p-5">
            <div>
              <h2 className="text-sm font-bold text-stone-900">
                Pay-per-use invoices
              </h2>
              <p className="text-xs text-stone-500">
                {unpaidInvoices.length > 0
                  ? `${unpaidInvoices.length} invoice${
                      unpaidInvoices.length === 1 ? "" : "s"
                    } awaiting payment`
                  : "All invoices are up to date"}
              </p>
            </div>
            <Badge variant="secondary">
              <Receipt className="mr-1 h-3 w-3" />
              {data.invoices.length} total
            </Badge>
          </div>

          {data.invoices.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-500">
              No pay-per-use invoices yet. Your first invoice will be generated
              at the end of the month.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {data.invoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-stone-900">
                        {invoice.invoiceNumber}
                      </p>
                      <Badge variant={STATUS_VARIANT[invoice.status]}>
                        {invoice.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {formatPeriod(invoice.periodStart, invoice.periodEnd)} ·{" "}
                      {invoice.activeTableCount} tables ·{" "}
                      {invoice.completedOrderCount} orders
                    </p>
                    {invoice.paidAt && (
                      <p className="text-[11px] text-emerald-700">
                        Paid {formatDate(invoice.paidAt)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-black text-stone-900">
                        {formatCurrency(invoice.totalAmount)}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        incl. {formatCurrency(invoice.taxAmount)} tax
                      </p>
                    </div>
                    {(invoice.status === "PENDING" ||
                      invoice.status === "OVERDUE") && (
                      <Button
                        size="sm"
                        onClick={() => void payInvoice(invoice)}
                        disabled={payingInvoiceId === invoice.id}
                      >
                        {payingInvoiceId === invoice.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5" />
                        )}
                        Pay now
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
