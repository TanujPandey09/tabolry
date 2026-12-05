"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Check, ExternalLink, Loader2, Save, Smartphone, Palette } from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AppearanceSkeleton, ErrorState } from "@/components/ui/states";
import type {
  PublicMenuCategory,
  PublicMenuRestaurant,
} from "@/components/menu/public-menu-view";
import { cn } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";

const PublicMenuView = dynamic(
  () => import("@/components/menu/public-menu-view").then((m) => m.PublicMenuView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] items-center justify-center bg-stone-50 text-xs font-medium text-stone-400 animate-pulse">
        Loading live menu preview...
      </div>
    ),
  }
);

const APPEARANCE_PROFILE_URL = "/api/restaurants/current?include=profile";

const TEMPLATES: Array<{
  id: "MODERN" | "CLASSIC" | "MINIMAL";
  name: string;
  shortName: string;
  desc: string;
}> = [
  {
    id: "MODERN",
    name: "Modern Card",
    shortName: "Modern",
    desc: "Clean elevated cards — ideal for cafes & casual dining.",
  },
  {
    id: "CLASSIC",
    name: "Classic Bistro",
    shortName: "Classic",
    desc: "Warm stone tones with refined serif headings.",
  },
  {
    id: "MINIMAL",
    name: "Minimal List",
    shortName: "Minimal",
    desc: "Crisp white divider list for ultra-fast scanning.",
  },
];

const COLOR_PRESETS = [
  "#E15A2B",
  "#C2410C",
  "#15803D",
  "#991B1B",
  "#854D0E",
  "#18181B",
];

export default function AppearancePage() {
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [mobileTab, setMobileTab] = React.useState<"customize" | "preview">("customize");

  const [restaurant, setRestaurant] = React.useState<
    (PublicMenuRestaurant & { isPublished: boolean; status: string }) | null
  >(null);
  const [categories, setCategories] = React.useState<PublicMenuCategory[]>([]);

  const [template, setTemplate] = React.useState<"MODERN" | "CLASSIC" | "MINIMAL">("MODERN");
  const [primaryColor, setPrimaryColor] = React.useState("#E15A2B");
  const [isPublished, setIsPublished] = React.useState(false);

  const load = React.useCallback(async () => {
    const applyData = (
      r: PublicMenuRestaurant & { isPublished: boolean; status: string },
      catList: Array<{ id: string; name: string; description: string | null }>,
      items: Array<{ categoryId: string | null } & PublicMenuCategory["menuItems"][number]>
    ) => {
      setRestaurant(r);
      setTemplate(r.template || "MODERN");
      const normalizedColor =
        !r.primaryColor || r.primaryColor.toUpperCase() === "#2563EB"
          ? "#E15A2B"
          : r.primaryColor;
      setPrimaryColor(normalizedColor);
      setIsPublished(Boolean(r.isPublished));

      const cats: PublicMenuCategory[] = catList.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        menuItems: items.filter((i) => i.categoryId === c.id),
      }));

      const uncategorized = items.filter((i) => !i.categoryId);
      if (uncategorized.length > 0) {
        cats.push({
          id: "other",
          name: "More Items",
          description: null,
          menuItems: uncategorized,
        });
      }
      setCategories(cats);
    };

    const cachedRest = getCachedData<{
      restaurant: PublicMenuRestaurant & { isPublished: boolean; status: string };
    }>(APPEARANCE_PROFILE_URL);
    const cachedCats = getCachedData<{
      categories: Array<{ id: string; name: string; description: string | null }>;
    }>("/api/categories");
    const cachedItems = getCachedData<{
      items: Array<{ categoryId: string | null } & PublicMenuCategory["menuItems"][number]>;
    }>("/api/menu-items");

    const hasCache = Boolean(cachedRest?.restaurant && cachedCats && cachedItems);
    if (hasCache && cachedRest && cachedCats && cachedItems) {
      applyData(cachedRest.restaurant, cachedCats.categories || [], cachedItems.items || []);
      setLoading(false);
    } else {
      setLoading(true);
    }

    setError(null);
    try {
      const [restJson, catJson, itemJson] = await Promise.all([
        fetchCachedJson<{
          restaurant: PublicMenuRestaurant & { isPublished: boolean; status: string };
        }>(APPEARANCE_PROFILE_URL, { force: true }),
        fetchCachedJson<{
          categories: Array<{ id: string; name: string; description: string | null }>;
        }>("/api/categories", { force: true }),
        fetchCachedJson<{
          items: Array<{ categoryId: string | null } & PublicMenuCategory["menuItems"][number]>;
        }>("/api/menu-items", { force: true }),
      ]);
      applyData(restJson.restaurant, catJson.categories || [], itemJson.items || []);
    } catch (err) {
      if (!hasCache) {
        setError(err instanceof Error ? err.message : "Unable to load appearance settings");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template,
          primaryColor,
          isPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save appearance");
      setRestaurant((prev) => (prev ? { ...prev, ...json.restaurant } : prev));
      toast.success("Menu appearance saved — live on all QR codes");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save appearance");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <AppearanceSkeleton />;
  if (error || !restaurant) return <ErrorState message={error || "Failed"} onRetry={load} />;

  return (
    <div className="space-y-4 lg:space-y-6 pb-16 lg:pb-0">
      {/* Desktop Header */}
      <div className="hidden lg:flex lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Menu Appearance</h1>
          <p className="text-sm text-stone-500">
            Choose a layout template, tune your brand accent color, and preview before publishing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-xl bg-white">
            <Link href={`/menu/${restaurant.slug}`} target="_blank">
              Open Live URL
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving} className="rounded-xl">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Theme
          </Button>
        </div>
      </div>

      {/* Mobile Sticky Segmented Tab Bar: Customize | Live Preview */}
      <div className="sticky top-[var(--dashboard-mobile-header-height)] z-[var(--z-sticky)] -mx-3 min-[360px]:-mx-4 px-3 min-[360px]:px-4 py-2.5 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80 sm:-mx-6 sm:px-6 lg:hidden">
        <div className="grid grid-cols-2 rounded-xl border border-stone-200 bg-white p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMobileTab("customize")}
            className={cn(
              "flex min-h-[var(--touch-target-min)] items-center justify-center gap-1.5 rounded-lg py-2 transition-all active:scale-95 cursor-pointer",
              mobileTab === "customize"
                ? "bg-stone-900 text-white"
                : "text-stone-600"
            )}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Customize</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("preview")}
            className={cn(
              "flex min-h-[var(--touch-target-min)] items-center justify-center gap-1.5 rounded-lg py-2 transition-all active:scale-95 cursor-pointer",
              mobileTab === "preview"
                ? "bg-stone-900 text-white"
                : "text-stone-600"
            )}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Live Preview</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        {/* Controls Column — Clean Flat Divided Sections (Zero Nested Card Clutter) */}
        <div
          className={cn(
            "min-w-0 lg:col-span-5 space-y-5",
            mobileTab === "preview" ? "hidden lg:block" : "block"
          )}
        >
          {/* Section 1: Template Picker — Compact 3-Column Visual Selector */}
          <section className="min-w-0 rounded-[var(--radius-card)] bg-white border border-stone-200/80 p-4 shadow-2xs lg:p-5 space-y-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-stone-900">Menu Template</h2>
              <p className="text-xs text-stone-500">
                Tap a style to update guest menu layout instantly
              </p>
            </div>

            {/* 3-Column Visual Mini-Wireframe Tiles (Fits 100% cleanly on mobile width) */}
            <div className="grid grid-cols-3 gap-2.5">
              {TEMPLATES.map((t) => {
                const selected = template === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    className={cn(
                      "relative flex flex-col items-start rounded-xl border p-2.5 text-left transition-all active:scale-[0.97] cursor-pointer",
                      selected
                        ? "border-[#E15A2B] bg-[#E15A2B]/[0.06] ring-1 ring-[#E15A2B]"
                        : "border-stone-200 bg-stone-50/50 hover:bg-stone-50"
                    )}
                  >
                    {/* Tiny Visual Wireframe Thumbnail */}
                    <div className="w-full h-14 rounded-lg border border-stone-200/80 bg-white p-1.5 flex flex-col gap-1 overflow-hidden">
                      <div
                        className="h-2.5 w-full rounded-sm opacity-90"
                        style={{ backgroundColor: primaryColor }}
                      />
                      {t.id === "MODERN" && (
                        <div className="grid grid-cols-2 gap-1 flex-1">
                          <div className="rounded bg-stone-100 border border-stone-200/60" />
                          <div className="rounded bg-stone-100 border border-stone-200/60" />
                        </div>
                      )}
                      {t.id === "CLASSIC" && (
                        <div className="flex flex-col gap-1 flex-1 bg-[#FAF7F2] rounded p-1">
                          <div className="h-1.5 w-3/4 mx-auto rounded bg-stone-300" />
                          <div className="h-1 w-full rounded bg-stone-200" />
                          <div className="h-1 w-5/6 rounded bg-stone-200" />
                        </div>
                      )}
                      {t.id === "MINIMAL" && (
                        <div className="flex flex-col justify-center gap-1.5 flex-1 px-0.5">
                          <div className="h-1 w-full rounded bg-stone-200" />
                          <div className="h-1 w-full rounded bg-stone-200" />
                          <div className="h-1 w-2/3 rounded bg-stone-200" />
                        </div>
                      )}
                    </div>

                    <div className="mt-2 flex w-full items-center justify-between gap-1">
                      <span className="text-xs font-extrabold text-stone-900 truncate">
                        {t.shortName}
                      </span>
                      {selected && (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#E15A2B] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected template 1-line description */}
            <p className="text-xs text-stone-500 bg-stone-50 rounded-xl px-3 py-2 border border-stone-100">
              <strong className="text-stone-800">
                {TEMPLATES.find((t) => t.id === template)?.name}:
              </strong>{" "}
              {TEMPLATES.find((t) => t.id === template)?.desc}
            </p>
          </section>

          {/* Section 2: Brand Color + Visibility (One Clean Divided Panel) */}
          <section className="min-w-0 rounded-[var(--radius-card)] bg-white border border-stone-200/80 divide-y divide-stone-100 shadow-2xs">
            <div className="px-4 py-4 lg:p-5 space-y-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-stone-900">Brand Accent Color</h2>
                <p className="text-xs text-stone-500">
                  Category pills, order CTA button, table badge &amp; QR PDFs
                </p>
              </div>

              <div className="flex items-center justify-between gap-2">
                {COLOR_PRESETS.map((hex) => {
                  const active = primaryColor.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setPrimaryColor(hex)}
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-full border-2 cursor-pointer transition-transform active:scale-95",
                        active ? "scale-110 border-stone-900" : "border-white shadow-xs"
                      )}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      aria-label={`Select color ${hex}`}
                    >
                      {active && <Check className="h-4 w-4 text-white" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-xl bg-[#FAF8F5] p-1"
                  aria-label="Custom accent color picker"
                />
                <div className="flex-1">
                  <Label className="sr-only">Hex Color</Label>
                  <Input
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="font-mono rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-4 lg:p-5">
              <div className="min-w-0">
                <p className="text-sm font-bold text-stone-900">Publish Public Menu</p>
                <p className="text-xs text-stone-500">
                  Allow customers to open your menu via QR codes
                </p>
              </div>
              <Switch
                checked={isPublished}
                disabled={restaurant.status !== "ACTIVE"}
                onCheckedChange={setIsPublished}
              />
            </div>
          </section>
        </div>

        {/* Live Preview Column — Native Full-Width on Mobile, iPhone Frame on Desktop */}
        <div
          className={cn(
            "min-w-0 lg:col-span-7",
            mobileTab === "customize" ? "hidden lg:block" : "block"
          )}
        >
          {/* Mobile: Bounded Live Preview (Zero horizontal overflow on 320px–1023px) */}
          <div className="min-w-0 w-full max-w-full rounded-[var(--radius-card)] border border-stone-200 bg-white lg:hidden overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-stone-50 border-b border-stone-200/80 text-xs">
              <span className="font-bold text-stone-700">
                {TEMPLATES.find((t) => t.id === template)?.name} Preview
              </span>
              <Link
                href={`/menu/${restaurant.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 font-bold text-[#E15A2B]"
              >
                Open Live <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
            <PublicMenuView
              restaurant={{
                ...restaurant,
                template,
                primaryColor,
              }}
              categories={categories}
              table={{ tableNumber: "3", label: "Preview" }}
              isPreview
            />
          </div>

          {/* Desktop: Framed Live Phone Mockup */}
          <div className="hidden lg:block rounded-2xl border border-stone-200/90 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/70 px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                <Smartphone className="h-4 w-4 text-[#E15A2B]" />
                Live Mobile Menu Preview
              </div>
              <span className="font-mono text-xs text-stone-400">
                /menu/{restaurant.slug}
              </span>
            </div>
            <div className="flex justify-center bg-stone-100/80 p-8">
              <div className="w-full max-w-[390px] overflow-hidden rounded-[2.5rem] border-[10px] border-stone-900 bg-white shadow-2xl relative">
                <div className="absolute top-2.5 left-1/2 -translate-x-1/2 h-4 w-24 bg-stone-900 rounded-full z-50 pointer-events-none flex items-center justify-end pr-2">
                  <span className="h-2 w-2 rounded-full bg-stone-800" />
                </div>
                <div
                  data-lenis-prevent
                  className="max-h-[660px] overflow-y-auto scrollbar-none overscroll-contain"
                >
                  <PublicMenuView
                    restaurant={{
                      ...restaurant,
                      template,
                      primaryColor,
                    }}
                    categories={categories}
                    table={{ tableNumber: "3", label: "Preview" }}
                    isPreview
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom Save Bar (Respects DashboardShell Mobile Nav Height & Safe Area) */}
      <div className="fixed inset-x-0 bottom-[var(--dashboard-mobile-nav-height)] z-[var(--z-sticky)] border-t border-stone-200/90 bg-white/95 backdrop-blur-xl px-3 min-[360px]:px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" asChild className="min-h-[var(--touch-target-min)] rounded-xl bg-white px-3.5 shrink-0">
            <Link href={`/menu/${restaurant.slug}`} target="_blank">
              <ExternalLink className="h-4 w-4" />
              <span>Live</span>
            </Link>
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="min-h-[var(--touch-target-min)] flex-1 rounded-xl font-bold"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>{saving ? "Saving..." : "Save Appearance"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
