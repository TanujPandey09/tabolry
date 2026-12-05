/**
 * Browser-printable 58mm & 80mm KOT (Kitchen Order Ticket) and Customer Bill
 * utilities + user-initiated WhatsApp receipt link builder.
 *
 * Note: Thermal printer margins and paper cut behavior depend on the OS/browser
 * print driver and selected paper width (58mm or 80mm).
 */

export type ThermalPaperWidth = "58mm" | "80mm";

export interface PrintableOrderItem {
  name: string;
  variantLabel?: string | null;
  addonsSnapshot?: Array<{ label: string; price: number }> | null;
  quantity: number;
  price: number;
  subtotal: number;
  notes?: string | null;
}

export interface PrintableReceiptData {
  restaurantName: string;
  restaurantPhone?: string | null;
  restaurantAddress?: string | null;
  currency?: string;
  title: string; // e.g., "KITCHEN ORDER TICKET" or "CUSTOMER BILL" or "TABLE RUNNING BILL"
  orderNumber: string;
  tableNumber?: string | null;
  orderType?: string;
  customerName?: string | null;
  customerPhone?: string | null;
  createdAt: string;
  items: PrintableOrderItem[];
  subtotal: number;
  taxAmount?: number;
  deliveryFee?: number;
  totalAmount: number;
  paymentStatus?: string;
  paymentMethod?: string;
  notes?: string | null;
}

function formatPaymentMethodText(method?: string): string {
  if (!method) return "";
  if (method === "CASH_AT_COUNTER") return "Cash";
  if (method === "UPI_ONLINE") return "UPI";
  if (method === "CARD") return "Card";
  return method.replace(/_/g, " ");
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(amount: number, currency = "INR"): string {
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  return `${symbol}${Number(amount || 0).toFixed(2)}`;
}

export function buildThermalPrintHtml(
  data: PrintableReceiptData,
  kind: "KOT" | "BILL",
  width: ThermalPaperWidth = "80mm"
): string {
  const isKot = kind === "KOT";
  const pageWidth = width === "58mm" ? "58mm" : "80mm";
  const bodyWidth = width === "58mm" ? "52mm" : "72mm";
  const fontSize = width === "58mm" ? "11px" : "12px";
  const dateStr = new Date(data.createdAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const rowsHtml = data.items
    .map((item) => {
      const title = item.variantLabel
        ? `${item.name} (${item.variantLabel})`
        : item.name;
      const addons =
        Array.isArray(item.addonsSnapshot) && item.addonsSnapshot.length > 0
          ? `<div class="sub">+ ${escapeHtml(
              item.addonsSnapshot.map((a) => a.label).join(", ")
            )}</div>`
          : "";
      const notes = item.notes
        ? `<div class="note">Note: ${escapeHtml(item.notes)}</div>`
        : "";

      if (isKot) {
        return `
          <tr>
            <td class="qty"><strong>${item.quantity}x</strong></td>
            <td class="item">
              <div><strong>${escapeHtml(title)}</strong></div>
              ${addons}
              ${notes}
            </td>
          </tr>
        `;
      }

      return `
        <tr>
          <td class="item">
            <div>${escapeHtml(title)}</div>
            ${addons}
          </td>
          <td class="qty">${item.quantity}</td>
          <td class="amt">${escapeHtml(formatMoney(item.subtotal, data.currency))}</td>
        </tr>
      `;
    })
    .join("");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(data.title)} - ${escapeHtml(data.orderNumber)}</title>
  <style>
    @page { size: ${pageWidth} auto; margin: 2mm; }
    * { box-sizing: border-box; }
    body {
      width: ${bodyWidth};
      margin: 0 auto;
      padding: 4px 2px 14px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: ${fontSize};
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .title { font-size: 13px; font-weight: 800; letter-spacing: 0.4px; margin: 2px 0; }
    .muted { font-size: 10px; color: #333; }
    .hr { border-top: 1px dashed #000; margin: 6px 0; }
    .meta { font-size: 11px; margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; }
    th, td { vertical-align: top; padding: 3px 0; }
    th { text-align: left; border-bottom: 1px dashed #000; font-size: 10px; text-transform: uppercase; }
    .qty { width: 28px; text-align: center; white-space: nowrap; }
    .amt { text-align: right; white-space: nowrap; }
    .sub { font-size: 10px; color: #222; padding-left: 4px; }
    .note { font-size: 10px; font-style: italic; padding-left: 4px; }
    .total-row { display: flex; justify-content: space-between; margin: 2px 0; }
    .grand { font-size: 13px; font-weight: 800; margin-top: 4px; }
    @media screen {
      body { border: 1px solid #ddd; margin: 16px auto; padding: 12px; }
    }
  </style>
</head>
<body>
  <div class="center">
    <div class="title">${escapeHtml(data.restaurantName)}</div>
    ${!isKot && data.restaurantAddress ? `<div class="muted">${escapeHtml(data.restaurantAddress)}</div>` : ""}
    ${!isKot && data.restaurantPhone ? `<div class="muted">Ph: ${escapeHtml(data.restaurantPhone)}</div>` : ""}
    <div class="bold" style="margin-top:4px;">${escapeHtml(data.title)}</div>
  </div>
  <div class="hr"></div>
  <div class="meta"><strong>Ref:</strong> ${escapeHtml(data.orderNumber)}</div>
  ${data.tableNumber ? `<div class="meta"><strong>Table:</strong> ${escapeHtml(data.tableNumber)}</div>` : ""}
  ${data.orderType ? `<div class="meta"><strong>Type:</strong> ${escapeHtml(data.orderType.replace(/_/g, " "))}</div>` : ""}
  ${data.customerName ? `<div class="meta"><strong>Guest:</strong> ${escapeHtml(data.customerName)}</div>` : ""}
  <div class="meta"><strong>Time:</strong> ${escapeHtml(dateStr)}</div>
  <div class="hr"></div>
  <table>
    <thead>
      ${
        isKot
          ? `<tr><th class="qty">Qty</th><th>Item</th></tr>`
          : `<tr><th>Item</th><th class="qty">Qty</th><th class="amt">Amt</th></tr>`
      }
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
  ${data.notes ? `<div class="hr"></div><div class="meta"><strong>Order Note:</strong> ${escapeHtml(data.notes)}</div>` : ""}
  ${
    !isKot
      ? `
    <div class="hr"></div>
    <div class="total-row"><span>Subtotal</span><span>${escapeHtml(formatMoney(data.subtotal, data.currency))}</span></div>
    ${
      data.taxAmount && data.taxAmount > 0
        ? `<div class="total-row"><span>Tax</span><span>${escapeHtml(formatMoney(data.taxAmount, data.currency))}</span></div>`
        : ""
    }
    ${
      data.deliveryFee && data.deliveryFee > 0
        ? `<div class="total-row"><span>Delivery</span><span>${escapeHtml(formatMoney(data.deliveryFee, data.currency))}</span></div>`
        : ""
    }
    <div class="total-row grand"><span>TOTAL</span><span>${escapeHtml(formatMoney(data.totalAmount, data.currency))}</span></div>
    ${
      data.paymentStatus
        ? `<div class="meta" style="margin-top:4px;"><strong>Payment:</strong> ${escapeHtml(
            data.paymentStatus === "PAID" ? "Paid" : data.paymentStatus === "PENDING" ? "Unpaid" : data.paymentStatus
          )}${data.paymentMethod ? ` (${escapeHtml(formatPaymentMethodText(data.paymentMethod))})` : ""}</div>`
        : ""
    }
    <div class="hr"></div>
    <div class="center muted">Thank you for dining with us!</div>
  `
      : `<div class="hr"></div><div class="center muted">--- END OF KOT ---</div>`
  }
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 150);
    };
  </script>
</body>
</html>`;
}

export function openThermalPrintWindow(
  data: PrintableReceiptData,
  kind: "KOT" | "BILL",
  width: ThermalPaperWidth = "80mm"
): boolean {
  if (typeof window === "undefined") return false;
  const html = buildThermalPrintHtml(data, kind, width);
  const popup = window.open("", "_blank", "width=420,height=640");
  if (!popup) return false;
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  return true;
}

/**
 * Builds a user-initiated WhatsApp receipt/order share URL (wa.me).
 * Uses a clean plain-text restaurant receipt layout (no raw markdown symbols)
 * so it renders professionally across WhatsApp Mobile, Web, and SMS.
 * Never sends automatically — must be opened via an explicit user click.
 */
export function buildWhatsAppReceiptUrl(
  data: PrintableReceiptData,
  overrideRecipientPhone?: string | null
): string {
  const divider = "────────────────────────";
  const dateStr = new Date(data.createdAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const headerLines: string[] = [
    data.restaurantName.toUpperCase(),
    data.title,
    divider,
    `Order No : ${data.orderNumber}`,
    ...(data.tableNumber ? [`Table    : Table ${data.tableNumber}`] : []),
    ...(data.orderType && !data.tableNumber
      ? [`Type     : ${data.orderType.replace(/_/g, " ")}`]
      : []),
    ...(data.customerName ? [`Guest    : ${data.customerName}`] : []),
    `Time     : ${dateStr}`,
    divider,
    "ITEMS ORDERED",
  ];

  const itemLines: string[] = [];
  data.items.forEach((it, idx) => {
    const title = it.variantLabel ? `${it.name} (${it.variantLabel})` : it.name;
    itemLines.push(
      `${idx + 1}. ${title} × ${it.quantity} — ${formatMoney(it.subtotal, data.currency)}`
    );
    if (Array.isArray(it.addonsSnapshot) && it.addonsSnapshot.length > 0) {
      itemLines.push(
        `   Add-ons: ${it.addonsSnapshot.map((a) => a.label).join(", ")}`
      );
    }
    if (it.notes) {
      itemLines.push(`   Note: ${it.notes}`);
    }
  });

  const paymentLabel = data.paymentStatus
    ? `${
        data.paymentStatus === "PAID"
          ? "Paid"
          : data.paymentStatus === "PENDING"
            ? "Unpaid"
            : data.paymentStatus
      }${
        data.paymentMethod ? ` (${formatPaymentMethodText(data.paymentMethod)})` : ""
      }`
    : null;

  const footerLines: string[] = [
    divider,
    ...(data.taxAmount && data.taxAmount > 0
      ? [`Tax      : ${formatMoney(data.taxAmount, data.currency)}`]
      : []),
    ...(data.deliveryFee && data.deliveryFee > 0
      ? [
          `Subtotal : ${formatMoney(data.subtotal, data.currency)}`,
          `Delivery : ${formatMoney(data.deliveryFee, data.currency)}`,
        ]
      : []),
    `TOTAL    : ${formatMoney(data.totalAmount, data.currency)}`,
    ...(paymentLabel ? [`Payment  : ${paymentLabel}`] : []),
    ...(data.notes ? [`Note     : ${data.notes}`] : []),
    divider,
    "Thank you for ordering with us!",
  ];

  const encoded = encodeURIComponent(
    [...headerLines, ...itemLines, ...footerLines].join("\n")
  );
  const rawPhone = overrideRecipientPhone ?? data.customerPhone ?? "";
  const digits = rawPhone.replace(/\D/g, "");
  const normalizedPhone =
    digits.length === 10 ? `91${digits}` : digits.length >= 11 ? digits : "";

  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
