import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";

type ComponentHealth = "healthy" | "degraded" | "unconfigured" | "unknown";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireSuperAdmin();

    const checkedAt = new Date().toISOString();

    // Live PostgreSQL probe with latency measurement
    let dbStatus: ComponentHealth = "healthy";
    let dbLatencyMs: number | null = null;
    try {
      const start = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - start;
    } catch {
      dbStatus = "degraded";
    }

    const [activeSessions, overdueInvoices, failedPayments, recentOrders24h] =
      dbStatus === "healthy"
        ? await Promise.all([
            prisma.tableSession.count({ where: { status: "ACTIVE" } }),
            prisma.payPerUseInvoice.count({ where: { status: "OVERDUE" } }),
            prisma.subscriptionPayment.count({ where: { status: { in: ["FAILED", "PAST_DUE"] } } }),
            prisma.order.count({
              where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
            }),
          ])
        : [null, null, null, null];

    const emailConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
    const razorpayConfigured = Boolean(
      process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
    );
    const aiImportConfigured = Boolean(
      process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()
    );
    const translationConfigured = Boolean(process.env.SARVAM_API_KEY?.trim());
    const storageConfigured = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME?.trim() || process.env.SUPABASE_URL?.trim()
    );

    const services: Array<{
      id: string;
      name: string;
      status: ComponentHealth;
      detail: string;
    }> = [
      {
        id: "database",
        name: "PostgreSQL Database",
        status: dbStatus,
        detail:
          dbStatus === "healthy"
            ? `Connected (${dbLatencyMs} ms query latency)`
            : "Database probe failed",
      },
      {
        id: "email",
        name: "Transactional Email (Resend)",
        status: emailConfigured ? "healthy" : "unconfigured",
        detail: emailConfigured
          ? `Configured (${process.env.RESEND_FROM_EMAIL?.trim() || "noreply@mail.tablory.online"})`
          : "RESEND_API_KEY is not set",
      },
      {
        id: "payments",
        name: "Razorpay Billing Gateway",
        status: razorpayConfigured ? "healthy" : "unconfigured",
        detail: razorpayConfigured
          ? "API credentials configured (server-side verification enabled)"
          : "RAZORPAY_KEY_ID / SECRET not configured",
      },
      {
        id: "ai_import",
        name: "AI Menu Import",
        status: aiImportConfigured ? "healthy" : "unconfigured",
        detail: aiImportConfigured
          ? "Provider key configured"
          : "AI provider key not configured",
      },
      {
        id: "translation",
        name: "Multilingual Translation (Sarvam)",
        status: translationConfigured ? "healthy" : "unconfigured",
        detail: translationConfigured
          ? "SARVAM_API_KEY configured"
          : "SARVAM_API_KEY not configured",
      },
      {
        id: "storage",
        name: "Media Object Storage",
        status: storageConfigured ? "healthy" : "unknown",
        detail: storageConfigured
          ? "External object storage configured"
          : "Using local/fallback media storage",
      },
    ];

    const overallStatus: ComponentHealth =
      dbStatus === "degraded"
        ? "degraded"
        : !emailConfigured || !razorpayConfigured
          ? "degraded"
          : "healthy";

    return NextResponse.json(
      {
        overallStatus,
        checkedAt,
        services,
        operationalTelemetry: {
          activeDiningSessions: activeSessions,
          overdueInvoices,
          failedPayments,
          ordersLast24h: recentOrders24h,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
