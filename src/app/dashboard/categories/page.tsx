"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  FolderTree,
  Loader2,
  Clock,
  ChevronDown,
  ChevronRight,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState, ErrorState, CategoriesSkeleton } from "@/components/ui/states";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";
import {
  formatScheduleWindow,
  getMenuSectionLabel,
  MENU_SECTIONS,
} from "@/lib/menu-schedule";
import { cn } from "@/lib/utils";
import { useActiveRestaurant } from "@/components/layout/restaurant-context";

interface Category {
  id: string;
  name: string;
  description: string | null;
  menuSection?: string | null;
  availableFrom?: string | null;
  availableUntil?: string | null;
  displayOrder: number;
  isActive: boolean;
  _count: { menuItems: number };
}

export default function CategoriesPage() {
  const activeRestaurant = useActiveRestaurant();
  const initialCats = getCachedData<{ categories: Category[] }>("/api/categories");
  const [categories, setCategories] = React.useState<Category[]>(initialCats?.categories || []);
  const [loading, setLoading] = React.useState(!initialCats);
  const [error, setError] = React.useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [menuSection, setMenuSection] = React.useState("ALL_DAY");
  const [availableFrom, setAvailableFrom] = React.useState("");
  const [availableUntil, setAvailableUntil] = React.useState("");
  const [scheduleExpanded, setScheduleExpanded] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Safe Category Deletion Dialog state
  const [deleteTarget, setDeleteTarget] = React.useState<Category | null>(null);
  const [reassignTargetId, setReassignTargetId] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    const cached = getCachedData<{ categories: Category[] }>("/api/categories");
    if (!cached) setLoading(true);
    setError(null);
    try {
      const json = await fetchCachedJson<{ categories: Category[] }>("/api/categories", {
        force: true,
      });
      setCategories(json.categories || []);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load categories");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setMenuSection("ALL_DAY");
    setAvailableFrom("");
    setAvailableUntil("");
    setScheduleExpanded(false);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || "");
    setMenuSection(cat.menuSection || "ALL_DAY");
    setAvailableFrom(cat.availableFrom || "");
    setAvailableUntil(cat.availableUntil || "");
    setScheduleExpanded(Boolean(cat.availableFrom || cat.availableUntil || (cat.menuSection && cat.menuSection !== "ALL_DAY")));
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Category name is required.");
      return;
    }

    const fromVal = availableFrom.trim();
    const untilVal = availableUntil.trim();
    if ((fromVal && !untilVal) || (!fromVal && untilVal)) {
      setFormError("Provide both Available from and Available until times, or leave both blank for All Day.");
      setScheduleExpanded(true);
      return;
    }

    const duplicate = categories.find(
      (c) =>
        c.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
        c.id !== editing?.id
    );
    if (duplicate) {
      setFormError(`A category named "${duplicate.name}" already exists.`);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/categories/${editing.id}` : "/api/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmedName,
            description: description.trim() || null,
            menuSection,
            availableFrom: fromVal || null,
            availableUntil: untilVal || null,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save category");
      toast.success(editing ? "Category updated" : "Category created");
      setDialogOpen(false);
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save category";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleSeedDefaults() {
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seedDefaults: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setCategories(json.categories);
      toast.success("Default categories added without overwriting existing ones");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error adding default categories");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const url = reassignTargetId
        ? `/api/categories/${deleteTarget.id}?reassignTo=${encodeURIComponent(reassignTargetId)}`
        : `/api/categories/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to delete category");
      toast.success(
        reassignTargetId
          ? `Deleted "${deleteTarget.name}" and reassigned its dishes`
          : `Deleted "${deleteTarget.name}"`
      );
      setDeleteTarget(null);
      setReassignTargetId("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete category");
    } finally {
      setDeleting(false);
    }
  }

  async function move(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setCategories(reordered);

    const res = await fetch("/api/categories/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
    });
    if (!res.ok) {
      toast.error("Failed to reorder categories");
      await load();
    }
  }

  if (loading) return <CategoriesSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const otherCategoriesForDelete = deleteTarget
    ? categories.filter((c) => c.id !== deleteTarget.id)
    : [];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Menu Categories"
        description="Organize your dishes and control the exact order sections appear on your digital menu."
        secondaryActions={
          categories.length > 0 ? (
            <Button variant="outline" size="sm" onClick={handleSeedDefaults} disabled={saving}>
              <FolderTree className="h-4 w-4 text-[#E15A2B]" />
              Add Default Categories
            </Button>
          ) : undefined
        }
        primaryAction={
          <Button size="sm" variant="brand" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Category
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-6 w-6" />}
          title="No categories yet"
          description="Create categories like Starters, Main Course, Beverages, and Desserts to structure your menu."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="brand" onClick={handleSeedDefaults} disabled={saving}>
                Add Default Categories
              </Button>
              <Button variant="outline" onClick={openCreate}>
                New Category
              </Button>
            </div>
          }
        />
      ) : (
        <section className="min-w-0 overflow-hidden rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white">
          <div className="hidden grid-cols-[1fr_110px_180px_140px] items-center border-b border-[#E7E2DD] bg-[#FAF8F5] px-5 py-2.5 text-xs font-semibold text-[#57534E] md:grid">
            <span>Category</span>
            <span>Dishes</span>
            <span>Schedule</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-[#E7E2DD]">
            {categories.map((cat, idx) => {
              const sectionLabel = getMenuSectionLabel(cat.menuSection);
              const windowLabel = formatScheduleWindow(cat.availableFrom, cat.availableUntil);
              const isEmpty = cat._count.menuItems === 0;

              return (
                <li
                  key={cat.id}
                  className="px-3.5 py-3 hover:bg-[#FAF8F5]/70 md:grid md:grid-cols-[1fr_110px_180px_140px] md:items-center md:gap-3 md:px-5 md:py-3.5"
                >
                  {/* Mobile Compact Native Row (< md) */}
                  <div className="flex items-center gap-2.5 md:hidden">
                    <div className="flex shrink-0 flex-col gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => move(idx, -1)}
                        aria-label={`Move ${cat.name} up`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => move(idx, 1)}
                        aria-label={`Move ${cat.name} down`}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <Link
                      href={`/dashboard/menu?category=${cat.id}`}
                      className="min-w-0 flex-1 py-0.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-[#18181B]">
                          {cat.name}
                        </span>
                        {sectionLabel && (
                          <span className="shrink-0 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            {sectionLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-[#78716C] tabular-nums">
                        <span className={isEmpty ? "text-[#78716C]" : "font-medium text-[#57534E]"}>
                          {cat._count.menuItems} {cat._count.menuItems === 1 ? "dish" : "dishes"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{windowLabel || "All day"}</span>
                      </p>
                    </Link>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)]"
                        onClick={() => openEdit(cat)}
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Pencil className="h-4 w-4 text-[#57534E]" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)]"
                        onClick={() => {
                          setDeleteTarget(cat);
                          setReassignTargetId("");
                        }}
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="h-4 w-4 text-[#DC2626]" />
                      </Button>
                    </div>
                  </div>

                  {/* Desktop 4-Column Row (md+) */}
                  <div className="hidden min-w-0 md:block">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/menu?category=${cat.id}`}
                        className="group inline-flex items-center gap-1 font-semibold text-sm text-[#18181B] hover:text-[#C94A1E]"
                      >
                        <span className="truncate">{cat.name}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#78716C] opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                      {sectionLabel && (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          {sectionLabel}
                        </span>
                      )}
                    </div>
                    {cat.description ? (
                      <p className="mt-0.5 truncate text-xs text-[#78716C]">{cat.description}</p>
                    ) : isEmpty ? (
                      <p className="mt-0.5 text-xs text-[#78716C]">
                        Empty category — hidden on guest menu until dishes are added
                      </p>
                    ) : null}
                  </div>

                  <div className="hidden md:block">
                    <Link
                      href={`/dashboard/menu?category=${cat.id}`}
                      className={cn(
                        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums transition-colors",
                        isEmpty
                          ? "border-[#E7E2DD] bg-[#FAF8F5] text-[#78716C] hover:border-stone-300"
                          : "border-[#E7E2DD] bg-white text-[#18181B] hover:border-[#E15A2B] hover:text-[#C94A1E]"
                      )}
                    >
                      {cat._count.menuItems} {cat._count.menuItems === 1 ? "dish" : "dishes"}
                    </Link>
                  </div>

                  <div className="hidden items-center gap-1.5 text-xs text-[#57534E] md:flex">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                    <span>{windowLabel || "All day"}</span>
                  </div>

                  <div className="hidden items-center justify-end gap-0.5 shrink-0 md:flex">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={idx === categories.length - 1}
                      onClick={() => move(idx, 1)}
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(cat)}
                      title="Edit category"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setDeleteTarget(cat);
                        setReassignTargetId("");
                      }}
                      title="Delete category"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Create / Edit Category Dialog with Progressive Schedule Disclosure */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Category" : "New Menu Category"}</DialogTitle>
            <DialogDescription>
              Categories group related dishes and match the section order on your guest QR menu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900">
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category name *</Label>
              <Input
                id="cat-name"
                required
                placeholder="e.g. Starters"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description (optional)</Label>
              <Input
                id="cat-desc"
                placeholder="e.g. Served hot from our clay oven"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Progressive Disclosure: Optional Availability Schedule */}
            <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
              <button
                type="button"
                onClick={() => setScheduleExpanded((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#E15A2B]" />
                  <span>Availability schedule</span>
                  <span className="text-xs font-normal text-[#78716C]">
                    ({formatScheduleWindow(availableFrom, availableUntil) || "All day"})
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-[#78716C] transition-transform",
                    scheduleExpanded && "rotate-180"
                  )}
                />
              </button>

              {scheduleExpanded && (
                <div className="space-y-3 border-t border-[#E7E2DD] bg-[#FAF8F5]/60 p-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cat-section">Menu section</Label>
                    <select
                      id="cat-section"
                      value={menuSection}
                      onChange={(e) => {
                        const next = e.target.value;
                        setMenuSection(next);
                        const preset = MENU_SECTIONS.find((s) => s.id === next);
                        if (next === "ALL_DAY") {
                          setAvailableFrom("");
                          setAvailableUntil("");
                        } else if (preset && preset.defaultFrom) {
                          setAvailableFrom(preset.defaultFrom);
                          setAvailableUntil(preset.defaultUntil);
                        }
                      }}
                      className="h-10 w-full rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
                    >
                      {MENU_SECTIONS.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="cat-from">Available from</Label>
                      <Input
                        id="cat-from"
                        type="time"
                        value={availableFrom}
                        onChange={(e) => setAvailableFrom(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cat-until">Available until</Label>
                      <Input
                        id="cat-until"
                        type="time"
                        value={availableUntil}
                        onChange={(e) => setAvailableUntil(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#78716C]">
                    <span>
                      Uses restaurant timezone ({activeRestaurant?.timezone || "Asia/Kolkata"}).
                      Overnight windows (e.g. 19:00–02:00) are supported.
                    </span>
                    {(availableFrom || availableUntil) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuSection("ALL_DAY");
                          setAvailableFrom("");
                          setAvailableUntil("");
                        }}
                        className="shrink-0 font-semibold text-[#C94A1E] hover:underline cursor-pointer"
                      >
                        Reset to All Day
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Category Deletion Modal with Dish Count & Reassignment */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && !deleting && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{deleteTarget?.name}&rdquo;?</DialogTitle>
            <DialogDescription>
              {deleteTarget && deleteTarget._count.menuItems > 0
                ? `This category currently contains ${deleteTarget._count.menuItems} ${
                    deleteTarget._count.menuItems === 1 ? "dish" : "dishes"
                  }. Dishes will never be deleted — choose where to move them below.`
                : "This category contains 0 dishes and can be removed safely."}
            </DialogDescription>
          </DialogHeader>

          {deleteTarget && deleteTarget._count.menuItems > 0 && (
            <div className="space-y-2 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3.5">
              <Label htmlFor="reassign-cat" className="text-xs font-semibold text-[#18181B]">
                What should happen to these {deleteTarget._count.menuItems} dishes?
              </Label>
              <select
                id="reassign-cat"
                value={reassignTargetId}
                onChange={(e) => setReassignTargetId(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
              >
                <option value="">Leave as Uncategorized</option>
                {otherCategoriesForDelete.map((c) => (
                  <option key={c.id} value={c.id}>
                    Move to {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={confirmDelete}
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
