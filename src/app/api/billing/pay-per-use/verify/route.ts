import { NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  ApiError,
  handleApiError,
  requireRestaurantContext,
  requireRestaurantRole,
} from "@/lib/tenant";
import { verifyHmacSha256 } from "@/lib/billing";
import { markPayPerUseInvoicePaid } from "@/lib/pay-per-use-billing";
import { sendPurchaseReceiptEmail } from "@/lib/email";
import { revalidateMenuCache } from "@/lib/menu-cache";

const verifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  invoiceId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER"]);
    const body = verifySchema.parse(await request.json());

    const isValid = verifyHmacSha256(
      `${body.razorpay_order_id}|${body.razorpay_payment_id}`,
      body.razorpay_signature,
      process.env.RAZORPAY_KEY_SECRET
    );

    if (!isValid) {
      throw new ApiError(400, "Invalid Razorpay payment signature.", "INVALID_SIGNATURE");
    }

    const invoice = await prisma.payPerUseInvoice.findFirst({
      where: {
        id: body.invoiceId,
        restaurantId: ctx.restaurant.id,
      },
    });

    if (!invoice) {
      throw new ApiError(404, "Pay-per-use invoice not found.", "INVOICE_NOT_FOUND");
    }

    if (invoice.status === "PAID") {
      return NextResponse.json({
        success: true,
        alreadyProcessed: true,
        invoiceId: invoice.id,
      });
    }

    if (invoice.status === "VOID" || invoice.status === "REFUNDED") {
      throw new ApiError(
        409,
        `Cannot pay an invoice with status ${invoice.status}.`,
        "INVOICE_NOT_PAYABLE"
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      throw new ApiError(
        503,
        "Razorpay credentials are not configured.",
        "GATEWAY_NOT_CONFIGURED"
      );
    }

    const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
    const orderRes = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(body.razorpay_order_id)}`,
      {
        method: "GET",
        headers: { Authorization: authHeader },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );

    const rzpOrder = (await orderRes.json().catch(() => null)) as {
      id?: string;
      amount?: number;
      amount_paid?: number;
      currency?: string;
      status?: string;
      notes?: {
        type?: string;
        restaurantId?: string;
        invoiceId?: string;
      };
    } | null;

    if (!orderRes.ok || !rzpOrder?.id) {
      throw new ApiError(
        502,
        "Unable to verify order details with Razorpay.",
        "RAZORPAY_VERIFY_FAILED"
      );
    }

    if (
      rzpOrder.notes?.type !== "PAY_PER_USE_INVOICE" ||
      rzpOrder.notes?.restaurantId !== ctx.restaurant.id ||
      rzpOrder.notes?.invoiceId !== invoice.id
    ) {
      throw new ApiError(
        403,
        "This payment order does not belong to the selected invoice.",
        "ORDER_TENANT_MISMATCH"
      );
    }

    const expectedPaise = Math.round(Number(invoice.totalAmount) * 100);
    const paidPaise = Number(rzpOrder.amount_paid || 0);
    const orderPaise = Number(rzpOrder.amount || 0);

    if (
      rzpOrder.status !== "paid" ||
      orderPaise < expectedPaise ||
      paidPaise < expectedPaise
    ) {
      throw new ApiError(
        400,
        "Order is not paid or the paid amount is less than the invoice total.",
        "AMOUNT_MISMATCH"
      );
    }

    const updated = await markPayPerUseInvoicePaid({
      invoiceId: invoice.id,
      restaurantId: ctx.restaurant.id,
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      paidAmount: paidPaise / 100,
    });

    revalidateMenuCache(ctx.restaurant.slug);

    if (ctx.user.email) {
      after(async () => {
        await sendPurchaseReceiptEmail({
          to: ctx.user.email,
          ownerName: ctx.user.name || "Partner",
          restaurantName: ctx.restaurant.name,
          planLabel: `Pay Per Use Invoice #${updated.invoiceNumber}`,
          amountInr: Number(updated.totalAmount),
          paymentReference: body.razorpay_payment_id,
          billingSummary: `Invoice ${updated.invoiceNumber}`,
        }).catch(() => {});
      });
    }

    return NextResponse.json({
      success: true,
      alreadyProcessed: false,
      invoice: {
        id: updated.id,
        invoiceNumber: updated.invoiceNumber,
        status: updated.status,
        paidAt: updated.paidAt,
        totalAmount: Number(updated.totalAmount),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
