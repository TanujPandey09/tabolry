"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Palette,
  Plus,
  QrCode,
  ScanLine,
  Sparkles,
  Store,
  UtensilsCrossed,
} from "@/components/ui/icons";
import { AuthBrandLoader, AuthTransitionOverlay } from "@/components/ui/auth-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TabloryLogo } from "@/components/ui/tablory-logo";
import { AiMenuImport } from "@/components/menu/ai-menu-import";
import { cn, formatCurrency } from "@/lib/utils";
import { BILLING_CONFIG } from "@/lib/billing-config";

const STEPS = [
  { num: 1, label: "Essentials", title: "Restaurant essentials" },
  { num: 2, label: "Menu", title: "Build your menu" },
  { num: 3, label: "Appearance", title: "Customize appearance" },
  { num: 4, label: "Ordering & QR", title: "Ordering & QR" },
  { num: 5, label: "Publish", title: "Review & publish" },
] as const;

interface Category {
  id: string;
  name: string;
}

interface MenuItemEntry {
  id: string;
  name: string;
  price: number;
  categoryId: string;
  dietaryType: "VEG" | "NON_VEG" | "EGG" | "NONE";
}

interface TableEntry {
  id: string;
  tableNumber: string;
  label: string | null;
  qrCode: { qrDataUrl: string };
}

type TemplateChoice = "MODERN" | "CLASSIC" | "MINIMAL";

const TEMPLATES: Array<{ id: TemplateChoice; name: string; desc: string }> = [
  { id: "MODERN", name: "Modern", desc: "Photo-forward cards for casual dining and cafés." },
  { id: "CLASSIC", name: "Classic", desc: "Warm editorial serif styling for family restaurants." },
  { id: "MINIMAL", name: "Minimal", desc: "Fast, scannable list for QSRs, dhabas, and hostels." },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [restaurantId, setRestaurantId] = React.useState<string | null>(null);
  const [slug, setSlug] = React.useState("");

  // Step 1: Restaurant Essentials
  const [name, setName] = React.useState("");
  const [cuisine, setCuisine] = React.useState("");
  const [city, setCity] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [currency, setCurrency] = React.useState("INR");
  const [menuMode, setMenuMode] = React.useState<"ORDERING" | "VIEW_ONLY">("ORDERING");

  // Step 2: Build Your Menu (Import + Inline Categories & Dishes)
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [items, setItems] = React.useState<MenuItemEntry[]>([]);
  const [aiImportOpen, setAiImportOpen] = React.useState(false);
  const [newCatName, setNewCatName] = React.useState("");
  const [dishName, setDishName] = React.useState("");
  const [dishPrice, setDishPrice] = React.useState("");
  const [dishCategoryId, setDishCategoryId] = React.useState("");
  const [dishDietary, setDishDietary] = React.useState<"VEG" | "NON_VEG" | "EGG" | "NONE">("VEG");

  // Step 3: Customize Appearance
  const [template, setTemplate] = React.useState<TemplateChoice>("MODERN");
  const [primaryColor, setPrimaryColor] = React.useState("#E15A2B");

  // Step 4: Ordering & QR
  const [tables, setTables] = React.useState<TableEntry[]>([]);
  const [tableNumber, setTableNumber] = React.useState("1");
  const [upiId, setUpiId] = React.useState("");

  const loadMenuAndTables = React.useCallback(async () => {
    const [catRes, itemRes, tableRes] = await Promise.all([
      fetch("/api/categories"),
      fetch("/api/menu-items"),
      fetch("/api/tables"),
    ]);
    if (catRes.ok) {
      const catJson = await catRes.json();
      const cats: Category[] = catJson.categories || [];
      setCategories(cats);
      if (cats.length > 0) {
        setDishCategoryId((prev) => prev || cats[0].id);
      }
    }
    if (itemRes.ok) {
      const itemJson = await itemRes.json();
      setItems(
        (itemJson.items || []).map((i: { id: string; name: string; price: number | string; categoryId: string; dietaryType: MenuItemEntry["dietaryType"] }) => ({
          ...i,
          price: Number(i.price),
        }))
      );
    }
    if (tableRes.ok) {
      const tableJson = await tableRes.json();
      const list: TableEntry[] = tableJson.tables || [];
      setTables(list);
      setTableNumber(String(list.length + 1));
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/restaurants/current");
        if (res.ok) {
          const json = await res.json();
          const r = json.restaurant;
          if (r && !cancelled) {
            setRestaurantId(r.id);
            setSlug(r.slug || "");
            setName(r.name || "");
            setCuisine(r.description || "");
            setCity(r.city || "");
            setPhone(r.phone || "");
            setCurrency(r.currency || "INR");
            setMenuMode(r.menuMode === "VIEW_ONLY" ? "VIEW_ONLY" : "ORDERING");
            setTemplate((r.template as TemplateChoice) || "MODERN");
            setPrimaryColor(r.primaryColor || "#E15A2B");
            setUpiId(r.upiId || "");
            setStep(Math.min(5, Math.max(1, r.onboardingStep || 1)));
            await loadMenuAndTables();
          }
        }
      } catch {
        // Fresh onboarding start
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [loadMenuAndTables]);

  async function saveStep1(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter your restaurant name");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: cuisine.trim() || undefined,
        city: city.trim() || undefined,
        phone: phone.trim() || undefined,
        currency,
        menuMode,
        onboardingStep: 2,
      };
      const res = await fetch(restaurantId ? "/api/restaurants/current" : "/api/restaurants", {
        method: restaurantId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save restaurant details");
      if (json.restaurant) {
        setRestaurantId(json.restaurant.id);
        setSlug(json.restaurant.slug || "");
      }
      await loadMenuAndTables();
      setStep(2);
      toast.success("Restaurant essentials saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save essentials");
    } finally {
      setSaving(false);
    }
  }

  async function seedSuggestedCategories() {
    setSaving(true);
    try {
      for (const catName of ["Starters", "Main Course", "Breads", "Beverages"]) {
        if (!categories.some((c) => c.name.toLowerCase() === catName.toLowerCase())) {
          await fetch("/api/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: catName }),
          });
        }
      }
      await loadMenuAndTables();
      toast.success("Suggested categories added");
    } catch {
      toast.error("Could not add categories");
    } finally {
      setSaving(false);
    }
  }

  async function addCategoryInline(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add category");
      setNewCatName("");
      await loadMenuAndTables();
      if (json.category?.id) setDishCategoryId(json.category.id);
      toast.success("Category created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create category");
    } finally {
      setSaving(false);
    }
  }

  async function addDishInline(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(dishPrice);
    if (!dishName.trim() || !dishCategoryId || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error("Enter dish name, category, and valid price");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/menu-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: dishName.trim(),
          categoryId: dishCategoryId,
          price: numericPrice,
          dietaryType: dishDietary,
          isAvailable: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add dish");
      setDishName("");
      setDishPrice("");
      await loadMenuAndTables();
      toast.success("Dish added to menu");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add dish");
    } finally {
      setSaving(false);
    }
  }

  async function saveAppearanceAndContinue() {
    setSaving(true);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template, primaryColor, onboardingStep: 4 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save appearance");
      toast.success("Menu appearance saved");
      setStep(4);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save appearance");
    } finally {
      setSaving(false);
    }
  }

  async function addTableQr(e: React.FormEvent) {
    e.preventDefault();
    if (!tableNumber.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableNumber: tableNumber.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create table");
      await loadMenuAndTables();
      toast.success(`Table ${tableNumber.trim()} QR created`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create table");
    } finally {
      setSaving(false);
    }
  }

  async function saveOrderingAndContinue() {
    setSaving(true);
    setStepError(null);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuMode,
          upiId: upiId.trim() || null,
          onboardingStep: 5,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to save ordering settings");
      toast.success("Ordering & QR settings saved");
      setStep(5);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save settings";
      setStepError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setStepError(null);

    if (!name.trim() || !restaurantId) {
      const msg = "Please complete Step 1 (Restaurant Name) before publishing.";
      setStepError(msg);
      toast.error("Restaurant details required", { description: msg });
      setStep(1);
      return;
    }

    if (items.length === 0) {
      const msg = "Add at least one menu dish in Step 2 before publishing your digital menu.";
      setStepError(msg);
      toast.error("At least 1 dish required", { description: msg });
      return;
    }

    setSaving(true);
    setPublishing(true);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPublished: true,
          onboardingCompleted: true,
          onboardingStep: 5,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || `Could not publish menu (HTTP ${res.status})`);
      }

      toast.success("Your digital menu is now live!", {
        description: "Opening your restaurant dashboard...",
      });

      router.refresh();
      router.replace("/dashboard");

      // Guarantee redirect completes even if Next.js client router stalls on cold transition
      setTimeout(() => {
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/onboarding")) {
          window.location.assign("/dashboard");
        }
      }, 1500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not publish menu. Please try again.";
      setStepError(msg);
      setPublishing(false);
      setSaving(false);
      toast.error("Publish failed", { description: msg });
    }
  }

  if (loading) {
    return (
      <AuthBrandLoader
        title="Opening restaurant setup"
        description="Loading your onboarding progress..."
      />
    );
  }

  const hasProfile = Boolean(name.trim() && restaurantId);
  const hasMenuItems = items.length > 0;
  const hasTables = tables.length > 0;
  const canPublish = hasProfile && hasMenuItems;

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#18181B]">
      <AuthTransitionOverlay
        open={publishing}
        title="Publishing your digital menu"
        description="Making your QR menu live and opening your restaurant dashboard..."
      />
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E7E2DD] bg-[#FAF8F5]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/dashboard" className="inline-flex items-center">
            <TabloryLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-[#78716C] sm:inline">
              Step {step} of {STEPS.length}
            </span>
            <Button variant="outline" size="sm" asChild className="bg-white">
              <Link href="/dashboard">Save &amp; Exit</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-10">
        {/* Mobile-First Progress Header (< sm): clean progress bar + scrollable step pills */}
        <div className="mb-6 space-y-3 sm:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#C94A1E]">
              Step {step} of {STEPS.length}
            </span>
            <span className="text-xs font-semibold text-[#18181B]">
              {STEPS[step - 1]?.title}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E7E2DD]">
            <div
              className="h-full rounded-full bg-[#E15A2B] transition-all duration-300"
              style={{ width: `${(step / STEPS.length) * 100}%` }}
            />
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {STEPS.map((s) => {
              const isCurrent = s.num === step;
              const isCompleted = s.num < step;
              const clickable = Boolean(restaurantId) || s.num === 1;
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && setStep(s.num)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    isCurrent
                      ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                      : isCompleted
                        ? "border-[#E7E2DD] bg-white text-[#18181B]"
                        : "border-[#E7E2DD] bg-white/60 text-[#78716C]",
                    clickable ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold",
                      isCurrent
                        ? "bg-[#E15A2B] text-white"
                        : isCompleted
                          ? "bg-[#18181B] text-white"
                          : "bg-[#EFEAE4] text-[#78716C]"
                    )}
                  >
                    {isCompleted ? <Check className="h-2.5 w-2.5" /> : s.num}
                  </span>
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop 5-Step Progress Navigation (sm+) */}
        <ol className="mb-8 hidden sm:grid sm:grid-cols-5 sm:gap-2.5">
          {STEPS.map((s) => {
            const isCurrent = s.num === step;
            const isCompleted = s.num < step;
            const clickable = Boolean(restaurantId) || s.num === 1;
            return (
              <li key={s.num}>
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && setStep(s.num)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[var(--radius-control)] border px-3.5 py-2.5 text-left transition-colors",
                    isCurrent
                      ? "border-[#E15A2B] bg-[#FDF0E9] text-[#C94A1E]"
                      : isCompleted
                        ? "border-[#E7E2DD] bg-white text-[#18181B]"
                        : "border-transparent bg-transparent text-[#78716C]",
                    clickable ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      isCurrent
                        ? "bg-[#E15A2B] text-white"
                        : isCompleted
                          ? "bg-[#18181B] text-white"
                          : "border border-[#E7E2DD] bg-white text-[#78716C]"
                    )}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </span>
                  <span className="truncate text-xs font-semibold">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* STEP 1 — RESTAURANT ESSENTIALS */}
        {step === 1 && (
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="rounded-[var(--radius-card)] border border-[#E7E2DD] bg-white px-4 py-3.5 text-xs leading-5 text-[#57534E]">
              <p className="font-semibold text-[#18181B]">
                Welcome to Tablory — go live in 5 quick steps (~3 minutes)
              </p>
              <p className="mt-1">
                1. Add restaurant details → 2. Upload your menu photo/PDF or add dishes → 3. Pick a template → 4. Generate table QR codes → 5. Publish! You can save &amp; resume anytime.
              </p>
            </div>
            <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Store className="h-5 w-5 text-[#E15A2B]" />
                Step 1: Restaurant essentials
              </CardTitle>
              <CardDescription>
                Set up your core restaurant details and choose how guests will use your QR menu.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveStep1} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="ob-name">Restaurant name *</Label>
                  <Input
                    id="ob-name"
                    required
                    placeholder="e.g. Spice Garden Kitchen"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Operating mode</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        {
                          id: "ORDERING",
                          title: "QR Menu + Live Ordering",
                          desc: "Guests order from tables, kitchen receives KOTs, and bills run live.",
                        },
                        {
                          id: "VIEW_ONLY",
                          title: "View-Only Digital Menu",
                          desc: "Guests browse dishes, prices, and languages with cart hidden.",
                        },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMenuMode(m.id)}
                        className={cn(
                          "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                          menuMode === m.id
                            ? "border-[#E15A2B] bg-[#FDF0E9]"
                            : "border-[#E7E2DD] bg-white hover:border-stone-300"
                        )}
                      >
                        <p className="text-sm font-bold text-[#18181B]">{m.title}</p>
                        <p className="mt-1 text-xs leading-5 text-[#57534E]">{m.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ob-city">City</Label>
                    <Input
                      id="ob-city"
                      placeholder="e.g. Jaipur, Bengaluru..."
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ob-phone">Contact phone</Label>
                    <Input
                      id="ob-phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ob-desc">Short cuisine description (optional)</Label>
                  <Textarea
                    id="ob-desc"
                    rows={2}
                    placeholder="e.g. North Indian family kitchen & tandoor"
                    value={cuisine}
                    onChange={(e) => setCuisine(e.target.value)}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={saving} className="h-11 w-full px-6 sm:w-auto">
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save &amp; Build Menu
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          </div>
        )}

        {/* STEP 2 — BUILD YOUR MENU (Import Existing Menu OR Add Manually with Inline Categories) */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Path A: Import Printed Menu */}
              <Card className="lg:col-span-5 flex flex-col justify-between border-[#E15A2B]/30 bg-white">
                <CardHeader>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0E9] text-[#E15A2B]">
                    <ScanLine className="h-5 w-5" />
                  </div>
                  <CardTitle className="mt-3 text-lg">Import your printed menu</CardTitle>
                  <CardDescription>
                    Upload a clear photo or PDF of your current menu. Review every extracted dish
                    and price before saving.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    type="button"
                    onClick={() => setAiImportOpen(true)}
                    className="h-11 w-full bg-[#E15A2B] font-bold text-white hover:bg-[#C94A1E]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Upload Menu Photo or PDF
                  </Button>
                </CardContent>
              </Card>

              {/* Path B: Add Dishes Manually (with Inline Categories) */}
              <Card className="lg:col-span-7">
                <CardHeader className="flex flex-col items-start justify-between gap-3 space-y-0 sm:flex-row">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <UtensilsCrossed className="h-5 w-5 text-[#E15A2B]" />
                      Add dishes manually
                    </CardTitle>
                    <CardDescription>
                      Create categories inline and add your signature dishes right away.
                    </CardDescription>
                  </div>
                  {categories.length === 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={seedSuggestedCategories}
                    >
                      Add Suggested Categories
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Inline Category Bar */}
                  <form onSubmit={addCategoryInline} className="flex gap-2">
                    <Input
                      placeholder="New category (e.g. Starters, Main Course)..."
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                    />
                    <Button type="submit" variant="outline" disabled={saving || !newCatName.trim()} className="h-11 shrink-0">
                      <Plus className="h-4 w-4" />
                      Category
                    </Button>
                  </form>

                  {categories.length > 0 && (
                    <form onSubmit={addDishInline} className="space-y-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          placeholder="Dish name (e.g. Paneer Tikka)"
                          value={dishName}
                          onChange={(e) => setDishName(e.target.value)}
                        />
                        <Input
                          type="number"
                          min="1"
                          placeholder="Price (INR)"
                          value={dishPrice}
                          onChange={(e) => setDishPrice(e.target.value)}
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <select
                          value={dishCategoryId}
                          onChange={(e) => setDishCategoryId(e.target.value)}
                          className="h-11 rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={dishDietary}
                          onChange={(e) => setDishDietary(e.target.value as MenuItemEntry["dietaryType"])}
                          className="h-11 rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B]"
                        >
                          <option value="VEG">Veg</option>
                          <option value="NON_VEG">Non-Veg</option>
                          <option value="EGG">Egg</option>
                          <option value="NONE">None</option>
                        </select>
                        <Button type="submit" disabled={saving} className="h-11">
                          <Plus className="h-4 w-4" />
                          Add Dish
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Added Dishes Summary */}
                  <div className="rounded-xl border border-[#E7E2DD] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E7E2DD] px-4 py-2.5 text-xs font-semibold text-[#57534E]">
                      <span>Added dishes ({items.length})</span>
                      <span>{categories.length} categories</span>
                    </div>
                    {items.length === 0 ? (
                      <p className="p-4 text-center text-xs text-[#78716C]">
                        No dishes added yet. Upload your menu photo on the left or add your first dish above.
                      </p>
                    ) : (
                      <ul className="max-h-48 divide-y divide-[#E7E2DD] overflow-y-auto px-4">
                        {items.slice(0, 8).map((item) => (
                          <li key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                            <span className="font-medium text-[#18181B]">{item.name}</span>
                            <span className="font-semibold tabular-nums text-[#18181B]">
                              {formatCurrency(item.price, currency)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(1)} className="h-11 bg-white">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button onClick={() => setStep(3)} className="h-11 px-6">
                Continue to Appearance
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <AiMenuImport
              open={aiImportOpen}
              onOpenChange={setAiImportOpen}
              categories={categories}
              existingItemNames={items.map((i) => i.name)}
              onImported={() => void loadMenuAndTables()}
            />
          </div>
        )}

        {/* STEP 3 — CUSTOMIZE APPEARANCE (Template + Live Mobile Preview) */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Palette className="h-5 w-5 text-[#E15A2B]" />
                    Step 3: Customize appearance
                  </CardTitle>
                  <CardDescription>
                    Choose your guest-facing menu template and primary brand accent color.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-3">
                    {TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTemplate(t.id)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border p-4 text-left transition-colors cursor-pointer",
                          template === t.id
                            ? "border-[#E15A2B] bg-[#FDF0E9]"
                            : "border-[#E7E2DD] bg-white hover:border-stone-300"
                        )}
                      >
                        <div>
                          <p className="text-sm font-bold text-[#18181B]">{t.name}</p>
                          <p className="mt-0.5 text-xs text-[#57534E]">{t.desc}</p>
                        </div>
                        {template === t.id && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E15A2B] text-white">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ob-color">Brand accent color</Label>
                    <div className="flex items-center gap-3">
                      <input
                        id="ob-color"
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="h-11 w-14 cursor-pointer rounded-lg border border-[#E7E2DD] bg-white p-1"
                      />
                      <Input
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="max-w-[180px] font-mono"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Contextual Live Mobile Preview */}
              <div className="lg:col-span-5">
                <div className="mx-auto max-w-[300px] overflow-hidden rounded-[2rem] border-[6px] border-[#18181B] bg-white shadow-md">
                  <div
                    className={cn(
                      "px-4 py-4",
                      template === "MODERN"
                        ? "bg-[#18181B] text-white"
                        : template === "CLASSIC"
                          ? "bg-[#FAF7F2] text-[#18181B] border-b border-stone-200"
                          : "bg-white text-[#18181B] border-b border-stone-200"
                    )}
                  >
                    <p
                      className={cn(
                        "text-lg font-bold leading-tight",
                        template === "CLASSIC" && "font-serif"
                      )}
                    >
                      {name || "Your Restaurant"}
                    </p>
                    <p className="mt-0.5 text-xs opacity-70">
                      {cuisine || "Digital QR Menu"}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "min-h-[260px] p-4",
                      template === "CLASSIC" ? "bg-[#FAF7F2]" : "bg-white"
                    )}
                  >
                    {items.length === 0 ? (
                      <p className="py-12 text-center text-xs text-[#78716C]">
                        Add dishes in Step 2 to preview your real menu here.
                      </p>
                    ) : (
                      <ul className="divide-y divide-stone-200/80">
                        {items.slice(0, 4).map((item) => (
                          <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                            <span
                              className={cn(
                                "font-semibold text-[#18181B]",
                                template === "CLASSIC" && "font-serif"
                              )}
                            >
                              {item.name}
                            </span>
                            <span className="font-bold tabular-nums text-[#18181B]">
                              {formatCurrency(item.price, currency)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="p-3">
                    <div
                      className="rounded-xl px-3 py-2 text-center text-xs font-bold text-white"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {menuMode === "VIEW_ONLY" ? "View-Only Menu" : "Order from Table"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(2)} className="h-11 bg-white">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button onClick={saveAppearanceAndContinue} disabled={saving} className="h-11 px-6">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save &amp; Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 4 — ORDERING & QR (Operating-Mode-Aware) */}
        {step === 4 && (
          <Card className="mx-auto max-w-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <QrCode className="h-5 w-5 text-[#E15A2B]" />
                Step 4: Ordering &amp; QR configuration
              </CardTitle>
              <CardDescription>
                {menuMode === "VIEW_ONLY"
                  ? "Your View-Only menu uses one general restaurant QR code — no table setup or UPI required."
                  : "Create table QR codes for dine-in ordering and optionally add your merchant UPI ID."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {menuMode === "VIEW_ONLY" ? (
                <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-5 text-sm text-[#57534E]">
                  <p className="font-semibold text-[#18181B]">General Menu QR Ready</p>
                  <p className="mt-1">
                    Guests scanning your restaurant QR will open{" "}
                    <span className="font-mono text-xs text-[#C94A1E]">/menu/{slug}</span> in
                    View-Only mode. You can download your printable QR anytime from Tables &amp; QR.
                  </p>
                </div>
              ) : (
                <>
                  <form onSubmit={addTableQr} className="flex gap-2">
                    <Input
                      placeholder="Table number (e.g. 1, 2, Patio-1)"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                    />
                    <Button type="submit" disabled={saving || !tableNumber.trim()} className="h-11 shrink-0">
                      <Plus className="h-4 w-4" />
                      Add Table QR
                    </Button>
                  </form>

                  {tables.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {tables.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-col items-center rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-3"
                        >
                          <span className="text-xs font-bold text-[#18181B]">
                            Table {t.tableNumber}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={t.qrCode.qrDataUrl}
                            alt={`Table ${t.tableNumber} QR`}
                            className="mt-2 h-24 w-24 rounded-lg border border-[#E7E2DD] bg-white p-1"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 border-t border-[#E7E2DD] pt-5">
                    <Label htmlFor="ob-upi">Merchant UPI ID (optional)</Label>
                    <Input
                      id="ob-upi"
                      placeholder="e.g. spicegarden@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                    />
                    <p className="text-xs text-[#78716C]">
                      Guest UPI payments go directly to your merchant account with 0% commission.
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(3)} className="h-11 bg-white">
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button onClick={saveOrderingAndContinue} disabled={saving} className="h-11 px-6">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Review &amp; Publish
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 5 — REVIEW & PUBLISH (Accurate Readiness Validation) */}
        {step === 5 && (
          <Card className="mx-auto max-w-2xl">
            <CardHeader>
              <CardTitle className="text-xl">Step 5: Review &amp; publish</CardTitle>
              <CardDescription>
                {canPublish
                  ? "Your restaurant meets all publishing requirements. Publish now to make your QR menu live."
                  : "Complete the required items below before publishing, or save as a draft."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <ul className="divide-y divide-[#E7E2DD] rounded-xl border border-[#E7E2DD] bg-white">
                {[
                  {
                    ok: hasProfile,
                    label: "Restaurant essentials completed",
                    detail: name || "Missing restaurant name",
                    targetStep: 1,
                  },
                  {
                    ok: hasMenuItems,
                    label: "At least one publishable menu item (Required)",
                    detail: `${items.length} dishes across ${categories.length} categories`,
                    targetStep: 2,
                  },
                  {
                    ok: true,
                    label: "Menu appearance configured",
                    detail: `${template} template selected`,
                    targetStep: 3,
                  },
                  {
                    ok: menuMode === "VIEW_ONLY" ? true : hasTables,
                    label:
                      menuMode === "VIEW_ONLY"
                        ? "General QR ready (View-Only mode)"
                        : "Table QR codes configured (Recommended)",
                    detail:
                      menuMode === "VIEW_ONLY"
                        ? "No table setup required"
                        : `${tables.length} table QR codes created`,
                    targetStep: 4,
                  },
                ].map((check) => (
                  <li
                    key={check.label}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          check.ok ? "text-[#059669]" : "text-[#D97706]"
                        )}
                      />
                      <div>
                        <p className="font-semibold text-[#18181B]">{check.label}</p>
                        <p className="text-xs text-[#78716C]">{check.detail}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setStep(check.targetStep)}
                      className="text-xs text-[#C94A1E]"
                    >
                      Edit
                    </Button>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 text-sm">
                <p className="font-semibold text-[#18181B]">Public menu URL</p>
                <p className="mt-1 break-all font-mono text-xs text-[#C94A1E]">/menu/{slug}</p>
                <p className="mt-2 text-xs text-[#78716C]">
                  Your {BILLING_CONFIG.trialDays}-day free trial is active with 0% order commission.
                </p>
              </div>

              {stepError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {stepError}
                </div>
              )}

              {!canPublish && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
                  <strong>Action needed before publishing:</strong>{" "}
                  {!hasProfile
                    ? "Enter your restaurant name in Step 1."
                    : "Add at least one menu dish in Step 2 (import a menu photo/PDF or add a dish manually)."}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button variant="outline" onClick={() => setStep(4)} className="h-11 bg-white">
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button variant="outline" asChild className="h-11 bg-white">
                    <Link href="/dashboard">
                      Save as Draft
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    onClick={handlePublish}
                    disabled={saving}
                    className="h-11 bg-[#E15A2B] px-6 font-bold text-white hover:bg-[#C94A1E]"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Publish Digital Menu
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
