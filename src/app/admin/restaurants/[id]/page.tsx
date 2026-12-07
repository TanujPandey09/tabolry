"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  Mail,
  Palette,
  Save,
  ShieldCheck,
  Users,
} from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState, AdminOverviewSkeleton } from "@/components/ui/states";
import { cn, formatCurrency } from "@/lib/utils";

interface RestaurantDetailPayload {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    city: string | null;
    state: string | null;
    phone: string | null;
    upiId: string | null;
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
    isPublished: boolean;
    menuMode: string;
    template: string;
    primaryColor: string;
    billingModel: string;
    publishedLanguages: string[];
    createdAt: string;
    updatedAt: string;
    memberships: Array<{
      id: string;
      role: string;
      user: { id: string; name: string; email: string; isActive: boolean; createdAt: string };
    }>;
    subscription: {
      id: string;
      status: string;
      billingCycle: string;
      trialEndsAt: string | null;
      currentPeriodEnd: string | null;
      notes: string | null;
      plan: { id: string; name: string; code: string };
    } | null;
    subscriptionPayments: Array<{
      id: string;
      amount: number;
      status: string;
      provider: string;
      billingCycle: string;
      externalPaymentId: string;
      createdAt: string;
      plan: { name: string };
    }>;
    payPerUseInvoices: Array<{
      id: string;
      invoiceNumber: string;
      status: string;
      totalAmount: number;
      activeTableCount: number;
      completedOrderCount: number;
      periodStart: string;
      periodEnd: string;
    }>;
    _count: {
      categories: number;
      menuItems: number;
      tables: number;
      scanEvents: number;
      orders: number;
    };
  };
  operational: {
    activeSessionsCount: number;
    completedOrdersCount: number;
    recentOrders: Array<{
      id: string;
      orderNumber: string;
      orderType: string;
      status: string;
      paymentStatus: string;
      totalAmount: number;
      createdAt: string;
    }>;
  };
}

type DetailTab = "overview" | "team" | "billing" | "activity" | "branding";

export default function AdminRestaurantDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [data, setData] = React.useState<RestaurantDetailPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<DetailTab>("overview");

  // Support notes
  const [notesDraft, setNotesDraft] = React.useState("");
  const [savingNotes, setSavingNotes] = React.useState(false);

  // Trial Extension Modal
  const [trialModalOpen, setTrialModalOpen] = React.useState(false);
  const [extendDays, setExtendDays] = React.useState("7");
  const [trialReason, setTrialReason] = React.useState("");
  const [submittingTrial, setSubmittingTrial] = React.useState(false);

  // Suspend / Reactivate Modal
  const [statusModalOpen, setStatusModalOpen] = React.useState(false);
  const [statusReason, setStatusReason] = React.useState("");
  const [ackSessions, setAckSessions] = React.useState(false);
  const [submittingStatus, setSubmittingStatus] = React.useState(false);

  // Email resend
  const [sendingEmail, setSendingEmail] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/restaurants/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load restaurant");
      setData(json);
      setNotesDraft(json.restaurant?.subscription?.notes || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load restaurant");
    } finally {
      setLoading(false);
    }
  }, [id]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleSaveNotes() {
    if (!id) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notesDraft }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save notes");
      toast.success("Internal support notes saved");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save notes");
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleExtendTrial(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    setSubmittingTrial(true);
    try {
      const res = await fetch(`/api/admin/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          extendTrialDays: Number(extendDays),
          reason: trialReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to extend trial");
      toast.success(`Trial extended by ${extendDays} days`);
      setTrialModalOpen(false);
      setTrialReason("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to extend trial");
    } finally {
      setSubmittingTrial(false);
    }
  }

  async function handleStatusChange(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !data) return;
    const nextStatus = data.restaurant.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    setSubmittingStatus(true);
    try {
      const res = await fetch(`/api/admin/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          reason: statusReason.trim() || "Reactivated by Super Admin",
          acknowledgeActiveSessions: ackSessions,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update restaurant status");
      toast.success(
        nextStatus === "SUSPENDED"
          ? "Restaurant suspended (data preserved)"
          : "Restaurant reactivated"
      );
      setStatusModalOpen(false);
      setStatusReason("");
      setAckSessions(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setSubmittingStatus(false);
    }
  }

  async function handleEmailAction(action: "RESEND_VERIFICATION" | "RESEND_WELCOME") {
    if (!id) return;
    setSendingEmail(action);
    try {
      const res = await fetch(`/api/admin/restaurants/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailAction: action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to queue email");
      toast.success(json.message || "Email queued");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to queue email");
    } finally {
      setSendingEmail(null);
    }
  }

  if (loading) return <AdminOverviewSkeleton />;
  if (error || !data) return <ErrorState message={error || "Not found"} onRetry={load} />;

  const { restaurant: r, operational } = data;
  const isSuspended = r.status === "SUSPENDED";
  const hasUsableMenu = r.isPublished && r._count.menuItems > 0;

  return (
    <div className="space-y-5">
      {/* Back + Title Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link
            href="/admin/restaurants"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#18181B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Restaurants
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
              {r.name}
            </h1>
            <Badge
              variant={
                r.status === "ACTIVE"
                  ? "success"
                  : r.status === "SUSPENDED"
                    ? "destructive"
                    : "secondary"
              }
            >
              {r.status}
            </Badge>
            <Badge variant={hasUsableMenu ? "success" : "warning"}>
              {hasUsableMenu ? "Usable Published Menu" : r._count.menuItems === 0 ? "0 Dishes" : "Draft"}
            </Badge>
          </div>
          <p className="mt-0.5 font-mono text-xs text-[#78716C]">
            /menu/{r.slug} · {[r.city, r.state].filter(Boolean).join(", ") || "Location not set"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/menu/${r.slug}`} target="_blank">
              <ExternalLink className="h-3.5 w-3.5" />
              Public Menu
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setTrialModalOpen(true)}>
            <Clock className="h-3.5 w-3.5" />
            Extend Trial
          </Button>
          <Button
            variant={isSuspended ? "brand" : "destructive"}
            size="sm"
            onClick={() => setStatusModalOpen(true)}
          >
            <Ban className="h-3.5 w-3.5" />
            {isSuspended ? "Reactivate" : "Suspend"}
          </Button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] pb-px">
        {(
          [
            { id: "overview", label: "Overview & Notes", icon: Building2 },
            { id: "team", label: `Team (${r.memberships.length})`, icon: Users },
            { id: "billing", label: "Subscription & Billing", icon: CreditCard },
            { id: "activity", label: "Usage & Activity", icon: ShieldCheck },
            { id: "branding", label: "Branding & Menu", icon: Palette },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "inline-flex min-h-[44px] sm:min-h-[38px] shrink-0 items-center gap-1.5 border-b-2 px-3.5 text-xs font-semibold transition-colors cursor-pointer",
              activeTab === tab.id
                ? "border-[#E15A2B] text-[#18181B]"
                : "border-transparent text-[#78716C] hover:text-[#18181B]"
            )}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Overview & Support Notes */}
      {activeTab === "overview" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Onboarding &amp; Activation Checklist</CardTitle>
                <CardDescription>Authoritative readiness checks from database records.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {[
                  { label: "Menu items configured", ok: r._count.menuItems > 0, detail: `${r._count.menuItems} dishes across ${r._count.categories} categories` },
                  ...(r.menuMode === "ORDERING"
                    ? [
                        { label: "Active dining tables created", ok: r._count.tables > 0, detail: `${r._count.tables} active tables` },
                        { label: "Direct merchant UPI ID added", ok: Boolean(r.upiId), detail: r.upiId || "Not configured" },
                      ]
                    : [
                        { label: "View-only mode configured", ok: true, detail: "Ordering tables & UPI not required" },
                      ]),
                  { label: "Usable menu published", ok: hasUsableMenu, detail: hasUsableMenu ? "Live for guests" : "Requires ≥1 dish and published toggle" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border)] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {row.ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      )}
                      <span className="font-medium text-[#18181B]">{row.label}</span>
                    </div>
                    <span className="text-xs text-[#57534E] truncate">{row.detail}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Owner Outreach Actions</CardTitle>
                <CardDescription>Resend transactional onboarding or verification emails to the restaurant owner.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sendingEmail !== null}
                  onClick={() => handleEmailAction("RESEND_VERIFICATION")}
                >
                  {sendingEmail === "RESEND_VERIFICATION" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  Resend Verification Email
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sendingEmail !== null}
                  onClick={() => handleEmailAction("RESEND_WELCOME")}
                >
                  {sendingEmail === "RESEND_WELCOME" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  Resend Welcome Email
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Internal Support &amp; Audit Notes</CardTitle>
              <CardDescription>
                Private notes and logged administrative reasons (never visible to restaurant owners).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={8}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add internal support notes, onboarding context, or billing exceptions..."
              />
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={savingNotes}
                onClick={handleSaveNotes}
              >
                {savingNotes ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Notes
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab: Team & Owner */}
      {activeTab === "team" && (
        <Card>
          <CardHeader>
            <CardTitle>Owner &amp; Authorized Restaurant Users</CardTitle>
            <CardDescription>Users linked via RestaurantMembership records.</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--border)]">
            {r.memberships.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#78716C]">No users linked.</p>
            ) : (
              r.memberships.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#18181B]">{m.user.name}</p>
                    <p className="text-xs text-[#57534E]">{m.user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{m.role}</Badge>
                    <Badge variant={m.user.isActive ? "success" : "destructive"}>
                      {m.user.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Tab: Subscription & Billing */}
      {activeTab === "billing" && (
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Current Subscription</CardTitle>
              <CardDescription>Authoritative plan, billing model, and trial status.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
                <p className="text-xs text-[#78716C]">Plan</p>
                <p className="mt-1 font-semibold text-[#18181B]">{r.subscription?.plan.name || "None"}</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
                <p className="text-xs text-[#78716C]">Status / Cycle</p>
                <p className="mt-1 font-semibold text-[#18181B]">
                  {r.subscription?.status || "N/A"} · {r.subscription?.billingCycle || "—"}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
                <p className="text-xs text-[#78716C]">Billing Model</p>
                <p className="mt-1 font-semibold text-[#18181B]">{r.billingModel}</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
                <p className="text-xs text-[#78716C]">Trial / Period End</p>
                <p className="mt-1 font-semibold text-[#18181B]">
                  {r.subscription?.trialEndsAt
                    ? new Date(r.subscription.trialEndsAt).toLocaleDateString("en-IN")
                    : r.subscription?.currentPeriodEnd
                      ? new Date(r.subscription.currentPeriodEnd).toLocaleDateString("en-IN")
                      : "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subscription Payments ({r.subscriptionPayments.length})</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)] text-sm">
              {r.subscriptionPayments.length === 0 ? (
                <p className="py-4 text-xs text-[#78716C]">No subscription payments recorded.</p>
              ) : (
                r.subscriptionPayments.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-semibold text-[#18181B]">
                        {p.plan.name} ({p.billingCycle})
                      </p>
                      <p className="font-mono text-xs text-[#78716C]">{p.externalPaymentId}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">{formatCurrency(p.amount, "INR")}</p>
                      <Badge variant={p.status === "PAID" ? "success" : "destructive"}>{p.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab: Usage & Activity */}
      {activeTab === "activity" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Active Tables", value: r._count.tables },
              { label: "Open Dining Sessions", value: operational.activeSessionsCount },
              { label: "Completed Orders", value: operational.completedOrdersCount },
              { label: "QR Scans", value: r._count.scanEvents },
            ].map((m) => (
              <Card key={m.label}>
                <CardContent className="p-4">
                  <p className="text-xs text-[#78716C]">{m.label}</p>
                  <p className="mt-1 text-2xl font-bold text-[#18181B] tabular-nums">{m.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Guest Orders (Last 10)</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)] text-sm">
              {operational.recentOrders.length === 0 ? (
                <p className="py-4 text-xs text-[#78716C]">No guest orders recorded yet.</p>
              ) : (
                operational.recentOrders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-semibold text-[#18181B]">
                        #{o.orderNumber} · {o.orderType}
                      </p>
                      <p className="text-xs text-[#78716C]">
                        {new Date(o.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatCurrency(o.totalAmount, "INR")}</span>
                      <Badge variant="outline">{o.status}</Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab: Branding & Menu */}
      {activeTab === "branding" && (
        <Card>
          <CardHeader>
            <CardTitle>Menu &amp; Branding Configuration</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
            <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
              <p className="text-xs text-[#78716C]">Template</p>
              <p className="mt-1 font-semibold">{r.template}</p>
            </div>
            <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
              <p className="text-xs text-[#78716C]">Menu Mode</p>
              <p className="mt-1 font-semibold">{r.menuMode}</p>
            </div>
            <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
              <p className="text-xs text-[#78716C]">Primary Color</p>
              <p className="mt-1 flex items-center gap-2 font-mono font-semibold">
                <span className="h-3.5 w-3.5 rounded border" style={{ backgroundColor: r.primaryColor }} />
                {r.primaryColor}
              </p>
            </div>
            <div className="rounded-[var(--radius-control)] border border-[var(--border)] p-3">
              <p className="text-xs text-[#78716C]">Published Languages</p>
              <p className="mt-1 font-semibold">{r.publishedLanguages.join(", ")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Extend Trial Modal */}
      <Dialog open={trialModalOpen} onOpenChange={setTrialModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Extend Trial — {r.name}</DialogTitle>
            <DialogDescription>
              A mandatory audit reason is required before extending a restaurant trial.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleExtendTrial} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="extend-days">Additional Days (1–90)</Label>
              <Input
                id="extend-days"
                type="number"
                min={1}
                max={90}
                required
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trial-reason">Reason (required) *</Label>
              <Textarea
                id="trial-reason"
                rows={3}
                required
                minLength={5}
                placeholder="e.g. Owner requested 7 extra days to finish printing table QR standees"
                value={trialReason}
                onChange={(e) => setTrialReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTrialModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={submittingTrial}>
                {submittingTrial && <Loader2 className="h-4 w-4 animate-spin" />}
                Extend Trial
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Suspend / Reactivate Modal */}
      <Dialog open={statusModalOpen} onOpenChange={setStatusModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isSuspended ? `Reactivate ${r.name}?` : `Suspend ${r.name}?`}
            </DialogTitle>
            <DialogDescription>
              {isSuspended
                ? "Reactivating restores dashboard access. The owner can re-publish their menu when ready."
                : "Suspending hides the public menu without deleting any restaurant data, orders, or billing history."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleStatusChange} className="space-y-4">
            {!isSuspended && operational.activeSessionsCount > 0 && (
              <div className="rounded-[var(--radius-control)] border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2">
                <p className="font-semibold">
                  Warning: {operational.activeSessionsCount} active dining session(s) in progress!
                </p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackSessions}
                    onChange={(e) => setAckSessions(e.target.checked)}
                    className="h-4 w-4 accent-[#E15A2B]"
                  />
                  <span>I acknowledge active table sessions and want to proceed.</span>
                </label>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="status-reason">
                {isSuspended ? "Note (optional)" : "Suspension Reason (required) *"}
              </Label>
              <Textarea
                id="status-reason"
                rows={3}
                required={!isSuspended}
                minLength={!isSuspended ? 5 : 0}
                placeholder={
                  isSuspended
                    ? "e.g. Payment settled, reactivating account"
                    : "e.g. Confirmed policy violation / owner requested pause"
                }
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStatusModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={isSuspended ? "brand" : "destructive"}
                disabled={
                  submittingStatus ||
                  (!isSuspended && operational.activeSessionsCount > 0 && !ackSessions)
                }
              >
                {submittingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSuspended ? "Confirm Reactivation" : "Confirm Suspension"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
