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
  const standardMonthly = BILLING_CONFIG.standard.monthlyPrice;
  const paygPreTax = estimate.billableSubtotal;
  const standardCheaper = standardMonthly < paygPreTax;
  const samePrice = standardMonthly === paygPreTax;

  return (
    <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-stone-200 bg-[#FAF8F5]">
      <div className="border-b border-stone-200 bg-white px-4 py-4 sm:px-6">
        <h3 className="text-base font-bold text-stone-950 sm:text-lg">
          Estimate your monthly bill
        </h3>
        <p className="mt-1 text-xs leading-5 text-stone-500 sm:text-sm">
          Move the sliders to see how Pay Per Use compares with the standard
          subscription.
        </p>
      </div>

      <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pricing-tables"
                className="text-sm font-semibold text-stone-800"
              >
                Active tables
              </label>
              <span className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-sm font-bold tabular-nums text-stone-900">
                {tables}
              </span>
            </div>
            <input
              id="pricing-tables"
              type="range"
              min={1}
              max={60}
              step={1}
              value={tables}
              onChange={(event) =>
                setTables(clamp(Number(event.target.value), 1, 60))
              }
              className="mt-3 h-2 w-full cursor-pointer accent-[#E15A2B]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-stone-500">
              <span>1 table</span>
              <span>60 tables</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="pricing-orders"
                className="text-sm font-semibold text-stone-800"
              >
                Completed digital orders / month
              </label>
              <span className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-sm font-bold tabular-nums text-stone-900">
                {orders.toLocaleString("en-IN")}
              </span>
            </div>
            <input
              id="pricing-orders"
              type="range"
              min={0}
              max={3000}
              step={50}
              value={orders}
              onChange={(event) =>
                setOrders(clamp(Number(event.target.value), 0, 3000))
              }
              className="mt-3 h-2 w-full cursor-pointer accent-[#E15A2B]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-stone-500">
              <span>0 orders</span>
              <span>3,000 orders</span>
            </div>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-3 text-xs leading-5 text-stone-600">
            Pay Per Use includes free menus, QR codes, and menu items. Only
            active tables and completed digital orders are billed. Cancelled or
            unpaid orders are not charged.
          </div>
        </div>

        <div className="rounded-xl border border-[#E15A2B]/20 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#C94A1E]">
            Pay Per Use estimate
          </p>
          <div className="mt-2 flex items-end gap-1">
            <span className="text-3xl font-black tracking-tight text-stone-950 tabular-nums">
              {formatCurrency(estimate.total)}
            </span>
            <span className="pb-1 text-xs text-stone-500">/ month</span>
          </div>
          <p className="mt-1 text-[11px] text-stone-500">
            Includes {estimate.taxPercent}% GST. The comparison below uses pre-tax amounts.
          </p>

          <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-stone-500">Tables</dt>
              <dd className="font-semibold text-stone-900">
                {formatCurrency(estimate.tableCharge)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-stone-500">Completed orders</dt>
              <dd className="font-semibold text-stone-900">
                {formatCurrency(estimate.orderCharge)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-stone-500">
                Subtotal
                {estimate.minimumApplied ? " (minimum applied)" : ""}
              </dt>
              <dd className="font-semibold text-stone-900">
                {formatCurrency(estimate.billableSubtotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-stone-500">Tax</dt>
              <dd className="font-semibold text-stone-900">
                {formatCurrency(estimate.taxAmount)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 rounded-lg bg-stone-50 p-3 text-xs leading-5 text-stone-600">
            {samePrice ? (
              <>
                At this usage, the Standard subscription and Pay Per Use both cost{" "}
                <strong className="text-stone-900">
                  {formatCurrency(standardMonthly)}
                </strong>{" "}
                before tax.
              </>
            ) : standardCheaper ? (
              <>
                The Standard subscription at{" "}
                <strong className="text-stone-900">
                  {formatCurrency(standardMonthly)}
                </strong>{" "}
                per month is cheaper than{" "}
                <strong className="text-stone-900">{formatCurrency(paygPreTax)}</strong> of
                Pay Per Use billing before tax.
              </>
            ) : (
              <>
                Pay Per Use costs{" "}
                <strong className="text-stone-900">{formatCurrency(paygPreTax)}</strong> before
                tax, less than the{" "}
                <strong className="text-stone-900">
                  {formatCurrency(standardMonthly)}
                </strong>{" "}
                Standard subscription for this usage.
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
