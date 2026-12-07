"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Search, Shield, Loader2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { TableSkeleton, ErrorState } from "@/components/ui/states";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "RESTAURANT_OWNER";
  isActive: boolean;
  createdAt: string;
  memberships: Array<{
    id: string;
    role: string;
    restaurant: { id: string; name: string; slug: string; status: string };
  }>;
}

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<AdminUserRow[]>([]);
  const [totalCount, setTotalCount] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [activeSuperAdminCount, setActiveSuperAdminCount] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 250);
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [page, setPage] = React.useState(1);

  const [targetUser, setTargetUser] = React.useState<AdminUserRow | null>(null);
  const [reason, setReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, statusFilter]);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("limit", "25");
      if (debouncedSearch) qs.set("search", debouncedSearch);
      if (roleFilter !== "ALL") qs.set("role", roleFilter);
      if (statusFilter !== "ALL") qs.set("status", statusFilter);

      const res = await fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load users");
      setUsers(json.users || []);
      setTotalCount(json.pagination?.totalCount ?? 0);
      setTotalPages(json.pagination?.totalPages ?? 1);
      setActiveSuperAdminCount(json.activeSuperAdminCount ?? 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleConfirmStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!targetUser) return;
    setSaving(true);
    try {
      const nextActive = !targetUser.isActive;
      const res = await fetch(`/api/admin/users/${targetUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive, reason: reason.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update user");
      toast.success(nextActive ? "User account reactivated" : "User account deactivated");
      setTargetUser(null);
      setReason("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update user");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#18181B]">
            Users &amp; RBAC ({totalCount})
          </h1>
          <p className="mt-0.5 text-sm text-[#57534E]">
            Platform roles are strictly separated from restaurant memberships. Last Super Admin is protected.
          </p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5">
          <Shield className="h-3.5 w-3.5 text-[#E15A2B]" />
          {activeSuperAdminCount} active Super Admin(s)
        </Badge>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by platform role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="flex min-h-[44px] sm:min-h-0 sm:h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm text-[#18181B]"
        >
          <option value="ALL">All platform roles</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="RESTAURANT_OWNER">Restaurant Owner / Staff</option>
        </select>
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="flex min-h-[44px] sm:min-h-0 sm:h-10 w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-3 text-sm text-[#18181B]"
        >
          <option value="ALL">All account statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Deactivated</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : users.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#57534E]">
            No users match your search or filters.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile Cards (< lg) */}
          <div className="space-y-3 lg:hidden">
            {users.map((u) => (
              <Card key={u.id}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#18181B]">{u.name}</p>
                      <p className="truncate text-xs text-[#57534E]">{u.email}</p>
                    </div>
                    <Badge variant={u.isActive ? "success" : "destructive"} className="shrink-0">
                      {u.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge variant={u.role === "SUPER_ADMIN" ? "default" : "secondary"}>
                      {u.role}
                    </Badge>
                    {u.memberships.map((m) => (
                      <Link
                        key={m.id}
                        href={`/admin/restaurants/${m.restaurant.id}`}
                        className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] px-2 py-0.5 text-[#18181B] hover:border-[#E15A2B]"
                      >
                        {m.restaurant.name} ({m.role})
                      </Link>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-xs text-[#78716C]">
                    <span>Joined {new Date(u.createdAt).toLocaleDateString("en-IN")}</span>
                    <Button
                      size="sm"
                      variant={u.isActive ? "outline" : "brand"}
                      onClick={() => setTargetUser(u)}
                    >
                      {u.isActive ? "Deactivate" : "Reactivate"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table (lg+) */}
          <Card className="hidden overflow-hidden lg:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAF8F5]">
                    <TableHead>User</TableHead>
                    <TableHead>Platform Role</TableHead>
                    <TableHead>Restaurant Memberships</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Created</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id} className="hover:bg-[#FAF8F5]/60">
                      <TableCell>
                        <p className="font-semibold text-[#18181B]">{u.name}</p>
                        <p className="text-xs text-[#78716C]">{u.email}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.role === "SUPER_ADMIN" ? "default" : "secondary"}>
                          {u.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {u.memberships.length === 0 ? (
                          <span className="text-xs text-[#78716C]">None</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {u.memberships.map((m) => (
                              <Link
                                key={m.id}
                                href={`/admin/restaurants/${m.restaurant.id}`}
                                className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[#FAF8F5] px-2 py-0.5 text-xs font-medium text-[#18181B] hover:border-[#E15A2B]"
                              >
                                {m.restaurant.name} · {m.role}
                              </Link>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.isActive ? "success" : "destructive"}>
                          {u.isActive ? "Active" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs text-[#78716C] tabular-nums">
                        {new Date(u.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant={u.isActive ? "outline" : "brand"}
                          onClick={() => setTargetUser(u)}
                        >
                          {u.isActive ? "Deactivate" : "Reactivate"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[#57534E]">
              <span>
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Confirm Deactivate / Reactivate Modal */}
      <Dialog open={Boolean(targetUser)} onOpenChange={(o) => !o && !saving && setTargetUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {targetUser?.isActive ? `Deactivate ${targetUser.name}?` : `Reactivate ${targetUser?.name}?`}
            </DialogTitle>
            <DialogDescription>
              {targetUser?.isActive
                ? "Deactivating immediately blocks API access and session authentication for this user without deleting their records."
                : "Reactivating restores sign-in access for this account."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmStatus} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="user-reason">Reason (required) *</Label>
              <Textarea
                id="user-reason"
                rows={3}
                required
                minLength={5}
                placeholder="Enter a clear administrative reason..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTargetUser(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={targetUser?.isActive ? "destructive" : "brand"}
                disabled={saving}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {targetUser?.isActive ? "Confirm Deactivation" : "Confirm Reactivation"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
