"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ExternalLink, Loader2, Palette } from "@/components/ui/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  DataTableToolbar,
  DataTablePagination,
  DataTableEmptyState,
  DataTableErrorState,
  DataTableSkeleton,
  type PaginationMeta,
} from "@/components/ui/data-table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface BrandingRow {
  id: string;
  name: string;
  slug: string;
  primaryColor: string;
  template: string;
  menuMode: string;
  subscription: { status: string; plan: { name: string } } | null;
  entitlement: {
    canRemoveAttribution: boolean;
    canUseAdvancedQrTemplates: boolean;
    canUseCustomFavicon: boolean;
    canUseCustomDomain: boolean;
    customDomain: string | null;
    customDomainStatus: string;
    customDomainError: string | null;
    qrTemplate: string;
    customQrHeading: string | null;
    reason: string | null;
  } | null;
}

export default function AdminBrandingPage() {
  const [rows, setRows] = React.useState<BrandingRow[]>([]);
  const [pagination, setPagination] = React.useState<PaginationMeta>({
    page: 1,
    limit: 25,
    totalCount: 0,
    totalPages: 1,
  });
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [editing, setEditing] = React.useState<BrandingRow | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    canRemoveAttribution: false,
    canUseAdvancedQrTemplates: false,
    canUseCustomFavicon: false,
    canUseCustomDomain: false,
    customDomain: "",
    qrTemplate: "CLASSIC",
    customQrHeading: "",
    reason: "",
  });

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (debouncedSearch) qs.set("search", debouncedSearch);
      const res = await fetch(`/api/admin/branding?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load branding records");
      setRows(json.restaurants || []);
      if (json.pagination) setPagination(json.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch]);

  React.useEffect(() => {
    void load();
  }, [load]);

  function openEdit(r: BrandingRow) {
    setEditing(r);
    setForm({
      canRemoveAttribution: r.entitlement?.canRemoveAttribution ?? false,
      canUseAdvancedQrTemplates: r.entitlement?.canUseAdvancedQrTemplates ?? false,
      canUseCustomFavicon: r.entitlement?.canUseCustomFavicon ?? false,
      canUseCustomDomain: r.entitlement?.canUseCustomDomain ?? false,
      customDomain: r.entitlement?.customDomain ?? "",
      qrTemplate: r.entitlement?.qrTemplate ?? "CLASSIC",
      customQrHeading: r.entitlement?.customQrHeading ?? "",
      reason: "",
    });
  }

  async function handleVerifyDomain(restaurantId: string, domain: string) {
    setVerifyingId(restaurantId);
    try {
      const res = await fetch(`/api/admin/branding/${restaurantId}/verify-domain`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "DNS verification failed");
      if (json.verified) {
        toast.success(`${domain} verified via DNS`);
      } else {
        toast.warning(json.error || `DNS CNAME not yet pointing to cname.vercel-dns.com`);
      }
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "DNS check failed");
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/branding/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save entitlements");
      toast.success(`Branding entitlements updated for ${editing.name}`);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
          Branding &amp; White-Label Control
        </h1>
        <p className="mt-0.5 text-sm text-[#57534E]">
          Manage restaurant branding, QR templates, white-label entitlements, and custom domain DNS verification.
        </p>
      </div>

      <DataTableToolbar
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search restaurant or slug..."
        onRefresh={() => void load()}
        refreshing={loading}
      />

      {loading ? (
        <DataTableSkeleton />
      ) : error ? (
        <DataTableErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <DataTableEmptyState title="No restaurants found" />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF8F5]">
                  <TableHead>Restaurant</TableHead>
                  <TableHead>Brand &amp; Menu</TableHead>
                  <TableHead>QR Template</TableHead>
                  <TableHead>White-Label Entitlements</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <p className="font-semibold text-[#18181B]">{r.name}</p>
                      <p className="font-mono text-xs text-[#78716C]">/menu/{r.slug}</p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded border"
                          style={{ backgroundColor: r.primaryColor }}
                        />
                        {r.template} · {r.menuMode}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {r.entitlement?.qrTemplate || "CLASSIC"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={r.entitlement?.canRemoveAttribution ? "success" : "secondary"}>
                          {r.entitlement?.canRemoveAttribution ? "No Attribution" : "Tablory Badge"}
                        </Badge>
                        {r.entitlement?.canUseAdvancedQrTemplates && (
                          <Badge variant="outline">Pro QR</Badge>
                        )}
                        {r.entitlement?.customDomain && (
                          <Badge
                            variant={
                              r.entitlement.customDomainStatus === "VERIFIED"
                                ? "success"
                                : r.entitlement.customDomainStatus === "FAILED"
                                  ? "destructive"
                                  : "warning"
                            }
                          >
                            {r.entitlement.customDomain} · {r.entitlement.customDomainStatus}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {r.entitlement?.customDomain && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={verifyingId === r.id}
                            onClick={() =>
                              void handleVerifyDomain(r.id, r.entitlement!.customDomain!)
                            }
                          >
                            {verifyingId === r.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            Verify DNS
                          </Button>
                        )}
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/menu/${r.slug}`} target="_blank">
                            <ExternalLink className="h-3.5 w-3.5" />
                            Preview
                          </Link>
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => openEdit(r)}>
                          <Palette className="h-3.5 w-3.5" />
                          Entitlements
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          {editing && (
            <>
              <DialogHeader>
                <DialogTitle>White-Label Entitlements — {editing.name}</DialogTitle>
                <DialogDescription>
                  All entitlement changes are enforced server-side and recorded in Audit Logs.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-2.5">
                    <span className="text-xs font-medium">Remove &ldquo;Powered by Tablory&rdquo;</span>
                    <Switch
                      checked={form.canRemoveAttribution}
                      onCheckedChange={(v) => setForm({ ...form, canRemoveAttribution: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-2.5">
                    <span className="text-xs font-medium">Advanced QR Templates (Modern/Minimal/Luxury)</span>
                    <Switch
                      checked={form.canUseAdvancedQrTemplates}
                      onCheckedChange={(v) => setForm({ ...form, canUseAdvancedQrTemplates: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-2.5">
                    <span className="text-xs font-medium">Custom Guest Favicon &amp; Metadata</span>
                    <Switch
                      checked={form.canUseCustomFavicon}
                      onCheckedChange={(v) => setForm({ ...form, canUseCustomFavicon: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-2.5">
                    <span className="text-xs font-medium">White-Label Custom Domain</span>
                    <Switch
                      checked={form.canUseCustomDomain}
                      onCheckedChange={(v) => setForm({ ...form, canUseCustomDomain: v })}
                    />
                  </div>
                </div>

                {form.canUseCustomDomain && (
                  <div className="space-y-1.5">
                    <Label>Custom Domain Hostname</Label>
                    <Input
                      placeholder="menu.yourrestaurant.com"
                      value={form.customDomain}
                      onChange={(e) => setForm({ ...form, customDomain: e.target.value })}
                    />
                    <p className="text-[11px] text-[#78716C]">
                      Ask the restaurant to point a CNAME record to <code className="font-mono">cname.vercel-dns.com</code>, then click Verify DNS.
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label>Default QR Standee Template</Label>
                  <select
                    value={form.qrTemplate}
                    onChange={(e) => setForm({ ...form, qrTemplate: e.target.value })}
                    className="flex h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm"
                  >
                    <option value="CLASSIC">Classic</option>
                    <option value="MODERN">Modern</option>
                    <option value="MINIMAL">Minimal</option>
                    <option value="LUXURY">Luxury</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Audit Reason *</Label>
                  <Input
                    required
                    minLength={5}
                    placeholder="e.g. Approved pilot white-label entitlement"
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="brand" disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Entitlements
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
