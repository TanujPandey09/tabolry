/**
 * Dish tags (Bestseller, Chef's Special, Spicy, Jain) and
 * timezone-aware menu schedules (Breakfast, Lunch, Dinner, Drinks, Specials).
 */

export const DISH_TAGS = [
  { id: "BESTSELLER", label: "Bestseller", shortLabel: "Bestseller" },
  { id: "CHEFS_SPECIAL", label: "Chef's Special", shortLabel: "Chef's Special" },
  { id: "SPICY", label: "Spicy", shortLabel: "Spicy" },
  { id: "JAIN", label: "Jain", shortLabel: "Jain" },
] as const;

export type DishTagId = (typeof DISH_TAGS)[number]["id"];

export const VALID_DISH_TAG_IDS = new Set<string>(DISH_TAGS.map((t) => t.id));

export function normalizeDishTags(input: unknown): DishTagId[] {
  if (!Array.isArray(input)) return [];
  const out: DishTagId[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") continue;
    const upper = raw.trim().toUpperCase();
    if (VALID_DISH_TAG_IDS.has(upper) && !out.includes(upper as DishTagId)) {
      out.push(upper as DishTagId);
    }
  }
  return out;
}

export function getDishTagMeta(id: string) {
  return DISH_TAGS.find((t) => t.id === id) ?? null;
}

export const MENU_SECTIONS = [
  { id: "ALL_DAY", label: "All Day", defaultFrom: "", defaultUntil: "" },
  { id: "BREAKFAST", label: "Breakfast", defaultFrom: "07:00", defaultUntil: "11:30" },
  { id: "LUNCH", label: "Lunch", defaultFrom: "12:00", defaultUntil: "16:00" },
  { id: "DINNER", label: "Dinner", defaultFrom: "18:30", defaultUntil: "23:30" },
  { id: "DRINKS", label: "Drinks & Beverages", defaultFrom: "", defaultUntil: "" },
  { id: "SPECIALS", label: "Today's Specials", defaultFrom: "", defaultUntil: "" },
] as const;

export type MenuSectionId = (typeof MENU_SECTIONS)[number]["id"];

export const COMMON_TIMEZONES = [
  { value: "Asia/Kolkata", label: "India (IST — Asia/Kolkata)" },
  { value: "Asia/Dubai", label: "UAE (GST — Asia/Dubai)" },
  { value: "Asia/Singapore", label: "Singapore (SGT — Asia/Singapore)" },
  { value: "Asia/Kathmandu", label: "Nepal (NPT — Asia/Kathmandu)" },
  { value: "Asia/Dhaka", label: "Bangladesh (BST — Asia/Dhaka)" },
  { value: "Europe/London", label: "UK (GMT/BST — Europe/London)" },
  { value: "America/New_York", label: "US Eastern (America/New_York)" },
  { value: "America/Los_Angeles", label: "US Pacific (America/Los_Angeles)" },
] as const;

const HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTimeString(value: string | null | undefined): boolean {
  if (!value) return false;
  return HHMM_REGEX.test(value.trim());
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function formatTime12h(hhmm: string | null | undefined): string {
  if (!hhmm || !isValidTimeString(hhmm)) return "";
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const suffix = hRaw >= 12 ? "PM" : "AM";
  const hour12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  const mins = String(mRaw).padStart(2, "0");
  return `${hour12}:${mins} ${suffix}`;
}

export function formatScheduleWindow(
  availableFrom?: string | null,
  availableUntil?: string | null
): string | null {
  if (!isValidTimeString(availableFrom) || !isValidTimeString(availableUntil)) {
    return null;
  }
  return `${formatTime12h(availableFrom)} – ${formatTime12h(availableUntil)}`;
}

export function getMenuSectionLabel(section?: string | null): string | null {
  if (!section || section === "ALL_DAY") return null;
  return MENU_SECTIONS.find((s) => s.id === section)?.label ?? section;
}

/**
 * Evaluates whether a category is currently available in the restaurant's timezone.
 * Supports overnight windows (e.g. 19:00 -> 02:00).
 */
export function isCategoryAvailableNow(
  availableFrom?: string | null,
  availableUntil?: string | null,
  timezone = "Asia/Kolkata",
  now: Date = new Date()
): boolean {
  if (!isValidTimeString(availableFrom) || !isValidTimeString(availableUntil)) {
    return true;
  }

  let currentMinutes: number;
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    currentMinutes = (hour % 24) * 60 + minute;
  } catch {
    currentMinutes = now.getHours() * 60 + now.getMinutes();
  }

  const fromMin = toMinutes(availableFrom!.trim());
  const untilMin = toMinutes(availableUntil!.trim());

  if (fromMin === untilMin) return true;
  if (fromMin < untilMin) {
    return currentMinutes >= fromMin && currentMinutes <= untilMin;
  }
  // Overnight schedule (e.g., 19:00 to 02:00)
  return currentMinutes >= fromMin || currentMinutes <= untilMin;
}
