export type BillingModelName = "SUBSCRIPTION" | "PAY_PER_USE";

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export const BILLING_CONFIG = {
  currency: "INR",
  trialDays: readNumber(process.env.NEXT_PUBLIC_TRIAL_DAYS, 14),
  graceDays: readNumber(process.env.NEXT_PUBLIC_BILLING_GRACE_DAYS, 7),
  payPerUse: {
    tableRate: readNumber(process.env.NEXT_PUBLIC_PAYG_TABLE_RATE, 29),
    orderRate: readNumber(process.env.NEXT_PUBLIC_PAYG_ORDER_RATE, 1),
    minimumMonthly: readNumber(process.env.NEXT_PUBLIC_PAYG_MINIMUM, 99),
    // Deferred GST: default 0% while separate GST collection is disabled
    taxPercent: readNumber(process.env.NEXT_PUBLIC_BILLING_TAX_PERCENT, 0),
  },
  standard: {
    code: "STARTER",
    name: "Standard",
    monthlyPrice: readNumber(process.env.NEXT_PUBLIC_STANDARD_MONTHLY_PRICE, 499),
    yearlyPrice: readNumber(process.env.NEXT_PUBLIC_STANDARD_YEARLY_PRICE, 4990),
    includedTables: readNumber(process.env.NEXT_PUBLIC_STANDARD_TABLES, 10),
    includedCompletedOrders: readNumber(
      process.env.NEXT_PUBLIC_STANDARD_ORDERS,
      500
    ),
    maxMenuItems: readNumber(process.env.NEXT_PUBLIC_STANDARD_MENU_ITEMS, 100000),
    maxQrCodes: readNumber(process.env.NEXT_PUBLIC_STANDARD_QR_CODES, 100000),
  },
} as const;

export interface PayPerUseEstimate {
  tableCharge: number;
  orderCharge: number;
  subtotal: number;
  minimumApplied: boolean;
  billableSubtotal: number;
  taxAmount: number;
  total: number;
  taxPercent: number;
}

export function calculatePayPerUseEstimate(
  activeTables: number,
  completedOrders: number
): PayPerUseEstimate {
  const tables = Math.max(0, Math.floor(Number(activeTables) || 0));
  const orders = Math.max(0, Math.floor(Number(completedOrders) || 0));
  const tableCharge = roundMoney(tables * BILLING_CONFIG.payPerUse.tableRate);
  const orderCharge = roundMoney(orders * BILLING_CONFIG.payPerUse.orderRate);
  const subtotal = roundMoney(tableCharge + orderCharge);
  const billableSubtotal = roundMoney(
    Math.max(subtotal, BILLING_CONFIG.payPerUse.minimumMonthly)
  );
  const taxAmount = roundMoney(
    billableSubtotal * (BILLING_CONFIG.payPerUse.taxPercent / 100)
  );

  return {
    tableCharge,
    orderCharge,
    subtotal,
    minimumApplied: billableSubtotal > subtotal,
    billableSubtotal,
    taxAmount,
    total: roundMoney(billableSubtotal + taxAmount),
    taxPercent: BILLING_CONFIG.payPerUse.taxPercent,
  };
}

export const PUBLIC_PRICING = {
  eyebrow: "Pricing",
  heading: "Restaurant Management That Grows With Your Business",
  subheading:
    "Start free. Pay only for what you use, or choose a predictable monthly subscription as your restaurant grows.",
  payPerUse: {
    badge: "Flexible Pricing",
    name: "Pay Per Use",
    priceLabel: `\u20B9${BILLING_CONFIG.payPerUse.minimumMonthly}`,
    priceSuffix: "minimum / month",
    description: "Pay for active tables and completed orders, with a ₹99 monthly minimum.",
    features: [
      `\u20B9${BILLING_CONFIG.payPerUse.tableRate} per active table per month`,
      `\u20B9${BILLING_CONFIG.payPerUse.orderRate} per completed digital order`,
      `\u20B9${BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum`,
      "Free digital menus, QR codes, and menu items",
      "Monthly transparent billing statements",
      "No fixed subscription",
    ],
    cta: "Start Free",
  },
  standard: {
    badge: "Best for Growing Restaurants",
    name: BILLING_CONFIG.standard.name,
    priceLabel: `\u20B9${BILLING_CONFIG.standard.monthlyPrice}`,
    priceSuffix: "per month",
    description: "Predictable billing with generous included usage.",
    features: [
      `${BILLING_CONFIG.standard.includedTables} active tables included`,
      `${BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders included`,
      "Unlimited digital menus",
      "Unlimited QR codes",
      "Unlimited menu items",
      "Advanced analytics",
    ],
    cta: "Get Started",
  },
} as const;
