import { isSubscriptionLive } from "@/lib/trial-guard";
import { BILLING_CONFIG } from "@/lib/billing-config";

export type BillingModelValue = "SUBSCRIPTION" | "PAY_PER_USE";

export interface SubscriptionAccessRecord {
  status: "TRIALING" | "ACTIVE" | "EXPIRED" | "SUSPENDED" | "CANCELLED";
  trialEndsAt: Date | string | null;
  currentPeriodEnd: Date | string | null;
}

export interface InvoiceAccessRecord {
  status: "DRAFT" | "PENDING" | "PAID" | "OVERDUE" | "VOID" | "REFUNDED";
  periodEnd: Date | string;
}

export interface RestaurantAccessRecord {
  billingModel: BillingModelValue;
  billingModelEffectiveAt: Date | string | null;
  subscription: SubscriptionAccessRecord | null;
  payPerUseInvoices?: InvoiceAccessRecord[];
}

export type AccessReason =
  | "SUBSCRIPTION_ACTIVE"
  | "TRIAL_ACTIVE"
  | "TRIAL_EXPIRED"
  | "SUBSCRIPTION_EXPIRED"
  | "PAY_PER_USE_ACTIVE"
  | "PAY_PER_USE_GRACE"
  | "PAY_PER_USE_OVERDUE";

export interface RestaurantAccess {
  allowed: boolean;
  model: BillingModelValue;
  reason: AccessReason;
  message: string;
  graceEndsAt: Date | null;
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  return value instanceof Date ? value : new Date(value);
}

export function getEffectiveBillingModel(
  restaurant: RestaurantAccessRecord,
  now = new Date()
): BillingModelValue {
  void now;
  return restaurant.billingModel;
}

export function getBlockingInvoice(
  invoices: InvoiceAccessRecord[] | undefined,
  now = new Date()
): { invoice: InvoiceAccessRecord; graceEndsAt: Date } | null {
  const graceMs = BILLING_CONFIG.graceDays * 24 * 60 * 60 * 1000;

  for (const invoice of invoices ?? []) {
    if (invoice.status === "PAID" || invoice.status === "VOID" || invoice.status === "REFUNDED") {
      continue;
    }

    const periodEnd = toDate(invoice.periodEnd);
    if (!periodEnd) continue;

    const graceEndsAt = new Date(periodEnd.getTime() + graceMs);
    if (invoice.status === "OVERDUE" || now > graceEndsAt) {
      return { invoice, graceEndsAt };
    }
  }

  return null;
}

export function getRestaurantAccess(
  restaurant: RestaurantAccessRecord,
  now = new Date()
): RestaurantAccess {
  const model = getEffectiveBillingModel(restaurant, now);
  const subscriptionLive = isSubscriptionLive(restaurant.subscription);

  if (model === "PAY_PER_USE") {
    const blocking = getBlockingInvoice(restaurant.payPerUseInvoices, now);

    if (!blocking) {
      return {
        allowed: true,
        model,
        reason: "PAY_PER_USE_ACTIVE",
        message: "Your pay-per-use account is active.",
        graceEndsAt: null,
      };
    }

    return {
      allowed: false,
      model,
      reason: "PAY_PER_USE_OVERDUE",
      message:
        "Your pay-per-use invoice is overdue. Pay the outstanding invoice in Billing to restore access.",
      graceEndsAt: blocking.graceEndsAt,
    };
  }

  if (subscriptionLive) {
    const isTrial = restaurant.subscription?.status === "TRIALING";
    return {
      allowed: true,
      model,
      reason: isTrial ? "TRIAL_ACTIVE" : "SUBSCRIPTION_ACTIVE",
      message: isTrial ? "Your free trial is active." : "Your subscription is active.",
      graceEndsAt: null,
    };
  }

  if (restaurant.subscription?.status === "TRIALING" && !subscriptionLive) {
    return {
      allowed: false,
      model,
      reason: "TRIAL_EXPIRED",
      message:
        "Your free trial has ended. Choose a subscription or switch to pay-per-use in Billing.",
      graceEndsAt: null,
    };
  }

  return {
    allowed: false,
    model,
    reason: "SUBSCRIPTION_EXPIRED",
    message:
      "Your subscription has expired. Renew your plan or switch to pay-per-use in Billing to continue.",
    graceEndsAt: null,
  };
}

export function canUseFeature(
  restaurant: RestaurantAccessRecord,
  feature: "digitalMenu" | "tableOrdering" | "delivery" | "manualOrders"
): boolean {
  const access = getRestaurantAccess(restaurant);
  if (!access.allowed) return false;

  if (access.model === "PAY_PER_USE") {
    return true;
  }

  const plan = (restaurant.subscription as SubscriptionAccessRecord & {
    plan?: {
      enableDigitalMenu?: boolean;
      enableTableOrdering?: boolean;
      enableDelivery?: boolean;
      enableManualOrders?: boolean;
    };
  } | null)?.plan;

  if (!plan) return false;

  if (feature === "digitalMenu") return plan.enableDigitalMenu !== false;
  if (feature === "tableOrdering") return plan.enableTableOrdering !== false;
  if (feature === "delivery") return plan.enableDelivery === true;
  return plan.enableManualOrders === true;
}
