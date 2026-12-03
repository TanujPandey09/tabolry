export const MOTION = {
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
  micro: 160,
  ui: 300,
  reveal: 520,
  stagger: 80,
  distance: 16,
  heroDuration: 12000,
} as const;

export type HeroStepId =
  | "discover"
  | "order"
  | "kitchen"
  | "preparing"
  | "ready"
  | "bill"
  | "verifying"
  | "settled";

export interface HeroStep {
  id: HeroStepId;
  start: number;
  duration: number;
  caption: string;
}

export const HERO_STEPS: readonly HeroStep[] = [
  {
    id: "discover",
    start: 0,
    duration: 2000,
    caption: "Table 4 scans the QR stand — the live menu opens in the browser.",
  },
  {
    id: "order",
    start: 2000,
    duration: 2000,
    caption: "Guest adds Paneer Tikka and two Butter Naan — Round 1 totals ₹300.",
  },
  {
    id: "kitchen",
    start: 4000,
    duration: 2000,
    caption: "KOT #104 reaches the kitchen with Table 4 and both dishes.",
  },
  {
    id: "preparing",
    start: 6000,
    duration: 1000,
    caption: "The kitchen marks the ticket Preparing.",
  },
  {
    id: "ready",
    start: 7000,
    duration: 1000,
    caption: "Ticket status changes to Ready for service.",
  },
  {
    id: "bill",
    start: 8000,
    duration: 2000,
    caption: "A second round joins the same Table 4 bill — now ₹460.",
  },
  {
    id: "verifying",
    start: 10000,
    duration: 1000,
    caption: "Counter verifies the UPI payment against the running bill.",
  },
  {
    id: "settled",
    start: 11000,
    duration: 1000,
    caption: "Table 4 settles at ₹460 and resets for the next guests.",
  },
] as const;

export const HERO_PHASE_GROUPS = [
  { id: "scan", label: "Scan", stepIds: ["discover"] },
  { id: "order", label: "Order", stepIds: ["order"] },
  { id: "prepare", label: "Prepare", stepIds: ["kitchen", "preparing", "ready"] },
  { id: "bill", label: "Bill", stepIds: ["bill"] },
  { id: "settle", label: "Settle", stepIds: ["verifying", "settled"] },
] as const satisfies ReadonlyArray<{
  id: string;
  label: string;
  stepIds: ReadonlyArray<HeroStepId>;
}>;

export type HeroLang = "en-IN" | "hi-IN" | "gu-IN" | "bn-IN";

export const HERO_LANGS: ReadonlyArray<{ code: HeroLang; label: string }> = [
  { code: "en-IN", label: "EN" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "gu-IN", label: "ગુજરાતી" },
  { code: "bn-IN", label: "বাংলা" },
] as const;

type DishName = Record<HeroLang, string>;

interface HeroDish {
  id: "paneer" | "naan" | "dal";
  name: DishName;
  portion: Record<HeroLang, string>;
  price: number;
  quantity: number;
  image?: string;
  tag: Record<HeroLang, string>;
}

export const HERO_DISHES: Readonly<Record<HeroDish["id"], HeroDish>> = {
  paneer: {
    id: "paneer",
    name: {
      "en-IN": "Paneer Tikka Masala",
      "hi-IN": "पनीर टिक्का मसाला",
      "gu-IN": "પનીર ટિક્કા મસાલા",
      "bn-IN": "পনির টিক্কা মশালা",
    },
    portion: {
      "en-IN": "Half",
      "hi-IN": "हाफ",
      "gu-IN": "હાફ",
      "bn-IN": "হাফ",
    },
    price: 190,
    quantity: 1,
    image:
      "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=180&q=75",
    tag: {
      "en-IN": "Bestseller",
      "hi-IN": "बेस्टसेलर",
      "gu-IN": "બેસ્ટસેલર",
      "bn-IN": "বেস্টসেলার",
    },
  },
  naan: {
    id: "naan",
    name: {
      "en-IN": "Butter Naan",
      "hi-IN": "बटर नान",
      "gu-IN": "બટર નાન",
      "bn-IN": "বাটার নান",
    },
    portion: {
      "en-IN": "Each",
      "hi-IN": "प्रति",
      "gu-IN": "પ્રતિ",
      "bn-IN": "প্রতি",
    },
    price: 55,
    quantity: 2,
    tag: {
      "en-IN": "Tandoor",
      "hi-IN": "तंदूर",
      "gu-IN": "તંદૂર",
      "bn-IN": "তন্দুর",
    },
  },
  dal: {
    id: "dal",
    name: {
      "en-IN": "Dal Makhani",
      "hi-IN": "दाल मखनी",
      "gu-IN": "દાળ મખની",
      "bn-IN": "ডাল মাখনি",
    },
    portion: {
      "en-IN": "Half",
      "hi-IN": "हाफ",
      "gu-IN": "હાફ",
      "bn-IN": "হাফ",
    },
    price: 160,
    quantity: 1,
    image:
      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=180&q=75",
    tag: {
      "en-IN": "Chef's Special",
      "hi-IN": "शेफ स्पेशल",
      "gu-IN": "શેફ સ્પેશલ",
      "bn-IN": "শেফ স্পেশাল",
    },
  },
} as const;

const roundOneTotal =
  HERO_DISHES.paneer.price * HERO_DISHES.paneer.quantity +
  HERO_DISHES.naan.price * HERO_DISHES.naan.quantity;
const roundTwoTotal = HERO_DISHES.dal.price * HERO_DISHES.dal.quantity;

export const HERO_DEMO = {
  restaurant: "Spice Garden",
  table: "Table 4",
  roundOneLabel: "KOT #104",
  roundTwoLabel: "KOT #105",
  roundOneTotal,
  roundTwoTotal,
  tableTotal: roundOneTotal + roundTwoTotal,
  roundOneItems: HERO_DISHES.paneer.quantity + HERO_DISHES.naan.quantity,
  tableItems: HERO_DISHES.paneer.quantity + HERO_DISHES.naan.quantity + HERO_DISHES.dal.quantity,
  sentAt: "7:44 PM",
} as const;

export const HERO_TOTAL_MS =
  HERO_STEPS[HERO_STEPS.length - 1].start + HERO_STEPS[HERO_STEPS.length - 1].duration;
