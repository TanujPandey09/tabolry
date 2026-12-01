"use client";

import * as React from "react";
import Image from "next/image";
import {
  Bell,
  CheckCircle2,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Utensils,
} from "@/components/ui/icons";
import { MARKETING_EVENTS, trackMarketingEvent } from "@/lib/analytics/marketing-events";
import { cn, formatCurrency } from "@/lib/utils";

const TABLES = ["Table 1", "Table 4", "Table 9"] as const;

const DEMO_ITEMS = [
  {
    id: "item-1",
    name: "Paneer Tikka Angara",
    desc: "Tandoori cottage cheese with Kashmiri chilli",
    price: 260,
    isVeg: true,
  },
  {
    id: "item-2",
    name: "Dal Makhani Handi",
    desc: "Black lentils simmered with butter",
    price: 220,
    isVeg: true,
  },
  {
    id: "item-3",
    name: "Murgh Dum Biryani",
    desc: "Basmati rice layered with saffron chicken",
    price: 340,
    isVeg: false,
  },
] as const;

type OrderStatus = "RECEIVED" | "PREPARING" | "SERVED";

type DemoOrder = {
  id: string;
  table: string;
  round: number;
  items: Array<{ id: string; name: string; quantity: number; price: number }>;
  total: number;
  status: OrderStatus;
};

const STATUS_TEXT: Record<OrderStatus, string> = {
  RECEIVED: "Received by kitchen",
  PREPARING: "Chef is preparing",
  SERVED: "Marked served",
};

function initialCarts(): Record<string, Record<string, number>> {
  return {
    "Table 1": {},
    "Table 4": { "item-1": 2, "item-2": 1 },
    "Table 9": {},
  };
}

export function HeroTableSimulator({ qrDataUrl }: { qrDataUrl?: string }) {
  const [selectedTable, setSelectedTable] = React.useState<string>("Table 4");
  const [cartsByTable, setCartsByTable] = React.useState<Record<string, Record<string, number>>>(initialCarts);
  const [orders, setOrders] = React.useState<DemoOrder[]>([]);
  const [feedback, setFeedback] = React.useState("Demo data only — no real order is created.");
  const timersRef = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const menuRef = React.useRef<HTMLDivElement | null>(null);

  const clearTimers = React.useCallback(() => {
    for (const timer of timersRef.current) clearTimeout(timer);
    timersRef.current = [];
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  const selectedCart = cartsByTable[selectedTable] ?? {};
  const cartEntries = DEMO_ITEMS.filter((item) => (selectedCart[item.id] ?? 0) > 0).map((item) => ({
    ...item,
    quantity: selectedCart[item.id] ?? 0,
  }));
  const cartCount = cartEntries.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartEntries.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tableOrders = orders.filter((order) => order.table === selectedTable);
  const latestOrder = tableOrders[tableOrders.length - 1] ?? null;

  function updateCart(itemId: string, delta: number, itemName: string) {
    setCartsByTable((previous) => {
      const currentCart = previous[selectedTable] ?? {};
      const nextQuantity = (currentCart[itemId] ?? 0) + delta;
      const nextCart = { ...currentCart };
      if (nextQuantity <= 0) {
        delete nextCart[itemId];
      } else {
        nextCart[itemId] = nextQuantity;
      }
      return { ...previous, [selectedTable]: nextCart };
    });
    setFeedback(
      delta > 0
        ? `${itemName} added to ${selectedTable} in this demo.`
        : `${itemName} quantity updated for ${selectedTable}.`
    );
  }

  function placeDemoOrder() {
    if (cartCount === 0) return;

    const round = tableOrders.length + 1;
    const id = `DEMO-${String(orders.length + 1).padStart(3, "0")}`;
    const order: DemoOrder = {
      id,
      table: selectedTable,
      round,
      items: cartEntries.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
      })),
      total: cartTotal,
      status: "RECEIVED",
    };

    setOrders((previous) => [...previous, order]);
    setCartsByTable((previous) => ({ ...previous, [selectedTable]: {} }));
    setFeedback(`${id} (round ${round}) recorded for ${selectedTable} in this demo. Kitchen preview updated.`);

    trackMarketingEvent(
      MARKETING_EVENTS.DEMO_ORDER_PLACED,
      {
        event_category: "engagement",
        interaction: "table_simulator",
        placement: "hero_simulator",
        item_count: cartCount,
        value: cartTotal,
        currency: "INR",
      },
      { dedupeKey: id },
    );

    timersRef.current.push(
      setTimeout(() => {
        setOrders((previous) =>
          previous.map((entry) =>
            entry.id === id ? { ...entry, status: "PREPARING" as const } : entry
          )
        );
      }, 1800),
      setTimeout(() => {
        setOrders((previous) =>
          previous.map((entry) => (entry.id === id ? { ...entry, status: "SERVED" as const } : entry))
        );
      }, 4000)
    );
  }

  function resetDemo() {
    clearTimers();
    setOrders([]);
    setCartsByTable(initialCarts());
    setFeedback("Demo reset. No real orders were created.");
  }

  return (
    <div className="mx-auto w-full max-w-5xl rounded-lg border border-stone-200 bg-white p-3 shadow-[0_12px_36px_-28px_rgba(24,24,27,0.55)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-200 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {qrDataUrl ? (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-white p-0.5">
              <Image
                src={qrDataUrl}
                alt="Demo table QR code"
                width={36}
                height={36}
                unoptimized
                className="h-full w-full"
              />
            </span>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E15A2B]/10 text-[#E15A2B]">
              <QrCode className="h-5 w-5" />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-stone-900">
              Table ordering simulator
            </p>
            <p className="truncate text-xs text-stone-500">Demo data · no real orders</p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Choose a demo table"
          className="mobile-scroll grid w-full grid-cols-3 gap-1 rounded-lg bg-stone-100 p-1 sm:flex sm:w-auto"
        >
          {TABLES.map((table) => (
            <button
              key={table}
              type="button"
              aria-pressed={selectedTable === table}
              onClick={() => setSelectedTable(table)}
              className={cn(
                "min-h-9 shrink-0 rounded-md px-2.5 text-xs font-bold transition-colors sm:px-3 sm:text-sm",
                selectedTable === table
                  ? "bg-white text-stone-950 shadow-2xs"
                  : "text-stone-500 hover:text-stone-900"
              )}
            >
              {table}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)]">
        <div ref={menuRef} className="min-w-0 rounded-lg border border-stone-200 bg-[#FAF8F5]">
          <div className="flex items-start justify-between gap-2 border-b border-stone-200 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-stone-900">The Royal Tandoor</p>
              <p className="truncate text-xs text-stone-500">Civil Lines, Meerut · sample menu</p>
            </div>
            <span className="shrink-0 rounded-md border border-[#E15A2B]/25 bg-white px-2 py-1 text-xs font-bold text-[#E15A2B]">
              {selectedTable}
            </span>
          </div>

          <ul className="divide-y divide-stone-200">
            {DEMO_ITEMS.map((item) => {
              const quantity = selectedCart[item.id] ?? 0;
              return (
                <li key={item.id} className="flex items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border",
                          item.isVeg ? "border-emerald-700" : "border-red-700"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            item.isVeg ? "bg-emerald-700" : "bg-red-700"
                          )}
                        />
                      </span>
                      <p className="truncate text-sm font-bold text-stone-900">{item.name}</p>
                    </div>
                    <p className="mt-0.5 truncate text-sm leading-5 text-stone-500">{item.desc}</p>
                    <p className="mt-1 text-sm font-bold text-stone-950 tabular-nums">
                      {formatCurrency(item.price, "INR")}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {quantity === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCart(item.id, 1, item.name)}
                        aria-label={`Add ${item.name} to ${selectedTable} demo order`}
                        className="min-h-11 rounded-lg bg-[#E15A2B] px-3 text-sm font-bold text-white transition-colors hover:bg-[#C94A1E] sm:min-h-9"
                      >
                        Add
                      </button>
                    ) : (
                      <div className="flex items-center rounded-lg border border-stone-300 bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => updateCart(item.id, -1, item.name)}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="flex h-11 w-11 items-center justify-center rounded-md text-stone-600 hover:bg-stone-100 sm:h-8 sm:w-8"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span
                          aria-label={`${quantity} selected`}
                          className="w-6 text-center text-xs font-bold text-stone-900 tabular-nums"
                        >
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCart(item.id, 1, item.name)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="flex h-11 w-11 items-center justify-center rounded-md text-stone-600 hover:bg-stone-100 sm:h-8 sm:w-8"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-2.5 border-t border-stone-200 bg-white px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
            <div className="flex items-baseline justify-between sm:block">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-stone-500">
                Demo subtotal
              </p>
              <p aria-live="polite" className="text-base font-extrabold text-stone-950 tabular-nums sm:text-lg">
                {formatCurrency(cartTotal, "INR")}
                <span className="ml-1.5 text-xs font-medium text-stone-500">
                  {cartCount} {cartCount === 1 ? "item" : "items"}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={placeDemoOrder}
              disabled={cartCount === 0}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 text-sm font-bold text-white transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              Place {selectedTable} order
            </button>
          </div>
        </div>

        <div className="min-w-0 rounded-lg border border-stone-200 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#E15A2B]" />
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-stone-900">
                Kitchen notification preview
              </p>
            </div>
            {latestOrder && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
                Live
              </span>
            )}
          </div>

          {latestOrder ? (
            <div className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-stone-950">{latestOrder.id}</p>
                  <p className="text-xs text-stone-500">
                    {latestOrder.table} · round {latestOrder.round}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-md px-2 py-1 text-xs font-bold uppercase tracking-wider",
                    latestOrder.status === "RECEIVED" && "bg-orange-50 text-[#C94A1E]",
                    latestOrder.status === "PREPARING" && "bg-amber-50 text-amber-800",
                    latestOrder.status === "SERVED" && "bg-emerald-50 text-emerald-700"
                  )}
                >
                  {STATUS_TEXT[latestOrder.status]}
                </span>
              </div>

              <ul className="mt-4 space-y-2 border-t border-stone-100 pt-3">
                {latestOrder.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 text-sm">
                    <span className="text-stone-600">
                      <span className="font-bold text-stone-900 tabular-nums">{item.quantity}×</span>{" "}
                      {item.name}
                    </span>
                    <span className="font-semibold text-stone-900 tabular-nums">
                      {formatCurrency(item.price * item.quantity, "INR")}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3 text-sm font-bold">
                <span className="text-stone-500">Total</span>
                <span className="text-stone-950 tabular-nums">{formatCurrency(latestOrder.total, "INR")}</span>
              </div>

              <div aria-live="polite" className="mt-4 flex items-start gap-2 rounded-lg bg-stone-50 p-3">
                {latestOrder.status === "SERVED" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-[#E15A2B]" />
                )}
                <p className="text-sm leading-6 text-stone-600">
                  {latestOrder.status === "SERVED"
                    ? "This demo order is now marked served. No payment was collected."
                    : "Staff would see this ticket on the Live Orders screen while the order is active."}
                </p>
              </div>

              {tableOrders.length > 1 && (
                <p className="mt-3 text-sm leading-6 text-stone-500">
                  This table has {tableOrders.length} demo rounds. Guests can add dishes in a new
                  round; Tablory does not merge rounds into one bill here.
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  menuRef.current?.scrollIntoView({ block: "nearest" });
                  setFeedback(`Add more dishes to create another demo round for ${selectedTable}.`);
                }}
                className="mt-4 min-h-11 w-full rounded-lg border border-stone-300 text-sm font-bold text-stone-700 transition-colors hover:bg-stone-50"
              >
                Add another round in this demo
              </button>
            </div>
          ) : (
            <div className="flex min-h-36 flex-col items-center justify-center gap-2 p-4 text-center sm:min-h-60 sm:p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
                <Bell className="h-5 w-5" />
              </span>
              <p className="text-sm font-bold text-stone-900">No kitchen ticket yet</p>
              <p className="max-w-xs text-sm leading-6 text-stone-500">
                Choose dishes and place a demo order to see how a table order reaches the kitchen.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3">
        <p role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-stone-600">
          {feedback}
        </p>
        <button
          type="button"
          onClick={resetDemo}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-stone-600 transition-colors hover:text-stone-950"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reset demo
        </button>
      </div>
    </div>
  );
}
