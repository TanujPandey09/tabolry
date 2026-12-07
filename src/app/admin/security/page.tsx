"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "@/components/ui/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminSecurityMfaPage() {
  const [loading, setLoading] = React.useState(true);
  const [email, setEmail] = React.useState("");
  const [mfaEnabled, setMfaEnabled] = React.useState(false);
  const [recoveryCount, setRecoveryCount] = React.useState(0);

  const [setupData, setSetupData] = React.useState<{
    secret: string;
    qrDataUrl: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = React.useState("");
  const [disableCode, setDisableCode] = React.useState("");
  const [newRecoveryCodes, setNewRecoveryCodes] = React.useState<string[] | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/mfa", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load MFA status");
      setEmail(json.email || "");
      setMfaEnabled(Boolean(json.mfaEnabled));
      setRecoveryCount(json.recoveryCodesRemaining ?? 0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load MFA status");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleStartSetup() {
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "START_SETUP" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to start MFA setup");
      setSetupData({ secret: json.secret, qrDataUrl: json.qrDataUrl });
      setVerifyCode("");
      setNewRecoveryCodes(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to start setup");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmEnable(e: React.FormEvent) {
    e.preventDefault();
    if (!setupData) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CONFIRM_ENABLE",
          secret: setupData.secret,
          code: verifyCode,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Verification failed");
      toast.success("Admin 2FA enabled successfully");
      setNewRecoveryCodes(json.recoveryCodes || []);
      setSetupData(null);
      setVerifyCode("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDisable(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/mfa", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: disableCode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to disable MFA");
      toast.success("Admin 2FA disabled");
      setDisableCode("");
      setNewRecoveryCodes(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to disable MFA");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#78716C]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading security settings...
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
          Admin Security &amp; MFA
        </h1>
        <p className="mt-0.5 text-sm text-[#57534E]">
          Protect your Super Admin account ({email}) with Google Authenticator or any TOTP app.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#E15A2B]" />
              Two-Factor Authentication (TOTP)
            </CardTitle>
            <CardDescription>
              Works with Google Authenticator, Authy, 1Password, or Microsoft Authenticator.
            </CardDescription>
          </div>
          <Badge variant={mfaEnabled ? "success" : "warning"}>
            {mfaEnabled ? "Enabled" : "Not Enabled"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {!mfaEnabled && !setupData && (
            <div className="space-y-3">
              <p className="text-sm text-[#57534E]">
                Once enabled, every sign-in to <code className="text-xs">/admin</code> for <strong>{email}</strong> will require a 6-digit code from your authenticator app (verified for 12 hours per browser).
              </p>
              <Button variant="brand" onClick={() => void handleStartSetup()} disabled={submitting}>
                {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Set Up Authenticator App
              </Button>
            </div>
          )}

          {setupData && (
            <form onSubmit={handleConfirmEnable} className="space-y-4 border-t border-[var(--border)] pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-[var(--border)] bg-[#FAF8F5] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={setupData.qrDataUrl}
                    alt="Scan with Google Authenticator"
                    width={180}
                    height={180}
                    className="h-44 w-44 rounded bg-white p-2 border border-[var(--border)]"
                  />
                  <p className="mt-2 text-xs text-[#78716C] text-center">
                    Scan this QR code in Google Authenticator
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#18181B]">Manual Setup Key</p>
                    <p className="mt-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] px-3 py-2 font-mono text-xs break-all text-[#18181B]">
                      {setupData.secret}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="mfa-verify-code">Enter 6-digit code to confirm</Label>
                    <Input
                      id="mfa-verify-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      maxLength={6}
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="123456"
                      className="font-mono text-base tracking-widest"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="submit" variant="brand" disabled={submitting || verifyCode.length !== 6}>
                      {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                      Verify &amp; Enable 2FA
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setSetupData(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {newRecoveryCodes && newRecoveryCodes.length > 0 && (
            <div className="rounded-[var(--radius-card)] border border-amber-300 bg-amber-50 p-4 space-y-2">
              <p className="text-sm font-bold text-amber-950">
                Save Your Backup Recovery Codes (Shown Once)
              </p>
              <p className="text-xs text-amber-900">
                Store these single-use codes in a safe place. If you lose your phone, you can use any code below to sign into Super Admin.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {newRecoveryCodes.map((c) => (
                  <code
                    key={c}
                    className="rounded border border-amber-200 bg-white px-2.5 py-1.5 text-center font-mono text-xs font-semibold text-[#18181B]"
                  >
                    {c}
                  </code>
                ))}
              </div>
            </div>
          )}

          {mfaEnabled && (
            <div className="space-y-4 border-t border-[var(--border)] pt-4">
              <div className="flex items-center justify-between text-xs text-[#57534E]">
                <span>Unused backup recovery codes remaining:</span>
                <Badge variant="outline">{recoveryCount} remaining</Badge>
              </div>

              <form onSubmit={handleDisable} className="space-y-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-4">
                <Label htmlFor="mfa-disable-code" className="text-xs font-semibold">
                  Disable 2FA (requires current 6-digit code or backup code)
                </Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="mfa-disable-code"
                    required
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value)}
                    placeholder="Enter 6-digit code or XXXX-XXXX"
                    className="bg-white font-mono"
                  />
                  <Button type="submit" variant="outline" disabled={submitting || disableCode.trim().length < 6}>
                    {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                    Disable 2FA
                  </Button>
                </div>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
