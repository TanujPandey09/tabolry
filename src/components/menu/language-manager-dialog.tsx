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
  ArrowLeft,
  Check,
  Globe,
  Loader2,
  Pencil,
  RefreshCw,
  Sparkles,
} from "@/components/ui/icons";

interface LanguageCoverage {
  code: string;
  label: string;
  nativeLabel: string;
  rtl: boolean;
  published: boolean;
  translatedCategories: number;
  translatedItems: number;
  manualEdits: number;
}

interface SupportedLanguage {
  code: string;
  label: string;
  nativeLabel: string;
}

interface DetailRow {
  id: string;
  originalName: string;
  originalDescription: string | null;
  translatedName: string;
  translatedDescription: string;
  isManual: boolean;
}

interface TranslationOverview {
  defaultMenuLanguage: string;
  publishedLanguages: string[];
  totalCategories: number;
  totalItems: number;
  languages: LanguageCoverage[];
  supportedLanguages: SupportedLanguage[];
  detail: {
    languageCode: string;
    categories: DetailRow[];
    items: DetailRow[];
  } | null;
}

interface TranslateResult {
  translatedCount: number;
  skippedManual: number;
  skippedCached: number;
  failedCount: number;
  language: { code: string; label: string; nativeLabel: string };
}

interface LanguageManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}

export function LanguageManagerDialog({
  open,
  onOpenChange,
  onUpdated,
}: LanguageManagerDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [translating, setTranslating] = React.useState(false);
  const [savingPublish, setSavingPublish] = React.useState(false);
  const [savingRowId, setSavingRowId] = React.useState<string | null>(null);
  const [overview, setOverview] = React.useState<TranslationOverview | null>(null);
  const [targetLanguage, setTargetLanguage] = React.useState("hi-IN");
  const [overwriteManual, setOverwriteManual] = React.useState(false);
  const [lastResult, setLastResult] = React.useState<TranslateResult | null>(null);
  const [editingLanguage, setEditingLanguage] = React.useState<string | null>(null);
  const [catDrafts, setCatDrafts] = React.useState<Record<string, { name: string; description: string }>>({});
  const [itemDrafts, setItemDrafts] = React.useState<Record<string, { name: string; description: string }>>({});

  const loadOverview = React.useCallback(async (langCode?: string | null) => {
    setLoading(true);
    try {
      const url = langCode
        ? `/api/menu-items/translate?languageCode=${encodeURIComponent(langCode)}`
        : "/api/menu-items/translate";
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load menu languages.");
      }
      setOverview(data);
      if (data.detail) {
        const nextCats: Record<string, { name: string; description: string }> = {};
        for (const c of data.detail.categories as DetailRow[]) {
          nextCats[c.id] = {
            name: c.translatedName,
            description: c.translatedDescription,
          };
        }
        const nextItems: Record<string, { name: string; description: string }> = {};
        for (const it of data.detail.items as DetailRow[]) {
          nextItems[it.id] = {
            name: it.translatedName,
            description: it.translatedDescription,
          };
        }
        setCatDrafts(nextCats);
        setItemDrafts(nextItems);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load languages.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open) {
      setLastResult(null);
      setEditingLanguage(null);
      void loadOverview(null);
    }
  }, [open, loadOverview]);

  async function handleTranslate(forceRefresh = false) {
    setTranslating(true);
    setLastResult(null);
    try {
      const res = await fetch("/api/menu-items/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetLanguageCode: targetLanguage,
          overwriteManual,
          forceRefresh,
          publishImmediately: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Translation failed.");
      }
      setLastResult(data as TranslateResult);
      if (data.failedCount > 0) {
        toast.warning(
          `Translated ${data.translatedCount} entries, ${data.failedCount} could not be translated. You can retry.`
        );
      } else {
        toast.success(
          `Menu translated to ${data.language?.label || targetLanguage} (${data.translatedCount} updated).`
        );
      }
      await loadOverview(editingLanguage);
      onUpdated?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Translation failed.");
    } finally {
      setTranslating(false);
    }
  }

  async function handleTogglePublish(code: string, currentlyPublished: boolean) {
    if (!overview) return;
    const current = new Set(overview.publishedLanguages);
    if (currentlyPublished) {
      if (current.size <= 1) {
        toast.error("At least one menu language must remain published.");
        return;
      }
      current.delete(code);
    } else {
      current.add(code);
    }

    setSavingPublish(true);
    try {
      const res = await fetch("/api/menu-items/translate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "setPublishedLanguages",
          publishedLanguages: Array.from(current),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not update published languages.");
      }
      toast.success(
        currentlyPublished ? "Language hidden from guests." : "Language published on guest menu."
      );
      await loadOverview(editingLanguage);
      onUpdated?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update.");
    } finally {
      setSavingPublish(false);
    }
  }

  async function handleOpenEditor(code: string) {
    setEditingLanguage(code);
    await loadOverview(code);
  }

  async function handleSaveTranslation(
    kind: "category" | "item",
    id: string
  ) {
    if (!editingLanguage) return;
    const draft = kind === "category" ? catDrafts[id] : itemDrafts[id];
    if (!draft?.name.trim()) {
      toast.error("Translated name cannot be empty.");
      return;
    }

    setSavingRowId(id);
    try {
      const res = await fetch("/api/menu-items/translate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          kind === "category"
            ? {
                action: "editCategoryTranslation",
                categoryId: id,
                languageCode: editingLanguage,
                name: draft.name.trim(),
                description: draft.description.trim() || null,
              }
            : {
                action: "editItemTranslation",
                menuItemId: id,
                languageCode: editingLanguage,
                name: draft.name.trim(),
                description: draft.description.trim() || null,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not save translation.");
      }
      toast.success("Translation saved & protected from auto-overwrite.");
      await loadOverview(editingLanguage);
      onUpdated?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save translation.");
    } finally {
      setSavingRowId(null);
    }
  }

  const activeEditLangInfo = overview?.supportedLanguages.find(
    (l) => l.code === editingLanguage
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#E15A2B]" />
            {editingLanguage
              ? `Edit ${activeEditLangInfo?.label || editingLanguage} Translations`
              : "Menu Languages"}
          </DialogTitle>
          <DialogDescription>
            {editingLanguage
              ? "Manual edits are automatically protected so future AI translations will not overwrite them."
              : "Translate your entire menu into Indian languages using Sarvam AI, control which languages guests see, and fine-tune translations manually."}
          </DialogDescription>
        </DialogHeader>

        {loading && !overview ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[#E15A2B]" />
          </div>
        ) : editingLanguage && overview?.detail ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingLanguage(null);
                  void loadOverview(null);
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All languages
              </Button>
              <span className="text-xs text-stone-500">
                {overview.detail.categories.length} categories · {overview.detail.items.length} dishes
              </span>
            </div>

            <div className="max-h-[52vh] space-y-4 overflow-y-auto pr-1">
              {overview.detail.categories.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Categories
                  </p>
                  {overview.detail.categories.map((cat) => {
                    const draft = catDrafts[cat.id] ?? {
                      name: cat.translatedName,
                      description: cat.translatedDescription,
                    };
                    return (
                      <div
                        key={cat.id}
                        className="rounded-xl border border-stone-200 bg-white p-3"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-stone-500">
                            Original: <span className="text-stone-900">{cat.originalName}</span>
                          </span>
                          {cat.isManual && (
                            <Badge variant="outline" className="text-[10px]">
                              Manual
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            value={draft.name}
                            onChange={(e) =>
                              setCatDrafts((prev) => ({
                                ...prev,
                                [cat.id]: { ...draft, name: e.target.value },
                              }))
                            }
                            placeholder="Translated category name"
                            className="h-9 rounded-lg text-sm"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={savingRowId === cat.id}
                            onClick={() => handleSaveTranslation("category", cat.id)}
                          >
                            {savingRowId === cat.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Save
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Dishes
                </p>
                {overview.detail.items.map((item) => {
                  const draft = itemDrafts[item.id] ?? {
                    name: item.translatedName,
                    description: item.translatedDescription,
                  };
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-stone-200 bg-white p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-stone-500">
                          Original: <span className="text-stone-900">{item.originalName}</span>
                        </span>
                        {item.isManual && (
                          <Badge variant="outline" className="text-[10px]">
                            Manual
                          </Badge>
                        )}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <Input
                          value={draft.name}
                          onChange={(e) =>
                            setItemDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, name: e.target.value },
                            }))
                          }
                          placeholder="Translated dish name"
                          className="h-9 rounded-lg text-sm"
                        />
                        <Input
                          value={draft.description}
                          onChange={(e) =>
                            setItemDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, description: e.target.value },
                            }))
                          }
                          placeholder="Translated description (optional)"
                          className="h-9 rounded-lg text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={savingRowId === item.id}
                          onClick={() => handleSaveTranslation("item", item.id)}
                        >
                          {savingRowId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Save
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* 1-click full menu translation */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[200px] flex-1">
                  <Label className="mb-1.5 block text-xs font-semibold text-stone-700">
                    Translate full menu into
                  </Label>
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    disabled={translating}
                    className="h-10 w-full rounded-xl bg-white px-3 text-sm text-stone-900 outline-none ring-1 ring-stone-200 focus:ring-2 focus:ring-[#E15A2B]/30"
                  >
                    {(overview?.supportedLanguages ?? []).map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label} ({lang.nativeLabel})
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  type="button"
                  onClick={() => void handleTranslate(false)}
                  disabled={translating || !overview || overview.totalItems === 0}
                  className="h-10"
                >
                  {translating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {translating ? "Translating menu..." : "Translate Full Menu"}
                </Button>
              </div>

              <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={overwriteManual}
                  onChange={(e) => setOverwriteManual(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#E15A2B]"
                />
                Overwrite manually edited translations (off by default to protect your edits)
              </label>

              {lastResult && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs">
                  <span className="text-stone-700">
                    <strong>{lastResult.language.label}:</strong> {lastResult.translatedCount} translated
                    {lastResult.skippedCached > 0 && ` · ${lastResult.skippedCached} cached`}
                    {lastResult.skippedManual > 0 && ` · ${lastResult.skippedManual} manual kept`}
                    {lastResult.failedCount > 0 && (
                      <span className="font-semibold text-red-600">
                        {" "}· {lastResult.failedCount} failed
                      </span>
                    )}
                  </span>
                  {lastResult.failedCount > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={translating}
                      onClick={() => void handleTranslate(false)}
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry failed
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Active / Translated Languages */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Available Menu Languages
                </p>
                <span className="text-xs text-stone-500">
                  {overview?.totalCategories ?? 0} categories · {overview?.totalItems ?? 0} dishes
                </span>
              </div>

              <div className="max-h-[34vh] space-y-2 overflow-y-auto pr-1">
                {/* Default English / Base row */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-stone-900">
                        English (Base Menu)
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        Default
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-500">
                      Original dishes &amp; categories
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={
                      overview?.publishedLanguages.includes("en-IN")
                        ? "outline"
                        : "ghost"
                    }
                    disabled={savingPublish}
                    onClick={() =>
                      void handleTogglePublish(
                        "en-IN",
                        Boolean(overview?.publishedLanguages.includes("en-IN"))
                      )
                    }
                  >
                    {overview?.publishedLanguages.includes("en-IN")
                      ? "Published"
                      : "Hidden"}
                  </Button>
                </div>

                {(overview?.languages ?? [])
                  .filter((l) => l.code !== "en-IN")
                  .map((lang) => (
                    <div
                      key={lang.code}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-stone-900">
                            {lang.label} ({lang.nativeLabel})
                          </span>
                          {lang.rtl && (
                            <Badge variant="outline" className="text-[10px]">
                              RTL
                            </Badge>
                          )}
                          {lang.manualEdits > 0 && (
                            <Badge variant="outline" className="text-[10px]">
                              {lang.manualEdits} manual
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-stone-500">
                          {lang.translatedItems}/{overview?.totalItems ?? 0} dishes ·{" "}
                          {lang.translatedCategories}/{overview?.totalCategories ?? 0} categories
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleOpenEditor(lang.code)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={lang.published ? "outline" : "ghost"}
                          disabled={savingPublish}
                          onClick={() =>
                            void handleTogglePublish(lang.code, lang.published)
                          }
                        >
                          {lang.published ? "Published" : "Hidden"}
                        </Button>
                      </div>
                    </div>
                  ))}

                {(overview?.languages ?? []).filter((l) => l.code !== "en-IN")
                  .length === 0 && (
                  <p className="rounded-xl border border-dashed border-stone-200 px-4 py-6 text-center text-xs text-stone-500">
                    No regional translations yet. Pick a language above and click{" "}
                    <strong>Translate Full Menu</strong> to generate one in seconds.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
