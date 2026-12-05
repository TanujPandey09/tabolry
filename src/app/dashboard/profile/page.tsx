"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Loader2,
  Palette,
  Save,
  ShieldCheck,
  QrCode,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Store,
  Globe,
  ExternalLink,
  ShoppingBag,
  Sparkles,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { ImageUpload } from "@/components/ui/image-upload";
import { CityAutocomplete } from "@/components/ui/city-autocomplete";
import { FormPageSkeleton, ErrorState } from "@/components/ui/states";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, slugify } from "@/lib/utils";
import { fetchCachedJson, getCachedData } from "@/lib/client-cache";
import { COMMON_TIMEZONES } from "@/lib/menu-schedule";

const PROFILE_URL = "/api/restaurants/current?include=profile";

export default function RestaurantProfilePage() {
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [verifyingUpi, setVerifyingUpi] = React.useState(false);
  const [upiVerifyState, setUpiVerifyState] = React.useState<{
    status: "idle" | "npci_verified" | "format_ok" | "invalid";
    customerName?: string | null;
    isLikelyMerchant?: boolean;
    message?: string;
  }>({ status: "idle" });
  const [testQrOpen, setTestQrOpen] = React.useState(false);
  const [testQrDataUrl, setTestQrDataUrl] = React.useState<string | null>(null);
  const [savedSnapshot, setSavedSnapshot] = React.useState<string | null>(null);
  const [mobileSection, setMobileSection] = React.useState<
    null | "general" | "branding" | "channels" | "payments" | "location"
  >(null);

  const [form, setForm] = React.useState({
    name: "",
    slug: "",
    logoUrl: "",
    coverImageUrl: "",
    description: "",
    phone: "",
    whatsappNumber: "",
    upiId: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    currency: "INR",
    timezone: "Asia/Kolkata",
    primaryColor: "#E15A2B",
    menuMode: "ORDERING" as "VIEW_ONLY" | "ORDERING",
    isDineInEnabled: true,
    isTakeawayEnabled: true,
    isDeliveryEnabled: false,
    deliveryFee: "0",
    minDeliveryAmount: "0",
    deliveryAreas: "",
    estimatedPrepTimeMin: "25",
  });

  const load = React.useCallback(async () => {
    const applyProfile = (r: Record<string, unknown>) => {
      const str = (key: string, fallback = "") =>
        typeof r[key] === "string" ? (r[key] as string) : fallback;
      const rawColor = str("primaryColor");
      const nextForm = {
        name: str("name"),
        slug: str("slug"),
        logoUrl: str("logoUrl"),
        coverImageUrl: str("coverImageUrl"),
        description: str("description"),
        phone: str("phone"),
        whatsappNumber: str("whatsappNumber"),
        upiId: str("upiId"),
        address: str("address"),
        city: str("city"),
        state: str("state"),
        country: str("country", "India"),
        currency: str("currency", "INR"),
        timezone: str("timezone", "Asia/Kolkata"),
        primaryColor: !rawColor || rawColor.toUpperCase() === "#2563EB" ? "#E15A2B" : rawColor,
        menuMode: (r.menuMode === "VIEW_ONLY" ? "VIEW_ONLY" : "ORDERING") as "VIEW_ONLY" | "ORDERING",
        isDineInEnabled: r.isDineInEnabled !== false,
        isTakeawayEnabled: r.isTakeawayEnabled !== false,
        isDeliveryEnabled: r.isDeliveryEnabled === true,
        deliveryFee: String(r.deliveryFee ?? 0),
        minDeliveryAmount: String(r.minDeliveryAmount ?? 0),
        deliveryAreas: str("deliveryAreas"),
        estimatedPrepTimeMin: String(r.estimatedPrepTimeMin ?? 25),
      };
      setForm(nextForm);
      setSavedSnapshot(JSON.stringify(nextForm));
    };

    const cached = getCachedData<{ restaurant: Record<string, unknown> }>(PROFILE_URL);
    if (cached?.restaurant) {
      applyProfile(cached.restaurant);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const json = await fetchCachedJson<{ restaurant: Record<string, unknown> }>(PROFILE_URL, {
        force: true,
      });
      applyProfile(json.restaurant);
    } catch (err) {
      if (!cached) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const isDirty = React.useMemo(
    () => savedSnapshot !== null && JSON.stringify(form) !== savedSnapshot,
    [form, savedSnapshot]
  );

  React.useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function handleDiscardChanges() {
    if (!savedSnapshot) return;
    try {
      setForm(JSON.parse(savedSnapshot));
      toast.info("Unsaved changes discarded");
    } catch {
      // ignore malformed snapshot
    }
  }

  const testUpiUri = React.useMemo(() => {
    const vpa = form.upiId.trim();
    if (!vpa) return "";
    return `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(
      form.name || "Restaurant"
    )}&am=1.00&cu=INR&tn=${encodeURIComponent("Tablory UPI Test")}`;
  }, [form.upiId, form.name]);

  async function openTestQrModal() {
    if (!form.upiId.trim()) {
      toast.error("Enter a UPI ID first");
      return;
    }
    try {
      const { default: QRCode } = await import("qrcode");
      const url = await QRCode.toDataURL(testUpiUri, { width: 240, margin: 1 });
      setTestQrDataUrl(url);
      setTestQrOpen(true);
    } catch {
      toast.error("Could not generate test UPI QR");
    }
  }

  async function handleVerifyUpi() {
    const vpa = form.upiId.trim();
    if (!vpa) {
      toast.error("Enter your Merchant UPI ID first");
      return;
    }
    setVerifyingUpi(true);
    try {
      const res = await fetch("/api/upi/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ upiId: vpa }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setUpiVerifyState({
          status: "invalid",
          message: data.error || "Invalid UPI ID",
        });
        toast.error(data.error || "Invalid UPI ID");
        return;
      }

      if (data.verified === true) {
        setUpiVerifyState({
          status: "npci_verified",
          customerName: data.customerName,
          isLikelyMerchant: data.isLikelyMerchant,
          message: data.message,
        });
        toast.success(
          data.customerName ? `UPI Verified: ${data.customerName}` : "UPI ID verified via NPCI"
        );
      } else {
        setUpiVerifyState({
          status: "format_ok",
          isLikelyMerchant: data.isLikelyMerchant,
          message: data.message,
        });
        toast.info("Valid Indian UPI handle — scan the ₹1 Test QR to confirm account name");
        await openTestQrModal();
      }
    } catch {
      toast.error("Verification failed. Please try again.");
    } finally {
      setVerifyingUpi(false);
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/restaurants/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update profile");
      setSavedSnapshot(JSON.stringify(form));
      toast.success("Restaurant profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <FormPageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const initialLetter = form.name ? form.name.charAt(0).toUpperCase() : "T";

  return (
    <div className="space-y-6">
      {/* Compact Native Mobile Index Header (< lg when no section selected) */}
      {!mobileSection && (
        <div className="flex min-w-0 items-center justify-between gap-2 lg:hidden">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[clamp(1.5rem,5.5vw,1.75rem)] font-bold leading-[1.15] tracking-[-0.03em] text-[#18181B]">
                Profile
              </h1>
              <StatusBadge
                status={form.menuMode === "ORDERING" ? "ACTIVE" : "DRAFT"}
                label={form.menuMode === "ORDERING" ? "Live Ordering" : "View-Only"}
              />
            </div>
            <p className="mt-0.5 truncate text-xs text-[#78716C]">
              Brand identity, channels, UPI &amp; regional setup
            </p>
          </div>
          {isDirty ? (
            <Button
              type="button"
              variant="brand"
              size="sm"
              disabled={saving}
              onClick={() => void handleSubmit()}
              className="shrink-0 rounded-xl px-3.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save</span>
            </Button>
          ) : form.slug ? (
            <Button variant="outline" size="sm" asChild className="shrink-0 rounded-xl bg-white px-3">
              <Link href={`/menu/${form.slug}`} target="_blank">
                <span>Menu</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>
      )}

      {/* Desktop Unified PageHeader (lg+, Preserved) */}
      <PageHeader
        className="hidden lg:flex"
        title="Restaurant Profile"
        description="Manage your hospitality brand identity, operating mode, direct UPI payouts, and regional settings."
        status={
          <StatusBadge
            status={form.menuMode === "ORDERING" ? "ACTIVE" : "DRAFT"}
            label={form.menuMode === "ORDERING" ? "Live Ordering" : "View-Only Menu"}
          />
        }
        secondaryActions={
          form.slug ? (
            <Button variant="outline" size="sm" asChild className="h-10 bg-white">
              <Link href={`/menu/${form.slug}`} target="_blank">
                Open Live Menu
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          ) : null
        }
        primaryAction={
          <Button
            type="button"
            variant="brand"
            disabled={saving}
            onClick={() => void handleSubmit()}
            className="h-10 px-5"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isDirty ? "Save Changes*" : "Save Changes"}
          </Button>
        }
      />

      {/* Mobile Section Drill-In Back Header (< lg) */}
      {mobileSection && (
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSection(null)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[#18181B] active:bg-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#E15A2B]" />
            <span>Restaurant Profile</span>
          </button>
          <Button
            type="button"
            variant="brand"
            size="sm"
            disabled={saving}
            onClick={() => void handleSubmit()}
            className="h-10 px-4"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </Button>
        </div>
      )}

      {/* Mobile Grouped Settings Index (< lg when no section selected) */}
      {!mobileSection && (
        <div className="space-y-3 lg:hidden">
          <div className="overflow-hidden rounded-xl border border-[#E7E2DD] bg-white divide-y divide-[#E7E2DD]">
            {(
              [
                {
                  id: "general" as const,
                  title: "General Information",
                  subtitle: form.name ? `${form.name} · /menu/${form.slug}` : "Name, slug & contact",
                  icon: Store,
                },
                {
                  id: "branding" as const,
                  title: "Brand Appearance",
                  subtitle: form.logoUrl ? "Logo & cover banner configured" : "Logo, cover photo & preview",
                  icon: Palette,
                },
                {
                  id: "channels" as const,
                  title: "Operating Mode & Channels",
                  subtitle:
                    form.menuMode === "ORDERING"
                      ? "Live ordering enabled"
                      : "View-only digital menu",
                  icon: ShoppingBag,
                },
                {
                  id: "payments" as const,
                  title: "Payment Settings",
                  subtitle: form.upiId ? `UPI: ${form.upiId}` : "Add direct merchant UPI ID",
                  icon: ShieldCheck,
                },
                {
                  id: "location" as const,
                  title: "Location & Regional",
                  subtitle: [form.city, form.timezone].filter(Boolean).join(" · "),
                  icon: Globe,
                },
              ] as const
            ).map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setMobileSection(row.id)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-[#FAF8F5] cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FAF8F5] border border-[#E7E2DD] text-[#E15A2B]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#18181B]">{row.title}</p>
                      <p className="truncate text-xs text-[#78716C]">{row.subtitle}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={cn(
          "grid gap-6 lg:grid-cols-12 lg:items-start",
          !mobileSection && "hidden lg:grid"
        )}
      >
        {/* LEFT COLUMN (~66%): 4 Structured Hospitality Configuration Sections */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. General Information & Public Menu URL */}
          <Card className={cn(mobileSection && mobileSection !== "general" && "hidden lg:block")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#E15A2B]" />
                General information
              </CardTitle>
              <CardDescription>
                Your restaurant name, public menu URL, and guest contact details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Restaurant name *</Label>
                  <Input
                    id="name"
                    required
                    placeholder="e.g. Spice Garden Kitchen"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="slug">Public menu slug *</Label>
                  <div className="flex items-center">
                    <span className="inline-flex h-11 items-center rounded-l-lg border border-r-0 border-[#E7E2DD] bg-[#FAF8F5] px-3 text-xs font-medium text-[#78716C]">
                      /menu/
                    </span>
                    <Input
                      id="slug"
                      required
                      className="rounded-l-none font-mono text-sm"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                    />
                  </div>
                  <p className="text-xs text-[#78716C]">
                    Changing your slug updates your menu URL and invalidates existing printed QR
                    codes — re-download and reprint QRs if you change this.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="desc">Cuisine &amp; hospitality description</Label>
                <Textarea
                  id="desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Tell diners about your cuisine, specialties, or dining experience..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Restaurant phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="whatsappNumber">WhatsApp number (with country code)</Label>
                  <Input
                    id="whatsappNumber"
                    placeholder="e.g. 919810000000"
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      setForm({ ...form, whatsappNumber: e.target.value.replace(/[^0-9+]/g, "") })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. Operating Mode & Order Channels */}
          <Card className={cn(mobileSection && mobileSection !== "channels" && "hidden lg:block")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#E15A2B]" />
                Operating mode &amp; service channels
              </CardTitle>
              <CardDescription>
                Control whether guests only browse your digital menu or submit live orders.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, menuMode: "ORDERING" })}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                    form.menuMode === "ORDERING"
                      ? "border-[#E15A2B] bg-[#FDF0E9]"
                      : "border-[#E7E2DD] bg-white hover:border-stone-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#18181B]">QR Menu with Live Ordering</p>
                    {form.menuMode === "ORDERING" && (
                      <CheckCircle2 className="h-4 w-4 text-[#E15A2B]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#57534E]">
                    Guests browse, order from tables, fire KOTs to your kitchen, and settle via UPI
                    or counter.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setForm({ ...form, menuMode: "VIEW_ONLY" })}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-colors cursor-pointer",
                    form.menuMode === "VIEW_ONLY"
                      ? "border-[#E15A2B] bg-[#FDF0E9]"
                      : "border-[#E7E2DD] bg-white hover:border-stone-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#18181B]">View-Only Digital Menu</p>
                    {form.menuMode === "VIEW_ONLY" && (
                      <CheckCircle2 className="h-4 w-4 text-[#E15A2B]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#57534E]">
                    Hides cart and checkout across all templates. Guests browse and order with your
                    waitstaff.
                  </p>
                </button>
              </div>

              {form.menuMode === "ORDERING" && (
                <div className="space-y-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                    Active ordering channels
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <label className="flex items-center gap-2.5 rounded-lg border border-[#E7E2DD] bg-white px-3 py-2.5 text-sm font-medium text-[#18181B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isDineInEnabled}
                        onChange={(e) => setForm({ ...form, isDineInEnabled: e.target.checked })}
                        className="h-4 w-4 accent-[#E15A2B]"
                      />
                      <span>Dine-in (Table QR)</span>
                    </label>
                    <label className="flex items-center gap-2.5 rounded-lg border border-[#E7E2DD] bg-white px-3 py-2.5 text-sm font-medium text-[#18181B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isTakeawayEnabled}
                        onChange={(e) =>
                          setForm({ ...form, isTakeawayEnabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#E15A2B]"
                      />
                      <span>Takeaway / Pickup</span>
                    </label>
                    <label className="flex items-center gap-2.5 rounded-lg border border-[#E7E2DD] bg-white px-3 py-2.5 text-sm font-medium text-[#18181B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isDeliveryEnabled}
                        onChange={(e) =>
                          setForm({ ...form, isDeliveryEnabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#E15A2B]"
                      />
                      <span>Online / Room Delivery</span>
                    </label>
                  </div>

                  {form.isDeliveryEnabled && (
                    <div className="mt-3 grid gap-3 rounded-xl border border-[#E7E2DD] bg-white p-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="deliveryFee" className="text-xs">
                          Delivery Fee (₹)
                        </Label>
                        <Input
                          id="deliveryFee"
                          type="number"
                          min="0"
                          step="1"
                          value={form.deliveryFee}
                          onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
                          placeholder="0 for free delivery"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="minDeliveryAmount" className="text-xs">
                          Minimum Order (₹)
                        </Label>
                        <Input
                          id="minDeliveryAmount"
                          type="number"
                          min="0"
                          step="1"
                          value={form.minDeliveryAmount}
                          onChange={(e) =>
                            setForm({ ...form, minDeliveryAmount: e.target.value })
                          }
                          placeholder="0 for no minimum"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="estimatedPrepTimeMin" className="text-xs">
                          Est. Prep / Delivery Time (mins)
                        </Label>
                        <Input
                          id="estimatedPrepTimeMin"
                          type="number"
                          min="5"
                          max="180"
                          value={form.estimatedPrepTimeMin}
                          onChange={(e) =>
                            setForm({ ...form, estimatedPrepTimeMin: e.target.value })
                          }
                          placeholder="25"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="deliveryAreas" className="text-xs">
                          Delivery Areas (Hostels, PGs, Rooms)
                        </Label>
                        <Input
                          id="deliveryAreas"
                          value={form.deliveryAreas}
                          onChange={(e) => setForm({ ...form, deliveryAreas: e.target.value })}
                          placeholder="e.g. Hostels 1–6, nearby PGs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Direct Merchant UPI Payments (Dedicated Card) */}
          <Card className={cn(mobileSection && mobileSection !== "payments" && "hidden lg:block")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#059669]" />
                Direct merchant UPI payments
              </CardTitle>
              <CardDescription>
                Guest UPI payments settle directly into your business bank account with 0% Tablory
                commission.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="upiId">Merchant UPI ID (VPA)</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="upiId"
                    placeholder="e.g. yourcafe@okbizaxis or paytmqr...@paytm"
                    value={form.upiId}
                    onChange={(e) => {
                      setForm({ ...form, upiId: e.target.value.trim() });
                      setUpiVerifyState({ status: "idle" });
                    }}
                    className="flex-1 font-mono text-sm"
                  />
                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleVerifyUpi}
                      disabled={verifyingUpi || !form.upiId.trim()}
                      className="h-11 bg-white"
                    >
                      {verifyingUpi ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-[#059669]" />
                      )}
                      Verify UPI
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={openTestQrModal}
                      disabled={!form.upiId.trim()}
                      className="h-11 bg-white"
                    >
                      <QrCode className="h-4 w-4" />
                      Test ₹1 QR
                    </Button>
                  </div>
                </div>
              </div>

              {upiVerifyState.status === "npci_verified" && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
                  <span>
                    Verified via NPCI
                    {upiVerifyState.customerName ? (
                      <>
                        {" "}
                        — Registered Name:{" "}
                        <strong className="font-bold">{upiVerifyState.customerName}</strong>
                      </>
                    ) : null}
                  </span>
                </div>
              )}

              {upiVerifyState.status === "format_ok" && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  <span>
                    Valid Indian UPI handle. Use <strong>Test ₹1 QR</strong> to scan with your own
                    phone and confirm your business name before accepting diner payments.
                  </span>
                </div>
              )}

              {upiVerifyState.status === "invalid" && (
                <p className="text-xs font-medium text-[#DC2626]">{upiVerifyState.message}</p>
              )}

              <p className="text-xs leading-5 text-[#78716C]">
                <strong>Recommended:</strong> Use your Business / Merchant UPI ID (Paytm for
                Business, PhonePe Business, or GPay Business) for soundbox alerts and highest
                payment success.
              </p>
            </CardContent>
          </Card>

          {/* 4. Location, Currency & Schedule Timezone */}
          <Card className={cn(mobileSection && mobileSection !== "location" && "hidden lg:block")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#E15A2B]" />
                Location &amp; regional settings
              </CardTitle>
              <CardDescription>
                Address details, display currency, and timezone for Breakfast / Lunch / Dinner
                schedules.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="address">Street address</Label>
                <Input
                  id="address"
                  placeholder="Shop / Building, Road, Landmark"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="city">City</Label>
                  <CityAutocomplete
                    id="city"
                    value={form.city}
                    onChange={(val) => setForm({ ...form, city: val })}
                    onSelectLocation={(loc) =>
                      setForm((prev) => ({
                        ...prev,
                        city: loc.city,
                        state: loc.state || prev.state,
                        country: loc.country || prev.country,
                        currency: loc.currency || prev.currency,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currency">Currency</Label>
                  <Input
                    id="currency"
                    value={form.currency}
                    onChange={(e) =>
                      setForm({ ...form, currency: e.target.value.toUpperCase().slice(0, 3) })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#E7E2DD] pt-4">
                <Label htmlFor="restaurant-timezone">Restaurant timezone</Label>
                <select
                  id="restaurant-timezone"
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                  className="h-11 w-full max-w-md rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B] focus:border-[#E15A2B] focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/15"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN (~34%): Sticky Hospitality Brand Card & Media Uploads */}
        <aside
          className={cn(
            "space-y-6 lg:col-span-4 lg:sticky lg:top-6",
            mobileSection && mobileSection !== "branding" && "hidden lg:block"
          )}
        >
          {/* Live Guest Identity Card */}
          <Card className="overflow-hidden">
            <div className="relative h-28 bg-[#18181B]">
              {form.coverImageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={form.coverImageUrl}
                  alt={form.name || "Restaurant cover"}
                  className="h-full w-full object-cover opacity-90"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#292524] to-[#18181B] text-xs font-medium text-stone-400">
                  Cover banner preview
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#18181B]/70 via-transparent to-transparent" />
            </div>

            <CardContent className="relative pt-0 px-5 pb-5">
              <div className="-mt-8 flex items-end justify-between gap-3">
                {form.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={form.logoUrl}
                    alt={form.name || "Restaurant logo"}
                    className="h-16 w-16 rounded-xl border-2 border-white bg-white object-cover shadow-sm"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 items-center justify-center rounded-xl border-2 border-white text-xl font-bold text-white shadow-sm"
                    style={{ backgroundColor: form.primaryColor || "#E15A2B" }}
                  >
                    {initialLetter}
                  </div>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] border border-[#E7E2DD] px-2.5 py-1 text-[11px] font-semibold text-[#57534E]">
                  <Sparkles className="h-3 w-3 text-[#E15A2B]" />
                  Live Header Preview
                </span>
              </div>

              <div className="mt-3">
                <h2 className="font-serif text-xl font-semibold text-[#18181B] leading-tight">
                  {form.name || "Your Restaurant Name"}
                </h2>
                <p className="mt-1 text-xs leading-5 text-[#57534E] line-clamp-2">
                  {form.description || "Add a short cuisine description to welcome guests."}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E7E2DD] pt-3 text-xs text-[#78716C]">
                  {form.city && <span>{form.city}</span>}
                  {form.city && form.slug && <span aria-hidden="true">·</span>}
                  {form.slug && (
                    <span className="font-mono text-[#C94A1E]">/menu/{form.slug}</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Branding Media Uploads */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle>Brand media</CardTitle>
              <CardDescription>
                Logo and cover photo shown at the top of your digital QR menu.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Restaurant logo</Label>
                <ImageUpload
                  value={form.logoUrl}
                  onChange={(url) => setForm({ ...form, logoUrl: url })}
                  folder="branding"
                  label="Upload Logo"
                />
              </div>
              <div className="space-y-2 border-t border-[#E7E2DD] pt-4">
                <Label>Cover banner image</Label>
                <ImageUpload
                  value={form.coverImageUrl}
                  onChange={(url) => setForm({ ...form, coverImageUrl: url })}
                  folder="branding"
                  label="Upload Cover Image"
                />
              </div>
            </CardContent>
          </Card>

          {/* Bottom Sticky Save Card on Mobile */}
          <div className="lg:hidden">
            <Button
              type="submit"
              variant="brand"
              disabled={saving}
              className="h-12 w-full font-bold"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </Button>
          </div>
        </aside>
      </form>

      {/* Unsaved Changes Sticky Bar */}
      {isDirty && (
        <div
          role="status"
          aria-live="polite"
          className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E15A2B]/35 bg-[#18181B] px-4 py-3 text-white shadow-lg"
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-[#E15A2B]" />
            <span className="font-medium">You have unsaved profile changes</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDiscardChanges}
              disabled={saving}
              className="h-9 text-stone-200 hover:bg-white/10 hover:text-white"
            >
              Discard
            </Button>
            <Button
              type="button"
              variant="brand"
              size="sm"
              disabled={saving}
              onClick={() => void handleSubmit()}
              className="h-9 px-4"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Changes
            </Button>
          </div>
        </div>
      )}

      {/* ₹1 Test UPI Verification Modal */}
      <Dialog open={testQrOpen} onOpenChange={setTestQrOpen}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#059669]" />
              Verify Your UPI ID (₹1 Test)
            </DialogTitle>
            <DialogDescription className="text-center">
              Scan this QR with GPay, PhonePe, or Paytm. Your UPI app will display the exact
              NPCI-registered account name before you pay.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center space-y-3 py-2">
            {testQrDataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={testQrDataUrl}
                alt="Test ₹1 UPI QR"
                className="h-48 w-48 rounded-2xl border border-[#E7E2DD] bg-white p-2.5 shadow-xs"
              />
            )}
            <div className="rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] px-3.5 py-2 font-mono text-xs font-bold text-[#18181B]">
              {form.upiId}
            </div>
            {testUpiUri && (
              <a
                href={testUpiUri}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#2a2a2f]"
              >
                <Smartphone className="h-4 w-4" />
                Open UPI App on This Phone (₹1)
              </a>
            )}
            <p className="text-[11px] leading-relaxed text-[#78716C]">
              If your registered name looks correct, close this window and click{" "}
              <strong>Save Changes</strong>.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
