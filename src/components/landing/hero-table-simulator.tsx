"use client";

import * as React from "react";
import { ShoppingBag, Plus, Minus, CheckCircle2 } from "@/components/ui/icons";
import { formatCurrency } from "@/lib/utils";

const DEMO_ITEMS = [
  {
    id: "item-1",
    name: "Paneer Tikka Angara",
    desc: "Smoky tandoori cottage cheese cubes marinated in Kashmiri chili & mustard oil",
    price: 260,
    isVeg: true,
  },
  {
    id: "item-2",
    name: "Dal Makhani Handi",
    desc: "Slow-simmered black lentils cooked overnight with cultured white butter",
    price: 220,
    isVeg: true,
  },
  {
    id: "item-3",
    name: "Murgh Dum Biryani",
    desc: "Aromatic aged basmati rice layered with tender saffron chicken & brown onions",
    price: 340,
    isVeg: false,
  },
];

export function HeroTableSimulator() {
  const [selectedTable, setSelectedTable] = React.useState("Table 4");
  const [cart, setCart] = React.useState<Record<string, number>>({ "item-1": 2, "item-2": 1 });
  const [orderPlaced, setOrderPlaced] = React.useState(false);
  const [orderStatus, setOrderStatus] = React.useState<"RECEIVED" | "PREPARING" | "SERVED">("RECEIVED");
  const timersRef = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const clearTimers = React.useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  }, []);

  React.useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = DEMO_ITEMS.find((i) => i.id === id);
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  function updateDemoCart(id: string, delta: number) {
    setCart((prev) => {
      const current = prev[id] || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  }

  function handleDemoOrder() {
    clearTimers();
    setOrderPlaced(true);
    setOrderStatus("RECEIVED");
    timersRef.current.push(
      setTimeout(() => setOrderStatus("PREPARING"), 1800),
      setTimeout(() => setOrderStatus("SERVED"), 4000)
    );
  }

  function handleReset() {
    clearTimers();
    setOrderPlaced(false);
    setOrderStatus("RECEIVED");
  }

  return (
    <div className="relative mx-auto w-full max-w-sm sm:max-w-md rounded-2xl border border-stone-200/95 bg-white p-3.5 sm:p-4 shadow-sm">
      {/* Table Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Interactive Preview
          </span>
        </div>

        <div className="flex gap-1 bg-stone-100 p-0.5 rounded-lg text-[11px] sm:text-xs font-bold">
          {["Table 1", "Table 4", "Table 9"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                clearTimers();
                setSelectedTable(t);
                setOrderPlaced(false);
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-md transition cursor-pointer ${
                selectedTable === t
                  ? "bg-white text-stone-900 shadow-2xs"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Restaurant Brand Header */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-extrabold text-stone-900 text-sm sm:text-base truncate">
            The Royal Tandoor
          </p>
          <p className="text-xs text-stone-500 truncate">
            Civil Lines, Meerut · Mughlai &amp; North Indian
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#E15A2B] px-2.5 py-1 text-[11px] font-extrabold text-white">
          {selectedTable}
        </span>
      </div>

      {/* Sample Items with Micro-Steppers */}
      <div className="mt-3.5 divide-y divide-stone-100 rounded-xl border border-stone-200/80 bg-[#FAF8F5]/60">
        {DEMO_ITEMS.map((item) => {
          const qty = cart[item.id] || 0;
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2.5 p-3 hover:bg-[#FAF8F5] transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
                      item.isVeg ? "border-emerald-700" : "border-red-700"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        item.isVeg ? "bg-emerald-700" : "bg-red-700"
                      }`}
                    />
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                    {item.name}
                  </p>
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500 line-clamp-1">{item.desc}</p>
                <span className="mt-1 block text-xs sm:text-sm font-extrabold text-stone-950 tabular-nums">
                  {formatCurrency(item.price, "INR")}
                </span>
              </div>

              {/* Stepper */}
              <div className="shrink-0">
                {qty === 0 ? (
                  <button
                    type="button"
                    onClick={() => updateDemoCart(item.id, 1)}
                    className="rounded-lg bg-[#E15A2B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#C94A1E] cursor-pointer"
                  >
                    Add
                  </button>
                ) : (
                  <div className="flex items-center rounded-lg border border-stone-300 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => updateDemoCart(item.id, -1)}
                      className="flex h-7 w-7 items-center justify-center rounded text-stone-600 hover:bg-stone-100 cursor-pointer"
                      aria-label={`Decrease quantity for ${item.name}`}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-stone-900 tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateDemoCart(item.id, 1)}
                      className="flex h-7 w-7 items-center justify-center rounded text-stone-600 hover:bg-stone-100 cursor-pointer"
                      aria-label={`Increase quantity for ${item.name}`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Checkout Box */}
      <div className="mt-4 border-t border-stone-100 pt-3">
        {!orderPlaced ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">
                Total Bill
              </span>
              <p className="text-base font-extrabold text-stone-950 tabular-nums">
                {formatCurrency(cartTotal, "INR")}{" "}
                <span className="text-xs font-normal text-stone-500">
                  ({cartCount} {cartCount === 1 ? "dish" : "dishes"})
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleDemoOrder}
              disabled={cartCount === 0}
              className="rounded-xl bg-stone-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
              Place {selectedTable} Order
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              Order ORD-104 Placed at {selectedTable}
            </div>
            <p className="text-[11px] text-emerald-800 font-medium">
              Kitchen Status:{" "}
              <strong>
                {orderStatus === "RECEIVED" && "Received by Kitchen"}
                {orderStatus === "PREPARING" && "Chef is preparing your dishes"}
                {orderStatus === "SERVED" && "Dishes served to table"}
              </strong>
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] text-emerald-950 underline font-bold mt-1 cursor-pointer"
            >
              Reset Demo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
