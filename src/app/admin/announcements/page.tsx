"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Plus } from "@/components/ui/icons";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
} from "@/components/ui/data-table";

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "EXPIRED" | "ARCHIVED";
  audience: "ALL_RESTAURANTS" | "TRIAL_ONLY" | "PAYING_ONLY";
  createdBy: string | null;
  createdAt: string;
}

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = React.useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState<{
    id?: string;
    title: string;
    body: string;
    severity: "INFO" | "WARNING" | "CRITICAL";
    status: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "EXPIRED" | "ARCHIVED";
    audience: "ALL_RESTAURANTS" | "TRIAL_ONLY" | "PAYING_ONLY";
  }>({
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
      if (!res.ok) throw new Error(json.error || "Failed to load announcements");
      setAnnouncements(json.announcements || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load announcements");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setForm({
      title: "",
      body: "",
      severity: "INFO",
      status: "DRAFT",
      audience: "ALL_RESTAURANTS",
    });
    setDialogOpen(true);
  }

  function openEdit(a: AnnouncementRow) {
    setForm({
      id: a.id,
      title: a.title,
      body: a.body,
      severity: a.severity,
      status: a.status,
      audience: a.audience,
    });
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "ANNOUNCEMENT",
          ...form,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save announcement");
      toast.success(form.id ? "Announcement updated" : "Announcement created");
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Announcements ({announcements.length})
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Publish maintenance notices, release highlights, and operational updates to restaurant dashboards.
          </p>
        </div>
        <Button variant="brand" size="sm" onClick={openNew}>
          <Plus className="mr-1.5 h-4 w-4" /> New Announcement
        </Button>
      </div>

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : announcements.length === 0 ? (
        <DataTableEmptyState
          title="No announcements yet"
          description="Create your first platform announcement to communicate updates or maintenance windows."
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Announcement</TableHead>
                  <TableHead>Audience</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Created</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {announcements.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <p className="font-semibold text-[#18181B]">{a.title}</p>
                      <p className="text-xs text-[#78716C] max-w-[360px] truncate">{a.body}</p>
                    </TableCell>
                    <TableCell className="text-xs text-[#57534E]">
                      {a.audience.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          a.severity === "CRITICAL"
                            ? "destructive"
                            : a.severity === "WARNING"
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {a.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={a.status === "PUBLISHED" ? "success" : "secondary"}>
                        {a.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                      {new Date(a.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => openEdit(a)}>
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit Announcement" : "New Platform Announcement"}</DialogTitle>
            <DialogDescription>
              Published announcements can be targeted to all restaurants, trial workspaces, or paying accounts.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ann-title">Title</Label>
              <Input
                id="ann-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Scheduled Maintenance Window"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ann-body">Message</Label>
              <Textarea
                id="ann-body"
                required
                rows={4}
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder="Write clear, concise details for restaurant owners..."
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Audience</Label>
                <select
                  value={form.audience}
                  onChange={(e) =>
                    setForm({ ...form, audience: e.target.value as typeof form.audience })
                  }
                  className="flex h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs"
                >
                  <option value="ALL_RESTAURANTS">All Restaurants</option>
                  <option value="TRIAL_ONLY">Trial Only</option>
                  <option value="PAYING_ONLY">Paying Only</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Severity</Label>
                <select
                  value={form.severity}
                  onChange={(e) =>
                    setForm({ ...form, severity: e.target.value as typeof form.severity })
                  }
                  className="flex h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs"
                >
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as typeof form.status })
                  }
                  className="flex h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Save Announcement
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
