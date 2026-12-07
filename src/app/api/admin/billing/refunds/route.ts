import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { createAdminNotification, recordAdminAudit } from "@/lib/admin-audit";
import { sendTemplatedEmail } from "@/lib/email";

const createRefundSchema = z.object({
  sourceType: z.enum(["SUBSCRIPTION_PAYMENT", "PAY_PER_USE_INVOICE"]),
  sourceId: z.string().trim().min(5),
  amountInr: z.number().positive().optional(),
  reason: z.string().trim().min(5, "Audit reason (min 5 chars) is required").max(400),
});

export async function GET(request: Request) {
  try {
    await requireSuperAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25") || 25));

    const where: Prisma.PaymentRefundWhereInput = {};
    if (status && status !== "ALL") {
      where.status = status as Prisma.EnumRefundStatusFilter["equals"];
    }
    if (search) {
      where.OR = [
        { externalPaymentId: { contains: search, mode: "insensitive" } },
        { externalRefundId: { contains: search, mode: "insensitive" } },
        { reason: { contains: search, mode: "insensitive" } },
        { restaurant: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [refunds, totalCount] = await Promise.all([
      prisma.paymentRefund.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          restaurant: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.paymentRefund.count({ where }),
    ]);

    return NextResponse.json({
      refunds,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      throw new ApiError(
        503,
        "Razorpay API credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured.",
        "RAZORPAY_UNCONFIGURED"
      );
    }

    const data = createRefundSchema.parse(await request.json());

    let restaurantId = "";
    let externalPaymentId = "";
    let maxAmountInr = 0;

    if (data.sourceType === "SUBSCRIPTION_PAYMENT") {
      const payment = await prisma.subscriptionPayment.findUnique({
        where: { id: data.sourceId },
      });
      if (!payment || payment.status !== "PAID" || !payment.externalPaymentId) {
        throw new ApiError(404, "Eligible paid subscription payment not found.", "NOT_FOUND");
      }
      restaurantId = payment.restaurantId;
      externalPaymentId = payment.externalPaymentId;
      maxAmountInr = Number(payment.amount);
    } else {
      const invoice = await prisma.payPerUseInvoice.findUnique({
        where: { id: data.sourceId },
      });
      if (!invoice || invoice.status !== "PAID" || !invoice.razorpayPaymentId) {
        throw new ApiError(404, "Eligible paid Pay-Per-Use invoice not found.", "NOT_FOUND");
      }
      restaurantId = invoice.restaurantId;
      externalPaymentId = invoice.razorpayPaymentId;
      maxAmountInr = Number(invoice.totalAmount);
    }

    const refundAmount = data.amountInr ?? maxAmountInr;
    if (refundAmount > maxAmountInr) {
      throw new ApiError(
        400,
        `Refund amount (₹${refundAmount}) exceeds paid amount (₹${maxAmountInr}).`,
        "INVALID_REFUND_AMOUNT"
      );
    }

    // Call Razorpay Refunds API
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzRes = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(externalPaymentId)}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Math.round(refundAmount * 100),
          speed: "normal",
          notes: {
            restaurantId,
            sourceType: data.sourceType,
            sourceId: data.sourceId,
            reason: data.reason.slice(0, 200),
            initiatedBy: adminUser.email,
          },
        }),
      }
    );

    const rzJson = (await rzRes.json().catch(() => ({}))) as {
      id?: string;
      status?: string;
      error?: { description?: string };
    };

    if (!rzRes.ok || !rzJson.id) {
      const errMsg = rzJson.error?.description || `Razorpay refund API error (${rzRes.status})`;
      const failedRecord = await prisma.paymentRefund.create({
        data: {
          restaurantId,
          externalPaymentId,
          sourceType: data.sourceType,
          sourceId: data.sourceId,
          amount: refundAmount,
          status: "FAILED",
          reason: data.reason,
          errorMessage: errMsg.slice(0, 300),
          initiatedBy: adminUser.email,
        },
      });
      await recordAdminAudit({
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        action: "PAYMENT_REFUND_FAILED",
        entityType: "PaymentRefund",
        entityId: failedRecord.id,
        restaurantId,
        reason: data.reason,
        outcome: "FAILURE",
        afterJson: { error: errMsg },
      });
      throw new ApiError(502, errMsg, "RAZORPAY_REFUND_FAILED");
    }

    const mappedStatus =
      rzJson.status === "processed"
        ? "COMPLETED"
        : rzJson.status === "failed"
          ? "FAILED"
          : "PROCESSING";

    const refund = await prisma.paymentRefund.create({
      data: {
        restaurantId,
        externalPaymentId,
        externalRefundId: rzJson.id,
        sourceType: data.sourceType,
        sourceId: data.sourceId,
        amount: refundAmount,
        status: mappedStatus,
        reason: data.reason,
        initiatedBy: adminUser.email,
        ...(mappedStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "PAYMENT_REFUND_INITIATED",
      entityType: "PaymentRefund",
      entityId: refund.id,
      restaurantId,
      reason: data.reason,
      afterJson: {
        externalRefundId: rzJson.id,
        amount: refundAmount,
        status: mappedStatus,
      },
    });

    await createAdminNotification({
      type: "PAYMENT_REFUND_INITIATED",
      severity: "INFO",
      title: `Refund initiated (₹${refundAmount})`,
      message: `Razorpay refund ${rzJson.id} initiated by ${adminUser.email}.`,
      href: "/admin/billing",
      dedupeKey: `refund-init:${refund.id}`,
    });

    // Notify restaurant owner non-blockingly
    const ownerMembership = await prisma.restaurantMembership.findFirst({
      where: { restaurantId, role: "OWNER" },
      include: { user: { select: { name: true, email: true } } },
    });
    if (ownerMembership?.user?.email) {
      const formattedAmount = `₹${refundAmount.toLocaleString("en-IN", {
        minimumFractionDigits: refundAmount % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      })}`;
      void sendTemplatedEmail({
        templateKey: mappedStatus === "COMPLETED" ? "REFUND_COMPLETED" : "REFUND_INITIATED",
        to: ownerMembership.user.email,
        restaurantId,
        allowRetry: true,
        idempotencyKey: `refund:${rzJson.id}:${mappedStatus}`,
        variables: {
          ownerName: ownerMembership.user.name || "Partner",
          amountFormatted: formattedAmount,
          paymentReference: rzJson.id,
        },
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, refund }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
