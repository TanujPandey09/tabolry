"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bell,
  LayoutDashboard,
  QrCode,
  ScanLine,
  Smartphone,
  Utensils,
} from "@/components/ui/icons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { value: "qr", label: "QR codes", icon: QrCode },
  { value: "menu", label: "Menu", icon: Utensils },
  { value: "kitchen", label: "Kitchen orders", icon: Bell },
  { value: "guest", label: "Guest menu", icon: Smartphone },
  { value: "analytics", label: "Analytics", icon: BarChart3 },
] as const;

function PreviewShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3 py-2.5 sm:px-4 sm:py-3">
        <div>
          <p className="text-sm font-bold text-stone-900">{title}</p>
          <p className="text-xs text-stone-500">{description}</p>
        </div>
        <span className="rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-stone-500 sm:py-1 sm:text-xs">
          Sample data
        </span>
      </div>
      <div className="p-3 sm:p-6">{children}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white px-2.5 py-2.5 sm:px-3 sm:py-3">
      <p className="truncate text-[10px] font-bold uppercase tracking-wider text-stone-500 sm:text-xs">{label}</p>
      <p className="mt-1 text-base font-extrabold text-stone-950 tabular-nums sm:text-lg">{value}</p>
    </div>
  );
}

function DashboardPreview() {
  return (
    <PreviewShell
      title="Restaurant dashboard"
      description="One place to see what is happening today"
    >
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <div className="min-w-0">
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200">
            <Metric label="Active tables" value="04" />
            <Metric label="Live orders" value="07" />
            <Metric label="Paid today" value="₹4,860" />
          </div>
          <div className="mt-4 overflow-hidden rounded-lg border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-200 px-3 py-2 text-xs font-bold uppercase tracking-wider text-stone-500">
              <span>Recent orders</span>
              <span>Status</span>
            </div>
            {[
              ["Table 4", "DEMO-104", "Preparing"],
              ["Table 9", "DEMO-103", "Received"],
              ["Table 1", "DEMO-102", "Served"],
            ].map(([table, order, status]) => (
              <div
                key={order}
                className="flex items-center justify-between gap-3 border-b border-stone-100 px-3 py-2.5 text-sm last:border-b-0"
              >
                <span className="min-w-0 truncate text-stone-700">
                  <span className="font-bold text-stone-950">{table}</span> · {order}
                </span>
                <span className="shrink-0 font-semibold text-[#C94A1E]">{status}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-stone-200 bg-[#FAF8F5] p-4">
          <p className="text-sm font-bold text-stone-900">Today at a glance</p>
          <div className="mt-4 space-y-3">
            {[
              ["Menu updates", "6"],
              ["New QR scans", "42"],
              ["Sold-out items", "2"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between text-sm">
                <span className="text-stone-500">{label}</span>
                <span className="font-bold text-stone-900 tabular-nums">{value}</span>
              </div>
            ))}
          </div>
          <p className="mt-5 border-t border-stone-200 pt-3 text-sm leading-6 text-stone-600">
            Dashboard figures here are illustrative. Your own dashboard reads from your restaurant data.
          </p>
        </div>
      </div>
    </PreviewShell>
  );
}

function QrPreview({ qrDataUrl }: { qrDataUrl: string }) {
  return (
    <PreviewShell title="QR code generator" description="One code for every table">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-lg border border-stone-200">
            {["Table 1", "Table 4", "Table 9", "Counter"].map((table, index) => (
              <div
                key={table}
                className={cn(
                  "flex items-center justify-between gap-3 px-3 py-3 text-sm",
                  index !== 3 && "border-b border-stone-100"
                )}
              >
                <span className="font-bold text-stone-900">{table}</span>
                <span className="flex items-center gap-1.5 text-stone-500">
                  <QrCode className="h-4 w-4 text-[#E15A2B]" />
                  <span className="hidden sm:inline">
                    {index === 3 ? "General menu" : "Active"}
                  </span>
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Download PNG or A5 print PDFs from your dashboard.
          </p>
        </div>
        <div className="mx-auto w-full max-w-[220px] rounded-lg border border-stone-200 bg-white p-3">
          <div className="h-1.5 rounded-full bg-[#E15A2B]" />
          <p className="mt-3 text-center text-xs font-bold text-stone-900">The Royal Tandoor</p>
          <p className="mt-1 text-center text-xs font-bold text-[#E15A2B]">Table 4</p>
          <div className="mx-auto mt-3 w-fit rounded-md border border-stone-200 bg-white p-1.5">
            <Image
              src={qrDataUrl}
              alt="Sample Table 4 QR code opening the Tablory demo menu"
              width={112}
              height={112}
              unoptimized
              className="h-28 w-28"
            />
          </div>
          <p className="mt-3 text-center text-xs font-bold tracking-wide text-stone-700">
            SCAN TO VIEW MENU &amp; ORDER
          </p>
          <p className="mt-1 text-center text-xs text-stone-400">Scannable demo QR</p>
        </div>
      </div>
    </PreviewShell>
  );
}

function MenuPreview() {
  return (
    <PreviewShell title="Menu management" description="Edit dishes without replacing printed QR codes">
      <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)]">
        <div className="flex gap-2 overflow-x-auto sm:flex-col">
          {["Tandoor", "Curries", "Breads", "Drinks"].map((category, index) => (
            <div
              key={category}
              className={cn(
                "shrink-0 rounded-md px-3 py-2 text-sm font-bold",
                index === 0 ? "bg-stone-950 text-white" : "bg-stone-100 text-stone-600"
              )}
            >
              {category}
            </div>
          ))}
        </div>
        <div className="min-w-0 divide-y divide-stone-100 rounded-lg border border-stone-200">
          {[
            ["Paneer Tikka Angara", "₹260", "Available"],
            ["Dal Makhani Handi", "₹220", "Available"],
            ["Murgh Dum Biryani", "₹340", "Sold out"],
          ].map(([name, price, status]) => (
            <div key={name} className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-stone-900">{name}</p>
                <p className="mt-0.5 text-xs text-stone-500">Photo · description · category</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-sm font-bold text-stone-900 tabular-nums">{price}</span>
                <span
                  className={cn(
                    "rounded-md px-2 py-1 text-xs font-bold",
                    status === "Available"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-stone-100 text-stone-500"
                  )}
                >
                  {status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PreviewShell>
  );
}

function KitchenPreview() {
  return (
    <PreviewShell title="Kitchen order management" description="Orders grouped by table and round">
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            id: "DEMO-104",
            table: "Table 4",
            status: "Preparing",
            items: ["2× Paneer Tikka Angara", "1× Dal Makhani Handi"],
          },
          {
            id: "DEMO-103",
            table: "Table 9",
            status: "Received",
            items: ["1× Murgh Dum Biryani", "1× Fresh Lime Soda"],
          },
        ].map((ticket) => (
          <div key={ticket.id} className="rounded-lg border border-stone-200 bg-[#FAF8F5] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-extrabold text-stone-950">{ticket.table}</p>
                <p className="text-xs text-stone-500">{ticket.id}</p>
              </div>
              <span className="rounded-md bg-white px-2 py-1 text-xs font-bold text-[#C94A1E]">
                {ticket.status}
              </span>
            </div>
            <ul className="mt-4 space-y-2 border-t border-stone-200 pt-3 text-sm text-stone-600">
              {ticket.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <span className="flex-1 rounded-md bg-stone-950 py-2 text-center text-sm font-bold text-white">
                Preparing
              </span>
              <span className="flex-1 rounded-md border border-stone-300 bg-white py-2 text-center text-sm font-bold text-stone-600">
                Served
              </span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm leading-6 text-stone-600">
        Live Orders refreshes while the dashboard is open; it is not a push-based kitchen display.
      </p>
    </PreviewShell>
  );
}

function GuestMenuPreview() {
  return (
    <PreviewShell title="Guest mobile menu" description="Opens in a phone browser after scanning">
      <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-xl border border-stone-300 bg-white shadow-[0_18px_40px_-34px_rgba(24,24,27,0.7)]">
        <div className="relative h-28 overflow-hidden bg-stone-950">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(225,90,43,0.55),transparent_46%),radial-gradient(circle_at_88%_8%,rgba(251,191,36,0.26),transparent_42%),linear-gradient(135deg,#1c1917_0%,#292524_62%,#0c0a09_100%)]" />
          <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:28px_28px]" />
          <div className="absolute -bottom-12 left-5 h-28 w-28 rounded-full border border-white/10 bg-white/5" />
          <div className="absolute -bottom-16 right-8 h-36 w-36 rounded-full border border-white/10 bg-white/5" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 to-transparent" />
          <div className="absolute inset-x-0 bottom-2 flex items-end justify-between px-3 text-white">
            <div>
              <p className="text-xs font-bold">The Royal Tandoor</p>
              <p className="text-xs text-stone-200">Table 4 · sample menu</p>
            </div>
            <span className="rounded-md bg-stone-950/70 px-2 py-1 text-xs font-bold">Veg · Non-veg</span>
          </div>
        </div>
        <div className="px-3 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E15A2B]">Tandoor</p>
          {[
            ["Paneer Tikka Angara", "₹260"],
            ["Dal Makhani Handi", "₹220"],
            ["Murgh Dum Biryani", "₹340"],
          ].map(([name, price], index) => (
            <div
              key={name}
              className={cn(
                "flex items-center justify-between gap-3 py-2.5",
                index !== 2 && "border-b border-stone-100"
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-stone-900">{name}</p>
                <p className="truncate text-xs text-stone-500">Sample description</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-stone-900 tabular-nums">{price}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#E15A2B] text-sm font-bold text-white">
                  +
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PreviewShell>
  );
}

function AnalyticsPreview() {
  return (
    <PreviewShell title="Restaurant analytics" description="Scan activity and popular dishes">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-stone-200 bg-stone-200">
            <Metric label="QR scans" value="142" />
            <Metric label="Orders" value="38" />
          </div>
          <p className="mt-4 text-sm font-bold text-stone-900">Scans by day</p>
          <div className="mt-3 flex h-28 items-end gap-2 border-b border-stone-200 px-1">
            {[38, 52, 44, 68, 58, 80, 64].map((height, index) => (
              <div key={index} className="flex flex-1 flex-col items-center justify-end gap-1">
                <div
                  className="w-full rounded-t-sm bg-[#E15A2B]/85"
                  style={{ height: `${height}%` }}
                />
                <span className="text-xs text-stone-400">{["M", "T", "W", "T", "F", "S", "S"][index]}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
            <ScanLine className="h-4 w-4 text-[#E15A2B]" />
            Popular dishes
          </div>
          <div className="mt-4 space-y-3">
            {[
              ["Paneer Tikka Angara", 82],
              ["Dal Makhani Handi", 64],
              ["Murgh Dum Biryani", 48],
            ].map(([name, width]) => (
              <div key={name as string}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-stone-700">{name}</span>
                  <span className="text-stone-400">sample</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-stone-900"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 border-t border-stone-200 pt-3 text-sm leading-6 text-stone-600">
            Analytics reflect recorded scans and non-cancelled orders in your restaurant account.
          </p>
        </div>
      </div>
    </PreviewShell>
  );
}

export function ProductShowcase({ qrDataUrl }: { qrDataUrl: string }) {
  return (
    <div className="mt-5 sm:mt-6">
      <Tabs defaultValue="dashboard">
        <TabsList className="mobile-scroll flex h-auto w-full justify-start gap-1 rounded-none border-b border-stone-200 bg-transparent p-0">
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="min-h-12 shrink-0 gap-1.5 rounded-none border-b-2 border-transparent px-3 text-sm data-[state=active]:border-[#E15A2B] data-[state=active]:bg-transparent data-[state=active]:text-stone-950 data-[state=active]:shadow-none"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="dashboard"><DashboardPreview /></TabsContent>
        <TabsContent value="qr"><QrPreview qrDataUrl={qrDataUrl} /></TabsContent>
        <TabsContent value="menu"><MenuPreview /></TabsContent>
        <TabsContent value="kitchen"><KitchenPreview /></TabsContent>
        <TabsContent value="guest"><GuestMenuPreview /></TabsContent>
        <TabsContent value="analytics"><AnalyticsPreview /></TabsContent>
      </Tabs>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3">
        <p className="text-sm leading-6 text-stone-600">
          These previews reflect existing Tablory screens and use sample data.
        </p>
        <Link
          href="/menu/spice-garden-demo"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#C94A1E] hover:text-[#E15A2B]"
        >
          Open demo menu
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
