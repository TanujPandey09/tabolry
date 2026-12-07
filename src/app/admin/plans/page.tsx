"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Loader2, Pencil } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { PlansGridSkeleton, ErrorState } from "@/components/ui/states";
import { formatCurrency } from "@/lib/utils";

interface CanonicalPricing {
  currency: string;
  trialDays: number;
  graceDays: number;
  gstDeferred: boolean;
  taxPercent: number;
  standard: {
    code: string;
    name: string;
    monthlyPrice: number;
    yearlyPrice: number;
    includedTables: number;
    includedCompletedOrders: number;
  };
  payPerUse: {
    tableRate: number;
    orderRate: number;
    minimumMonthly: number;
    taxPercent: number;
    activeRestaurantsCount: number;
  };
}

interface PlanItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  trialDays: number;
  maxRestaurants: number;
  maxTables: number;
  includedCompletedOrders: number;
  maxMenuItems: number;
  features: string[];
  isActive: boolean;
  isLegacy: boolean;
  activePayingCount: number;
  _count: { subscriptions: number };
}

export default function AdminPlansPage() {
  const [canonical, setCanonical] = React.useState<CanonicalPricing | null>(null);
  const [plans, setPlans] = React.useState<PlanItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [editing, setEditing] = React.useState<PlanItem | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [archivingId, setArchivingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    name: "",
    description: "",
    monthlyPrice: "499",
    yearlyPrice: "4990",
    trialDays: "14",
    maxTables: "10",
    featuresText: "",
    isActive: true,
    reason: "",
  });

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/plans", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load pricing configuration");
      setCanonical(json.canonicalPricing || null);
      setPlans(
        (json.plans || []).map((p: PlanItem) => ({
          ...p,
          features: Array.isArray(p.features) ? p.features : [],
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load plans");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  function openEdit(p: PlanItem) {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || "",
      monthlyPrice: String(p.monthlyPrice),
      yearlyPrice: String(p.yearlyPrice),
      trialDays: String(p.trialDays),
      maxTables: String(p.maxTables),
      featuresText: p.features.join("\n"),
      isActive: p.isActive,
      reason: "",
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const features = form.featuresText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch(`/api/admin/plans/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim() || null,
          monthlyPrice: Number(form.monthlyPrice),
          yearlyPrice: Number(form.yearlyPrice),
          trialDays: Number(form.trialDays),
          maxTables: Number(form.maxTables),
          features,
          isActive: form.isActive,
          reason: form.reason.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update plan");
      toast.success("Plan configuration updated");
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveLegacy(plan: PlanItem) {
    setArchivingId(plan.id);
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isActive: false,
          reason: `Archived legacy plan ${plan.code} from new subscription selection`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to archive legacy plan");
      toast.success(`${plan.name} archived from new signups (historical records preserved)`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to archive");
    } finally {
      setArchivingId(null);
    }
  }

  if (loading) return <PlansGridSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const activeCanonicalPlan = plans.find((p) => !p.isLegacy) ?? null;
  const legacyPlans = plans.filter((p) => p.isLegacy);
  const activeLegacyCount = legacyPlans.filter((p) => p.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Plans &amp; Pricing
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Single authoritative commercial pricing source (`BILLING_CONFIG`). Free trial is a
            14-day subscription lifecycle state, not a separate plan.
          </p>
        </div>
        {canonical && (
          <Badge variant="outline" className="w-fit gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            {canonical.gstDeferred ? "GST Deferred (0%)" : `GST ${canonical.taxPercent}%`}
          </Badge>
        )}
      </div>

      {/* Warning banner if any legacy plan is still marked active in DB */}
      {activeLegacyCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>{activeLegacyCount} legacy plan(s)</strong> (e.g. Free Trial / Growth) are
              still marked active in PostgreSQL. Archive them below to remove them from new
              subscription selection without affecting historical records.
            </span>
          </div>
        </div>
      )}

      {/* Canonical Commercial Models (Side-by-Side) */}
      {canonical && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* 1. Standard Subscription */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{canonical.standard.name} Subscription</CardTitle>
                <Badge variant="success">Canonical Active</Badge>
              </div>
              <CardDescription>
                Predictable subscription synced across landing page, checkout, and Razorpay verify.
              </CardDescription>
              <div className="pt-2 flex flex-wrap items-baseline gap-4">
                <p className="text-2xl font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(canonical.standard.monthlyPrice, canonical.currency)}
                  <span className="text-xs font-medium text-[#78716C]"> /month</span>
                </p>
                <p className="text-sm font-semibold text-[#57534E] tabular-nums">
                  {formatCurrency(canonical.standard.yearlyPrice, canonical.currency)} /year
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3 text-xs">
                <div>
                  <span className="text-[#78716C]">Included Active Tables</span>
                  <p className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
                    {canonical.standard.includedTables} tables
                  </p>
                </div>
                <div>
                  <span className="text-[#78716C]">Included Completed Orders</span>
                  <p className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
                    {canonical.standard.includedCompletedOrders} / month
                  </p>
                </div>
                <div>
                  <span className="text-[#78716C]">Trial Lifecycle</span>
                  <p className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
                    {canonical.trialDays} days (+{canonical.graceDays}d grace)
                  </p>
                </div>
                <div>
                  <span className="text-[#78716C]">Paying Subscriptions</span>
                  <p className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
                    {activeCanonicalPlan?.activePayingCount ?? 0} active ({activeCanonicalPlan?._count.subscriptions ?? 0} total)
                  </p>
                </div>
              </div>

              {activeCanonicalPlan && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => openEdit(activeCanonicalPlan)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Standard Plan Record
                </Button>
              )}
            </CardContent>
          </Card>

          {/* 2. Pay Per Use Model */}
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Pay Per Use</CardTitle>
                <Badge variant="success">Canonical Active</Badge>
              </div>
              <CardDescription>
                Metered monthly usage billing with server-side idempotent usage events.
              </CardDescription>
              <div className="pt-2 flex flex-wrap items-baseline gap-3">
                <p className="text-2xl font-bold text-[#18181B] tabular-nums">
                  {formatCurrency(canonical.payPerUse.tableRate, canonical.currency)}
                  <span className="text-xs font-medium text-[#78716C]"> /active table/mo</span>
                </p>
                <p className="text-sm font-semibold text-[#57534E] tabular-nums">
                  + {formatCurrency(canonical.payPerUse.orderRate, canonical.currency)} /completed order
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3 text-xs">
                <div>
                  <span className="text-[#78716C]">Monthly Minimum</span>
                  <p className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
                    {formatCurrency(canonical.payPerUse.minimumMonthly, canonical.currency)}
                  </p>
                </div>
                <div>
                  <span className="text-[#78716C]">Menus, Items &amp; QRs</span>
                  <p className="mt-0.5 font-semibold text-[#18181B]">Unlimited &amp; Free</p>
                </div>
                <div>
                  <span className="text-[#78716C]">Tax / GST</span>
                  <p className="mt-0.5 font-semibold text-[#18181B]">
                    {canonical.gstDeferred ? "Deferred (0%)" : `${canonical.taxPercent}%`}
                  </p>
                </div>
                <div>
                  <span className="text-[#78716C]">Restaurants on Pay Per Use</span>
                  <p className="mt-0.5 font-semibold text-[#18181B] tabular-nums">
                    {canonical.payPerUse.activeRestaurantsCount}
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#78716C]">
                Configured via environment-backed `BILLING_CONFIG` constants to prevent accidental
                mid-cycle pricing drift.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Legacy / Historical Plans Table */}
      {legacyPlans.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Legacy &amp; Historical Plans</CardTitle>
            <CardDescription>
              Obsolete plans retained strictly so historical subscriptions and payment records remain
              intact. Archive them to exclude from new signups.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Legacy Plan</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead className="text-right">Historical Price</TableHead>
                  <TableHead className="text-right">Linked Subscriptions</TableHead>
                  <TableHead>Selection Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {legacyPlans.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-semibold text-[#18181B]">{p.name}</TableCell>
                    <TableCell className="font-mono text-xs text-[#78716C]">{p.code}</TableCell>
                    <TableCell className="text-right text-xs tabular-nums">
                      {formatCurrency(p.monthlyPrice, p.currency)}/mo ·{" "}
                      {formatCurrency(p.yearlyPrice, p.currency)}/yr
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold tabular-nums">
                      {p._count.subscriptions} ({p.activePayingCount} paying)
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.isActive ? "warning" : "secondary"}>
                        {p.isActive ? "Visible (Archive Recommended)" : "Archived (Historical Only)"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {p.isActive ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={archivingId === p.id}
                          onClick={() => handleArchiveLegacy(p)}
                        >
                          {archivingId === p.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Archive Legacy Plan
                        </Button>
                      ) : (
                        <span className="text-xs text-[#78716C]">Preserved</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Configure Plan Modal with Impact Preview */}
      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg">
          {editing && (
            <>
              <DialogHeader>
                <DialogTitle>Configure {editing.name}</DialogTitle>
                <DialogDescription>
                  Code: {editing.code} · Historical invoices are never retroactively modified.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSave} className="space-y-4">
                {/* Impact Preview */}
                <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3 text-xs text-[#57534E]">
                  <p className="font-semibold text-[#18181B]">Impact Preview</p>
                  <p className="mt-1">
                    Linked subscriptions: <strong>{editing._count.subscriptions}</strong> (
                    <strong>{editing.activePayingCount}</strong> active paying). Changes apply to
                    new checkouts and future renewals only; past receipts and invoices remain
                    immutable.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Plan Name</Label>
                    <Input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Included Active Tables</Label>
                    <Input
                      type="number"
                      min="1"
                      value={form.maxTables}
                      onChange={(e) => setForm({ ...form, maxTables: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Monthly (INR)</Label>
                    <Input
                      type="number"
                      min="0"
                      required
                      value={form.monthlyPrice}
                      onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Yearly (INR)</Label>
                    <Input
                      type="number"
                      min="0"
                      required
                      value={form.yearlyPrice}
                      onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Trial Days</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.trialDays}
                      onChange={(e) => setForm({ ...form, trialDays: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Change Reason (logged to server audit)</Label>
                  <Input
                    placeholder="e.g. Synced database row with approved ₹499/₹4,990 pricing"
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-2">
                  <span className="text-xs font-medium text-[#18181B]">
                    Available for new subscriptions
                  </span>
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="brand" disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Plan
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
