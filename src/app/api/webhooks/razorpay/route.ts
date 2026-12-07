import crypto from "crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  activateSubscriptionFromPayment,
  verifyHmacSha256,
  type PaidBillingCycle,
} from "@/lib/billing";
import { markPayPerUseInvoicePaid } from "@/lib/pay-per-use-billing";
import { revalidateMenuCache } from "@/lib/menu-cache";
import { sendTemplatedEmail } from "@/lib/email";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyHmacSha256(rawBody, signature, process.env.RAZORPAY_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const event = String(payload.event || "");
  if (
    event !== "payment.captured" &&
    event !== "order.paid" &&
    event !== "refund.processed" &&
    event !== "refund.failed"
  ) {
    return NextResponse.json({ received: true, ignored: event });
  }

  const eventId =
    request.headers.get("x-razorpay-event-id") ||
    crypto.createHash("sha256").update(rawBody).digest("hex");

  let webhookEvent: { id: string; status: string };
  try {
    webhookEvent = await prisma.webhookEvent.create({
      data: {
        provider: "RAZORPAY",
        eventId,
        eventType: event,
        payload: payload as Prisma.InputJsonValue,
        status: "PROCESSING",
      },
      select: { id: true, status: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await prisma.webhookEvent.findUnique({
        where: {
          provider_eventId: { provider: "RAZORPAY", eventId },
        },
        select: { id: true, status: true },
      });
      if (existing?.status === "PROCESSED") {
        return NextResponse.json({ received: true, alreadyProcessed: true });
      }
      if (existing) {
        webhookEvent = existing;
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  }

  const innerPayload = (payload.payload || {}) as Record<string, unknown>;
  const refundEntity = ((innerPayload.refund as Record<string, unknown> | undefined)?.entity ||
    {}) as Record<string, unknown>;

  if (event === "refund.processed" || event === "refund.failed") {
    const externalRefundId = typeof refundEntity.id === "string" ? refundEntity.id : "";
    const externalPaymentId =
      typeof refundEntity.payment_id === "string" ? refundEntity.payment_id : "";
    const nextStatus = event === "refund.processed" ? "COMPLETED" : "FAILED";

    try {
      const existingRefund = externalRefundId
        ? await prisma.paymentRefund.findUnique({ where: { externalRefundId } })
        : externalPaymentId
          ? await prisma.paymentRefund.findFirst({
              where: { externalPaymentId },
              orderBy: { createdAt: "desc" },
            })
          : null;

      if (existingRefund) {
        await prisma.paymentRefund.update({
          where: { id: existingRefund.id },
          data: {
            status: nextStatus,
            ...(nextStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
            ...(nextStatus === "FAILED"
              ? { errorMessage: "Razorpay reported refund failure." }
              : {}),
          },
        });

        if (nextStatus === "COMPLETED") {
          const ownerMembership = await prisma.restaurantMembership.findFirst({
            where: { restaurantId: existingRefund.restaurantId, role: "OWNER" },
            include: { user: { select: { name: true, email: true } } },
          });
          if (ownerMembership?.user?.email) {
            const amt = Number(existingRefund.amount);
            const formattedAmount = `₹${amt.toLocaleString("en-IN", {
              minimumFractionDigits: amt % 1 === 0 ? 0 : 2,
              maximumFractionDigits: 2,
            })}`;
            void sendTemplatedEmail({
              templateKey: "REFUND_COMPLETED",
              to: ownerMembership.user.email,
              restaurantId: existingRefund.restaurantId,
              allowRetry: true,
              idempotencyKey: `refund-completed:${existingRefund.id}`,
              variables: {
                ownerName: ownerMembership.user.name || "Partner",
                amountFormatted: formattedAmount,
                paymentReference: externalRefundId || existingRefund.externalPaymentId,
              },
            }).catch(() => {});
          }
        }
      }

      await prisma.webhookEvent.update({
        where: { id: webhookEvent.id },
        data: { status: "PROCESSED", processedAt: new Date() },
      });
      return NextResponse.json({ received: true, event, status: nextStatus });
    } catch (err) {
      await prisma.webhookEvent.update({
        where: { id: webhookEvent.id },
        data: {
          status: "FAILED",
          error: err instanceof Error ? err.message : "Refund webhook error",
        },
      });
      return NextResponse.json({ error: "Refund webhook processing failed" }, { status: 500 });
    }
  }

  const paymentEntity = ((innerPayload.payment as Record<string, unknown> | undefined)?.entity ||
    {}) as Record<string, unknown>;
  const orderEntity = ((innerPayload.order as Record<string, unknown> | undefined)?.entity ||
    {}) as Record<string, unknown>;

  const notes = (paymentEntity.notes || orderEntity.notes || {}) as Record<string, unknown>;
  const restaurantId = typeof notes.restaurantId === "string" ? notes.restaurantId : "";
  const externalPaymentId = typeof paymentEntity.id === "string" ? paymentEntity.id : "";

  try {
    if (!restaurantId || !externalPaymentId) {
      throw new Error("Missing restaurantId or payment id");
    }

    if (notes.type === "PAY_PER_USE_INVOICE") {
      const invoiceId = typeof notes.invoiceId === "string" ? notes.invoiceId : "";
      if (!invoiceId) throw new Error("Missing pay-per-use invoiceId");

      const [invoice, restaurant] = await Promise.all([
        prisma.payPerUseInvoice.findFirst({
          where: { id: invoiceId, restaurantId },
        }),
        prisma.restaurant.findUnique({
          where: { id: restaurantId },
          select: { id: true, slug: true },
        }),
      ]);

      if (!invoice || !restaurant) {
        throw new Error("Unknown pay-per-use invoice or restaurant");
      }

      const paidAmountInr = Number(paymentEntity.amount || 0) / 100;
      if (paidAmountInr < Number(invoice.totalAmount)) {
        throw new Error("Captured amount is less than the invoice total");
      }

      await markPayPerUseInvoicePaid({
        invoiceId: invoice.id,
        restaurantId: restaurant.id,
        razorpayOrderId:
          typeof paymentEntity.order_id === "string"
            ? paymentEntity.order_id
            : typeof orderEntity.id === "string"
              ? orderEntity.id
              : null,
        razorpayPaymentId: externalPaymentId,
        paidAmount: paidAmountInr,
      });
      revalidateMenuCache(restaurant.slug);
    } else {
      const planId = typeof notes.planId === "string" ? notes.planId : "";
      const billingCycle =
        notes.billingCycle === "YEARLY"
          ? "YEARLY"
          : notes.billingCycle === "MONTHLY"
            ? "MONTHLY"
            : null;

      if (!planId || !billingCycle) {
        throw new Error("Missing subscription metadata");
      }

      const [plan, restaurant] = await Promise.all([
        prisma.subscriptionPlan.findUnique({ where: { id: planId } }),
        prisma.restaurant.findUnique({
          where: { id: restaurantId },
          select: { id: true, slug: true },
        }),
      ]);
      if (!plan || !restaurant) {
        throw new Error("Unknown planId or restaurantId");
      }

      const expectedAmountInr =
        billingCycle === "YEARLY"
          ? Number(plan.yearlyPrice)
          : Number(plan.monthlyPrice);
      const paidAmountInr = Number(paymentEntity.amount || 0) / 100;

      if (paidAmountInr < expectedAmountInr) {
        throw new Error("Captured amount is less than required plan price");
      }

      await activateSubscriptionFromPayment({
        restaurantId: restaurant.id,
        planId: plan.id,
        billingCycle: billingCycle as PaidBillingCycle,
        provider: "RAZORPAY",
        amount: paidAmountInr,
        currency:
          typeof paymentEntity.currency === "string"
            ? paymentEntity.currency
            : "INR",
        externalOrderId:
          typeof paymentEntity.order_id === "string"
            ? paymentEntity.order_id
            : typeof orderEntity.id === "string"
              ? orderEntity.id
              : null,
        externalPaymentId,
        rawPayload: payload as Prisma.InputJsonValue,
      });
      revalidateMenuCache(restaurant.slug);
    }

    await prisma.webhookEvent.update({
      where: { id: webhookEvent.id },
      data: { status: "PROCESSED", processedAt: new Date(), error: null },
    });

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);
    await prisma.webhookEvent
      .update({
        where: { id: webhookEvent.id },
        data: {
          status: "FAILED",
          error: error instanceof Error ? error.message : "Unknown error",
        },
      })
      .catch(() => {});
    return NextResponse.json(
      { error: "Failed to process Razorpay webhook" },
      { status: 500 }
    );
  }
}
