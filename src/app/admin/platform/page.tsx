"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Plus, Save } from "@/components/ui/icons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AdminOverviewSkeleton, ErrorState } from "@/components/ui/states";
import { cn } from "@/lib/utils";

interface FlagItem {
  id: string;
  key: string;
  name: string;
  description: string | null;
  enabledGlobally: boolean;
  updatedBy: string | null;
}

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  severity: string;
  status: string;
  audience: string;
  createdAt: string;
}

interface SettingItem {
  key: string;
  valueJson: unknown;
}

export default function AdminPlatformControlPage() {
  const [tab, setTab] = React.useState<"flags" | "announcements" | "settings">("flags");
  const [flags, setFlags] = React.useState<FlagItem[]>([]);
  const [announcements, setAnnouncements] = React.useState<AnnouncementItem[]>([]);
  const [settings, setSettings] = React.useState<Record<string, unknown>>({});
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [newFlag, setNewFlag] = React.useState({
    key: "",
    name: "",
    description: "",
    enabledGlobally: false,
  });

  const [newNotice, setNewNotice] = React.useState({
    title: "",
    body: "",
    severity: "INFO",
    status: "DRAFT",
    audience: "ALL_RESTAURANTS",
  });

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/platform", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load platform controls");
      setFlags(json.featureFlags || []);
      setAnnouncements(json.announcements || []);
      const map: Record<string, unknown> = {};
      for (const s of (json.settings || []) as SettingItem[]) {
        map[s.key] = s.valueJson;
      }
      setSettings(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function saveFlag(payload: {
    key: string;
    name: string;
    description?: string | null;
    enabledGlobally: boolean;
  }) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "FEATURE_FLAG", ...payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save flag");
      toast.success(`Feature flag '${payload.key}' updated`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function createAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "ANNOUNCEMENT", ...newNotice }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save announcement");
      toast.success("Announcement saved");
      setNewNotice({ title: "", body: "", severity: "INFO", status: "DRAFT", audience: "ALL_RESTAURANTS" });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveSetting(key: string, value: string | boolean) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "SETTING", key, value }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save setting");
      toast.success(`Setting '${key}' saved`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading && flags.length === 0 && announcements.length === 0) return <AdminOverviewSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
          Platform Control
        </h1>
        <p className="mt-0.5 text-sm text-[#57534E]">
          Feature flags, tenant announcements, and safe business configuration (secrets stay in deployment env vars).
        </p>
      </div>

      <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--border)] bg-white p-0.5 text-xs font-semibold">
        {(
          [
            { id: "flags", label: `Feature Flags (${flags.length})` },
            { id: "announcements", label: `Announcements (${announcements.length})` },
            { id: "settings", label: "Platform Settings" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "min-h-[36px] sm:min-h-[30px] rounded-[4px] px-3 transition-colors cursor-pointer",
              tab === t.id ? "bg-[#18181B] text-white" : "text-[#57534E] hover:text-[#18181B]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "flags" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Active Feature Flags</CardTitle>
              <CardDescription>Toggle global feature availability with instant audit trail.</CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)]">
              {flags.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#78716C]">No feature flags created yet.</p>
              ) : (
                flags.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#18181B]">{f.name}</p>
                      <p className="font-mono text-xs text-[#78716C]">{f.key}</p>
                      {f.description && <p className="mt-0.5 text-xs text-[#57534E]">{f.description}</p>}
                    </div>
                    <Switch
                      checked={f.enabledGlobally}
                      disabled={saving}
                      onCheckedChange={(v) =>
                        void saveFlag({
                          key: f.key,
                          name: f.name,
                          description: f.description,
                          enabledGlobally: v,
                        })
                      }
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Add Feature Flag</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveFlag(newFlag).then(() =>
                    setNewFlag({ key: "", name: "", description: "", enabledGlobally: false })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <Label>Flag Key *</Label>
                  <Input
                    required
                    placeholder="e.g. ai_menu_import_v2"
                    value={newFlag.key}
                    onChange={(e) => setNewFlag({ ...newFlag, key: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Display Name *</Label>
                  <Input
                    required
                    placeholder="e.g. AI Menu Import V2"
                    value={newFlag.name}
                    onChange={(e) => setNewFlag({ ...newFlag, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Input
                    placeholder="Optional rollout note"
                    value={newFlag.description}
                    onChange={(e) => setNewFlag({ ...newFlag, description: e.target.value })}
                  />
                </div>
                <Button type="submit" variant="brand" size="sm" disabled={saving}>
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  Create Flag
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "announcements" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Platform Announcements &amp; Maintenance Notices</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--border)]">
              {announcements.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#78716C]">No announcements created yet.</p>
              ) : (
                announcements.map((a) => (
                  <div key={a.id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#18181B]">{a.title}</p>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline">{a.audience}</Badge>
                        <Badge variant={a.status === "PUBLISHED" ? "success" : "secondary"}>
                          {a.status}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-[#57534E]">{a.body}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Create Announcement</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createAnnouncement} className="space-y-3">
                <div className="space-y-1">
                  <Label>Title *</Label>
                  <Input
                    required
                    value={newNotice.title}
                    onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Message *</Label>
                  <Textarea
                    rows={3}
                    required
                    value={newNotice.body}
                    onChange={(e) => setNewNotice({ ...newNotice, body: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newNotice.status}
                    onChange={(e) => setNewNotice({ ...newNotice, status: e.target.value })}
                    className="flex h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                  <select
                    value={newNotice.audience}
                    onChange={(e) => setNewNotice({ ...newNotice, audience: e.target.value })}
                    className="flex h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs"
                  >
                    <option value="ALL_RESTAURANTS">All Restaurants</option>
                    <option value="TRIAL_ONLY">Trial Only</option>
                    <option value="PAYING_ONLY">Paying Only</option>
                  </select>
                </div>
                <Button type="submit" variant="brand" size="sm" disabled={saving}>
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save Announcement
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle>Safe Business Configuration</CardTitle>
            <CardDescription>
              Editable operational defaults only. API keys and secrets remain exclusively in server environment variables.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-w-xl">
            <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] p-3.5">
              <div>
                <p className="text-sm font-semibold text-[#18181B]">Maintenance Notice Banner</p>
                <p className="text-xs text-[#57534E]">
                  Displays a non-blocking maintenance notice without interrupting active dining orders.
                </p>
              </div>
              <Switch
                checked={Boolean(settings.maintenance_mode)}
                disabled={saving}
                onCheckedChange={(v) => void saveSetting("maintenance_mode", v)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Support Email Contact</Label>
              <div className="flex gap-2">
                <Input
                  defaultValue={String(settings.support_email || "tanujp09@gmail.com")}
                  id="setting-support-email"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    const el = document.getElementById("setting-support-email") as HTMLInputElement | null;
                    if (el) void saveSetting("support_email", el.value.trim());
                  }}
                >
                  Save
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
