import { z } from "zod";

export const menuItemVariantSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1, "Variant label is required").max(60),
  price: z.coerce.number().min(0, "Variant price must be 0 or greater").max(999999),
  isAvailable: z.boolean().default(true),
  servingSize: z.string().trim().max(40).optional().nullable(),
});

export const modifierOptionSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1, "Option label is required").max(80),
  price: z.coerce.number().min(0, "Add-on price must be 0 or greater").max(99999).default(0),
  isAvailable: z.boolean().default(true),
});

export const modifierGroupSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    name: z.string().trim().min(1, "Group name is required").max(80),
    required: z.boolean().default(false),
    minSelect: z.coerce.number().int().min(0).max(20).default(0),
    maxSelect: z.coerce.number().int().min(1).max(20).default(1),
    options: z.array(modifierOptionSchema).min(1).max(25),
  })
  .refine(
    (g) => !g.required || g.minSelect >= 1,
    { message: "Required modifier groups must have minSelect >= 1" }
  )
  .refine(
    (g) => g.maxSelect >= g.minSelect,
    { message: "maxSelect must be greater than or equal to minSelect" }
  );

export type MenuItemVariant = z.infer<typeof menuItemVariantSchema>;
export type ModifierOption = z.infer<typeof modifierOptionSchema>;
export type ModifierGroup = z.infer<typeof modifierGroupSchema>;

export interface OrderItemVariantSnapshot {
  id: string;
  label: string;
  price: number;
  servingSize?: string | null;
}

export interface OrderItemAddonSnapshot {
  groupId: string;
  groupName: string;
  optionId: string;
  label: string;
  price: number;
}

export interface SelectedAddonInput {
  groupId: string;
  optionId: string;
}

export const VARIANT_PRESETS: Record<string, Array<{ label: string; servingSize?: string }>> = {
  half_full: [
    { label: "Half" },
    { label: "Full" },
  ],
  sml: [
    { label: "Small" },
    { label: "Medium" },
    { label: "Large" },
  ],
  regular_large: [
    { label: "Regular" },
    { label: "Large" },
  ],
  pieces: [
    { label: "2 pcs", servingSize: "2 pieces" },
    { label: "4 pcs", servingSize: "4 pieces" },
    { label: "6 pcs", servingSize: "6 pieces" },
  ],
};

export function parseMenuItemVariants(raw: unknown): MenuItemVariant[] {
  if (!Array.isArray(raw)) return [];
  const parsed: MenuItemVariant[] = [];
  for (const entry of raw) {
    const res = menuItemVariantSchema.safeParse(entry);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}

export function parseModifierGroups(raw: unknown): ModifierGroup[] {
  if (!Array.isArray(raw)) return [];
  const parsed: ModifierGroup[] = [];
  for (const entry of raw) {
    const res = modifierGroupSchema.safeParse(entry);
    if (res.success) parsed.push(res.data);
  }
  return parsed;
}

export function parseVariantSnapshot(raw: unknown): OrderItemVariantSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.label !== "string" || typeof obj.price !== "number") return null;
  return {
    id: typeof obj.id === "string" ? obj.id : "variant",
    label: obj.label,
    price: obj.price,
    servingSize: typeof obj.servingSize === "string" ? obj.servingSize : null,
  };
}

export function parseAddonSnapshots(raw: unknown): OrderItemAddonSnapshot[] {
  if (!Array.isArray(raw)) return [];
  const result: OrderItemAddonSnapshot[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    if (typeof obj.label !== "string" || typeof obj.price !== "number") continue;
    result.push({
      groupId: typeof obj.groupId === "string" ? obj.groupId : "",
      groupName: typeof obj.groupName === "string" ? obj.groupName : "Add-on",
      optionId: typeof obj.optionId === "string" ? obj.optionId : "",
      label: obj.label,
      price: obj.price,
    });
  }
  return result;
}

export function getDisplayStartingPrice(item: {
  price: number;
  variants?: MenuItemVariant[];
}): { startingPrice: number; hasMultiplePrices: boolean } {
  const variants = item.variants ?? [];
  if (variants.length === 0) {
    return { startingPrice: item.price, hasMultiplePrices: false };
  }
  const available = variants.filter((v) => v.isAvailable !== false);
  const pool = available.length > 0 ? available : variants;
  const prices = pool.map((v) => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return { startingPrice: min, hasMultiplePrices: max > min || variants.length > 1 };
}

export function buildCartLineKey(
  menuItemId: string,
  variantId?: string | null,
  addonOptionIds?: string[]
): string {
  const v = variantId?.trim() || "base";
  const addons = (addonOptionIds ?? []).slice().sort().join(",");
  return `${menuItemId}::${v}::${addons}`;
}

export function resolveOrderLinePricing(
  menuItem: {
    id: string;
    name: string;
    price: number | { toNumber(): number };
    variants: unknown;
    modifierGroups: unknown;
  },
  selection: {
    quantity: number;
    variantId?: string | null;
    selectedAddons?: SelectedAddonInput[] | null;
  }
):
  | {
      ok: true;
      basePrice: number;
      unitPrice: number;
      subtotal: number;
      variantLabel: string | null;
      variantSnapshot: OrderItemVariantSnapshot | null;
      addonsSnapshot: OrderItemAddonSnapshot[];
    }
  | { ok: false; error: string } {
  const variants = parseMenuItemVariants(menuItem.variants);
  const groups = parseModifierGroups(menuItem.modifierGroups);

  let basePrice =
    typeof menuItem.price === "number" ? menuItem.price : Number(menuItem.price);
  let variantLabel: string | null = null;
  let variantSnapshot: OrderItemVariantSnapshot | null = null;

  if (variants.length > 0) {
    if (!selection.variantId) {
      return {
        ok: false,
        error: `Please choose a portion/variant for "${menuItem.name}".`,
      };
    }
    const chosen = variants.find((v) => v.id === selection.variantId);
    if (!chosen) {
      return {
        ok: false,
        error: `Selected variant is no longer available for "${menuItem.name}".`,
      };
    }
    if (!chosen.isAvailable) {
      return {
        ok: false,
        error: `Sorry, "${menuItem.name} (${chosen.label})" is currently sold out.`,
      };
    }
    basePrice = chosen.price;
    variantLabel = chosen.label;
    variantSnapshot = {
      id: chosen.id,
      label: chosen.label,
      price: chosen.price,
      servingSize: chosen.servingSize ?? null,
    };
  }

  const requestedByGroup = new Map<string, Set<string>>();
  for (const sel of selection.selectedAddons ?? []) {
    if (!sel.groupId || !sel.optionId) continue;
    const set = requestedByGroup.get(sel.groupId) ?? new Set<string>();
    set.add(sel.optionId);
    requestedByGroup.set(sel.groupId, set);
  }

  const addonsSnapshot: OrderItemAddonSnapshot[] = [];
  let addonsUnitTotal = 0;

  for (const group of groups) {
    const selectedIds = requestedByGroup.get(group.id) ?? new Set<string>();
    const minRequired = group.required ? Math.max(1, group.minSelect) : group.minSelect;

    if (selectedIds.size < minRequired) {
      return {
        ok: false,
        error: `Please select at least ${minRequired} option(s) for "${group.name}" on "${menuItem.name}".`,
      };
    }
    if (selectedIds.size > group.maxSelect) {
      return {
        ok: false,
        error: `You can select at most ${group.maxSelect} option(s) for "${group.name}" on "${menuItem.name}".`,
      };
    }

    for (const optionId of selectedIds) {
      const opt = group.options.find((o) => o.id === optionId);
      if (!opt) {
        return {
          ok: false,
          error: `Selected add-on is no longer valid for "${menuItem.name}".`,
        };
      }
      if (!opt.isAvailable) {
        return {
          ok: false,
          error: `Sorry, add-on "${opt.label}" is currently sold out for "${menuItem.name}".`,
        };
      }
      addonsUnitTotal += opt.price;
      addonsSnapshot.push({
        groupId: group.id,
        groupName: group.name,
        optionId: opt.id,
        label: opt.label,
        price: opt.price,
      });
    }
  }

  const unitPrice = Number((basePrice + addonsUnitTotal).toFixed(2));
  const subtotal = Number((unitPrice * selection.quantity).toFixed(2));

  return {
    ok: true,
    basePrice: Number(basePrice.toFixed(2)),
    unitPrice,
    subtotal,
    variantLabel,
    variantSnapshot,
    addonsSnapshot,
  };
}
