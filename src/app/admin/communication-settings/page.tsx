"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2 } from "@/components/ui/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CommSettings {
  senderDisplayName: string;
  configuredSenderAddress: string;
  replyToEmail: string;
  supportEmail: string;
  alertRecipients: string;
  automationsEnabled: boolean;
}

interface ProviderStatus {
  provider: string;
  apiKeyConfigured: boolean;
  webhookSecretConfigured: boolean;
  cronSecretConfigured: boolean;
  webhookEndpoint: string;
  sendingDomain: string;
  spfStatus: string;
  dkimStatus: string;
  dmarcStatus: string;
}

export default function AdminCommunicationSettingsPage() {
  const [settings, setSettings] = React.useState<CommSettings | null>(null);
  const [provider, setProvider] = React.useState<ProviderStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/communication-settings", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load communication settings");
      setSettings(json.settings);
      setProvider(json.providerStatus);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/communication-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderDisplayName: settings.senderDisplayName,
          replyToEmail: settings.replyToEmail,
          supportEmail: settings.supportEmail,
          alertRecipients: settings.alertRecipients,
          automationsEnabled: settings.automationsEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save settings");
      toast.success("Communication settings updated");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings || !provider) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#78716C]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading communication settings...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
          Communication Settings
        </h1>
        <p className="mt-0.5 text-sm text-[#57534E]">
          Configure sender identity, support routing, email automations, and provider readiness.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Sender &amp; Support Routing</CardTitle>
            <CardDescription>
              Controls how transactional, onboarding, and support emails are addressed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="comm-sender-name">Sender Display Name</Label>
                <Input
                  id="comm-sender-name"
                  required
                  value={settings.senderDisplayName}
                  onChange={(e) =>
                    setSettings({ ...settings, senderDisplayName: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label>Configured Sender Address (from environment)</Label>
                <Input
                  disabled
                  value={settings.configuredSenderAddress}
                  className="bg-[#FAF8F5] font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="comm-reply-to">Reply-To Address</Label>
                  <Input
                    id="comm-reply-to"
                    type="email"
                    required
                    value={settings.replyToEmail}
                    onChange={(e) => setSettings({ ...settings, replyToEmail: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="comm-support">Support Inbox Email</Label>
                  <Input
                    id="comm-support"
                    type="email"
                    required
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="comm-alerts">Alert Recipients (comma-separated)</Label>
                <Input
                  id="comm-alerts"
                  value={settings.alertRecipients}
                  onChange={(e) => setSettings({ ...settings, alertRecipients: e.target.value })}
                  placeholder="ops@tablory.online"
                />
              </div>

              <label className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3.5 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#18181B]">
                    Enable Automated Lifecycle Emails
                  </p>
                  <p className="text-xs text-[#78716C]">
                    Master switch for scheduled onboarding and trial reminder automations.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.automationsEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, automationsEnabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#E15A2B]"
                />
              </label>

              <div className="flex justify-end">
                <Button type="submit" variant="brand" disabled={saving}>
                  {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                  Save Communication Settings
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Provider &amp; Deliverability Status</CardTitle>
            <CardDescription>
              Live configuration checks. API secrets are never exposed in the console.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[#57534E]">Email Provider</span>
              <span className="font-semibold text-[#18181B]">{provider.provider}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[#57534E]">API Key</span>
              <Badge variant={provider.apiKeyConfigured ? "success" : "destructive"}>
                {provider.apiKeyConfigured ? "Configured" : "Not Configured"}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[#57534E]">Delivery Webhook Secret</span>
              <Badge variant={provider.webhookSecretConfigured ? "success" : "warning"}>
                {provider.webhookSecretConfigured ? "Configured" : "Not Configured"}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[#57534E]">Automation Cron Secret</span>
              <Badge variant={provider.cronSecretConfigured ? "success" : "warning"}>
                {provider.cronSecretConfigured ? "Configured" : "Not Configured"}
              </Badge>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[#57534E]">Sending Domain</span>
              <span className="font-mono text-[#18181B]">{provider.sendingDomain}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-[#57534E]">Webhook Endpoint</span>
              <span className="font-mono text-[#18181B]">{provider.webhookEndpoint}</span>
            </div>

            <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3 space-y-1.5">
              <p className="font-semibold text-[#18181B]">DNS Authentication (SPF / DKIM / DMARC)</p>
              <p className="text-[#57534E]">SPF: {provider.spfStatus}</p>
              <p className="text-[#57534E]">DKIM: {provider.dkimStatus}</p>
              <p className="text-[#57534E]">DMARC: {provider.dmarcStatus}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
