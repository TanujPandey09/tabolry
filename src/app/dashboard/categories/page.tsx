"use client";

import * as React from "react";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  FolderTree,
  Loader2,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { EmptyState, ErrorState, CategoriesSkeleton } from "@/components/ui/states";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";
import {
  formatScheduleWindow,
  getMenuSectionLabel,
  MENU_SECTIONS,
} from "@/lib/menu-schedule";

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
  const [saving, setSaving] = React.useState(false);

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
    setDialogOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || "");
    setMenuSection(cat.menuSection || "ALL_DAY");
    setAvailableFrom(cat.availableFrom || "");
    setAvailableUntil(cat.availableUntil || "");
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        editing ? `/api/categories/${editing.id}` : "/api/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || null,
            menuSection,
            availableFrom: availableFrom.trim() || null,
            availableUntil: availableUntil.trim() || null,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save category");
      toast.success(editing ? "Category updated" : "Category created");
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save category");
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
      toast.success("Suggested categories added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error adding defaults");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat: Category) {
    if (
      !window.confirm(
        `Delete category "${cat.name}"? Menu items in this category will remain intact under Uncategorized.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/categories/${cat.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Category deleted");
      await load();
    } else {
      toast.error("Failed to delete category");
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

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="hidden lg:block">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Menu Categories</h1>
          <p className="text-sm text-stone-500">
            Organize your dishes and control the order sections appear on your digital menu.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center sm:gap-2">
          <Button variant="outline" size="sm" onClick={handleSeedDefaults} disabled={saving} className="rounded-xl bg-white">
            <FolderTree className="h-4 w-4 text-[#E15A2B]" />
            Add Defaults
          </Button>
          <Button size="sm" onClick={openCreate} className="rounded-xl">
            <Plus className="h-4 w-4" />
            New Category
          </Button>
        </div>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree className="h-6 w-6" />}
          title="No categories yet"
          description="Create categories like Starters, Main Course, Beverages, and Desserts to structure your menu."
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleSeedDefaults}>
                Add Suggested Categories
              </Button>
              <Button onClick={openCreate}>Create Category</Button>
            </div>
          }
        />
      ) : (
        <section className="-mx-4 bg-white border-y border-stone-200/80 sm:mx-0 sm:rounded-2xl sm:border sm:shadow-2xs overflow-hidden">
          <ul className="divide-y divide-stone-100">
            {categories.map((cat, idx) => (
              <li
                key={cat.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 lg:px-5 hover:bg-stone-50/70"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-stone-900 truncate">{cat.name}</span>
                    <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-bold text-stone-600 tabular-nums shrink-0">
                      {cat._count.menuItems}
                    </span>
                    {getMenuSectionLabel(cat.menuSection) && (
                      <span className="rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 shrink-0">
                        {getMenuSectionLabel(cat.menuSection)}
                      </span>
                    )}
                    {formatScheduleWindow(cat.availableFrom, cat.availableUntil) && (
                      <span className="rounded-md bg-stone-50 border border-stone-200 px-1.5 py-0.5 text-[10px] font-medium text-stone-600 shrink-0">
                        {formatScheduleWindow(cat.availableFrom, cat.availableUntil)}
                      </span>
                    )}
                  </div>
                  {cat.description && (
                    <p className="mt-0.5 text-xs text-stone-500 truncate">{cat.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 active:scale-95"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 active:scale-95"
                    disabled={idx === categories.length - 1}
                    onClick={() => move(idx, 1)}
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 active:scale-95"
                    onClick={() => openEdit(cat)}
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 active:scale-95"
                    onClick={() => handleDelete(cat)}
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Category" : "New Menu Category"}</DialogTitle>
            <DialogDescription>
              Categories group related dishes together on your digital menu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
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
              <Label htmlFor="cat-desc">Subtitle / description (optional)</Label>
              <Input
                id="cat-desc"
                placeholder="e.g. Served hot from our clay oven"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-section">Menu Section</Label>
              <select
                id="cat-section"
                value={menuSection}
                onChange={(e) => {
                  const next = e.target.value;
                  setMenuSection(next);
                  const preset = MENU_SECTIONS.find((s) => s.id === next);
                  if (preset && !availableFrom && !availableUntil && preset.defaultFrom) {
                    setAvailableFrom(preset.defaultFrom);
                    setAvailableUntil(preset.defaultUntil);
                  }
                }}
                className="h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/20"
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
                <Label htmlFor="cat-from">Available from (optional)</Label>
                <Input
                  id="cat-from"
                  type="time"
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-until">Available until (optional)</Label>
                <Input
                  id="cat-until"
                  type="time"
                  value={availableUntil}
                  onChange={(e) => setAvailableUntil(e.target.value)}
                />
              </div>
            </div>
            <p className="text-[11px] text-stone-500">
              Leave times blank to keep this category available all day. Time windows follow your
              restaurant timezone in Profile settings.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
