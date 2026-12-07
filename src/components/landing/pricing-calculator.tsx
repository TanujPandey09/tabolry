"use client";

import * as React from "react";
import { formatCurrency } from "@/lib/utils";
import { BILLING_CONFIG, calculatePayPerUseEstimate } from "@/lib/billing-config";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.floor(Number(value) || 0)));
}

export function PricingCalculator() {
  const [tables, setTables] = React.useState(10);
  const [orders, setOrders] = React.useState(500);

  const estimate = calculatePayPerUseEstimate(tables, orders);
  const standardPreTax = BILLING_CONFIG.standard.monthlyPrice;
  const standardTotalWithTax = Math.round(
    (standardPreTax * (1 + BILLING_CONFIG.payPerUse.taxPercent / 100) + Number.EPSILON) * 100
  ) / 100;
  const paygPreTax = estimate.billableSubtotal;
  const diffPreTax = Math.abs(standardPreTax - paygPreTax);
  const standardCheaper = standardPreTax < paygPreTax;
  const samePrice = standardPreTax === paygPreTax;
  const exceedsStandardIncluded =
    tables > BILLING_CONFIG.standard.includedTables ||
    orders > BILLING_CONFIG.standard.includedCompletedOrders;

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
      {/* Compact Sliders */}
      <div className="space-y-5 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="pricing-tables" className="text-sm font-semibold text-[#18181B]">
              Active tables
            </label>
            <input
              type="number"
              inputMode="numeric"
              aria-label="Active tables count"
              min={1}
              max={60}
              value={tables}
              onChange={(event) => setTables(clamp(Number(event.target.value), 1, 60))}
              className="h-9 w-20 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-right text-sm font-bold tabular-nums text-[#18181B] focus:border-[#E15A2B] focus:outline-none"
            />
          </div>
          <input
            id="pricing-tables"
            type="range"
            min={1}
            max={60}
            step={1}
            value={tables}
            onChange={(event) => setTables(clamp(Number(event.target.value), 1, 60))}
            className="mt-2 h-3 w-full cursor-pointer py-2 accent-[#E15A2B]"
          />
          <div className="mt-1 flex justify-between text-xs text-stone-500">
            <span>1 table</span>
            <span>60 tables</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="pricing-orders" className="text-sm font-semibold text-[#18181B]">
              Completed digital orders / month
            </label>
            <input
              type="number"
              inputMode="numeric"
              aria-label="Completed digital orders per month"
              min={0}
              max={3000}
              step={50}
              value={orders}
              onChange={(event) => setOrders(clamp(Number(event.target.value), 0, 3000))}
              className="h-9 w-24 rounded-[var(--radius-control)] border border-[var(--input-border)] bg-white px-2.5 text-right text-sm font-bold tabular-nums text-[#18181B] focus:border-[#E15A2B] focus:outline-none"
            />
          </div>
          <input
            id="pricing-orders"
            type="range"
            min={0}
            max={3000}
            step={50}
            value={orders}
            onChange={(event) => setOrders(clamp(Number(event.target.value), 0, 3000))}
            className="mt-2 h-3 w-full cursor-pointer py-2 accent-[#E15A2B]"
          />
          <div className="mt-1 flex justify-between text-xs text-stone-500">
            <span>0 orders</span>
            <span>3,000 orders</span>
          </div>
        </div>
      </div>

      {/* Side-by-Side Both Plan Estimates & Cost Difference */}
      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
        <div
          className={`rounded-[var(--radius-card)] border p-4 sm:p-5 ${
            standardCheaper && !exceedsStandardIncluded
              ? "border-[#18181B]/30 bg-white shadow-[0_1px_2px_rgba(24,24,27,0.04)]"
              : "border-[#E7E2DD] bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Standard</p>
            {standardCheaper && !exceedsStandardIncluded && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                Save {formatCurrency(diffPreTax)}/mo
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-[#18181B] tabular-nums">
              {formatCurrency(standardPreTax)}
            </span>
            <span className="text-xs text-stone-500">
              {estimate.taxPercent > 0 ? `/ mo + ${estimate.taxPercent}% GST` : "/ month"}
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            {estimate.taxPercent > 0 ? `${formatCurrency(standardTotalWithTax)} incl. GST · ` : ""}
            Includes {BILLING_CONFIG.standard.includedTables} tables &amp;{" "}
            {BILLING_CONFIG.standard.includedCompletedOrders} orders
          </p>
          {exceedsStandardIncluded && (
            <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900">
              Above Standard included usage ({BILLING_CONFIG.standard.includedTables} tables /{" "}
              {BILLING_CONFIG.standard.includedCompletedOrders} orders). Pay Per Use scales
              automatically.
            </p>
          )}
        </div>

        <div
          className={`rounded-[var(--radius-card)] border p-4 sm:p-5 ${
            !standardCheaper || exceedsStandardIncluded
              ? "border-[#E15A2B]/45 bg-white shadow-[0_1px_2px_rgba(225,90,43,0.06)]"
              : "border-[#E7E2DD] bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C94A1E]">Pay Per Use</p>
            {!standardCheaper && !samePrice && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                Save {formatCurrency(diffPreTax)}/mo
              </span>
            )}
            {samePrice && (
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-700">
                Same cost
              </span>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-[#18181B] tabular-nums">
              {formatCurrency(paygPreTax)}
            </span>
            <span className="text-xs text-stone-500">
              {estimate.taxPercent > 0 ? `/ mo + ${estimate.taxPercent}% GST` : "/ month"}
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            {estimate.taxPercent > 0 ? `${formatCurrency(estimate.total)} incl. GST · ` : ""}
            {formatCurrency(estimate.tableCharge)} tables + {formatCurrency(estimate.orderCharge)} orders
            {estimate.minimumApplied ? ` (₹${BILLING_CONFIG.payPerUse.minimumMonthly} min)` : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
