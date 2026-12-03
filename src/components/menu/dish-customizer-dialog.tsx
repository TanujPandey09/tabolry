"use client";

import * as React from "react";
import { Check, Plus } from "@/components/ui/icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DietaryIndicator } from "@/components/ui/states";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  MenuItemVariant,
  ModifierGroup,
  OrderItemAddonSnapshot,
} from "@/lib/menu-variants";

export interface CustomizableDish {
  id: string;
  name: string;
  description: string | null;
  price: number;
  dietaryType: "VEG" | "NON_VEG" | "EGG" | "UNKNOWN";
  variants?: MenuItemVariant[];
  modifierGroups?: ModifierGroup[];
}

interface DishCustomizerDialogProps {
  dish: CustomizableDish | null;
  currency: string;
  accent: string;
  onClose: () => void;
  onConfirm: (selection: {
    variant: MenuItemVariant | null;
    addons: OrderItemAddonSnapshot[];
    unitPrice: number;
  }) => void;
}

export function DishCustomizerDialog({
  dish,
  currency,
  accent,
  onClose,
  onConfirm,
}: DishCustomizerDialogProps) {
  const variants = React.useMemo(() => dish?.variants ?? [], [dish]);
  const groups = React.useMemo(() => dish?.modifierGroups ?? [], [dish]);

  const [selectedVariantId, setSelectedVariantId] = React.useState<string | null>(null);
  const [selectedByGroup, setSelectedByGroup] = React.useState<Record<string, string[]>>({});

  React.useEffect(() => {
    if (!dish) return;
    const firstAvailableVariant =
      variants.find((v) => v.isAvailable !== false) ?? variants[0] ?? null;
    setSelectedVariantId(firstAvailableVariant ? firstAvailableVariant.id : null);

    const initialGroups: Record<string, string[]> = {};
    for (const group of groups) {
      if (group.required) {
        const firstOpt = group.options.find((o) => o.isAvailable !== false);
        initialGroups[group.id] = firstOpt ? [firstOpt.id] : [];
      } else {
        initialGroups[group.id] = [];
      }
    }
    setSelectedByGroup(initialGroups);
  }, [dish, variants, groups]);

  if (!dish) return null;

  const chosenVariant =
    variants.length > 0
      ? variants.find((v) => v.id === selectedVariantId) ?? null
      : null;

  const chosenAddons: OrderItemAddonSnapshot[] = [];
  let addonsTotal = 0;
  let allRequiredSatisfied = true;

  if (variants.length > 0 && (!chosenVariant || !chosenVariant.isAvailable)) {
    allRequiredSatisfied = false;
  }

  for (const group of groups) {
    const ids = selectedByGroup[group.id] ?? [];
    const minReq = group.required ? Math.max(1, group.minSelect) : group.minSelect;
    if (ids.length < minReq) allRequiredSatisfied = false;

    for (const optId of ids) {
      const opt = group.options.find((o) => o.id === optId);
      if (opt && opt.isAvailable) {
        addonsTotal += opt.price;
        chosenAddons.push({
          groupId: group.id,
          groupName: group.name,
          optionId: opt.id,
          label: opt.label,
          price: opt.price,
        });
      }
    }
  }

  const basePrice = chosenVariant ? chosenVariant.price : dish.price;
  const unitPrice = Number((basePrice + addonsTotal).toFixed(2));

  function toggleOption(group: ModifierGroup, optionId: string) {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] ?? [];
      if (group.maxSelect === 1) {
        if (current.includes(optionId) && !group.required) {
          return { ...prev, [group.id]: [] };
        }
        return { ...prev, [group.id]: [optionId] };
      }

      if (current.includes(optionId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= group.maxSelect) {
        return prev;
      }
      return { ...prev, [group.id]: [...current, optionId] };
    });
  }

  return (
    <Dialog open={Boolean(dish)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        data-lenis-prevent
        className="fixed inset-x-0 bottom-0 top-auto left-auto translate-x-0 translate-y-0 w-full max-w-none rounded-t-3xl rounded-b-none border-x-0 border-b-0 sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[calc(100%-2rem)] sm:max-w-md sm:rounded-3xl sm:border p-0 gap-0 overflow-hidden flex flex-col max-h-[88dvh] bg-white"
      >
        <div className="px-5 pt-4 pb-3 border-b border-stone-200/80 bg-white pr-12">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <DietaryIndicator type={dish.dietaryType} />
              <DialogTitle className="text-base sm:text-lg font-extrabold text-stone-900 truncate">
                {dish.name}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-stone-500 mt-0.5">
              Customize your portion and add-ons before adding to order.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#FAF8F5]/60">
          {variants.length > 0 && (
            <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Choose Portion
                </span>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                  Required
                </span>
              </div>
              <div className="space-y-2">
                {variants.map((variant) => {
                  const active = selectedVariantId === variant.id;
                  const disabled = variant.isAvailable === false;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={cn(
                        "w-full flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                        active
                          ? "border-[#E15A2B] bg-[#E15A2B]/[0.05]"
                          : "border-stone-200 bg-white hover:bg-stone-50"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                            active ? "border-[#E15A2B]" : "border-stone-300"
                          )}
                        >
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-[#E15A2B]" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-stone-900 truncate">
                            {variant.label}
                          </p>
                          {variant.servingSize && (
                            <p className="text-[11px] text-stone-500">
                              {variant.servingSize}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {disabled && (
                          <span className="text-[10px] font-bold uppercase text-red-600">
                            Sold Out
                          </span>
                        )}
                        <span className="text-sm font-extrabold tabular-nums text-stone-900">
                          {formatCurrency(variant.price, currency)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {groups.map((group) => {
            const selectedIds = selectedByGroup[group.id] ?? [];
            return (
              <div
                key={group.id}
                className="rounded-2xl border border-stone-200/80 bg-white p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    {group.name}
                  </span>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                    {group.required
                      ? "Required"
                      : group.maxSelect > 1
                        ? `Up to ${group.maxSelect}`
                        : "Optional"}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {group.options.map((opt) => {
                    const active = selectedIds.includes(opt.id);
                    const disabled = opt.isAvailable === false;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleOption(group, opt.id)}
                        className={cn(
                          "w-full flex items-center justify-between rounded-xl border px-3 py-2 text-left transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
                          active
                            ? "border-[#E15A2B] bg-[#E15A2B]/[0.05]"
                            : "border-stone-200 bg-white hover:bg-stone-50"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center border",
                              group.maxSelect === 1 ? "rounded-full" : "rounded",
                              active
                                ? "border-[#E15A2B] bg-[#E15A2B] text-white"
                                : "border-stone-300 bg-white"
                            )}
                          >
                            {active && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <span className="text-sm font-medium text-stone-900 truncate">
                            {opt.label}
                          </span>
                        </div>
                        <span className="text-xs font-bold tabular-nums text-stone-700 shrink-0">
                          {disabled
                            ? "Sold Out"
                            : opt.price > 0
                              ? `+${formatCurrency(opt.price, currency)}`
                              : "Free"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-stone-200 bg-white px-5 py-3.5">
          <button
            type="button"
            disabled={!allRequiredSatisfied}
            onClick={() => {
              onConfirm({
                variant: chosenVariant,
                addons: chosenAddons,
                unitPrice,
              });
              onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <Plus className="h-4 w-4" />
            <span>Add Item · {formatCurrency(unitPrice, currency)}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
