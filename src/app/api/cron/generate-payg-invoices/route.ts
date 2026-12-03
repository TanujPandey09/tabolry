import { NextResponse } from "next/server";
import {
  generateMonthlyPayPerUseInvoices,
  markOverduePayPerUseInvoices,
} from "@/lib/pay-per-use-billing";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

async function run(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [generated, overdueCount] = await Promise.all([
    generateMonthlyPayPerUseInvoices(),
    markOverduePayPerUseInvoices(),
  ]);

  return NextResponse.json({
    success: true,
    generated,
    overdueCount,
  });
}

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}
