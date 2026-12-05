"use client";

import * as React from "react";
import { Clock, Printer, Receipt, Share2 } from "@/components/ui/icons";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildWhatsAppReceiptUrl,
  openThermalPrintWindow,
  type PrintableReceiptData,
  type ThermalPaperWidth,
} from "@/lib/print-receipt";
import {
  formatDateTimeInZone,
  formatPaymentMethodLabel,
  formatTimeInZone,
  getElapsedMinutes,
} from "./types";

export function OrderTimerBadge({
  createdAt,
  isFinished,
  timeZone = "Asia/Kolkata",
}: {
  createdAt: string;
  isFinished: boolean;
  timeZone?: string;
}) {
  const [elapsed, setElapsed] = React.useState(() => getElapsedMinutes(createdAt));

  React.useEffect(() => {
    setElapsed(getElapsedMinutes(createdAt));
    if (isFinished) return;
    const interval = setInterval(() => {
      setElapsed(getElapsedMinutes(createdAt));
    }, 15000);
    return () => clearInterval(interval);
  }, [createdAt, isFinished]);

  if (isFinished) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[#78716C] tabular-nums">
        <Clock className="h-3.5 w-3.5" />
        {formatTimeInZone(createdAt, timeZone)}
      </span>
    );
  }

  const tone =
    elapsed >= 20
      ? "border-red-200 bg-red-50 text-red-700"
      : elapsed >= 12
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums",
        tone
      )}
    >
      <Clock className="h-3 w-3 shrink-0" />
      {elapsed === 0 ? "Just now" : `${elapsed}m`}
    </span>
  );
}

export function BillPreviewDialog({
  open,
  onOpenChange,
  receipt,
  paperWidth,
  onChangePaperWidth,
  timeZone = "Asia/Kolkata",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receipt: PrintableReceiptData | null;
  paperWidth: ThermalPaperWidth;
  onChangePaperWidth: (w: ThermalPaperWidth) => void;
  timeZone?: string;
}) {
  if (!receipt) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#E15A2B]" />
            <span>{receipt.title}</span>
          </DialogTitle>
          <DialogDescription>
            {receipt.tableNumber ? `Table ${receipt.tableNumber} · ` : ""}
            Ref: {receipt.orderNumber} · {formatDateTimeInZone(receipt.createdAt, timeZone)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] p-4 text-sm">
          <div className="border-b border-dashed border-[#D6CFC8] pb-2 text-center">
            <p className="font-bold text-[#18181B]">{receipt.restaurantName}</p>
            {receipt.restaurantAddress && (
              <p className="text-xs text-[#78716C]">{receipt.restaurantAddress}</p>
            )}
            {receipt.customerName && (
              <p className="mt-1 text-xs text-[#57534E]">Guest: {receipt.customerName}</p>
            )}
          </div>

          <ul className="divide-y divide-[#E7E2DD]/80">
            {receipt.items.map((item, idx) => (
              <li key={`${item.name}-${idx}`} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-medium text-[#18181B]">
                    <span className="mr-1.5 font-bold tabular-nums text-[#C94A1E]">
                      {item.quantity}×
                    </span>
                    {item.name}
                    {item.variantLabel ? (
                      <span className="ml-1 text-xs text-[#78716C]">
                        ({item.variantLabel})
                      </span>
                    ) : null}
                  </p>
                  {Array.isArray(item.addonsSnapshot) && item.addonsSnapshot.length > 0 && (
                    <p className="pl-5 text-xs text-[#78716C]">
                      + {item.addonsSnapshot.map((a) => a.label).join(", ")}
                    </p>
                  )}
                  {item.notes && (
                    <p className="pl-5 text-xs text-amber-800">Note: {item.notes}</p>
                  )}
                </div>
                <span className="shrink-0 font-semibold text-[#18181B] tabular-nums">
                  {formatCurrency(item.subtotal, receipt.currency)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1 border-t border-dashed border-[#D6CFC8] pt-2.5 text-xs">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(receipt.subtotal, receipt.currency)}
              </span>
            </div>
            {Boolean(receipt.taxAmount && receipt.taxAmount > 0) && (
              <div className="flex justify-between text-[#57534E]">
                <span>Taxes &amp; charges</span>
                <span className="tabular-nums">
                  {formatCurrency(receipt.taxAmount || 0, receipt.currency)}
                </span>
              </div>
            )}
            {Boolean(receipt.deliveryFee && receipt.deliveryFee > 0) && (
              <div className="flex justify-between text-[#57534E]">
                <span>Delivery fee</span>
                <span className="tabular-nums">
                  {formatCurrency(receipt.deliveryFee || 0, receipt.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-sm font-bold text-[#18181B]">
              <span>Total</span>
              <span className="tabular-nums">
                {formatCurrency(receipt.totalAmount, receipt.currency)}
              </span>
            </div>
            {receipt.paymentStatus && (
              <p className="pt-1 text-xs text-[#57534E]">
                Payment:{" "}
                <strong className="text-[#18181B]">
                  {receipt.paymentStatus === "PAID"
                    ? "Paid"
                    : receipt.paymentStatus === "PENDING"
                      ? "Unpaid"
                      : receipt.paymentStatus}
                </strong>
                {receipt.paymentMethod
                  ? ` (${formatPaymentMethodLabel(receipt.paymentMethod)})`
                  : ""}
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2DD] bg-[#FAF8F5] p-0.5 text-xs font-semibold">
            {(["58mm", "80mm"] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChangePaperWidth(w)}
                className={cn(
                  "rounded-md px-2.5 py-1 cursor-pointer",
                  paperWidth === w ? "bg-[#18181B] text-white" : "text-[#57534E]"
                )}
              >
                {w}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const url = buildWhatsAppReceiptUrl(receipt);
                window.open(url, "_blank", "noopener,noreferrer");
              }}
              className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
            >
              <Share2 className="h-4 w-4" />
              WhatsApp
            </Button>
            <Button
              type="button"
              onClick={() => openThermalPrintWindow(receipt, "BILL", paperWidth)}
              className="bg-[#18181B] text-white hover:bg-stone-800"
            >
              <Printer className="h-4 w-4" />
              Print ({paperWidth})
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
