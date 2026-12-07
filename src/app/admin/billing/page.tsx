"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, Loader2, Search } from "@/components/ui/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableSkeleton, ErrorState } from "@/components/ui/states";
import { cn, formatCurrency } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

type BillingTab = "subscriptions" | "payments" | "usage" | "refunds";

interface RefundRow {
  id: string;
  externalPaymentId: string;
  externalRefundId: string | null;
  sourceType: string;
  amount: number;
  status: string;
  reason: string;
  errorMessage: string | null;
  initiatedBy: string;
  createdAt: string;
  restaurant: { id: string; name: string; slug: string };
}

interface BillingPayload {
  tab: BillingTab;
  summary: {
    totalSubscriptionCollectionsInr: number;
    subscriptionPaymentsCount: number;
    totalUsageCollectionsInr: number;
    paidUsageInvoicesCount: number;
    activePayingSubscriptions: number;
    overdueInvoicesCount: number;
  };
  subscriptions?: Array<{
    id: string;
    status: string;
    billingCycle: string;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    restaurant: { id: string; name: string; slug: string; billingModel: string; status: string };
    plan: { name: string; monthlyPrice: number; yearlyPrice: number };
  }>;
  payments?: Array<{
    id: string;
    amount: number;
    status: string;
    provider: string;
    billingCycle: string;
    externalPaymentId: string;
    createdAt: string;
    restaurant: { id: string; name: string; slug: string };
    plan: { name: string };
  }>;
  invoices?: Array<{
    id: string;
    invoiceNumber: string;
    status: string;
    totalAmount: number;
    activeTableCount: number;
    completedOrderCount: number;
    periodStart: string;
    restaurant: { id: string; name: string };
  }>;
  usageEvents?: Array<{
    id: string;
    eventType: string;
    referenceId: string;
    quantity: number;
    amount: number;
    occurredAt: string;
    restaurant: { id: string; name: string };
    invoice: { invoiceNumber: string; status: string } | null;
  }>;
  pagination: { page: number; totalCount: number; totalPages: number };
}

export default function AdminBillingPage() {
  const [tab, setTab] = React.useState<BillingTab>("subscriptions");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [status, setStatus] = React.useState("ALL");
  const [page, setPage] = React.useState(1);

  const [data, setData] = React.useState<BillingPayload | null>(null);
  const [refunds, setRefunds] = React.useState<RefundRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [refundTarget, setRefundTarget] = React.useState<{
    sourceType: "SUBSCRIPTION_PAYMENT" | "PAY_PER_USE_INVOICE";
    sourceId: string;
    restaurantName: string;
    maxAmount: number;
    reference: string;
  } | null>(null);
  const [refundAmount, setRefundAmount] = React.useState("");
  const [refundReason, setRefundReason] = React.useState("");
  const [refundSubmitting, setRefundSubmitting] = React.useState(false);

  React.useEffect(() => {
    setPage(1);
  }, [tab, debouncedSearch, status]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === "refunds") {
        const qs = new URLSearchParams({ page: String(page), limit: "25" });
        if (debouncedSearch) qs.set("search", debouncedSearch);
        const res = await fetch(`/api/admin/billing/refunds?${qs.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load refunds");
        setRefunds(json.refunds || []);
      } else {
        const qs = new URLSearchParams({ tab, page: String(page), limit: "25" });
        if (debouncedSearch) qs.set("search", debouncedSearch);
        if (status !== "ALL") qs.set("status", status);
        const res = await fetch(`/api/admin/billing?${qs.toString()}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load billing records");
        setData(json);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing");
    } finally {
      setLoading(false);
    }
  }, [tab, page, debouncedSearch, status]);

  function openRefundModal(target: NonNullable<typeof refundTarget>) {
    setRefundTarget(target);
    setRefundAmount(String(target.maxAmount));
    setRefundReason("");
  }

  async function handleSubmitRefund(e: React.FormEvent) {
    e.preventDefault();
    if (!refundTarget) return;
    setRefundSubmitting(true);
    try {
      const parsedAmount = Number(refundAmount);
      const res = await fetch("/api/admin/billing/refunds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: refundTarget.sourceType,
          sourceId: refundTarget.sourceId,
          amountInr: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined,
          reason: refundReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Refund failed");
      toast.success("Razorpay refund initiated and customer notified");
      setRefundTarget(null);
      setTab("refunds");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Refund failed");
    } finally {
      setRefundSubmitting(false);
    }
  }

  React.useEffect(() => {
    void load();
  }, [load]);

  const summary = data?.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Billing &amp; Revenue Operations
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Authoritative Tablory SaaS subscriptions, payment collections, and Pay-Per-Use ledger.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" asChild>
            <a href={`/api/admin/billing/export?type=${tab === "payments" ? "payments" : tab === "usage" ? "invoices" : "subscriptions"}`}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </a>
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      {summary && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                SaaS Sub Collections
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#18181B] tabular-nums">
                {formatCurrency(summary.totalSubscriptionCollectionsInr, "INR")}
              </p>
              <p className="text-xs text-[#78716C]">{summary.subscriptionPaymentsCount} paid txns</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Pay-Per-Use Collected
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#18181B] tabular-nums">
                {formatCurrency(summary.totalUsageCollectionsInr, "INR")}
              </p>
              <p className="text-xs text-[#78716C]">{summary.paidUsageInvoicesCount} paid statements</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Active Paying Subs
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#18181B] tabular-nums">
                {summary.activePayingSubscriptions}
              </p>
              <p className="text-xs text-[#78716C]">Excludes trial accounts</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Overdue Invoices
              </p>
              <p className="mt-1.5 text-xl font-bold text-[#18181B] tabular-nums">
                {summary.overdueInvoicesCount}
              </p>
              <p className="text-xs text-[#78716C]">Requires follow-up</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs + Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--border)] bg-white p-0.5 text-xs font-semibold">
          {(
            [
              { id: "subscriptions", label: "Subscriptions" },
              { id: "payments", label: "Payments & Invoices" },
              { id: "refunds", label: "Refunds" },
              { id: "usage", label: "Usage Events" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setStatus("ALL");
              }}
              className={cn(
                "min-h-[36px] sm:min-h-[30px] rounded-[4px] px-3 transition-colors cursor-pointer",
                tab === t.id ? "bg-[#18181B] text-white" : "text-[#57534E] hover:text-[#18181B]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant or reference..."
              className="pl-9"
            />
          </div>
          {tab === "subscriptions" && (
            <select
              aria-label="Filter subscription status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm text-[#18181B]"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="TRIALING">Trialing</option>
              <option value="EXPIRED">Expired</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : error || (tab !== "refunds" && !data) ? (
        <ErrorState message={error || "Failed to load"} onRetry={load} />
      ) : tab === "refunds" ? (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Restaurant</TableHead>
                  <TableHead>Refund / Payment ID</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-[#78716C]">
                      No refunds issued yet. Issue a refund from the Payments &amp; Invoices tab.
                    </TableCell>
                  </TableRow>
                ) : (
                  refunds.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Link
                          href={`/admin/restaurants/${r.restaurant.id}`}
                          className="font-semibold text-[#18181B] hover:text-[#E15A2B]"
                        >
                          {r.restaurant.name}
                        </Link>
                        <p className="text-[11px] text-[#78716C]">By {r.initiatedBy}</p>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[#57534E]">
                        <p>{r.externalRefundId || "Pending ID"}</p>
                        <p className="text-[11px] text-[#78716C]">{r.externalPaymentId}</p>
                      </TableCell>
                      <TableCell className="text-xs text-[#57534E] max-w-[260px]">
                        <p className="truncate">{r.reason}</p>
                        {r.errorMessage && (
                          <p className="text-[11px] text-red-600 truncate">{r.errorMessage}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            r.status === "COMPLETED"
                              ? "success"
                              : r.status === "FAILED"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatCurrency(r.amount, "INR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : tab === "subscriptions" && data ? (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Restaurant</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Plan &amp; Cycle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Trial / Period End</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data.subscriptions || []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-[#78716C]">
                      No subscription records found.
                    </TableCell>
                  </TableRow>
                ) : (
                  (data.subscriptions || []).map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <Link
                          href={`/admin/restaurants/${s.restaurant.id}`}
                          className="font-semibold text-[#18181B] hover:text-[#E15A2B]"
                        >
                          {s.restaurant.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs">{s.restaurant.billingModel}</TableCell>
                      <TableCell className="text-xs">
                        {s.plan.name} · {s.billingCycle}
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.status === "ACTIVE" ? "success" : s.status === "TRIALING" ? "warning" : "secondary"}>
                          {s.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-[#57534E]">
                        {s.currentPeriodEnd
                          ? new Date(s.currentPeriodEnd).toLocaleDateString("en-IN")
                          : s.trialEndsAt
                            ? new Date(s.trialEndsAt).toLocaleDateString("en-IN")
                            : "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : tab === "payments" && data ? (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>SaaS Subscription Payments</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAF8F5]">
                    <TableHead>Restaurant</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data.payments || []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-sm text-[#78716C]">
                        No SaaS subscription payments recorded yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (data.payments || []).map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <Link
                            href={`/admin/restaurants/${p.restaurant.id}`}
                            className="font-semibold text-[#18181B] hover:text-[#E15A2B]"
                          >
                            {p.restaurant.name}
                          </Link>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-[#57534E]">
                          {p.externalPaymentId}
                        </TableCell>
                        <TableCell className="text-xs">
                          {p.plan.name} ({p.billingCycle})
                        </TableCell>
                        <TableCell>
                          <Badge variant={p.status === "PAID" ? "success" : "destructive"}>
                            {p.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCurrency(p.amount, "INR")}
                        </TableCell>
                        <TableCell className="text-right">
                          {p.status === "PAID" && p.externalPaymentId && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                openRefundModal({
                                  sourceType: "SUBSCRIPTION_PAYMENT",
                                  sourceId: p.id,
                                  restaurantName: p.restaurant.name,
                                  maxAmount: Number(p.amount),
                                  reference: p.externalPaymentId,
                                })
                              }
                            >
                              Refund
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Pay-Per-Use Statements (Latest 25)</CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAF8F5]">
                    <TableHead>Statement #</TableHead>
                    <TableHead>Restaurant</TableHead>
                    <TableHead>Tables / Orders</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data.invoices || []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-sm text-[#78716C]">
                        No Pay-Per-Use statements generated yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (data.invoices || []).map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs">{inv.invoiceNumber}</TableCell>
                        <TableCell>
                          <Link
                            href={`/admin/restaurants/${inv.restaurant.id}`}
                            className="font-semibold text-[#18181B] hover:text-[#E15A2B]"
                          >
                            {inv.restaurant.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs tabular-nums">
                          {inv.activeTableCount} tables · {inv.completedOrderCount} orders
                        </TableCell>
                        <TableCell>
                          <Badge variant={inv.status === "PAID" ? "success" : inv.status === "OVERDUE" ? "destructive" : "secondary"}>
                            {inv.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCurrency(inv.totalAmount, "INR")}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Restaurant</TableHead>
                  <TableHead>Event Type</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Occurred</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.usageEvents || []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-sm text-[#78716C]">
                      No metered usage events recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  (data?.usageEvents || []).map((ev) => (
                    <TableRow key={ev.id}>
                      <TableCell className="font-semibold text-[#18181B]">{ev.restaurant.name}</TableCell>
                      <TableCell className="text-xs">{ev.eventType}</TableCell>
                      <TableCell className="font-mono text-xs text-[#57534E]">{ev.referenceId}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {formatCurrency(ev.amount, "INR")}
                      </TableCell>
                      <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                        {new Date(ev.occurredAt).toLocaleDateString("en-IN")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={Boolean(refundTarget)} onOpenChange={(o) => !o && setRefundTarget(null)}>
        <DialogContent className="sm:max-w-md">
          {refundTarget && (
            <>
              <DialogHeader>
                <DialogTitle>Issue Razorpay Refund</DialogTitle>
                <DialogDescription>
                  {refundTarget.restaurantName} · Payment {refundTarget.reference}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitRefund} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="refund-amount">
                    Refund Amount (INR — max ₹{refundTarget.maxAmount})
                  </Label>
                  <Input
                    id="refund-amount"
                    type="number"
                    step="0.01"
                    min="1"
                    max={refundTarget.maxAmount}
                    required
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="refund-reason">Audit Reason (required)</Label>
                  <Textarea
                    id="refund-reason"
                    rows={3}
                    required
                    minLength={5}
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="e.g. Duplicate payment charged by customer"
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="brand" disabled={refundSubmitting}>
                    {refundSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                    Confirm Refund
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
