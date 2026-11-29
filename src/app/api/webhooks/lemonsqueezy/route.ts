import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  activateSubscriptionFromPayment,
  getLemonSqueezyVariantId,
  updateSubscriptionStatusByExternalId,
  verifyHmacSha256,
  type PaidBillingCycle,
} from "@/lib/billing";
import { revalidateMenuCache } from "@/lib/menu-cache";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");

  if (!verifyHmacSha256(rawBody, signature, process.env.LEMONSQUEEZY_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const meta = (payload.meta || {}) as Record<string, unknown>;
  const eventName = String(meta.event_name || "");
  const custom = (meta.custom_data || {}) as Record<string, unknown>;
  const data = (payload.data || {}) as Record<string, unknown>;
  const attrs = (data.attributes || {}) as Record<string, unknown>;

  if (eventName === "subscription_cancelled" || eventName === "subscription_expired") {
    const extSubId = data.id ? String(data.id) : "";
    if (extSubId) {
      const existingSub = await prisma.subscription.findFirst({
        where: { externalSubscriptionId: extSubId },
        select: { restaurant: { select: { slug: true } } },
      });
      await updateSubscriptionStatusByExternalId(
        extSubId,
        eventName === "subscription_expired" ? "EXPIRED" : "CANCELLED"
      );
      if (existingSub?.restaurant?.slug) {
        revalidateMenuCache(existingSub.restaurant.slug);
      }
    }
    return NextResponse.json({ received: true });
  }

  if (eventName !== "order_created" && eventName !== "subscription_payment_success") {
    return NextResponse.json({ received: true, ignored: eventName });
  }

  const restaurantId = typeof custom.restaurant_id === "string" ? custom.restaurant_id : "";
  const planId = typeof custom.plan_id === "string" ? custom.plan_id : "";
  const billingCycle =
    custom.billing_cycle === "YEARLY"
      ? "YEARLY"
      : custom.billing_cycle === "MONTHLY"
        ? "MONTHLY"
        : null;

  if (!restaurantId || !planId || !billingCycle) {
    return NextResponse.json({ received: true, skipped: "Missing custom_data metadata" });
  }

  const eventEntityId = data.id ? String(data.id).trim() : "";
  if (!eventEntityId) {
    return NextResponse.json({ error: "Missing webhook entity ID" }, { status: 400 });
  }

  const [plan, restaurant] = await Promise.all([
    prisma.subscriptionPlan.findUnique({ where: { id: planId } }),
    prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { id: true, slug: true } }),
  ]);

  if (!plan || !restaurant) {
    return NextResponse.json({ received: true, skipped: "Unknown planId or restaurantId" });
  }

  const expectedVariantId = getLemonSqueezyVariantId(plan.code, billingCycle as PaidBillingCycle);
  const firstOrderItem = (attrs.first_order_item || {}) as Record<string, unknown>;
  const receivedVariantId = attrs.variant_id
    ? String(attrs.variant_id)
    : firstOrderItem.variant_id
      ? String(firstOrderItem.variant_id)
      : null;

  if (expectedVariantId && receivedVariantId && receivedVariantId !== expectedVariantId) {
    return NextResponse.json(
      { error: "Webhook variant does not match requested subscription plan" },
      { status: 400 }
    );
  }

  const externalPaymentId = `ls_${eventName}_${eventEntityId}`;
  const totalCents = Number(attrs.total || attrs.subtotal || 0);
  if (!Number.isFinite(totalCents) || totalCents <= 0) {
    return NextResponse.json({ error: "Invalid payment total" }, { status: 400 });
  }

  try {
    await activateSubscriptionFromPayment({
      restaurantId: restaurant.id,
      planId: plan.id,
      billingCycle: billingCycle as PaidBillingCycle,
      provider: "LEMON_SQUEEZY",
      amount: totalCents / 100,
      currency: typeof attrs.currency === "string" ? attrs.currency.toUpperCase() : "USD",
      externalOrderId: attrs.order_id ? String(attrs.order_id) : eventEntityId,
      externalCustomerId: attrs.customer_id ? String(attrs.customer_id) : null,
      externalSubscriptionId: attrs.subscription_id
        ? String(attrs.subscription_id)
        : eventName.startsWith("subscription_")
          ? eventEntityId
          : null,
      externalPaymentId,
      rawPayload: payload as Prisma.InputJsonValue,
    });
    revalidateMenuCache(restaurant.slug);
  } catch (error) {
    console.error("Lemon Squeezy webhook processing failed:", error);
    return NextResponse.json({ error: "Failed to activate subscription" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
