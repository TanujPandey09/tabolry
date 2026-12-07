"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Eye, Send } from "@/components/ui/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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

interface TemplateVersion {
  id: string;
  version: number;
  subject: string;
  changeNote: string | null;
  publishedBy: string | null;
  createdAt: string;
}

interface TemplateDetail {
  id: string;
  key: string;
  name: string;
  category: string;
  triggerEvent: string;
  description: string | null;
  status: string;
  activeVersion: number;
  subject: string;
  preheader: string;
  heading: string;
  bodyMarkdown: string;
  ctaLabel: string | null;
  ctaUrlKey: string | null;
  footerNote: string | null;
  allowedVariables: string[];
  requiredVariables: string[];
  isSecurityCritical: boolean;
  updatedBy: string | null;
  updatedAt: string;
  versions: TemplateVersion[];
}

export default function AdminEmailTemplateEditorPage() {
  const params = useParams<{ key: string }>();
  const key = decodeURIComponent(params.key || "");

  const [template, setTemplate] = React.useState<TemplateDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    subject: "",
    preheader: "",
    heading: "",
    bodyMarkdown: "",
    ctaLabel: "",
    ctaUrlKey: "",
    footerNote: "",
    changeNote: "",
  });

  const [previewHtml, setPreviewHtml] = React.useState("");
  const [previewSubject, setPreviewSubject] = React.useState("");
  const [previewErrors, setPreviewErrors] = React.useState<string[]>([]);
  const [previewMode, setPreviewMode] = React.useState<"desktop" | "mobile">("desktop");
  const [previewLoading, setPreviewLoading] = React.useState(false);

  const [testModalOpen, setTestModalOpen] = React.useState(false);
  const [testRecipient, setTestRecipient] = React.useState("");
  const [sendingTest, setSendingTest] = React.useState(false);

  const runPreview = React.useCallback(
    async (draft: typeof form) => {
      if (!key) return;
      setPreviewLoading(true);
      try {
        const res = await fetch(`/api/admin/email-templates/${encodeURIComponent(key)}/preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subject: draft.subject,
            preheader: draft.preheader,
            heading: draft.heading,
            bodyMarkdown: draft.bodyMarkdown,
            ctaLabel: draft.ctaLabel || null,
            ctaUrlKey: draft.ctaUrlKey || null,
            footerNote: draft.footerNote || null,
          }),
        });
        const json = await res.json();
        if (res.ok) {
          setPreviewHtml(json.rendered?.html || "");
          setPreviewSubject(json.rendered?.subject || draft.subject);
          setPreviewErrors(json.validation?.errors || []);
        }
      } finally {
        setPreviewLoading(false);
      }
    },
    [key]
  );

  const loadTemplate = React.useCallback(async () => {
    if (!key) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/email-templates/${encodeURIComponent(key)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load template");
      const t: TemplateDetail = json.template;
      setTemplate(t);
      const nextForm = {
        subject: t.subject,
        preheader: t.preheader,
        heading: t.heading,
        bodyMarkdown: t.bodyMarkdown,
        ctaLabel: t.ctaLabel || "",
        ctaUrlKey: t.ctaUrlKey || "",
        footerNote: t.footerNote || "",
        changeNote: "",
      };
      setForm(nextForm);
      void runPreview(nextForm);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load template");
    } finally {
      setLoading(false);
    }
  }, [key, runPreview]);

  React.useEffect(() => {
    void loadTemplate();
  }, [loadTemplate]);

  async function handleSave(mode: "SAVE_DRAFT" | "PUBLISH") {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/email-templates/${encodeURIComponent(key)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          subject: form.subject,
          preheader: form.preheader,
          heading: form.heading,
          bodyMarkdown: form.bodyMarkdown,
          ctaLabel: form.ctaLabel || null,
          ctaUrlKey: form.ctaUrlKey || null,
          footerNote: form.footerNote || null,
          changeNote: form.changeNote || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      toast.success(mode === "PUBLISH" ? "Template published" : "Draft saved");
      setTemplate(json.template);
      setForm((prev) => ({ ...prev, changeNote: "" }));
      void runPreview(form);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore(version: number) {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/email-templates/${encodeURIComponent(key)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "RESTORE_VERSION", version }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Restore failed");
      toast.success(`Restored template from v${version}`);
      await loadTemplate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest(e: React.FormEvent) {
    e.preventDefault();
    setSendingTest(true);
    try {
      const res = await fetch(`/api/admin/email-templates/${encodeURIComponent(key)}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientEmail: testRecipient }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send test email");
      toast.success(json.message || "Test email accepted by provider");
      setTestModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test email failed");
    } finally {
      setSendingTest(false);
    }
  }

  function insertVariable(variableName: string) {
    setForm((prev) => ({
      ...prev,
      bodyMarkdown: `${prev.bodyMarkdown}${prev.bodyMarkdown.endsWith(" ") ? "" : " "}{{${variableName}}}`,
    }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[#78716C]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading template...
      </div>
    );
  }

  if (!template) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/email-templates">
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Templates
          </Link>
        </Button>
        <p className="text-sm text-[#57534E]">Template not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/email-templates"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#78716C] hover:text-[#18181B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Email Templates
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
              {template.name}
            </h1>
            <Badge
              variant={
                template.status === "PUBLISHED"
                  ? "success"
                  : template.status === "BLOCKED"
                    ? "warning"
                    : "secondary"
              }
            >
              {template.status === "BLOCKED" ? "TRIGGER UNAVAILABLE" : template.status}
            </Badge>
            <Badge variant="outline" className="font-mono text-xs">
              v{template.activeVersion}
            </Badge>
          </div>
          <p className="text-sm text-[#57534E]">
            {template.category} · Trigger: {template.triggerEvent}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void runPreview(form)} disabled={previewLoading}>
            <Eye className="mr-1.5 h-3.5 w-3.5" /> Refresh Preview
          </Button>
          <Button variant="outline" size="sm" onClick={() => setTestModalOpen(true)}>
            <Send className="mr-1.5 h-3.5 w-3.5" /> Send Test Email
          </Button>
          <Button variant="outline" size="sm" onClick={() => void handleSave("SAVE_DRAFT")} disabled={saving}>
            Save Draft
          </Button>
          <Button
            variant="brand"
            size="sm"
            onClick={() => void handleSave("PUBLISH")}
            disabled={saving || template.status === "BLOCKED" || previewErrors.length > 0}
          >
            {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Publish Version
          </Button>
        </div>
      </div>

      {template.isSecurityCritical && (
        <div className="rounded-[var(--radius-card)] border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <strong>Security-critical template:</strong> Required verification/reset links cannot be removed, and unsafe HTML tags are blocked automatically.
        </div>
      )}

      {previewErrors.length > 0 && (
        <div className="rounded-[var(--radius-card)] border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 space-y-1">
          <p className="font-semibold">Template validation issues:</p>
          <ul className="list-disc pl-4 space-y-0.5">
            {previewErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Controlled Structured Editor */}
        <Card className="xl:col-span-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Template Content</CardTitle>
            <CardDescription>
              Use <code className="text-xs">**bold**</code> and <code className="text-xs">- list items</code>. Only approved variables below are permitted.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Allowed Variables (click to insert)</Label>
              <div className="flex flex-wrap gap-1.5">
                {(template.allowedVariables || []).map((v) => {
                  const isReq = (template.requiredVariables || []).includes(v);
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="rounded-md border border-[var(--border)] bg-[#FAF8F5] px-2 py-1 font-mono text-[11px] text-[#18181B] hover:border-[#E15A2B] hover:text-[#E15A2B] transition-colors"
                    >
                      {`{{${v}}}`}
                      {isReq ? " *" : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-subject">Subject Line</Label>
              <Input
                id="tpl-subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-preheader">Preheader (Inbox Preview Text)</Label>
              <Input
                id="tpl-preheader"
                value={form.preheader}
                onChange={(e) => setForm({ ...form, preheader: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-heading">Email Heading</Label>
              <Input
                id="tpl-heading"
                value={form.heading}
                onChange={(e) => setForm({ ...form, heading: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-body">Body Content</Label>
              <Textarea
                id="tpl-body"
                rows={7}
                value={form.bodyMarkdown}
                onChange={(e) => setForm({ ...form, bodyMarkdown: e.target.value })}
                className="font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tpl-cta-label">Primary CTA Label (optional)</Label>
                <Input
                  id="tpl-cta-label"
                  value={form.ctaLabel}
                  onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                  placeholder="e.g. Open Dashboard →"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tpl-cta-url">CTA URL Variable</Label>
                <Input
                  id="tpl-cta-url"
                  value={form.ctaUrlKey}
                  onChange={(e) => setForm({ ...form, ctaUrlKey: e.target.value })}
                  placeholder="e.g. dashboardUrl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-footer">Footer Note (optional)</Label>
              <Input
                id="tpl-footer"
                value={form.footerNote}
                onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tpl-note">Version Change Note (for audit history)</Label>
              <Input
                id="tpl-note"
                value={form.changeNote}
                onChange={(e) => setForm({ ...form, changeNote: e.target.value })}
                placeholder="e.g. Clarified onboarding CTA copy"
              />
            </div>
          </CardContent>
        </Card>

        {/* Right: Production-Renderer Live Preview + Version History */}
        <div className="xl:col-span-6 space-y-5">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Live Production Preview</CardTitle>
                <CardDescription className="truncate max-w-[340px]">
                  Subject: {previewSubject}
                </CardDescription>
              </div>
              <div className="inline-flex rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode("desktop")}
                  className={`rounded px-2.5 py-1 font-medium ${previewMode === "desktop" ? "bg-[#18181B] text-white" : "text-[#57534E]"}`}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("mobile")}
                  className={`rounded px-2.5 py-1 font-medium ${previewMode === "mobile" ? "bg-[#18181B] text-white" : "text-[#57534E]"}`}
                >
                  Mobile
                </button>
              </div>
            </CardHeader>
            <CardContent className="flex justify-center bg-[#FAF8F5] p-4 border-t border-[var(--border)]">
              <iframe
                title="Email template preview"
                srcDoc={previewHtml}
                sandbox=""
                className={`rounded-[var(--radius-control)] border border-[var(--border)] bg-white transition-all ${
                  previewMode === "mobile" ? "w-[360px] h-[540px]" : "w-full h-[540px]"
                }`}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Version History</CardTitle>
              <CardDescription>Restore any previous published revision.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(template.versions || []).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#18181B]">v{v.version}</span>
                      {v.version === template.activeVersion && (
                        <Badge variant="success" className="text-[10px]">
                          Active
                        </Badge>
                      )}
                      <span className="text-[#78716C] truncate">
                        {v.changeNote || "Published revision"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#78716C]">
                      By {v.publishedBy || "system"} ·{" "}
                      {new Date(v.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  {v.version !== template.activeVersion && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => void handleRestore(v.version)}
                    >
                      Restore
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={testModalOpen} onOpenChange={setTestModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Test Email</DialogTitle>
            <DialogDescription>
              Sends this template using synthetic sample data with a <strong>[TEST]</strong> subject prefix. Rate-limited to 10 sends per 15 minutes.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendTest} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="test-recipient">Recipient Email</Label>
              <Input
                id="test-recipient"
                type="email"
                required
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder="you@tablory.online"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTestModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={sendingTest}>
                {sendingTest && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Send Test
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
