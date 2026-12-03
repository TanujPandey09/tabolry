"use client";

import * as React from "react";
import { Check, Globe, Receipt, ShoppingBag, Table2, Utensils } from "@/components/ui/icons";

export function CapabilitiesShowcase() {
  const [menuMode, setMenuMode] = React.useState<"ORDERING" | "VIEW_ONLY">("ORDERING");

  return (
    <div className="space-y-6">
      {/* Row 1: Asymmetric 7 / 5 split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 1. Digital menu & guest ordering (7 cols) */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-md">
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#18181B] sm:text-2xl">
                Digital menus built for real Indian dishes
              </h3>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                Run in view-only mode or accept orders with Half/Full portions, add-ons, regional
                languages, and Breakfast/Lunch/Dinner schedules.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-stone-200 bg-[#FAF8F5] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMenuMode("ORDERING")}
                className={`rounded-md px-2.5 py-1.5 transition cursor-pointer ${
                  menuMode === "ORDERING"
                    ? "bg-[#18181B] text-white"
                    : "text-stone-600 hover:text-[#18181B]"
                }`}
              >
                Ordering
              </button>
              <button
                type="button"
                onClick={() => setMenuMode("VIEW_ONLY")}
                className={`rounded-md px-2.5 py-1.5 transition cursor-pointer ${
                  menuMode === "VIEW_ONLY"
                    ? "bg-[#18181B] text-white"
                    : "text-stone-600 hover:text-[#18181B]"
                }`}
              >
                View-only
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#18181B]">
                <Globe className="h-3.5 w-3.5 text-[#E15A2B]" />
                English · हिन्दी · ગુજરાતી · اردو
              </span>
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                Dinner · 6:30 PM – 11:30 PM
              </span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#18181B] truncate">
                    Paneer Tikka Masala
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500 tabular-nums">
                    Half ₹190 · Full ₹340
                  </p>
                </div>
                {menuMode === "ORDERING" ? (
                  <span className="shrink-0 rounded-lg border border-[#E15A2B] px-2.5 py-1 text-[11px] font-bold text-[#C94A1E]">
                    + ADD
                  </span>
                ) : (
                  <span className="shrink-0 text-[11px] font-semibold text-stone-400">
                    Browse
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#18181B] truncate">
                    Butter Garlic Naan
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500 tabular-nums">
                    ₹60 · Jain available
                  </p>
                </div>
                {menuMode === "ORDERING" ? (
                  <span className="shrink-0 rounded-lg border border-[#E15A2B] px-2.5 py-1 text-[11px] font-bold text-[#C94A1E]">
                    + ADD
                  </span>
                ) : (
                  <span className="shrink-0 text-[11px] font-semibold text-stone-400">
                    Browse
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Live kitchen & order management (5 cols) */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:col-span-5">
          <div>
            <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#18181B] sm:text-2xl">
              Calm live kitchen screen
            </h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Every round arrives with audio alerts and updates the guest&apos;s phone the moment
              your chef confirms or serves it.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#18181B]">
                <Utensils className="h-3.5 w-3.5 text-[#E15A2B]" />
                Table 4 · 2 Orders
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                1 Cooking
              </span>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#18181B]">Order 2 · #104</span>
                <span className="font-semibold text-[#C94A1E]">Preparing</span>
              </div>
              <p className="text-stone-600">3× Butter Garlic Naan · 1× Dal Makhani (Half)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Asymmetric 5 / 7 split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 3. Table sessions & running bills (5 cols) */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:col-span-5">
          <div>
            <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#18181B] sm:text-2xl">
              Running table bills
            </h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Diners add extra rounds to the same table without re-entering details. Settle and
              close in one tap when they finish.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold text-[#18181B]">
              <span className="inline-flex items-center gap-1.5">
                <Table2 className="h-3.5 w-3.5 text-[#E15A2B]" />
                Table 4 Running Bill
              </span>
              <span className="tabular-nums text-sm">₹640</span>
            </div>
            <div className="flex items-center justify-between text-stone-600">
              <span>Round 1 (#103) + Round 2 (#104)</span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Settled
              </span>
            </div>
          </div>
        </div>

        {/* 4. Direct payments & restaurant operations (7 cols) */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <div>
            <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#18181B] sm:text-2xl">
              Direct payments, thermal bills &amp; separate delivery QRs
            </h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Collect directly to your merchant UPI ID or counter, print 58mm/80mm KOTs and bills,
              share clean WhatsApp receipts, and keep hostel/PG/home delivery completely separate
              from dine-in tables.
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
              <ShoppingBag className="h-4 w-4 text-[#E15A2B]" />
              <p className="mt-2 text-xs font-bold text-[#18181B]">Direct UPI &amp; Counter</p>
              <p className="mt-0.5 text-[11px] text-stone-600">0% commission on every order</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
              <Receipt className="h-4 w-4 text-[#E15A2B]" />
              <p className="mt-2 text-xs font-bold text-[#18181B]">58mm &amp; 80mm Print</p>
              <p className="mt-0.5 text-[11px] text-stone-600">KOTs, bills &amp; WhatsApp receipts</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
              <Table2 className="h-4 w-4 text-[#E15A2B]" />
              <p className="mt-2 text-xs font-bold text-[#18181B]">Separate Online QR</p>
              <p className="mt-0.5 text-[11px] text-stone-600">Hostel, PG, home &amp; takeaway</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
