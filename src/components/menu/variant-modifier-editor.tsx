"use client";

import * as React from "react";
import { Plus, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  VARIANT_PRESETS,
  type MenuItemVariant,
  type ModifierGroup,
} from "@/lib/menu-variants";

interface VariantModifierEditorProps {
  basePrice: number;
  variants: MenuItemVariant[];
  modifierGroups: ModifierGroup[];
  onVariantsChange: (variants: MenuItemVariant[]) => void;
  onModifierGroupsChange: (groups: ModifierGroup[]) => void;
}

function makeId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function VariantModifierEditor({
  basePrice,
  variants,
  modifierGroups,
  onVariantsChange,
  onModifierGroupsChange,
}: VariantModifierEditorProps) {
  function applyPreset(key: keyof typeof VARIANT_PRESETS) {
    const preset = VARIANT_PRESETS[key];
    const seedPrice = Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 100;
    onVariantsChange(
      preset.map((p, idx) => ({
        id: makeId("var"),
        label: p.label,
        price: idx === 0 ? seedPrice : Math.round(seedPrice * (1 + idx * 0.5)),
        isAvailable: true,
        servingSize: p.servingSize ?? null,
      }))
    );
  }

  function addCustomVariant() {
    onVariantsChange([
      ...variants,
      {
        id: makeId("var"),
        label: "",
        price: Number.isFinite(basePrice) ? basePrice : 0,
        isAvailable: true,
        servingSize: null,
      },
    ]);
  }

  function updateVariant(id: string, patch: Partial<MenuItemVariant>) {
    onVariantsChange(variants.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  }

  function removeVariant(id: string) {
    onVariantsChange(variants.filter((v) => v.id !== id));
  }

  function addModifierGroup(required: boolean) {
    onModifierGroupsChange([
      ...modifierGroups,
      {
        id: makeId("grp"),
        name: required ? "Choice" : "Add-ons",
        required,
        minSelect: required ? 1 : 0,
        maxSelect: required ? 1 : 5,
        options: [
          {
            id: makeId("opt"),
            label: required ? "Regular" : "Extra Cheese",
            price: required ? 0 : 40,
            isAvailable: true,
          },
        ],
      },
    ]);
  }

  function updateGroup(id: string, patch: Partial<ModifierGroup>) {
    onModifierGroupsChange(
      modifierGroups.map((g) => (g.id === id ? { ...g, ...patch } : g))
    );
  }

  function removeGroup(id: string) {
    onModifierGroupsChange(modifierGroups.filter((g) => g.id !== id));
  }

  function addOption(groupId: string) {
    onModifierGroupsChange(
      modifierGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              options: [
                ...g.options,
                { id: makeId("opt"), label: "", price: 0, isAvailable: true },
              ],
            }
          : g
      )
    );
  }

  function updateOption(
    groupId: string,
    optionId: string,
    patch: Partial<ModifierGroup["options"][number]>
  ) {
    onModifierGroupsChange(
      modifierGroups.map((g) =>
        g.id === groupId
          ? {
              ...g,
              options: g.options.map((o) =>
                o.id === optionId ? { ...o, ...patch } : o
              ),
            }
          : g
      )
    );
  }

  function removeOption(groupId: string, optionId: string) {
    onModifierGroupsChange(
      modifierGroups.map((g) =>
        g.id === groupId
          ? { ...g, options: g.options.filter((o) => o.id !== optionId) }
          : g
      )
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
      {/* Portions & Variants */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Label className="text-xs font-bold text-stone-900">
              Portions / Variants (Optional)
            </Label>
            <p className="text-[11px] text-stone-500">
              Leave empty for single-price dishes, or add Half/Full, S/M/L, or custom sizes.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCustomVariant}
            className="h-7 px-2.5 text-xs"
          >
            <Plus className="h-3 w-3" />
            Add Variant
          </Button>
        </div>

        {variants.length === 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset("half_full")}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:border-[#E15A2B] hover:text-[#C94A1E] cursor-pointer"
            >
              + Half / Full
            </button>
            <button
              type="button"
              onClick={() => applyPreset("sml")}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:border-[#E15A2B] hover:text-[#C94A1E] cursor-pointer"
            >
              + Small / Medium / Large
            </button>
            <button
              type="button"
              onClick={() => applyPreset("regular_large")}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:border-[#E15A2B] hover:text-[#C94A1E] cursor-pointer"
            >
              + Regular / Large
            </button>
            <button
              type="button"
              onClick={() => applyPreset("pieces")}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:border-[#E15A2B] hover:text-[#C94A1E] cursor-pointer"
            >
              + Pieces (2 / 4 / 6 pcs)
            </button>
          </div>
        )}

        {variants.length > 0 && (
          <div className="space-y-2">
            {variants.map((variant) => (
              <div
                key={variant.id}
                className="grid grid-cols-[1fr_92px_90px_auto] items-center gap-2 rounded-lg border border-stone-200 bg-white p-2"
              >
                <Input
                  placeholder="e.g. Half"
                  value={variant.label}
                  onChange={(e) => updateVariant(variant.id, { label: e.target.value })}
                  className="h-8 text-xs"
                />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="₹ Price"
                  value={variant.price}
                  onChange={(e) =>
                    updateVariant(variant.id, { price: Number(e.target.value) || 0 })
                  }
                  className="h-8 text-xs"
                />
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-stone-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={variant.isAvailable}
                    onChange={(e) =>
                      updateVariant(variant.id, { isAvailable: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[#E15A2B]"
                  />
                  In stock
                </label>
                <button
                  type="button"
                  onClick={() => removeVariant(variant.id)}
                  aria-label="Remove variant"
                  className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add-ons & Modifier Groups */}
      <div className="space-y-2.5 border-t border-stone-200 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Label className="text-xs font-bold text-stone-900">
              Add-ons &amp; Modifiers (Optional)
            </Label>
            <p className="text-[11px] text-stone-500">
              Add optional extras (Extra Cheese +₹40) or required choices (Spice Level).
            </p>
          </div>
          <div className="flex gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addModifierGroup(false)}
              className="h-7 px-2.5 text-xs"
            >
              <Plus className="h-3 w-3" />
              Add-ons
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addModifierGroup(true)}
              className="h-7 px-2.5 text-xs"
            >
              <Plus className="h-3 w-3" />
              Required Choice
            </Button>
          </div>
        </div>

        {modifierGroups.map((group) => (
          <div
            key={group.id}
            className="space-y-2 rounded-lg border border-stone-200 bg-white p-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Input
                placeholder="Group name (e.g. Add-ons)"
                value={group.name}
                onChange={(e) => updateGroup(group.id, { name: e.target.value })}
                className="h-8 flex-1 min-w-[140px] text-xs font-semibold"
              />
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={group.required}
                  onChange={(e) =>
                    updateGroup(group.id, {
                      required: e.target.checked,
                      minSelect: e.target.checked ? Math.max(1, group.minSelect) : 0,
                    })
                  }
                  className="h-3.5 w-3.5 accent-[#E15A2B]"
                />
                Required
              </label>
              <div className="flex items-center gap-1 text-[11px] text-stone-500">
                <span>Max:</span>
                <Input
                  type="number"
                  min={Math.max(1, group.minSelect)}
                  max={20}
                  value={group.maxSelect}
                  onChange={(e) =>
                    updateGroup(group.id, {
                      maxSelect: Math.max(
                        group.required ? 1 : 1,
                        Number(e.target.value) || 1
                      ),
                    })
                  }
                  className="h-7 w-14 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => removeGroup(group.id)}
                aria-label="Remove group"
                className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5 pl-1">
              {group.options.map((opt) => (
                <div
                  key={opt.id}
                  className="grid grid-cols-[1fr_84px_auto_auto] items-center gap-1.5"
                >
                  <Input
                    placeholder="Option label"
                    value={opt.label}
                    onChange={(e) =>
                      updateOption(group.id, opt.id, { label: e.target.value })
                    }
                    className="h-8 text-xs"
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="+₹0"
                    value={opt.price}
                    onChange={(e) =>
                      updateOption(group.id, opt.id, {
                        price: Number(e.target.value) || 0,
                      })
                    }
                    className="h-8 text-xs"
                  />
                  <label className="flex items-center gap-1 text-[11px] text-stone-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={opt.isAvailable}
                      onChange={(e) =>
                        updateOption(group.id, opt.id, {
                          isAvailable: e.target.checked,
                        })
                      }
                      className="h-3.5 w-3.5 accent-[#E15A2B]"
                    />
                    On
                  </label>
                  {group.options.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeOption(group.id, opt.id)}
                      aria-label="Remove option"
                      className="p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addOption(group.id)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C94A1E] hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add option
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
