import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  ApiError,
  handleApiError,
  requireRestaurantContext,
  requireRestaurantRole,
} from "@/lib/tenant";
import { isRazorpayConfigured } from "@/lib/billing";

const createOrderSchema = z.object({
  invoiceId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER"]);
    const { invoiceId } = createOrderSchema.parse(await request.json());

    if (!isRazorpayConfigured()) {
      throw new ApiError(
        503,
        "Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.",
        "GATEWAY_NOT_CONFIGURED"
      );
    }

    const invoice = await prisma.payPerUseInvoice.findFirst({
      where: {
        id: invoiceId,
        restaurantId: ctx.restaurant.id,
        status: { in: ["PENDING", "OVERDUE"] },
      },
    });

    if (!invoice) {
      throw new ApiError(
        404,
        "Pay-per-use invoice not found or already paid.",
        "INVOICE_NOT_PAYABLE"
      );
    }

    const amountInr = Number(invoice.totalAmount);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      throw new ApiError(400, "Invoice amount is invalid.", "INVALID_AMOUNT");
    }

    const keyId = process.env.RAZORPAY_KEY_ID!;
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;
    const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;

    const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        amount: Math.round(amountInr * 100),
        currency: "INR",
        receipt: `payg_${invoice.id.slice(-8)}_${Date.now()}`,
        notes: {
          type: "PAY_PER_USE_INVOICE",
          restaurantId: ctx.restaurant.id,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          userId: ctx.user.id,
        },
      }),
    });

    const orderJson = await razorpayRes.json();
    if (!razorpayRes.ok || !orderJson?.id) {
      throw new ApiError(
        502,
        orderJson?.error?.description || "Failed to initialize Razorpay order.",
        "RAZORPAY_ORDER_FAILED"
      );
    }

    await prisma.payPerUseInvoice.update({
      where: { id: invoice.id },
      data: { razorpayOrderId: orderJson.id },
    });

    return NextResponse.json({
      orderId: orderJson.id,
      amount: orderJson.amount,
      currency: orderJson.currency,
      keyId,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      restaurantName: ctx.restaurant.name,
      userEmail: ctx.user.email,
      userName: ctx.user.name,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
