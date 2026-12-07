import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError } from "@/lib/tenant";

function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Neutralize CSV formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "payments";

    const lines: string[] = [];
    let filename = "tablory-export.csv";

    if (type === "invoices") {
      filename = `tablory-pay-per-use-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
      lines.push(
        ["Invoice #", "Restaurant", "Period Start", "Period End", "Active Tables", "Completed Orders", "Total (INR)", "Status", "Paid At"]
          .map(csvCell)
          .join(",")
      );
      const rows = await prisma.payPerUseInvoice.findMany({
        orderBy: { periodStart: "desc" },
        take: 1000,
        include: { restaurant: { select: { name: true } } },
      });
      for (const r of rows) {
        lines.push(
          [
            r.invoiceNumber,
            r.restaurant.name,
            r.periodStart.toISOString().slice(0, 10),
            r.periodEnd.toISOString().slice(0, 10),
            r.activeTableCount,
            r.completedOrderCount,
            Number(r.totalAmount).toFixed(2),
            r.status,
            r.paidAt ? r.paidAt.toISOString() : "",
          ]
            .map(csvCell)
            .join(",")
        );
      }
    } else if (type === "subscriptions") {
      filename = `tablory-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`;
      lines.push(
        ["Restaurant", "Billing Model", "Plan", "Cycle", "Status", "Trial Ends", "Period End"]
          .map(csvCell)
          .join(",")
      );
      const rows = await prisma.subscription.findMany({
        orderBy: { updatedAt: "desc" },
        take: 1000,
        include: {
          restaurant: { select: { name: true, billingModel: true } },
          plan: { select: { name: true } },
        },
      });
      for (const r of rows) {
        lines.push(
          [
            r.restaurant.name,
            r.restaurant.billingModel,
            r.plan.name,
            r.billingCycle,
            r.status,
            r.trialEndsAt ? r.trialEndsAt.toISOString().slice(0, 10) : "",
            r.currentPeriodEnd ? r.currentPeriodEnd.toISOString().slice(0, 10) : "",
          ]
            .map(csvCell)
            .join(",")
        );
      }
    } else {
      filename = `tablory-saas-payments-${new Date().toISOString().slice(0, 10)}.csv`;
      lines.push(
        ["Payment Reference", "Restaurant", "Plan", "Cycle", "Amount (INR)", "Provider", "Status", "Created At"]
          .map(csvCell)
          .join(",")
      );
      const rows = await prisma.subscriptionPayment.findMany({
        orderBy: { createdAt: "desc" },
        take: 1000,
        include: {
          restaurant: { select: { name: true } },
          plan: { select: { name: true } },
        },
      });
      for (const r of rows) {
        lines.push(
          [
            r.externalPaymentId,
            r.restaurant.name,
            r.plan.name,
            r.billingCycle,
            Number(r.amount).toFixed(2),
            r.provider,
            r.status,
            r.createdAt.toISOString(),
          ]
            .map(csvCell)
            .join(",")
        );
      }
    }

    console.info(
      JSON.stringify({
        audit: "ADMIN_BILLING_CSV_EXPORT",
        actorId: adminUser.id,
        actorEmail: adminUser.email,
        exportType: type,
        rowCount: Math.max(0, lines.length - 1),
        timestamp: new Date().toISOString(),
      })
    );

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
