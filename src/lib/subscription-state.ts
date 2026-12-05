import { BILLING_CONFIG, type BillingModelName } from "@/lib/billing-config";
import type { AccessReason } from "@/lib/entitlements";
import { getTrialDaysRemaining } from "@/lib/utils";

export type ResolvedSubscriptionStateKey =
  | "FREE_TRIAL"
  | "SUBSCRIPTION_ACTIVE"
  | "PAY_PER_USE_ACTIVE"
  | "PAYMENT_PENDING"
  | "TRIAL_EXPIRED"
  | "SUBSCRIPTION_EXPIRED"
  | "CANCELLED"
  | "SUSPENDED";

export interface SubscriptionStateInput {
  billingModel?: BillingModelName | string | null;
  subscription?: {
    status?: string | null;
    billingCycle?: string | null;
    trialEndsAt?: Date | string | null;
    currentPeriodStart?: Date | string | null;
    currentPeriodEnd?: Date | string | null;
    plan?: {
      code?: string | null;
      name?: string | null;
      monthlyPrice?: number | null;
      yearlyPrice?: number | null;
      maxTables?: number | null;
      includedCompletedOrders?: number | null;
    } | null;
  } | null;
  access?: {
    allowed?: boolean;
    reason?: AccessReason | string;
    message?: string;
    graceEndsAt?: Date | string | null;
  } | null;
  unpaidInvoicesCount?: number;
  hasOverdueInvoice?: boolean;
}

export interface ResolvedSubscriptionState {
  stateKey: ResolvedSubscriptionStateKey;
  billingModel: BillingModelName;
  /** Authoritative display title, e.g. "Standard — Free Trial" or "Pay Per Use — Active" */
  headline: string;
  /** Short badge label for headers and status pills */
  badgeLabel: string;
  /** Compatible with <StatusBadge status={...} /> */
  badgeStatus: "ACTIVE" | "TRIAL" | "PENDING" | "EXPIRED" | "CANCELLED" | "SUSPENDED";
  /** Concise operational explanation */
  summary: string;
  /** True only when the account is currently on an active free trial */
  isTrial: boolean;
  /** True only when the account has an active paid Standard subscription */
  isPaidSubscription: boolean;
  /** True when the account is currently billed on Pay Per Use */
  isPayPerUse: boolean;
  /** Days remaining in trial (0 if not trialing or expired) */
  trialDaysRemaining: number;
  /** Badge to show on the Standard plan card ("Trial Entitlement" | "Current Plan" | null) */
  standardPlanBadge: "Trial Entitlement" | "Current Plan" | null;
  /** Badge to show on the Pay Per Use plan card ("Current Plan" | null) */
  payPerUsePlanBadge: "Current Plan" | null;
  /** Effective plan name for summary rows */
  planDisplayName: string;
  /** Cycle display label ("Free Trial", "Monthly", "Yearly", "Monthly Usage") */
  cycleDisplayName: string;
}

function isDateInFuture(value: Date | string | null | undefined, now: Date): boolean {
  if (!value) return false;
  const d = value instanceof Date ? value : new Date(value);
  return !Number.isNaN(d.getTime()) && d.getTime() > now.getTime();
}

/**
 * Single authoritative subscription-state resolver shared across
 * Billing, Settings, Dashboard Overview, and Entitlements.
 */
export function resolveSubscriptionState(
  input: SubscriptionStateInput,
  now = new Date()
): ResolvedSubscriptionState {
  const billingModel: BillingModelName =
    input.billingModel === "PAY_PER_USE" ? "PAY_PER_USE" : "SUBSCRIPTION";
  const sub = input.subscription ?? null;
  const rawStatus = (sub?.status || "").toUpperCase();
  const planName = sub?.plan?.name || BILLING_CONFIG.standard.name;
  const trialDaysRemaining = getTrialDaysRemaining(sub?.trialEndsAt ?? null);
  const trialStillValid =
    rawStatus === "TRIALING" &&
    (sub?.trialEndsAt ? isDateInFuture(sub.trialEndsAt, now) : true);
  const accessReason = input.access?.reason;

  // 1. Pay Per Use model
  if (billingModel === "PAY_PER_USE") {
    const overdue =
      Boolean(input.hasOverdueInvoice) || accessReason === "PAY_PER_USE_OVERDUE";
    const pending = !overdue && (input.unpaidInvoicesCount ?? 0) > 0;

    if (overdue) {
      return {
        stateKey: "PAYMENT_PENDING",
        billingModel,
        headline: "Pay Per Use — Payment Overdue",
        badgeLabel: "Payment Overdue",
        badgeStatus: "EXPIRED",
        summary:
          input.access?.message ||
          "An unpaid pay-per-use invoice is past its grace period. Settle it to restore full access.",
        isTrial: false,
        isPaidSubscription: false,
        isPayPerUse: true,
        trialDaysRemaining: 0,
        standardPlanBadge: null,
        payPerUsePlanBadge: "Current Plan",
        planDisplayName: "Pay Per Use",
        cycleDisplayName: "Monthly Usage",
      };
    }

    if (pending) {
      return {
        stateKey: "PAYMENT_PENDING",
        billingModel,
        headline: "Pay Per Use — Payment Pending",
        badgeLabel: "Payment Pending",
        badgeStatus: "PENDING",
        summary: `You have ${input.unpaidInvoicesCount} unpaid monthly usage ${
          input.unpaidInvoicesCount === 1 ? "invoice" : "invoices"
        } awaiting payment.`,
        isTrial: false,
        isPaidSubscription: false,
        isPayPerUse: true,
        trialDaysRemaining: 0,
        standardPlanBadge: null,
        payPerUsePlanBadge: "Current Plan",
        planDisplayName: "Pay Per Use",
        cycleDisplayName: "Monthly Usage",
      };
    }

    return {
      stateKey: "PAY_PER_USE_ACTIVE",
      billingModel,
      headline: "Pay Per Use — Active",
      badgeLabel: "Pay Per Use · Active",
      badgeStatus: "ACTIVE",
      summary: `Billed at ₹${BILLING_CONFIG.payPerUse.tableRate}/active table + ₹${BILLING_CONFIG.payPerUse.orderRate}/completed digital order (₹${BILLING_CONFIG.payPerUse.minimumMonthly} monthly minimum before tax).`,
      isTrial: false,
      isPaidSubscription: false,
      isPayPerUse: true,
      trialDaysRemaining: 0,
      standardPlanBadge: null,
      payPerUsePlanBadge: "Current Plan",
      planDisplayName: "Pay Per Use",
      cycleDisplayName: "Monthly Usage",
    };
  }

  // 2. Subscription model — Free Trial (live)
  if (rawStatus === "TRIALING" && trialStillValid && accessReason !== "TRIAL_EXPIRED") {
    const dayWord = trialDaysRemaining === 1 ? "day" : "days";
    return {
      stateKey: "FREE_TRIAL",
      billingModel,
      headline: `${planName} — Free Trial`,
      badgeLabel:
        trialDaysRemaining > 0
          ? `Free Trial · ${trialDaysRemaining} ${dayWord} left`
          : "Free Trial",
      badgeStatus: "TRIAL",
      summary: `Your ${BILLING_CONFIG.trialDays}-day free trial includes ${planName} features (${BILLING_CONFIG.standard.includedTables} active tables & ${BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders). Choose a paid plan before your trial ends.`,
      isTrial: true,
      isPaidSubscription: false,
      isPayPerUse: false,
      trialDaysRemaining,
      standardPlanBadge: "Trial Entitlement",
      payPerUsePlanBadge: null,
      planDisplayName: `${planName} (Free Trial)`,
      cycleDisplayName: "Free Trial",
    };
  }

  // 3. Subscription model — Active Paid Subscription
  if (
    rawStatus === "ACTIVE" &&
    accessReason !== "SUBSCRIPTION_EXPIRED" &&
    (!sub?.currentPeriodEnd || isDateInFuture(sub.currentPeriodEnd, now))
  ) {
    const cycle =
      sub?.billingCycle === "YEARLY"
        ? "Yearly"
        : sub?.billingCycle === "MONTHLY"
          ? "Monthly"
          : "Subscription";
    return {
      stateKey: "SUBSCRIPTION_ACTIVE",
      billingModel,
      headline: `${planName} — Active`,
      badgeLabel: `Active · ${cycle}`,
      badgeStatus: "ACTIVE",
      summary: `Your paid ${planName} subscription is active with ${BILLING_CONFIG.standard.includedTables} active tables and ${BILLING_CONFIG.standard.includedCompletedOrders} completed digital orders included.`,
      isTrial: false,
      isPaidSubscription: true,
      isPayPerUse: false,
      trialDaysRemaining: 0,
      standardPlanBadge: "Current Plan",
      payPerUsePlanBadge: null,
      planDisplayName: planName,
      cycleDisplayName: cycle,
    };
  }

  // 4. Expired Trial
  if (rawStatus === "TRIALING" || accessReason === "TRIAL_EXPIRED") {
    return {
      stateKey: "TRIAL_EXPIRED",
      billingModel,
      headline: "Free Trial — Expired",
      badgeLabel: "Trial Expired",
      badgeStatus: "EXPIRED",
      summary:
        "Your free trial has ended. Activate a Standard subscription or switch to Pay Per Use to continue accepting live orders.",
      isTrial: false,
      isPaidSubscription: false,
      isPayPerUse: false,
      trialDaysRemaining: 0,
      standardPlanBadge: null,
      payPerUsePlanBadge: null,
      planDisplayName: `${planName} (Trial Ended)`,
      cycleDisplayName: "Trial Ended",
    };
  }

  // 5. Cancelled Subscription
  if (rawStatus === "CANCELLED") {
    return {
      stateKey: "CANCELLED",
      billingModel,
      headline: `${planName} — Cancelled`,
      badgeLabel: "Cancelled",
      badgeStatus: "CANCELLED",
      summary:
        "Your subscription has been cancelled. Reactivate Standard or switch to Pay Per Use whenever you are ready.",
      isTrial: false,
      isPaidSubscription: false,
      isPayPerUse: false,
      trialDaysRemaining: 0,
      standardPlanBadge: null,
      payPerUsePlanBadge: null,
      planDisplayName: planName,
      cycleDisplayName: "Cancelled",
    };
  }

  // 6. Suspended
  if (rawStatus === "SUSPENDED") {
    return {
      stateKey: "SUSPENDED",
      billingModel,
      headline: `${planName} — Suspended`,
      badgeLabel: "Suspended",
      badgeStatus: "SUSPENDED",
      summary:
        "Your subscription is currently suspended. Contact support or settle pending billing to restore access.",
      isTrial: false,
      isPaidSubscription: false,
      isPayPerUse: false,
      trialDaysRemaining: 0,
      standardPlanBadge: null,
      payPerUsePlanBadge: null,
      planDisplayName: planName,
      cycleDisplayName: "Suspended",
    };
  }

  // 7. Expired / Default fallback
  return {
    stateKey: "SUBSCRIPTION_EXPIRED",
    billingModel,
    headline: `${planName} — Expired`,
    badgeLabel: "Expired",
    badgeStatus: "EXPIRED",
    summary:
      "Your subscription period has ended. Renew your Standard plan or switch to Pay Per Use to continue.",
    isTrial: false,
    isPaidSubscription: false,
    isPayPerUse: false,
    trialDaysRemaining: 0,
    standardPlanBadge: null,
    payPerUsePlanBadge: null,
    planDisplayName: planName,
    cycleDisplayName: "Expired",
  };
}
