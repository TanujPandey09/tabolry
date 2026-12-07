"use client";

import * as React from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Send } from "@/components/ui/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
  type PaginationMeta,
} from "@/components/ui/data-table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface TicketMessage {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  senderName: string;
  senderEmail: string;
  subject: string | null;
  body: string;
  providerMessageId: string | null;
  createdAt: string;
}

interface TicketRow {
  id: string;
  referenceId: string;
  name: string;
  email: string;
  businessName: string | null;
  phone: string | null;
  category: string;
  message: string;
  status: string;
  priority: string;
  internalNotes: string | null;
  createdAt: string;
  messages?: TicketMessage[];
}

export default function AdminSupportPage() {
  const [tickets, setTickets] = React.useState<TicketRow[]>([]);
  const [openCount, setOpenCount] = React.useState(0);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [selected, setSelected] = React.useState<TicketRow | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [sendingReply, setSendingReply] = React.useState(false);
  const [replyBody, setReplyBody] = React.useState("");
  const [replyNextStatus, setReplyNextStatus] = React.useState("AWAITING_CUSTOMER");
  const [form, setForm] = React.useState({
    status: "OPEN",
    priority: "NORMAL",
    internalNotes: "",
  });

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (debouncedSearch) qs.set("search", debouncedSearch);
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      const res = await fetch(`/api/admin/support?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load support inbox");
      setTickets(json.tickets || []);
      setOpenCount(json.openCount ?? 0);
      if (json.pagination) setPagination(json.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inbox");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, statusFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function selectTicket(t: TicketRow) {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/support/${t.id}`, { cache: "no-store" });
      const json = await res.json();
      const full: TicketRow = res.ok && json.ticket ? json.ticket : t;
      setSelected(full);
      setForm({
        status: full.status,
        priority: full.priority,
        internalNotes: full.internalNotes || "",
      });
      setReplyBody("");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSaveMeta(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/support/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update ticket");
      toast.success(`Ticket ${selected.referenceId} updated`);
      setSelected(json.ticket);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || replyBody.trim().length < 5) return;
    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/support/${selected.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: replyBody.trim(),
          nextStatus: replyNextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send reply");
      if (json.emailDispatched) {
        toast.success(`Reply sent to ${selected.email}`);
      } else {
        toast.warning(`Reply saved, but email dispatch failed: ${json.emailError || "provider error"}`);
      }
      setSelected(json.ticket);
      setForm((prev) => ({ ...prev, status: json.ticket.status }));
      setReplyBody("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setSendingReply(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Support Inbox ({pagination.totalCount})
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Manage customer inquiries and support conversations.
          </p>
        </div>
        <Badge variant={openCount > 0 ? "warning" : "secondary"}>{openCount} open</Badge>
      </div>

      <DataTableToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search reference, customer name, email, or message..."
        onRefresh={() => void load()}
        refreshing={loading}
        filters={
          <select
            aria-label="Filter ticket status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="flex min-h-[44px] sm:min-h-0 sm:h-10 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-xs font-medium"
          >
            <option value="ALL">All statuses</option>
            <option value="NEW">New</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="AWAITING_CUSTOMER">Awaiting Customer</option>
            <option value="RESOLVED">Resolved</option>
            <option value="SPAM">Spam</option>
          </select>
        }
      />

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : tickets.length === 0 ? (
        <DataTableEmptyState
          title="No support inquiries yet"
          description="Customer contact requests and support inquiries will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Pane: Master Ticket List */}
          <Card
            className={`lg:col-span-5 overflow-hidden ${selected ? "hidden lg:block" : "block"}`}
          >
            <CardContent className="p-0 divide-y divide-[var(--border)]">
              {tickets.map((t) => {
                const isSelected = selected?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void selectTicket(t)}
                    className={`w-full text-left p-4 transition-colors hover:bg-[#FAF8F5] ${
                      isSelected ? "bg-[#FEF2EC]/70 border-l-2 border-l-[#E15A2B]" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#E15A2B]">
                        {t.referenceId}
                      </span>
                      <Badge
                        variant={
                          t.status === "RESOLVED"
                            ? "success"
                            : t.status === "SPAM"
                              ? "destructive"
                              : t.status === "NEW"
                                ? "warning"
                                : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {t.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#18181B] truncate">{t.name}</p>
                    <p className="text-xs text-[#78716C] truncate">
                      {t.category} · {t.businessName || t.email}
                    </p>
                    <p className="mt-1.5 text-xs text-[#57534E] line-clamp-2">{t.message}</p>
                    <p className="mt-1.5 text-[11px] text-[#A8A29E] tabular-nums">
                      {new Date(t.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </button>
                );
              })}
              <DataTablePagination
                page={pagination.page}
                pageSize={pageSize}
                totalCount={pagination.totalCount}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
              />
            </CardContent>
          </Card>

          {/* Right Pane: Conversation Detail + Reply Composer */}
          <Card
            className={`lg:col-span-7 ${selected ? "block" : "hidden lg:block"}`}
          >
            <CardContent className="p-5">
              {detailLoading ? (
                <div className="flex items-center justify-center py-16 text-sm text-[#78716C]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading conversation...
                </div>
              ) : !selected ? (
                <div className="py-16 text-center text-sm text-[#78716C]">
                  Select a conversation from the inbox to inspect details and send a reply.
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelected(null)}
                        className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-[#78716C] lg:hidden"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Back to inbox
                      </button>
                      <h2 className="text-base font-bold text-[#18181B]">
                        {selected.referenceId} · {selected.category}
                      </h2>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {selected.name} ({selected.email})
                        {selected.businessName ? ` · ${selected.businessName}` : ""}
                        {selected.phone ? ` · ${selected.phone}` : ""}
                      </p>
                    </div>
                    <Badge variant="outline">{selected.priority} priority</Badge>
                  </div>

                  {/* Conversation Thread */}
                  <div className="space-y-3">
                    <div className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-[#78716C] mb-1.5">
                        <span className="font-semibold text-[#18181B]">
                          {selected.name} (Customer Inquiry)
                        </span>
                        <span className="tabular-nums">
                          {new Date(selected.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-sm leading-6 text-[#18181B] whitespace-pre-wrap">
                        {selected.message}
                      </p>
                    </div>

                    {(selected.messages || []).map((m) => (
                      <div
                        key={m.id}
                        className="rounded-[var(--radius-control)] border border-[#E15A2B]/25 bg-white p-3.5 ml-4"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#78716C] mb-1.5">
                          <span className="font-semibold text-[#E15A2B]">
                            {m.senderName} (Outbound Email)
                          </span>
                          <span className="tabular-nums">
                            {new Date(m.createdAt).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-sm leading-6 text-[#18181B] whitespace-pre-wrap">
                          {m.body}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Outgoing Email Reply Composer */}
                  <form
                    onSubmit={handleSendReply}
                    className="space-y-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5]/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="support-reply" className="text-xs font-semibold">
                        Send Outgoing Email Reply to {selected.email}
                      </Label>
                      <span className="text-[11px] text-[#78716C]">
                        Outbound via Resend · customer replies go to your reply-to inbox
                      </span>
                    </div>
                    <Textarea
                      id="support-reply"
                      rows={4}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write a helpful response to the customer..."
                      className="bg-white"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        aria-label="Status after reply"
                        value={replyNextStatus}
                        onChange={(e) => setReplyNextStatus(e.target.value)}
                        className="h-9 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-xs"
                      >
                        <option value="AWAITING_CUSTOMER">Set status: Awaiting Customer</option>
                        <option value="IN_PROGRESS">Set status: In Progress</option>
                        <option value="RESOLVED">Set status: Resolved</option>
                      </select>
                      <Button
                        type="submit"
                        variant="brand"
                        size="sm"
                        disabled={sendingReply || replyBody.trim().length < 5}
                      >
                        {sendingReply ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Send Reply
                      </Button>
                    </div>
                  </form>

                  {/* Ticket Status, Priority & Internal Notes */}
                  <form onSubmit={handleSaveMeta} className="space-y-3 border-t border-[var(--border)] pt-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Status</Label>
                        <select
                          value={form.status}
                          onChange={(e) => setForm({ ...form, status: e.target.value })}
                          className="flex h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm"
                        >
                          <option value="NEW">New</option>
                          <option value="OPEN">Open</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="AWAITING_CUSTOMER">Awaiting Customer</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="SPAM">Spam</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Priority</Label>
                        <select
                          value={form.priority}
                          onChange={(e) => setForm({ ...form, priority: e.target.value })}
                          className="flex h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm"
                        >
                          <option value="LOW">Low</option>
                          <option value="NORMAL">Normal</option>
                          <option value="HIGH">High</option>
                          <option value="URGENT">Urgent</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Internal Notes (private to Super Admin)</Label>
                      <Textarea
                        rows={2}
                        value={form.internalNotes}
                        onChange={(e) => setForm({ ...form, internalNotes: e.target.value })}
                        placeholder="Add internal triage notes..."
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" variant="outline" size="sm" disabled={saving}>
                        {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                        Save Ticket Metadata
                      </Button>
                    </div>
                  </form>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
