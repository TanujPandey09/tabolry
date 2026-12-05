"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  UtensilsCrossed,
  Loader2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Filter,
  Check,
  Copy,
  Globe,
  Sparkles,
  ChevronDown,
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
import { PageHeader } from "@/components/ui/page-header";
import { MobileFilterButton, MobileFilterSheet } from "@/components/ui/mobile-filter-sheet";
import { InfiniteScrollSentinel } from "@/components/ui/infinite-scroll-sentinel";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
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
import { cn, formatCurrency } from "@/lib/utils";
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

const PAGE_SIZE = 25;

function formatItemPriceDisplay(item: MenuItem, currency: string): string {
  const variants = Array.isArray(item.variants) ? item.variants : [];
  if (variants.length > 0) {
    const prices = variants.map((v) => Number(v.price)).filter((n) => Number.isFinite(n));
    if (prices.length > 0) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      if (max > min) {
        return `${formatCurrency(min, currency)} – ${formatCurrency(max, currency)}`;
      }
      return formatCurrency(min, currency);
    }
  }
  return formatCurrency(item.price, currency);
}

function MenuManagementContent() {
  const searchParams = useSearchParams();
  const initialCategoryParam = searchParams.get("category") || "ALL";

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

  // Filters & Pagination
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 200);
  const [filterCategory, setFilterCategory] = React.useState(initialCategoryParam);
  const [filterDiet, setFilterDiet] = React.useState("ALL");
  const [filterAvailability, setFilterAvailability] = React.useState<"ALL" | "AVAILABLE" | "UNAVAILABLE">("ALL");
  const [page, setPage] = React.useState(1);
  const [mobileVisibleCount, setMobileVisibleCount] = React.useState(PAGE_SIZE);
  const [categorySheetOpen, setCategorySheetOpen] = React.useState(false);

  // Reset mobile infinite-scroll window whenever search or filters change
  React.useEffect(() => {
    setMobileVisibleCount(PAGE_SIZE);
  }, [debouncedSearch, filterCategory, filterDiet, filterAvailability]);

  // Sync URL category param if navigated from Menu Categories
  React.useEffect(() => {
    const catParam = searchParams.get("category");
    if (catParam) {
      setFilterCategory(catParam);
      setPage(1);
    }
  }, [searchParams]);

  // Bulk Selection & Operations
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [bulkCategoryId, setBulkCategoryId] = React.useState("");
  const [bulkWorking, setBulkWorking] = React.useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<MenuItem | null>(null);
  const [deletingSingle, setDeletingSingle] = React.useState(false);

  // Item Editor Modal state (Progressive Disclosure)
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [aiImportOpen, setAiImportOpen] = React.useState(false);
  const [languageManagerOpen, setLanguageManagerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MenuItem | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formDirty, setFormDirty] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Progressive disclosure sections inside Item Editor
  const [openVariantsSection, setOpenVariantsSection] = React.useState(false);
  const [openHighlightsSection, setOpenHighlightsSection] = React.useState(false);
  const [openTranslationsSection, setOpenTranslationsSection] = React.useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [quickCatOpen, setQuickCatOpen] = React.useState(false);
  const [quickCatName, setQuickCatName] = React.useState("");
  const [creatingQuickCat, setCreatingQuickCat] = React.useState(false);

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

  const updateForm = (patch: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setFormDirty(true);
    setFormError(null);
  };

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
      categoryId:
        filterCategory !== "ALL" && filterCategory !== "uncategorized"
          ? filterCategory
          : categories[0]?.id || "",
      dietaryType: "VEG",
      tags: [],
      photos: [],
      isAvailable: true,
    });
    setFormDirty(false);
    setFormError(null);
    setOpenVariantsSection(false);
    setOpenHighlightsSection(false);
    setOpenTranslationsSection(false);
    setQuickCatOpen(false);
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
    setFormDirty(false);
    setFormError(null);
    setOpenVariantsSection(false);
    setOpenHighlightsSection(false);
    setOpenTranslationsSection(false);
    setQuickCatOpen(false);
    setDialogOpen(true);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen && formDirty && !saving) {
      if (!window.confirm("You have unsaved changes. Discard them?")) {
        return;
      }
    }
    setDialogOpen(nextOpen);
  }

  async function handleQuickCreateCategory() {
    const trimmed = quickCatName.trim();
    if (!trimmed) return;
    setCreatingQuickCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not create category");
      if (json.category) {
        setCategories((prev) => [...prev, json.category]);
        updateForm({ categoryId: json.category.id });
        setQuickCatName("");
        setQuickCatOpen(false);
        toast.success(`Category "${json.category.name}" created`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create category");
    } finally {
      setCreatingQuickCat(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const cleanName = form.name.trim();
    if (!cleanName) {
      setFormError("Dish name is required.");
      return;
    }

    const cleanVariants = form.variants.filter((v) => v.label.trim().length > 0);
    // Validate duplicate variant names & invalid prices
    const seenVariantLabels = new Set<string>();
    for (const v of cleanVariants) {
      const key = v.label.trim().toLowerCase();
      if (seenVariantLabels.has(key)) {
        setFormError(`Duplicate portion/variant name: "${v.label.trim()}".`);
        setOpenVariantsSection(true);
        return;
      }
      seenVariantLabels.add(key);
      if (!Number.isFinite(Number(v.price)) || Number(v.price) < 0) {
        setFormError(`Invalid price for portion "${v.label.trim()}".`);
        setOpenVariantsSection(true);
        return;
      }
    }

    const basePriceNum =
      cleanVariants.length > 0
        ? Math.min(...cleanVariants.map((v) => Number(v.price)))
        : Number(form.price);

    if (!Number.isFinite(basePriceNum) || basePriceNum < 0 || (cleanVariants.length === 0 && form.price.trim() === "")) {
      setFormError("Please enter a valid price of 0 or greater.");
      return;
    }

    const cleanGroups = form.modifierGroups
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        options: g.options.filter((o) => o.label.trim().length > 0),
      }))
      .filter((g) => g.name.length > 0 && g.options.length > 0);

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        name: cleanName,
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
          ? "Item updated — live on your QR menu"
          : "Menu item added"
      );
      if (json.item) {
        if (editing) {
          setItems((prev) => prev.map((i) => (i.id === json.item.id ? json.item : i)));
        } else {
          setItems((prev) => [...prev, json.item]);
        }
      }
      setFormDirty(false);
      setDialogOpen(false);
      void loadAll(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save item";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDuplicate(item: MenuItem) {
    try {
      const payload = {
        name: `${item.name} (Copy)`,
        description: item.description,
        price: item.price,
        servingSize: item.servingSize ?? null,
        variants: item.variants ?? [],
        modifierGroups: item.modifierGroups ?? [],
        categoryId: item.categoryId,
        dietaryType: item.dietaryType,
        tags: item.tags ?? [],
        imageUrl: item.imageUrl,
        galleryImages: item.galleryImages ?? [],
        isAvailable: item.isAvailable,
      };
      const res = await fetch("/api/menu-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not duplicate item");
      toast.success(`Duplicated "${item.name}"`);
      void loadAll(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not duplicate item");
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
      toast.success(next ? `${item.name} marked Available` : `${item.name} marked Unavailable`);
    }
  }

  async function confirmSingleDelete() {
    if (!deleteTarget) return;
    setDeletingSingle(true);
    try {
      const res = await fetch(`/api/menu-items/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete item");
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      void loadAll(true);
    } catch {
      toast.error("Failed to delete item");
    } finally {
      setDeletingSingle(false);
    }
  }

  async function reorderItem(globalIndex: number, direction: -1 | 1) {
    const target = globalIndex + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(globalIndex, 1);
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

  // Safe Bulk Actions
  async function runBulkPatch(
    patch: Record<string, unknown>,
    successMsg: string
  ) {
    if (selectedIds.size === 0 || bulkWorking) return;
    setBulkWorking(true);
    try {
      const ids = Array.from(selectedIds);
      const results = await Promise.all(
        ids.map((id) =>
          fetch(`/api/menu-items/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          })
        )
      );
      const failed = results.filter((r) => !r.ok).length;
      if (failed > 0) {
        toast.error(`${failed} item(s) could not be updated.`);
      } else {
        toast.success(successMsg);
      }
      setSelectedIds(new Set());
      await loadAll(true);
    } finally {
      setBulkWorking(false);
    }
  }

  async function confirmBulkDelete() {
    if (selectedIds.size === 0 || bulkWorking) return;
    setBulkWorking(true);
    try {
      const ids = Array.from(selectedIds);
      const results = await Promise.all(
        ids.map((id) => fetch(`/api/menu-items/${id}`, { method: "DELETE" }))
      );
      const failed = results.filter((r) => !r.ok).length;
      if (failed > 0) {
        toast.error(`${failed} item(s) could not be deleted.`);
      } else {
        toast.success(`Deleted ${ids.length} menu ${ids.length === 1 ? "item" : "items"}`);
      }
      setSelectedIds(new Set());
      setBulkDeleteConfirmOpen(false);
      await loadAll(true);
    } finally {
      setBulkWorking(false);
    }
  }

  const catalogCounts = React.useMemo(() => {
    let available = 0;
    let unavailable = 0;
    for (const it of items) {
      if (it.isAvailable) available += 1;
      else unavailable += 1;
    }
    return { total: items.length, available, unavailable };
  }, [items]);

  const filteredItems = React.useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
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
      const matchAvail =
        filterAvailability === "ALL" ||
        (filterAvailability === "AVAILABLE" ? it.isAvailable : !it.isAvailable);
      return matchSearch && matchCat && matchDiet && matchAvail;
    });
  }, [items, debouncedSearch, filterCategory, filterDiet, filterAvailability]);

  const mobileItems = React.useMemo(
    () => filteredItems.slice(0, mobileVisibleCount),
    [filteredItems, mobileVisibleCount]
  );

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const paginatedItems = filteredItems.slice(pageStart, pageStart + PAGE_SIZE);

  const isFiltered =
    search.trim() !== "" ||
    filterCategory !== "ALL" ||
    filterDiet !== "ALL" ||
    filterAvailability !== "ALL";

  const allOnPageSelected =
    paginatedItems.length > 0 && paginatedItems.every((it) => selectedIds.has(it.id));

  function toggleSelectAllOnPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        paginatedItems.forEach((it) => next.delete(it.id));
      } else {
        paginatedItems.forEach((it) => next.add(it.id));
      }
      return next;
    });
  }

  function toggleRowSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (loading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  const activeCategoryLabel =
    filterCategory === "ALL"
      ? "All categories"
      : filterCategory === "uncategorized"
        ? "Uncategorized"
        : categories.find((c) => c.id === filterCategory)?.name || "Category";

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Mobile Native App Header (< md) */}
      <div className="space-y-3 md:hidden">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-[clamp(1.5rem,5.5vw,1.75rem)] font-bold leading-[1.15] tracking-[-0.03em] text-[#18181B]">
              Menu
            </h1>
            <p className="mt-0.5 truncate text-xs font-medium text-[#78716C] tabular-nums">
              {catalogCounts.total} {catalogCounts.total === 1 ? "dish" : "dishes"} ·{" "}
              <span className="text-[#059669]">{catalogCounts.available} live</span>
              {catalogCounts.unavailable > 0 && ` · ${catalogCounts.unavailable} off`}
            </p>
          </div>
          <Button
            size="sm"
            variant="brand"
            onClick={openCreate}
            className="shrink-0 rounded-xl px-3.5 font-semibold"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Add dish</span>
          </Button>
        </div>

        {/* Secondary Mobile Tools: Import & Languages */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAiImportOpen(true)}
            className="flex min-h-[var(--touch-target-min)] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#E7E2DD] bg-white px-2.5 text-xs font-semibold text-[#18181B] active:bg-[#FAF8F5] cursor-pointer"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-[#E15A2B]" />
            <span className="truncate">Import Menu</span>
          </button>
          <button
            type="button"
            onClick={() => setLanguageManagerOpen(true)}
            className="flex min-h-[var(--touch-target-min)] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#E7E2DD] bg-white px-2.5 text-xs font-semibold text-[#18181B] active:bg-[#FAF8F5] cursor-pointer"
          >
            <Globe className="h-4 w-4 shrink-0 text-[#57534E]" />
            <span className="truncate">Languages</span>
          </button>
        </div>
      </div>

      {/* Desktop PageHeader (md+, Preserved) */}
      <PageHeader
        className="hidden md:flex"
        title="Menu Management"
        description="Manage your dishes, prices and availability."
        secondaryActions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setLanguageManagerOpen(true)}
            >
              <Globe className="h-4 w-4 shrink-0" />
              <span>Languages</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAiImportOpen(true)}
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#E15A2B]" />
              <span>Import from Photo/PDF</span>
            </Button>
          </div>
        }
        primaryAction={
          <Button size="sm" variant="brand" onClick={openCreate}>
            <Plus className="h-4 w-4 shrink-0" />
            Add Menu Item
          </Button>
        }
      />

      {/* Desktop Inline Catalog Summary Strip (md+, Preserved) */}
      <div className="hidden md:flex flex-wrap items-center gap-2">
        {(
          [
            { key: "ALL", label: "Total items", count: catalogCounts.total, dot: "bg-[#18181B]" },
            { key: "AVAILABLE", label: "Available", count: catalogCounts.available, dot: "bg-[#059669]" },
            { key: "UNAVAILABLE", label: "Unavailable", count: catalogCounts.unavailable, dot: "bg-[#78716C]" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setFilterAvailability(tab.key);
              setPage(1);
            }}
            className={cn(
              "inline-flex min-h-[34px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums",
              filterAvailability === tab.key
                ? "border-[#18181B] bg-[#18181B] text-white"
                : "border-[#E7E2DD] bg-white text-[#57534E] hover:border-stone-300 hover:text-[#18181B]"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                filterAvailability === tab.key ? "bg-white" : tab.dot
              )}
            />
            <span>{tab.label}</span>
            <span className="font-bold">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Mobile Search + Filter + Compact Segmented Availability Strip (< md) */}
      <div className="space-y-2.5 md:hidden">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <Input
              placeholder="Search dishes..."
              className="bg-white pl-9 pr-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#78716C] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <MobileFilterButton
            activeCount={
              (filterCategory !== "ALL" ? 1 : 0) +
              (filterDiet !== "ALL" ? 1 : 0) +
              (filterAvailability !== "ALL" ? 1 : 0)
            }
            onClick={() => setMobileFiltersOpen(true)}
          />
        </div>

        {/* Clean 3-Segment Availability Bar */}
        <div
          role="tablist"
          aria-label="Filter by availability"
          className="grid grid-cols-3 gap-1 rounded-xl border border-[#E7E2DD] bg-white p-1"
        >
          {(
            [
              { key: "ALL", label: "All", count: catalogCounts.total },
              { key: "AVAILABLE", label: "Live", count: catalogCounts.available },
              { key: "UNAVAILABLE", label: "Off", count: catalogCounts.unavailable },
            ] as const
          ).map((tab) => {
            const active = filterAvailability === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilterAvailability(tab.key);
                  setPage(1);
                }}
                className={cn(
                  "flex min-h-[38px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer tabular-nums",
                  active
                    ? "bg-[#18181B] text-white"
                    : "text-[#57534E] active:bg-[#FAF8F5]"
                )}
              >
                <span>{tab.label}</span>
                <span className={cn("text-[11px]", active ? "text-stone-300" : "text-[#78716C]")}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Secondary Filter Pills (Category / Diet) */}
        {(filterCategory !== "ALL" || filterDiet !== "ALL") && (
          <div className="flex flex-wrap items-center gap-1.5">
            {filterCategory !== "ALL" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E15A2B]/30 bg-[#FDF0E9] px-2.5 py-1 text-[11px] font-semibold text-[#C94A1E]">
                {activeCategoryLabel}
                <button
                  type="button"
                  onClick={() => {
                    setFilterCategory("ALL");
                    setPage(1);
                  }}
                  aria-label="Remove category filter"
                  className="ml-0.5 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {filterDiet !== "ALL" && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DD] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B]">
                {filterDiet === "VEG" ? "Veg" : filterDiet === "NON_VEG" ? "Non-Veg" : "Egg"}
                <button
                  type="button"
                  onClick={() => {
                    setFilterDiet("ALL");
                    setPage(1);
                  }}
                  aria-label="Remove dietary filter"
                  className="ml-0.5 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Mobile Menu Filter Bottom Sheet */}
      <MobileFilterSheet
        open={mobileFiltersOpen}
        onOpenChange={setMobileFiltersOpen}
        title="Filter Menu"
        hasActiveFilters={
          filterCategory !== "ALL" || filterDiet !== "ALL" || filterAvailability !== "ALL"
        }
        onReset={() => {
          setFilterCategory("ALL");
          setFilterDiet("ALL");
          setFilterAvailability("ALL");
          setPage(1);
        }}
        applyLabel={`Show ${filteredItems.length} ${filteredItems.length === 1 ? "dish" : "dishes"}`}
      >
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Availability</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "AVAILABLE", label: "Available" },
                { id: "UNAVAILABLE", label: "Unavailable" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setFilterAvailability(opt.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[var(--touch-target-min)] rounded-xl border px-2 text-xs font-semibold cursor-pointer",
                  filterAvailability === opt.id
                    ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Dietary</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "ALL", label: "All diet" },
              { id: "VEG", label: "Veg", dot: "bg-emerald-600" },
              { id: "NON_VEG", label: "Non-Veg", dot: "bg-red-600" },
              { id: "EGG", label: "Egg", dot: "bg-amber-500" },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setFilterDiet(d.id);
                  setPage(1);
                }}
                className={cn(
                  "flex min-h-[var(--touch-target-min)] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer",
                  filterDiet === d.id
                    ? "border-[#18181B] bg-[#18181B] text-white"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {d.dot && <span className={`h-2 w-2 rounded-full ${d.dot}`} />}
                <span>{d.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#78716C]">Category</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFilterCategory("ALL");
                setPage(1);
              }}
              className={cn(
                "min-h-[var(--touch-target-min)] rounded-xl border px-3 text-xs font-semibold cursor-pointer",
                filterCategory === "ALL"
                  ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                  : "border-[#E7E2DD] bg-white text-[#57534E]"
              )}
            >
              All categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFilterCategory(cat.id);
                  setPage(1);
                }}
                className={cn(
                  "min-h-[var(--touch-target-min)] rounded-xl border px-3 text-xs font-semibold cursor-pointer",
                  filterCategory === cat.id
                    ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                    : "border-[#E7E2DD] bg-white text-[#57534E]"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </MobileFilterSheet>

      {/* Desktop Search & Filters Toolbar (md+, Preserved) */}
      <div className="hidden md:flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          <Input
            placeholder="Search dishes by name..."
            className="h-10 pl-9 pr-8 bg-white"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#18181B] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategorySheetOpen(true)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              filterCategory !== "ALL"
                ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                : "border-[#E7E2DD] bg-white text-[#57534E] hover:border-stone-300"
            )}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>{activeCategoryLabel}</span>
          </button>

          {[
            { id: "ALL", label: "All diet" },
            { id: "VEG", label: "Veg", dot: "bg-emerald-600" },
            { id: "NON_VEG", label: "Non-Veg", dot: "bg-red-600" },
            { id: "EGG", label: "Egg", dot: "bg-amber-500" },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                setFilterDiet(d.id);
                setPage(1);
              }}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                filterDiet === d.id
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E7E2DD] bg-white text-[#57534E] hover:border-stone-300"
              )}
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
                setFilterAvailability("ALL");
                setPage(1);
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#C94A1E] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Safe Bulk Operations Bar */}
      {selectedIds.size > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-[#18181B]/15 bg-[#18181B] p-3.5 text-xs text-white sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:rounded-xl sm:border-[#E15A2B]/30 sm:bg-[#FDF0E9] sm:px-4 sm:py-2.5 sm:text-[#18181B]">
          <div className="flex items-center justify-between gap-2 font-bold sm:justify-start">
            <span>{selectedIds.size} selected</span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="min-h-[36px] px-2 font-semibold text-amber-300 sm:text-[#C94A1E] hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkWorking}
              onClick={() =>
                runBulkPatch(
                  { isAvailable: true },
                  `Marked ${selectedIds.size} item(s) Available`
                )
              }
              className="flex-1 sm:flex-none sm:h-8 bg-white text-xs text-[#18181B]"
            >
              Mark live
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={bulkWorking}
              onClick={() =>
                runBulkPatch(
                  { isAvailable: false },
                  `Marked ${selectedIds.size} item(s) Unavailable`
                )
              }
              className="flex-1 sm:flex-none sm:h-8 bg-white text-xs text-[#18181B]"
            >
              Mark off
            </Button>
            <div className="flex w-full items-center gap-1.5 sm:w-auto">
              <select
                aria-label="Move selected items to category"
                value={bulkCategoryId}
                onChange={(e) => setBulkCategoryId(e.target.value)}
                className="min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-8 flex-1 sm:flex-none rounded-lg border border-[#E7E2DD] bg-white px-2.5 text-xs text-[#18181B]"
              >
                <option value="">Move to category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={bulkWorking || !bulkCategoryId}
                onClick={() =>
                  runBulkPatch(
                    { categoryId: bulkCategoryId },
                    `Moved ${selectedIds.size} item(s) to selected category`
                  )
                }
                className="shrink-0 sm:h-8 bg-white text-xs text-[#18181B]"
              >
                Apply
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={bulkWorking}
              onClick={() => setBulkDeleteConfirmOpen(true)}
              className="w-full sm:w-auto sm:h-8 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete selected
            </Button>
          </div>
        </div>
      )}

      {/* Category Filter Dialog */}
      <Dialog open={categorySheetOpen} onOpenChange={setCategorySheetOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Filter by Category</DialogTitle>
            <DialogDescription>Select a menu category to filter dishes</DialogDescription>
          </DialogHeader>
          <div className="max-h-[55dvh] space-y-1.5 overflow-y-auto pt-1">
            {[
              { id: "ALL", name: "All categories" },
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
                    setPage(1);
                    setCategorySheetOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                    selected
                      ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                      : "border-[#E7E2DD] bg-white text-[#18181B] hover:bg-[#FAF8F5]"
                  )}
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
          title={items.length === 0 ? "Your menu is empty" : "No matching dishes"}
          description={
            items.length === 0
              ? "Add your first dish or import your printed menu from a photo or PDF."
              : "Try clearing your search or switching filters."
          }
          action={
            items.length === 0 ? (
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={() => setAiImportOpen(true)}>
                  <Sparkles className="h-4 w-4 text-[#E15A2B]" />
                  Import from Photo/PDF
                </Button>
                <Button variant="brand" onClick={openCreate}>
                  Add First Menu Item
                </Button>
              </div>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Mobile Native Dish Catalog (< md, Infinite Scroll) */}
          <div className="space-y-2.5 md:hidden">
            {mobileItems.map((item) => {
              const variantCount = Array.isArray(item.variants) ? item.variants.length : 0;
              const isSelected = selectedIds.has(item.id);
              return (
                <article
                  key={item.id}
                  className={cn(
                    "min-w-0 rounded-2xl border bg-white p-3.5 transition-colors",
                    isSelected
                      ? "border-[#E15A2B]/50 bg-[#FDF0E9]/25"
                      : "border-[#E7E2DD]"
                  )}
                >
                  {/* Top Row: Thumbnail + Wrapped Title/Meta + Bold Price */}
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] active:scale-95 transition-transform cursor-pointer"
                      aria-label={`Edit ${item.name}`}
                    >
                      {item.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[#78716C]">
                          <UtensilsCrossed className="h-5 w-5" />
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-1.5">
                          <span className="mt-1 shrink-0">
                            <DietaryIndicator type={item.dietaryType} />
                          </span>
                          <h3 className="min-w-0 line-clamp-2 break-words text-[15px] font-semibold leading-snug text-[#18181B]">
                            {item.name}
                          </h3>
                        </div>
                        <span className="shrink-0 text-[15px] font-bold text-[#18181B] tabular-nums">
                          {formatItemPriceDisplay(item, currency)}
                        </span>
                      </div>

                      <p className="mt-1 truncate text-xs text-[#78716C]">
                        {item.category?.name || "Uncategorized"}
                        {variantCount > 0 ? ` · ${variantCount} portions` : ""}
                      </p>
                    </button>
                  </div>

                  {/* Bottom Control Row: Select + Availability Switch + Clear Actions */}
                  <div className="mt-3 flex min-w-0 items-center justify-between gap-2 border-t border-[#F2EFEA] pt-2.5">
                    <div className="flex items-center gap-3">
                      <label className="flex min-h-[36px] items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelect(item.id)}
                          aria-label={`Select ${item.name}`}
                          className="h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                        />
                        <span className="sr-only">Select</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.isAvailable}
                          onCheckedChange={() => toggleAvailability(item)}
                          aria-label={`Toggle availability for ${item.name}`}
                        />
                        <span
                          className={cn(
                            "text-xs font-semibold",
                            item.isAvailable ? "text-[#059669]" : "text-[#78716C]"
                          )}
                        >
                          {item.isAvailable ? "Live" : "Off"}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(item)}
                        className="h-9 min-h-[40px] rounded-lg px-2.5 text-xs font-semibold"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="min-h-[40px] min-w-[40px] rounded-lg"
                        onClick={() => handleDuplicate(item)}
                        aria-label={`Duplicate ${item.name}`}
                        title="Duplicate dish"
                      >
                        <Copy className="h-4 w-4 text-[#57534E]" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="min-h-[40px] min-w-[40px] rounded-lg"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.name}`}
                        title="Delete dish"
                      >
                        <Trash2 className="h-4 w-4 text-[#DC2626]" />
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Scalable Table */}
          <Card className="hidden md:block overflow-hidden">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAF8F5]">
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectAllOnPage}
                        aria-label="Select all dishes on this page"
                        className="h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                      />
                    </TableHead>
                    <TableHead>Dish</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedItems.map((item, idx) => {
                    const globalIdx = pageStart + idx;
                    const variantCount = Array.isArray(item.variants) ? item.variants.length : 0;
                    const modifierCount = Array.isArray(item.modifierGroups)
                      ? item.modifierGroups.length
                      : 0;
                    return (
                      <TableRow key={item.id} className="hover:bg-[#FAF8F5]/60">
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(item.id)}
                            onChange={() => toggleRowSelect(item.id)}
                            aria-label={`Select ${item.name}`}
                            className="h-4 w-4 rounded border-[#E7E2DD] accent-[#E15A2B]"
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {item.imageUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="h-10 w-10 shrink-0 rounded-lg border border-[#E7E2DD] object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E7E2DD] bg-[#FAF8F5] text-[#78716C]">
                                <UtensilsCrossed className="h-4 w-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <DietaryIndicator type={item.dietaryType} />
                                <span className="font-semibold text-[#18181B]">{item.name}</span>
                                {variantCount > 0 && (
                                  <span className="rounded bg-[#FAF8F5] border border-[#E7E2DD] px-1.5 py-0.5 text-[10px] font-semibold text-[#57534E]">
                                    {variantCount} portions
                                  </span>
                                )}
                                {modifierCount > 0 && (
                                  <span className="rounded bg-[#FAF8F5] border border-[#E7E2DD] px-1.5 py-0.5 text-[10px] font-semibold text-[#57534E]">
                                    +{modifierCount} add-on{modifierCount === 1 ? "" : "s"}
                                  </span>
                                )}
                              </div>
                              {item.description && (
                                <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-[#78716C]">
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
                        <TableCell className="font-semibold text-[#18181B] tabular-nums">
                          {formatItemPriceDisplay(item, currency)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={item.isAvailable}
                              onCheckedChange={() => toggleAvailability(item)}
                            />
                            <span
                              className={cn(
                                "text-xs font-medium",
                                item.isAvailable ? "text-[#059669]" : "text-[#78716C]"
                              )}
                            >
                              {item.isAvailable ? "Available" : "Unavailable"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-0.5">
                            {!isFiltered && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={globalIdx === 0}
                                  onClick={() => reorderItem(globalIdx, -1)}
                                  title="Move up"
                                >
                                  <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={globalIdx === items.length - 1}
                                  onClick={() => reorderItem(globalIdx, 1)}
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
                              title="Edit dish"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDuplicate(item)}
                              title="Duplicate dish"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteTarget(item)}
                              title="Delete dish"
                            >
                              <Trash2 className="h-4 w-4 text-[#DC2626]" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile Infinite Scroll Sentinel (< md) */}
          <InfiniteScrollSentinel
            hasMore={mobileVisibleCount < filteredItems.length}
            onLoadMore={() => setMobileVisibleCount((n) => n + PAGE_SIZE)}
            loadedCount={mobileItems.length}
            totalCount={filteredItems.length}
            itemLabel="dishes"
          />

          {/* Desktop Pagination Footer (md+, Scales cleanly to 500+ dishes) */}
          {totalPages > 1 && (
            <div className="hidden md:flex items-center justify-between rounded-xl border border-[#E7E2DD] bg-white px-4 py-2.5 text-xs text-[#57534E]">
              <span className="tabular-nums">
                Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredItems.length)} of{" "}
                {filteredItems.length} dishes
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="font-semibold tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* 6. Refactored Add / Edit Menu Item Editor (Full-Height Native Editor on Mobile + Sticky Footer) */}
      <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[92dvh] sm:w-full sm:max-w-2xl sm:rounded-xl sm:border">
          <DialogHeader className="border-b border-[#E7E2DD] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5 sm:px-5 sm:py-4">
            <DialogTitle>{editing ? "Edit Menu Item" : "Add Menu Item"}</DialogTitle>
            <DialogDescription>
              Saved changes appear immediately on your public QR menu without altering past orders.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900">
                  {formError}
                </div>
              )}

              {/* Basic Information (Always visible) */}
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="item-name">Dish name *</Label>
                    <Input
                      id="item-name"
                      required
                      placeholder="e.g. Paneer Tikka"
                      value={form.name}
                      onChange={(e) => updateForm({ name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="item-price">
                      {form.variants.length > 0
                        ? `Starting price (${currency}) — derived from portions`
                        : `Price (${currency}) *`}
                    </Label>
                    <Input
                      id="item-price"
                      required={form.variants.length === 0}
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="240"
                      value={form.price}
                      onChange={(e) => updateForm({ price: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="item-cat">Category</Label>
                      <button
                        type="button"
                        onClick={() => setQuickCatOpen((v) => !v)}
                        className="text-xs font-semibold text-[#C94A1E] hover:underline cursor-pointer"
                      >
                        {quickCatOpen ? "Cancel" : "+ New category"}
                      </button>
                    </div>
                    {quickCatOpen ? (
                      <div className="flex gap-2">
                        <Input
                          value={quickCatName}
                          onChange={(e) => setQuickCatName(e.target.value)}
                          placeholder="e.g. Tandoori Starters"
                          className="h-11"
                        />
                        <Button
                          type="button"
                          variant="brand"
                          disabled={creatingQuickCat || !quickCatName.trim()}
                          onClick={handleQuickCreateCategory}
                          className="h-11 shrink-0"
                        >
                          {creatingQuickCat ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                        </Button>
                      </div>
                    ) : (
                      <select
                        id="item-cat"
                        value={form.categoryId}
                        onChange={(e) => updateForm({ categoryId: e.target.value })}
                        className="h-11 w-full rounded-xl border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/25"
                      >
                        <option value="">Uncategorized</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="item-diet">Dietary type</Label>
                    <select
                      id="item-diet"
                      value={form.dietaryType}
                      onChange={(e) =>
                        updateForm({
                          dietaryType: e.target.value as "VEG" | "NON_VEG" | "EGG" | "UNKNOWN",
                        })
                      }
                      className="h-11 w-full rounded-xl border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/25"
                    >
                      <option value="VEG">Vegetarian</option>
                      <option value="NON_VEG">Non-Vegetarian</option>
                      <option value="EGG">Contains Egg</option>
                      <option value="UNKNOWN">Not specified</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="item-desc">Description (optional)</Label>
                  <Textarea
                    id="item-desc"
                    placeholder="Key ingredients, spice level, or serving notes..."
                    value={form.description}
                    onChange={(e) => updateForm({ description: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Dish photos (optional, up to 4)</Label>
                  <MultiImageUpload
                    value={form.photos}
                    onChange={(photos) => updateForm({ photos })}
                    folder="menu-items"
                    maxImages={4}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#18181B]">Available on digital menu</p>
                    <p className="text-xs text-[#57534E]">
                      Turn off to mark this dish Unavailable for guests right now.
                    </p>
                  </div>
                  <Switch
                    checked={form.isAvailable}
                    onCheckedChange={(checked) => updateForm({ isAvailable: checked })}
                  />
                </div>
              </div>

              {/* Progressive Disclosure Advanced Sections */}
              <div className="space-y-2.5 border-t border-[#E7E2DD] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                  Optional configuration
                </p>

                {/* 1 & 2. Portions/Variants & Add-ons/Modifiers */}
                <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenVariantsSection((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span>Portions, Variants &amp; Add-on Modifiers</span>
                      {(form.variants.length > 0 || form.modifierGroups.length > 0) && (
                        <Badge variant="secondary" className="text-[11px]">
                          {form.variants.length} portions · {form.modifierGroups.length} add-ons
                        </Badge>
                      )}
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-[#78716C] transition-transform",
                        openVariantsSection && "rotate-180"
                      )}
                    />
                  </button>
                  {openVariantsSection && (
                    <div className="border-t border-[#E7E2DD] p-4">
                      <VariantModifierEditor
                        basePrice={Number(form.price) || 0}
                        variants={form.variants}
                        modifierGroups={form.modifierGroups}
                        onVariantsChange={(variants) => updateForm({ variants })}
                        onModifierGroupsChange={(modifierGroups) =>
                          updateForm({ modifierGroups })
                        }
                      />
                    </div>
                  )}
                </div>

                {/* 3. Dish Highlights & Serving Size */}
                <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenHighlightsSection((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span>Dish Highlights &amp; Serving Size</span>
                      {(form.tags.length > 0 || form.servingSize.trim()) && (
                        <Badge variant="secondary" className="text-[11px]">
                          Configured
                        </Badge>
                      )}
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-[#78716C] transition-transform",
                        openHighlightsSection && "rotate-180"
                      )}
                    />
                  </button>
                  {openHighlightsSection && (
                    <div className="space-y-3 border-t border-[#E7E2DD] p-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="item-serving">Serving size (optional)</Label>
                        <Input
                          id="item-serving"
                          placeholder="e.g. Serves 2, 6 pieces, 350 ml"
                          value={form.servingSize}
                          onChange={(e) => updateForm({ servingSize: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Dish highlights</Label>
                        <div className="flex flex-wrap gap-2">
                          {DISH_TAGS.map((tag) => {
                            const active = form.tags.includes(tag.id);
                            return (
                              <button
                                key={tag.id}
                                type="button"
                                onClick={() =>
                                  updateForm({
                                    tags: active
                                      ? form.tags.filter((t) => t !== tag.id)
                                      : [...form.tags, tag.id],
                                  })
                                }
                                className={cn(
                                  "rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer",
                                  active
                                    ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                                    : "border-[#E7E2DD] bg-white text-[#57534E] hover:bg-[#FAF8F5]"
                                )}
                              >
                                {active ? "✓ " : "+ "}
                                {tag.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4. Translations */}
                <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenTranslationsSection((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#18181B] hover:bg-[#FAF8F5] cursor-pointer"
                  >
                    <span>Regional Language Translations</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-[#78716C] transition-transform",
                        openTranslationsSection && "rotate-180"
                      )}
                    />
                  </button>
                  {openTranslationsSection && (
                    <div className="flex flex-col gap-2 border-t border-[#E7E2DD] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-[#57534E]">
                        Translate your dishes into Hindi, Tamil, Telugu, Marathi, Gujarati, and 17+
                        more Indian languages from the Language Manager.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setDialogOpen(false);
                          setLanguageManagerOpen(true);
                        }}
                        className="shrink-0"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        Open Languages
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Footer respecting keyboard and safe-area insets */}
            <DialogFooter className="border-t border-[#E7E2DD] bg-[#FAF8F5] px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => handleDialogOpenChange(false)}
                className="min-h-[44px] sm:min-h-0"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="brand"
                disabled={saving}
                className="min-h-[44px] sm:min-h-0"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Item" : "Add Item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Safe Single Delete Confirmation */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && !deletingSingle && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete &ldquo;{deleteTarget?.name}&rdquo;?</DialogTitle>
            <DialogDescription>
              This removes the dish from your live digital menu. Past order receipts and historical
              sales remain intact.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deletingSingle}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingSingle}
              onClick={confirmSingleDelete}
            >
              {deletingSingle && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Dish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Safe Bulk Delete Confirmation */}
      <Dialog open={bulkDeleteConfirmOpen} onOpenChange={(o) => !o && !bulkWorking && setBulkDeleteConfirmOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {selectedIds.size} selected dishes?</DialogTitle>
            <DialogDescription>
              These dishes will be removed from your digital menu immediately. Historical order
              records will not be affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={bulkWorking}
              onClick={() => setBulkDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={bulkWorking}
              onClick={confirmBulkDelete}
            >
              {bulkWorking && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Delete ({selectedIds.size})
            </Button>
          </DialogFooter>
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

export default function MenuManagementPage() {
  return (
    <React.Suspense fallback={<TableSkeleton rows={6} />}>
      <MenuManagementContent />
    </React.Suspense>
  );
}
