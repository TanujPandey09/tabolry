"use client";

import * as React from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  UtensilsCrossed,
  Loader2,
  ArrowUp,
  ArrowDown,
  Filter,
  Check,
  Globe,
  Sparkles,
  X,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { MultiImageUpload } from "@/components/ui/multi-image-upload";
import { AiMenuImport } from "@/components/menu/ai-menu-import";
import { LanguageManagerDialog } from "@/components/menu/language-manager-dialog";
import { VariantModifierEditor } from "@/components/menu/variant-modifier-editor";
import type { MenuItemVariant, ModifierGroup } from "@/lib/menu-variants";
import { DISH_TAGS, type DishTagId } from "@/lib/menu-schedule";
import { DietaryIndicator, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { formatCurrency } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";
import { useActiveRestaurant } from "@/components/layout/restaurant-context";

interface Category {
  id: string;
  name: string;
}

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  galleryImages?: string[];
  price: number;
  servingSize?: string | null;
  variants?: MenuItemVariant[];
  modifierGroups?: ModifierGroup[];
  categoryId: string | null;
  dietaryType: "VEG" | "NON_VEG" | "EGG" | "UNKNOWN";
  tags?: string[];
  isAvailable: boolean;
  displayOrder: number;
  category: { id: string; name: string } | null;
}

export default function MenuManagementPage() {
  const activeRestaurant = useActiveRestaurant();
  const cachedItems = getCachedData<{ items: MenuItem[] }>("/api/menu-items");
  const cachedCats = getCachedData<{ categories: Category[] }>("/api/categories");
  const [items, setItems] = React.useState<MenuItem[]>(cachedItems?.items || []);
  const [categories, setCategories] = React.useState<Category[]>(cachedCats?.categories || []);
  const [currency, setCurrency] = React.useState(activeRestaurant?.currency || "INR");
  const [loading, setLoading] = React.useState(!cachedItems);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (activeRestaurant?.currency) setCurrency(activeRestaurant.currency);
  }, [activeRestaurant?.currency]);

  // Filters
  const [search, setSearch] = React.useState("");
  const [filterCategory, setFilterCategory] = React.useState("ALL");
  const [filterDiet, setFilterDiet] = React.useState("ALL");
  const [categorySheetOpen, setCategorySheetOpen] = React.useState(false);

  // Modal state
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [aiImportOpen, setAiImportOpen] = React.useState(false);
  const [languageManagerOpen, setLanguageManagerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MenuItem | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    name: "",
    description: "",
    price: "",
    servingSize: "",
    variants: [] as MenuItemVariant[],
    modifierGroups: [] as ModifierGroup[],
    categoryId: "",
    dietaryType: "VEG" as "VEG" | "NON_VEG" | "EGG" | "UNKNOWN",
    tags: [] as DishTagId[],
    photos: [] as string[],
    isAvailable: true,
  });

  const loadAll = React.useCallback(async (silent = false) => {
    const hasCache = Boolean(getCachedData("/api/menu-items"));
    if (!silent && !hasCache) setLoading(true);
    setError(null);
    try {
      const [itemsJson, catJson] = await Promise.all([
        fetchCachedJson<{ items: MenuItem[] }>("/api/menu-items", { force: true }),
        fetchCachedJson<{ categories: Category[] }>("/api/categories", { force: true }),
      ]);
      setItems(itemsJson.items || []);
      setCategories(catJson.categories || []);
    } catch (err) {
      if (!hasCache) {
        setError(err instanceof Error ? err.message : "Failed to load menu");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadAll();
  }, [loadAll]);

  function openCreate() {
    setEditing(null);
    setForm({
      name: "",
      description: "",
      price: "",
      servingSize: "",
      variants: [],
      modifierGroups: [],
      categoryId: categories[0]?.id || "",
      dietaryType: "VEG",
      tags: [],
      photos: [],
      isAvailable: true,
    });
    setDialogOpen(true);
  }

  function openEdit(item: MenuItem) {
    setEditing(item);
    const combinedPhotos = [
      ...(item.imageUrl ? [item.imageUrl] : []),
      ...(item.galleryImages || []),
    ].slice(0, 4);
    setForm({
      name: item.name,
      description: item.description || "",
      price: String(item.price),
      servingSize: item.servingSize || "",
      variants: item.variants || [],
      modifierGroups: item.modifierGroups || [],
      categoryId: item.categoryId || "",
      dietaryType: item.dietaryType,
      tags: (item.tags || []) as DishTagId[],
      photos: combinedPhotos,
      isAvailable: item.isAvailable,
    });
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanVariants = form.variants.filter((v) => v.label.trim().length > 0);
      const cleanGroups = form.modifierGroups
        .map((g) => ({
          ...g,
          name: g.name.trim(),
          options: g.options.filter((o) => o.label.trim().length > 0),
        }))
        .filter((g) => g.name.length > 0 && g.options.length > 0);

      const basePriceNum =
        form.price.trim() !== ""
          ? Number(form.price)
          : cleanVariants.length > 0
            ? Math.min(...cleanVariants.map((v) => v.price))
            : 0;

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: basePriceNum,
        servingSize: form.servingSize.trim() || null,
        variants: cleanVariants,
        modifierGroups: cleanGroups,
        categoryId: form.categoryId || null,
        dietaryType: form.dietaryType,
        tags: form.tags,
        imageUrl: form.photos[0] || null,
        galleryImages: form.photos.slice(1),
        isAvailable: form.isAvailable,
      };

      const res = await fetch(
        editing ? `/api/menu-items/${editing.id}` : "/api/menu-items",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save item");

      toast.success(
        editing
          ? "Item updated — changes are live on your QR menu"
          : "Menu item added"
      );
      if (json.item) {
        if (editing) {
          setItems((prev) =>
            prev.map((i) => (i.id === json.item.id ? json.item : i))
          );
        } else {
          setItems((prev) => [...prev, json.item]);
        }
      }
      setDialogOpen(false);
      void loadAll(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save item");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item: MenuItem) {
    const next = !item.isAvailable;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, isAvailable: next } : i))
    );
    const res = await fetch(`/api/menu-items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: next }),
    });
    if (!res.ok) {
      toast.error("Failed to update availability");
      void loadAll(true);
    } else {
      toast.success(next ? `${item.name} marked Available` : `${item.name} marked Sold Out`);
    }
  }

  async function handleDelete(item: MenuItem) {
    if (!window.confirm(`Delete "${item.name}" from your menu?`)) return;
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    const res = await fetch(`/api/menu-items/${item.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Menu item deleted");
      void loadAll(true);
    } else {
      toast.error("Failed to delete item");
      void loadAll(true);
    }
  }

  async function reorderItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setItems(next);

    const res = await fetch("/api/menu-items/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: next.map((i) => i.id) }),
    });
    if (!res.ok) {
      toast.error("Failed to reorder items");
      void loadAll(true);
    }
  }

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const matchSearch =
        !q ||
        it.name.toLowerCase().includes(q) ||
        (it.description && it.description.toLowerCase().includes(q));
      const matchCat =
        filterCategory === "ALL" ||
        (filterCategory === "uncategorized"
          ? !it.categoryId
          : it.categoryId === filterCategory);
      const matchDiet = filterDiet === "ALL" || it.dietaryType === filterDiet;
      return matchSearch && matchCat && matchDiet;
    });
  }, [items, search, filterCategory, filterDiet]);

  if (loading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  const isFiltered = search.trim() !== "" || filterCategory !== "ALL" || filterDiet !== "ALL";

  const activeCategoryLabel =
    filterCategory === "ALL"
      ? "Category"
      : filterCategory === "uncategorized"
        ? "Uncategorized"
        : categories.find((c) => c.id === filterCategory)?.name || "Category";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Desktop Header */}
      <div className="hidden lg:flex lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Menu Management</h1>
          <p className="text-sm text-stone-500">
            Add dishes, update prices, and toggle availability — changes reflect immediately on all
            QR codes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLanguageManagerOpen(true)}
          >
            <Globe className="h-4 w-4" />
            Languages
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAiImportOpen(true)}
          >
            <Sparkles className="h-4 w-4" />
            Import from Photo/PDF
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Menu Item
          </Button>
        </div>
      </div>

      {/* Flipkart-Style Fixed Sticky Search & Filter Bar (Mobile/Tablet) + Single-Row Toolbar (Desktop) */}
      <div className="sticky top-[var(--dashboard-mobile-header-height)] lg:static z-20 -mx-4 px-4 py-2.5 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80 sm:mx-0 sm:px-0 lg:py-0 lg:bg-transparent lg:border-0 space-y-2.5 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3">
        <div className="flex items-center gap-2 lg:flex-1 lg:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <Input
              placeholder="Search dishes..."
              className="pl-9 pr-8 rounded-xl bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setLanguageManagerOpen(true)}
            className="shrink-0 h-10 rounded-xl px-3 lg:hidden"
            aria-label="Manage menu languages"
          >
            <Globe className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAiImportOpen(true)}
            className="shrink-0 h-10 rounded-xl px-3 lg:hidden"
            aria-label="Import menu from photo or PDF"
          >
            <Sparkles className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={openCreate} className="hidden sm:inline-flex lg:hidden shrink-0 h-10 rounded-xl">
            <Plus className="h-4 w-4" />
            Add Dish
          </Button>
        </div>

        {/* Horizontal Filter Pill Strip (No Raw Mobile <select>) */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
          {/* Category Bottom-Sheet Trigger (Flipkart-style) */}
          <button
            type="button"
            onClick={() => setCategorySheetOpen(true)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
              filterCategory !== "ALL"
                ? "border-[#E15A2B] bg-[#E15A2B]/10 text-[#C94A1E]"
                : "border-stone-200 bg-white text-stone-700"
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>{activeCategoryLabel}</span>
          </button>

          {[
            { id: "ALL", label: "All Diet" },
            { id: "VEG", label: "Veg", dot: "bg-emerald-600" },
            { id: "NON_VEG", label: "Non-Veg", dot: "bg-red-600" },
            { id: "EGG", label: "Egg", dot: "bg-amber-500" },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setFilterDiet(d.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                filterDiet === d.id
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-200 bg-white text-stone-700"
              }`}
            >
              {d.dot && <span className={`h-2 w-2 rounded-full ${d.dot}`} />}
              <span>{d.label}</span>
            </button>
          ))}

          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilterCategory("ALL");
                setFilterDiet("ALL");
              }}
              className="shrink-0 rounded-full px-2.5 py-1.5 text-xs font-bold text-[#E15A2B] active:scale-95 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Mobile Floating + Add Dish FAB (Thumb-Reachable) */}
      <button
        type="button"
        onClick={openCreate}
        className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-1.5 rounded-full bg-[#E15A2B] px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-orange-950/20 active:scale-95 transition-transform sm:hidden cursor-pointer"
      >
        <Plus className="h-4 w-4" />
        <span>Add Dish</span>
      </button>

      {/* Native Category Filter Bottom Sheet */}
      <Dialog open={categorySheetOpen} onOpenChange={setCategorySheetOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Filter by Category</DialogTitle>
            <DialogDescription>Select a menu category to filter dishes</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 pt-1 max-h-[55dvh] overflow-y-auto">
            {[
              { id: "ALL", name: "All Categories" },
              ...categories,
              { id: "uncategorized", name: "Uncategorized" },
            ].map((cat) => {
              const selected = filterCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setFilterCategory(cat.id);
                    setCategorySheetOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer ${
                    selected
                      ? "border-[#E15A2B] bg-[#E15A2B]/8 text-[#C94A1E]"
                      : "border-stone-200/80 bg-white text-stone-800 hover:bg-stone-50"
                  }`}
                >
                  <span>{cat.name}</span>
                  {selected && <Check className="h-4 w-4 text-[#E15A2B]" />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="h-6 w-6" />}
          title={items.length === 0 ? "Your menu is empty" : "No matching items"}
          description={
            items.length === 0
              ? "Add your first dish with INR price and Veg/Non-Veg indicator."
              : "Try adjusting your search or filter criteria."
          }
          action={
            items.length === 0 ? (
              <Button onClick={openCreate}>Add First Menu Item</Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Mobile Flat Divided Dish List (Less Cards, Higher Density & Faster Actions) */}
          <div className="-mx-4 bg-white border-y border-stone-200/80 divide-y divide-stone-100 md:hidden">
            {filteredItems.map((item, idx) => (
              <div key={item.id} className="px-4 py-3.5 space-y-2.5">
                <div className="flex items-start gap-3">
                  {item.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-14 w-14 shrink-0 rounded-xl border border-stone-200/80 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
                      <UtensilsCrossed className="h-5 w-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <DietaryIndicator type={item.dietaryType} />
                        <p className="font-bold text-stone-900 text-sm truncate">{item.name}</p>
                      </div>
                      <span className="shrink-0 text-sm font-black text-stone-900 tabular-nums">
                        {formatCurrency(item.price, currency)}
                      </span>
                    </div>

                    <p className="mt-0.5 text-[11px] font-medium text-stone-400 truncate">
                      {item.category?.name || "Uncategorized"}
                      {item.description ? ` · ${item.description}` : ""}
                    </p>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.isAvailable}
                          onCheckedChange={() => toggleAvailability(item)}
                        />
                        <span
                          className={`text-[11px] font-bold ${
                            item.isAvailable ? "text-emerald-700" : "text-stone-400"
                          }`}
                        >
                          {item.isAvailable ? "In Stock" : "Sold Out"}
                        </span>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {!isFiltered && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 active:scale-95"
                              disabled={idx === 0}
                              onClick={() => reorderItem(idx, -1)}
                              title="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 active:scale-95"
                              disabled={idx === filteredItems.length - 1}
                              onClick={() => reorderItem(idx, 1)}
                              title="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 active:scale-95"
                          onClick={() => openEdit(item)}
                          title="Edit dish"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 active:scale-95"
                          onClick={() => handleDelete(item)}
                          title="Delete dish"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <Card className="hidden md:block">
            <CardContent className="p-0">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dish</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Availability</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item, idx) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {item.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                            <UtensilsCrossed className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <DietaryIndicator type={item.dietaryType} />
                            <span className="font-semibold text-slate-900">{item.name}</span>
                          </div>
                          {item.description && (
                            <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {item.category?.name || "Uncategorized"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {formatCurrency(item.price, currency)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.isAvailable}
                          onCheckedChange={() => toggleAvailability(item)}
                        />
                        <span className="text-xs font-medium text-slate-600">
                          {item.isAvailable ? "In Stock" : "Sold Out"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {!isFiltered && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={idx === 0}
                              onClick={() => reorderItem(idx, -1)}
                              title="Move up"
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={idx === filteredItems.length - 1}
                              onClick={() => reorderItem(idx, 1)}
                              title="Move down"
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(item)}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(item)}
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        </>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-full sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Menu Item" : "Add Menu Item"}</DialogTitle>
            <DialogDescription>
              Saved changes appear immediately on your public QR menu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="item-name">Food name *</Label>
                <Input
                  id="item-name"
                  required
                  placeholder="e.g. Paneer Tikka"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-price">Price ({currency}) *</Label>
                <Input
                  id="item-price"
                  required
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="240"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="item-cat">Category</Label>
                <select
                  id="item-cat"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="h-10 w-full rounded-lg bg-[#FAF8F5] px-3 text-sm text-stone-900 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-diet">Dietary type</Label>
                <select
                  id="item-diet"
                  value={form.dietaryType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      dietaryType: e.target.value as "VEG" | "NON_VEG" | "EGG" | "UNKNOWN",
                    })
                  }
                  className="h-10 w-full rounded-lg bg-[#FAF8F5] px-3 text-sm text-stone-900 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                >
                  <option value="VEG">Vegetarian</option>
                  <option value="NON_VEG">Non-Vegetarian</option>
                  <option value="EGG">Contains Egg</option>
                  <option value="UNKNOWN">Not specified</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Dish Highlights / Tags (optional)</Label>
              <div className="flex flex-wrap gap-2">
                {DISH_TAGS.map((tag) => {
                  const active = form.tags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          tags: active
                            ? form.tags.filter((t) => t !== tag.id)
                            : [...form.tags, tag.id],
                        })
                      }
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "border-[#E15A2B] bg-[#E15A2B]/10 text-[#C94A1E]"
                          : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="item-desc">Description</Label>
              <Textarea
                id="item-desc"
                placeholder="Ingredients, portion size, spice level..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <VariantModifierEditor
              basePrice={Number(form.price) || 0}
              variants={form.variants}
              modifierGroups={form.modifierGroups}
              onVariantsChange={(variants) => setForm({ ...form, variants })}
              onModifierGroupsChange={(modifierGroups) => setForm({ ...form, modifierGroups })}
            />

            <div className="space-y-1.5">
              <Label>Dish Photos (up to 4)</Label>
              <MultiImageUpload
                value={form.photos}
                onChange={(photos) => setForm({ ...form, photos })}
                folder="menu-items"
                maxImages={4}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-medium text-slate-900">Available for guests</p>
                <p className="text-xs text-slate-500">Turn off to display a Sold Out badge</p>
              </div>
              <Switch
                checked={form.isAvailable}
                onCheckedChange={(checked) => setForm({ ...form, isAvailable: checked })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Add Item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AiMenuImport
        open={aiImportOpen}
        onOpenChange={setAiImportOpen}
        categories={categories}
        existingItemNames={items.map((item) => item.name)}
        onImported={() => void loadAll(true)}
      />

      <LanguageManagerDialog
        open={languageManagerOpen}
        onOpenChange={setLanguageManagerOpen}
        onUpdated={() => void loadAll(true)}
      />
    </div>
  );
}
