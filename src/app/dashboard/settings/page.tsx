"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Info,
  Loader2,
  Mail,
  Save,
  Shield,
  User,
  Volume2,
  VolumeX,
} from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { SettingsSkeleton, ErrorState } from "@/components/ui/states";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { chimeEngine } from "@/lib/audio-chime";
import { cn } from "@/lib/utils";
import {
  resolveSubscriptionState,
  type ResolvedSubscriptionState,
} from "@/lib/subscription-state";

interface BillingStatusSummary {
  billingModel: string;
  resolvedState?: ResolvedSubscriptionState;
  subscription?: {
    status: string;
    billingCycle?: string;
    trialEndsAt?: string | null;
    currentPeriodEnd?: string | null;
    plan?: { id: string; code: string; name: string } | null;
  } | null;
}

export default function SettingsPage() {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [userName, setUserName] = React.useState("");
  const [userEmail, setUserEmail] = React.useState("");
  const [savingAccount, setSavingAccount] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [billingSummary, setBillingSummary] = React.useState<BillingStatusSummary | null>(null);
  const [mobileSection, setMobileSection] = React.useState<
    null | "account" | "security" | "notifications" | "billing" | "support"
  >(null);

  const load = React.useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const [accRes, billingRes] = await Promise.all([
        fetch("/api/account", { cache: "no-store" }),
        fetch("/api/billing/status", { cache: "no-store" }),
      ]);
      const accJson = await accRes.json();
      const billingJson = await billingRes.json();
      if (!accRes.ok) throw new Error(accJson.error || "Failed to load account");
      if (!billingRes.ok) throw new Error(billingJson.error || "Failed to load billing settings");

      setUserName(accJson.user?.name || "");
      setUserEmail(accJson.user?.email || "");
      setBillingSummary(billingJson);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    setSoundEnabled(chimeEngine.isEnabled());
    const unsubscribe = chimeEngine.subscribe(setSoundEnabled);
    void load();
    return unsubscribe;
  }, [load]);

  async function handleAccountSave(e: React.FormEvent) {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: userName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update account");
      toast.success("Account updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update account");
    } finally {
      setSavingAccount(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to change password");
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password");
    } finally {
      setSavingPassword(false);
    }
  }

  function handleSoundToggle(checked: boolean) {
    setSoundEnabled(checked);
    chimeEngine.setEnabled(checked);
    if (checked) {
      chimeEngine.playOrderBell({ force: true });
      toast.success("Order alert chime enabled across this device");
    } else {
      toast.success("Order alert chime muted on this device");
    }
  }

  function handleTestChime() {
    if (!soundEnabled) {
      toast.info("Turn on audio order alerts first to test the chime.");
      return;
    }
    chimeEngine.playOrderBell({ force: true });
  }

  if (loading) return <SettingsSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const resolvedBilling =
    billingSummary?.resolvedState ??
    resolveSubscriptionState({
      billingModel: billingSummary?.billingModel,
      subscription: billingSummary?.subscription,
    });

  const passwordTooShort = newPassword.length > 0 && newPassword.length < 8;
  const passwordMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Settings"
        description="Manage your owner account, password, live order sound alerts, and subscription."
        secondaryActions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/profile">
              Restaurant Profile
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />

      {/* Mobile Section Back Header (< lg) */}
      {mobileSection && (
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSection(null)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[#18181B] active:bg-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#E15A2B]" />
            <span>Back to Settings</span>
          </button>
        </div>
      )}

      {/* Mobile Compact Grouped Settings Index (< lg) */}
      {!mobileSection && (
        <div className="space-y-3 lg:hidden">
          <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white divide-y divide-[#E7E2DD]">
            {(
              [
                {
                  id: "account" as const,
                  title: "Account Information",
                  subtitle: userName || userEmail,
                  icon: User,
                },
                {
                  id: "security" as const,
                  title: "Security",
                  subtitle: "Update account password",
                  icon: Shield,
                },
                {
                  id: "notifications" as const,
                  title: "Notification Preferences",
                  subtitle: soundEnabled ? "Order chime enabled" : "Order chime muted",
                  icon: Bell,
                },
                {
                  id: "billing" as const,
                  title: "Billing & Subscription",
                  subtitle: resolvedBilling.headline,
                  icon: CreditCard,
                },
                {
                  id: "support" as const,
                  title: "Help & Support",
                  subtitle: "Contact Tablory support",
                  icon: Info,
                },
              ] as const
            ).map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setMobileSection(row.id)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-[#FAF8F5] cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FAF8F5] border border-[#E7E2DD] text-[#E15A2B]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#18181B]">{row.title}</p>
                      <p className="truncate text-xs text-[#78716C]">{row.subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Row 1: Account & Security */}
      <div
        className={cn(
          "grid gap-6 lg:grid-cols-2",
          (!mobileSection || (mobileSection !== "account" && mobileSection !== "security")) &&
            "hidden lg:grid"
        )}
      >
        {/* Account Information */}
        <Card className={cn(mobileSection && mobileSection !== "account" && "hidden lg:block")}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-[#E15A2B]" />
              Account Information
            </CardTitle>
            <CardDescription>
              Owner identity used for sign-in and account notifications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAccountSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="acc-name">Full name</Label>
                <Input
                  id="acc-name"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acc-email">Email address</Label>
                <Input
                  id="acc-email"
                  value={userEmail}
                  disabled
                  className="bg-[#FAF8F5] text-[#57534E]"
                />
                <p className="text-xs text-[#78716C]">
                  Your sign-in email is fixed for security. Contact support to transfer ownership.
                </p>
              </div>
              <Button type="submit" disabled={savingAccount}>
                {savingAccount ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Account
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Security / Password Change */}
        <Card className={cn(mobileSection && mobileSection !== "security" && "hidden lg:block")}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-[#E15A2B]" />
              Security
            </CardTitle>
            <CardDescription>
              Update your password regularly. Use at least 8 characters.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="cur-pw">Current password</Label>
                <PasswordInput
                  id="cur-pw"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-pw">New password</Label>
                  <PasswordInput
                    id="new-pw"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  {passwordTooShort && (
                    <p className="text-xs text-amber-700">
                      Use at least 8 characters.
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pw">Confirm password</Label>
                  <PasswordInput
                    id="conf-pw"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  {passwordMismatch && (
                    <p className="text-xs text-red-600">
                      Passwords do not match.
                    </p>
                  )}
                </div>
              </div>
              <Button
                type="submit"
                disabled={savingPassword || passwordTooShort || passwordMismatch}
              >
                {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Notification Preferences */}
      <Card
        className={cn(
          (!mobileSection || mobileSection !== "notifications") && "hidden lg:block"
        )}
      >
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-[#E15A2B]" />
            Notification Preferences
          </CardTitle>
          <CardDescription>
            Audio alerts for incoming guest orders on Live Orders and Kitchen Display.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E7E2DD] bg-white text-[#18181B]">
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[#E15A2B]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#78716C]" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-[#18181B]">
                  Order alert chime on this device
                </p>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  Plays a desk-bell chime whenever a new table order arrives. Saved locally in this
                  browser for counter and kitchen tablets.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 self-end sm:self-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestChime}
                disabled={!soundEnabled}
              >
                Test chime
              </Button>
              <Switch
                id="sound-alerts-switch"
                checked={soundEnabled}
                onCheckedChange={handleSoundToggle}
                aria-label="Toggle order alert chime on this device"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Row 3: Billing & Subscription — Single Source of Truth */}
      <Card
        id="billing"
        className={cn(
          "scroll-mt-24",
          (!mobileSection || mobileSection !== "billing") && "hidden lg:block"
        )}
      >
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-4 w-4 text-[#E15A2B]" />
                Billing &amp; Subscription
              </CardTitle>
              <CardDescription className="mt-1">
                Switch between {BILLING_CONFIG.standard.name} (₹
                {BILLING_CONFIG.standard.monthlyPrice}/month) and Pay Per Use (₹
                {BILLING_CONFIG.payPerUse.tableRate}/table + ₹
                {BILLING_CONFIG.payPerUse.orderRate}/order), view usage, and download invoices.
              </CardDescription>
            </div>
            <StatusBadge
              status={resolvedBilling.badgeStatus}
              label={resolvedBilling.badgeLabel}
              className="w-fit"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                Current Status
              </p>
              <p className="mt-1 text-base font-bold text-[#18181B]">
                {resolvedBilling.headline}
              </p>
              <p className="mt-0.5 text-xs text-[#57534E]">
                {resolvedBilling.summary}
              </p>
            </div>
            <Button asChild variant="brand" className="shrink-0">
              <Link href="/dashboard/billing">
                Manage Billing
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Row 4: Help & Support */}
      <Card
        className={cn(
          (!mobileSection || mobileSection !== "support") && "hidden lg:block"
        )}
      >
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Info className="h-4 w-4 text-[#E15A2B]" />
            Help &amp; Support
          </CardTitle>
          <CardDescription>
            Need help with QR printing, UPI setup, or menu imports? Reach Tablory support by email
            or via the contact form.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E7E2DD] bg-white text-[#18181B]">
                <Mail className="h-4 w-4 text-[#E15A2B]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#18181B]">Tablory Support</p>
                <p className="text-xs text-[#57534E]">tanujp09@gmail.com</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <a href="mailto:tanujp09@gmail.com">Email Support</a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/contact">
                  Contact Page
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
