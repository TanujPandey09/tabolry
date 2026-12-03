"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  AlertTriangle,
  Check,
  Globe,
  Image as ImageIcon,
  Loader2,
  Plus,
  Receipt,
  Sparkles,
  Trash2,
  Upload,
} from "@/components/ui/icons";
import type { MenuItemVariant, ModifierGroup } from "@/lib/menu-variants";

interface CategoryOption {
  id: string;
  name: string;
}

type DietaryTypeValue = "VEG" | "NON_VEG" | "EGG" | "UNKNOWN";

interface ExtractedTranslation {
  languageCode: string;
  name: string;
  description: string | null;
}

interface ExtractedItem {
  name: string;
  description: string | null;
  price: number | null;
  servingSize?: string | null;
  variants?: MenuItemVariant[];
  modifierGroups?: ModifierGroup[];
  categoryName: string | null;
  dietaryType: DietaryTypeValue;
  isAvailable: boolean;
  confidence: number;
  sourceName?: string | null;
  sourceDescription?: string | null;
  sourceCategoryName?: string | null;
  translations?: ExtractedTranslation[];
  categoryTranslations?: ExtractedTranslation[];
}

interface ReviewItem extends ExtractedItem {
  key: string;
  selected: boolean;
  isDuplicate: boolean;
  priceInput: string;
  servingSizeInput: string;
  variantsList: MenuItemVariant[];
  modifierGroupsList: ModifierGroup[];
  categoryId: string;
  sourceNameInput: string;
  sourceDescriptionInput: string;
  sourceCategoryNameInput: string;
}

interface ExtractionMeta {
  detectedLanguage: string;
  detectedLanguageLabel: string;
  detectedLanguageNative: string;
  provider: string;
  fallbackUsed: boolean;
  translatedToEnglish: boolean;
}

interface AiMenuImportProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryOption[];
  existingItemNames?: string[];
  onImported: () => void;
}

const MAX_IMAGE_DIMENSION = 1200;

async function compressMenuPhoto(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height)
    );

    if (scale === 1 && file.size <= 2 * 1024 * 1024) {
      bitmap.close();
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    );
    if (!blob) return file;

    return new File([blob], "menu-photo.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function suggestedCategoryNames(categories: CategoryOption[], items: ReviewItem[]) {
  const existing = new Set(categories.map((c) => c.name.trim().toLowerCase()));
  const names = new Set<string>();

  for (const item of items) {
    const name = item.categoryName?.trim();
    if (name && !existing.has(name.toLowerCase())) {
      names.add(name);
    }
  }

  return [...names];
}

function normalizeItemKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function AiMenuImport({
  open,
  onOpenChange,
  categories,
  existingItemNames = [],
  onImported,
}: AiMenuImportProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<ReviewItem[]>([]);
  const [meta, setMeta] = React.useState<ExtractionMeta | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function reset() {
    setItems([]);
    setMeta(null);
    setError(null);
    setProcessing(false);
    setSaving(false);
    setPdfFileName(null);
    setImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleFile(file: File) {
    setError(null);
    setProcessing(true);
    setItems([]);
    setMeta(null);

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      setPdfFileName(file.name);
      setImagePreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } else {
      setPdfFileName(null);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return previewUrl;
      });
    }

    try {
      const uploadFile = isPdf ? file : await compressMenuPhoto(file);
      const formData = new FormData();
      formData.append("file", uploadFile);

      const res = await fetch("/api/menu-items/import-ai", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not read this menu file.");
      }

      const extracted = (data.items || []) as ExtractedItem[];
      if (extracted.length === 0) {
        setError(
          "No menu items were detected. Try a clearer photo or a clean text-based menu PDF."
        );
        return;
      }

      setMeta({
        detectedLanguage: data.detectedLanguage || "en-IN",
        detectedLanguageLabel: data.detectedLanguageLabel || "English",
        detectedLanguageNative: data.detectedLanguageNative || "English",
        provider: data.provider || "sarvam",
        fallbackUsed: Boolean(data.fallbackUsed),
        translatedToEnglish: Boolean(data.translatedToEnglish),
      });

      const existingByName = new Map(
        categories.map((c) => [c.name.trim().toLowerCase(), c.id])
      );
      const existingDishSet = new Set(
        existingItemNames.map((n) => normalizeItemKey(n))
      );

      setItems(
        extracted.map((item, index) => {
          const suggested = item.categoryName?.trim() || "";
          const existingId = suggested
            ? existingByName.get(suggested.toLowerCase())
            : undefined;
          const isDuplicate = existingDishSet.has(normalizeItemKey(item.name));
          const variantsList = Array.isArray(item.variants) ? item.variants : [];
          const modifierGroupsList = Array.isArray(item.modifierGroups)
            ? item.modifierGroups
            : [];
          const effectivePrice =
            item.price !== null
              ? item.price
              : variantsList.length > 0
                ? Math.min(...variantsList.map((v) => v.price))
                : null;

          return {
            ...item,
            key: `${index}-${item.name}`,
            isDuplicate,
            selected: effectivePrice !== null && !isDuplicate,
            priceInput: effectivePrice !== null ? String(effectivePrice) : "",
            servingSizeInput: item.servingSize ?? "",
            variantsList,
            modifierGroupsList,
            categoryId: existingId ?? (suggested ? `new:${suggested}` : ""),
            sourceNameInput: item.sourceName ?? "",
            sourceDescriptionInput: item.sourceDescription ?? "",
            sourceCategoryNameInput: item.sourceCategoryName ?? "",
          };
        })
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read this menu file."
      );
    } finally {
      setProcessing(false);
    }
  }

  function updateItem(key: string, patch: Partial<ReviewItem>) {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, ...patch } : item))
    );
  }

  async function createCategory(
    name: string,
    translations?: ExtractedTranslation[]
  ): Promise<string> {
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        ...(translations && translations.length > 0 ? { translations } : {}),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Could not create the "${name}" category.`);
    }
    return data.category.id as string;
  }

  async function handleSave() {
    const selected = items.filter((item) => item.selected);
    if (selected.length === 0) {
      toast.error("Select at least one item to save.");
      return;
    }

    const missingPrice = selected.find(
      (item) => item.priceInput.trim() === ""
    );
    if (missingPrice) {
      toast.error(`Add a price for "${missingPrice.name}" before saving.`);
      return;
    }

    setSaving(true);
    setError(null);
    const categoryCache = new Map(
      categories.map((c) => [c.id, c.id] as const)
    );
    const newCategoryCache = new Map<string, string>();
    const isBilingual =
      Boolean(meta && meta.detectedLanguage !== "en-IN" && meta.translatedToEnglish);

    try {
      let saved = 0;

      for (const item of selected) {
        let categoryId: string | null = item.categoryId || null;

        if (categoryId?.startsWith("new:")) {
          const name = categoryId.slice(4).trim();
          const cached = newCategoryCache.get(name.toLowerCase());
          if (cached) {
            categoryId = cached;
          } else if (name) {
            const catTranslations: ExtractedTranslation[] =
              isBilingual && meta && item.sourceCategoryNameInput.trim()
                ? [
                    { languageCode: "en-IN", name, description: null },
                    {
                      languageCode: meta.detectedLanguage,
                      name: item.sourceCategoryNameInput.trim(),
                      description: null,
                    },
                  ]
                : [];
            categoryId = await createCategory(name, catTranslations);
            newCategoryCache.set(name.toLowerCase(), categoryId);
          } else {
            categoryId = null;
          }
        } else if (categoryId) {
          categoryId = categoryCache.get(categoryId) ?? categoryId;
        }

        const itemTranslations: ExtractedTranslation[] =
          isBilingual && meta && item.sourceNameInput.trim()
            ? [
                {
                  languageCode: "en-IN",
                  name: item.name.trim(),
                  description: item.description?.trim() || null,
                },
                {
                  languageCode: meta.detectedLanguage,
                  name: item.sourceNameInput.trim(),
                  description: item.sourceDescriptionInput.trim() || null,
                },
              ]
            : [];

        const cleanedVariants = item.variantsList
          .filter((v) => v.label.trim().length > 0 && Number.isFinite(v.price) && v.price >= 0)
          .map((v, idx) => ({
            ...v,
            id: v.id || `var_${idx + 1}`,
            label: v.label.trim(),
            price: Number(v.price),
            isAvailable: v.isAvailable !== false,
            isDefault: idx === 0,
          }));

        const res = await fetch("/api/menu-items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: item.name.trim(),
            description: item.description?.trim() || "",
            price: Number(item.priceInput),
            servingSize: item.servingSizeInput.trim() || null,
            ...(cleanedVariants.length > 0 ? { variants: cleanedVariants } : {}),
            ...(item.modifierGroupsList.length > 0
              ? { modifierGroups: item.modifierGroupsList }
              : {}),
            categoryId,
            dietaryType: item.dietaryType,
            isAvailable: true,
            ...(itemTranslations.length > 0 ? { translations: itemTranslations } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Could not save "${item.name}".`);
        }
        saved += 1;
      }

      toast.success(
        `${saved} menu ${saved === 1 ? "item" : "items"} imported successfully.`
      );
      reset();
      onOpenChange(false);
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save menu items.");
    } finally {
      setSaving(false);
    }
  }

  const suggested = suggestedCategoryNames(categories, items);
  const selectedCount = items.filter((item) => item.selected).length;
  const duplicateCount = items.filter((item) => item.isDuplicate).length;
  const missingPriceCount = items.filter(
    (item) => item.priceInput.trim() === ""
  ).length;
  const unknownDietCount = items.filter(
    (item) => item.selected && item.dietaryType === "UNKNOWN"
  ).length;
  const showBilingual = Boolean(
    meta && meta.detectedLanguage !== "en-IN" && meta.translatedToEnglish
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (saving) return;
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#E15A2B]" />
            Import Menu from Photo or PDF
          </DialogTitle>
          <DialogDescription>
            Upload a menu photo or PDF in English or any Indian language. AI auto-detects
            the language, extracts dishes, portions (Half/Full), and add-ons so you can
            review before publishing.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        {items.length === 0 && (
          <div className="space-y-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => inputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 px-5 py-10 text-center transition-colors hover:border-[#E15A2B]/50 hover:bg-[#E15A2B]/5 disabled:opacity-60"
            >
              {processing ? (
                <Loader2 className="h-7 w-7 animate-spin text-[#E15A2B]" />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#E15A2B] shadow-sm">
                  <Upload className="h-5 w-5" />
                </span>
              )}
              <span>
                <span className="block text-sm font-bold text-stone-900">
                  {processing
                    ? "Detecting language & reading your menu..."
                    : "Choose a menu photo or PDF (any Indian language or English)"}
                </span>
                <span className="mt-1 block text-xs text-stone-500">
                  JPEG, PNG, WebP (up to 5 MB) or PDF (up to 10 MB). Supports Hindi,
                  Marathi, Tamil, Telugu, Gujarati, Kannada, Bengali, Malayalam, Punjabi,
                  Urdu &amp; more.
                </span>
              </span>
            </button>

            {pdfFileName && (
              <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
                <Receipt className="h-5 w-5 shrink-0 text-[#E15A2B]" />
                <span className="truncate font-medium">{pdfFileName}</span>
              </div>
            )}

            {imagePreview && (
              <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Menu preview"
                  className="max-h-64 w-full object-contain"
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {items.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success">
                  <Check className="h-3 w-3" />
                  {items.length} detected
                </Badge>
                {meta && (
                  <Badge variant="outline" className="gap-1 bg-white">
                    <Globe className="h-3 w-3 text-[#E15A2B]" />
                    {showBilingual
                      ? `${meta.detectedLanguageLabel} (${meta.detectedLanguageNative}) → English`
                      : `${meta.detectedLanguageLabel}`}
                  </Badge>
                )}
                {duplicateCount > 0 && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-amber-300 bg-amber-50 text-amber-800"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {duplicateCount} already on menu
                  </Badge>
                )}
                {missingPriceCount > 0 && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-red-200 bg-red-50 text-red-700"
                  >
                    {missingPriceCount} missing price
                  </Badge>
                )}
                {unknownDietCount > 0 && (
                  <Badge
                    variant="outline"
                    className="border-amber-300 bg-amber-50 text-amber-800"
                  >
                    {unknownDietCount} dietary unconfirmed
                  </Badge>
                )}
                <span className="text-xs font-semibold text-stone-500">
                  {selectedCount} selected
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => inputRef.current?.click()}
                  disabled={processing || saving}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Change file
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setItems((prev) =>
                      prev.map((item) => ({
                        ...item,
                        selected: item.priceInput.trim() !== "" && !item.isDuplicate,
                      }))
                    )
                  }
                  disabled={saving}
                >
                  Select new
                </Button>
              </div>
            </div>

            <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.key}
                  className={`rounded-xl border p-3 transition-colors ${
                    item.selected
                      ? "border-[#E15A2B]/30 bg-[#E15A2B]/[0.03]"
                      : "border-stone-200 bg-white opacity-70"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={item.selected}
                      onChange={(event) =>
                        updateItem(item.key, { selected: event.target.checked })
                      }
                      className="mt-2.5 h-4 w-4 accent-[#E15A2B]"
                      aria-label={`Include ${item.name}`}
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.isDuplicate && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            Already on menu
                          </span>
                        )}
                        {item.priceInput.trim() === "" && (
                          <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                            Missing price
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            item.confidence >= 0.85
                              ? "bg-emerald-50 text-emerald-700"
                              : item.confidence >= 0.65
                                ? "bg-amber-50 text-amber-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {item.confidence >= 0.85
                            ? "High confidence"
                            : item.confidence >= 0.65
                              ? "Review recommended"
                              : "Low confidence"}
                        </span>
                        {item.servingSizeInput.trim() && (
                          <span className="inline-flex items-center rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
                            {item.servingSizeInput}
                          </span>
                        )}
                      </div>
                      <div
                        className={`grid gap-2 ${
                          showBilingual
                            ? "sm:grid-cols-[1fr_1fr_110px]"
                            : "sm:grid-cols-[1fr_120px]"
                        }`}
                      >
                        <div>
                          <Label className="text-[11px] text-stone-500">
                            {showBilingual ? "English name" : "Item name"}
                          </Label>
                          <Input
                            value={item.name}
                            onChange={(event) =>
                              updateItem(item.key, { name: event.target.value })
                            }
                            className="h-9 rounded-lg bg-white"
                          />
                        </div>
                        {showBilingual && (
                          <div>
                            <Label className="text-[11px] text-stone-500">
                              Original ({meta?.detectedLanguageNative})
                            </Label>
                            <Input
                              value={item.sourceNameInput}
                              onChange={(event) =>
                                updateItem(item.key, {
                                  sourceNameInput: event.target.value,
                                })
                              }
                              className="h-9 rounded-lg bg-white"
                            />
                          </div>
                        )}
                        <div>
                          <Label className="text-[11px] text-stone-500">
                            Price (₹)
                          </Label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.priceInput}
                            onChange={(event) =>
                              updateItem(item.key, {
                                priceInput: event.target.value,
                                selected:
                                  event.target.value.trim() === ""
                                    ? false
                                    : item.selected,
                              })
                            }
                            className="h-9 rounded-lg bg-white"
                            placeholder="Required"
                          />
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <Label className="text-[11px] text-stone-500">
                            Category
                          </Label>
                          <select
                            value={item.categoryId}
                            onChange={(event) =>
                              updateItem(item.key, {
                                categoryId: event.target.value,
                              })
                            }
                            className="h-9 w-full rounded-lg bg-white px-2.5 text-xs text-stone-900 outline-none ring-1 ring-stone-200 focus:ring-2 focus:ring-[#E15A2B]/30"
                          >
                            <option value="">Uncategorized</option>
                            {categories.map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                            {suggested.map((name) => (
                              <option key={`new-${name}`} value={`new:${name}`}>
                                Create “{name}”
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label className="flex items-center justify-between text-[11px] text-stone-500">
                            <span>Dietary type</span>
                            {item.dietaryType === "UNKNOWN" && (
                              <span className="font-semibold text-amber-700">
                                Confirm
                              </span>
                            )}
                          </Label>
                          <select
                            value={item.dietaryType}
                            onChange={(event) =>
                              updateItem(item.key, {
                                dietaryType: event.target.value as DietaryTypeValue,
                              })
                            }
                            className={`h-9 w-full rounded-lg bg-white px-2.5 text-xs text-stone-900 outline-none ring-1 focus:ring-2 focus:ring-[#E15A2B]/30 ${
                              item.dietaryType === "UNKNOWN"
                                ? "ring-amber-400"
                                : "ring-stone-200"
                            }`}
                          >
                            <option value="UNKNOWN">Not specified</option>
                            <option value="VEG">Vegetarian</option>
                            <option value="NON_VEG">Non-Vegetarian</option>
                            <option value="EGG">Contains Egg</option>
                          </select>
                        </div>
                      </div>

                      {(item.description || (showBilingual && item.sourceDescriptionInput)) && (
                        <div className={showBilingual ? "grid gap-2 sm:grid-cols-2" : ""}>
                          <Input
                            value={item.description || ""}
                            onChange={(event) =>
                              updateItem(item.key, {
                                description: event.target.value,
                              })
                            }
                            className="h-9 rounded-lg bg-white text-xs"
                            placeholder={
                              showBilingual ? "English description" : "Description"
                            }
                          />
                          {showBilingual && (
                            <Input
                              value={item.sourceDescriptionInput}
                              onChange={(event) =>
                                updateItem(item.key, {
                                  sourceDescriptionInput: event.target.value,
                                })
                              }
                              className="h-9 rounded-lg bg-white text-xs"
                              placeholder={`Original (${meta?.detectedLanguageNative}) description`}
                            />
                          )}
                        </div>
                      )}

                      {item.variantsList.length > 0 && (
                        <div className="space-y-1.5 rounded-lg border border-stone-200/80 bg-white p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-stone-600">
                              Portions / Variants ({item.variantsList.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(item.key, {
                                  variantsList: [
                                    ...item.variantsList,
                                    {
                                      id: `var_${Date.now()}`,
                                      label: "",
                                      price: Number(item.priceInput) || 0,
                                      isAvailable: true,
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E15A2B] hover:underline"
                            >
                              <Plus className="h-3 w-3" />
                              Add portion
                            </button>
                          </div>
                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {item.variantsList.map((variant, vIdx) => (
                              <div key={variant.id || vIdx} className="flex items-center gap-1.5">
                                <Input
                                  value={variant.label}
                                  onChange={(e) => {
                                    const next = [...item.variantsList];
                                    next[vIdx] = { ...variant, label: e.target.value };
                                    updateItem(item.key, { variantsList: next });
                                  }}
                                  placeholder="Half / Full"
                                  className="h-8 rounded-md bg-stone-50 text-xs"
                                />
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={variant.price}
                                  onChange={(e) => {
                                    const nextPrice = Number(e.target.value) || 0;
                                    const next = [...item.variantsList];
                                    next[vIdx] = { ...variant, price: nextPrice };
                                    const lowest = Math.min(...next.map((v) => v.price));
                                    updateItem(item.key, {
                                      variantsList: next,
                                      priceInput: String(lowest),
                                    });
                                  }}
                                  className="h-8 w-20 shrink-0 rounded-md bg-stone-50 text-xs"
                                />
                                <button
                                  type="button"
                                  aria-label="Remove portion"
                                  onClick={() => {
                                    const next = item.variantsList.filter((_, i) => i !== vIdx);
                                    updateItem(item.key, { variantsList: next });
                                  }}
                                  className="p-1 text-stone-400 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {item.modifierGroupsList.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-600">
                          <span className="font-semibold">Add-ons:</span>
                          {item.modifierGroupsList.flatMap((g) => g.options).map((opt) => (
                            <span
                              key={opt.id}
                              className="rounded-md border border-stone-200 bg-white px-2 py-0.5"
                            >
                              {opt.label} (+₹{opt.price})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              reset();
              onOpenChange(false);
            }}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving || processing || selectedCount === 0}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {saving
              ? "Saving..."
              : `Save ${selectedCount || ""} ${
                  selectedCount === 1 ? "item" : "items"
                }`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
