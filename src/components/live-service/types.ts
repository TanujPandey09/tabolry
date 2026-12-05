import { parseAddonSnapshots, type OrderItemAddonSnapshot } from "@/lib/menu-variants";
import type { PrintableReceiptData } from "@/lib/print-receipt";

export interface LiveOrderItem {
  id: string;
  name: string;
  variantLabel?: string | null;
  addonsSnapshot?: OrderItemAddonSnapshot[] | unknown;
  price: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
}

export interface LiveOrder {
  id: string;
  orderNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress?: string | null;
  deliveryLandmark?: string | null;
  deliveryNotes?: string | null;
  deliveryFee?: number;
  estimatedPrepTime?: number | null;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "PREPARING"
    | "OUT_FOR_DELIVERY"
    | "SERVED"
    | "COMPLETED"
    | "CANCELLED";
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  paymentMethod: "CASH_AT_COUNTER" | "UPI_ONLINE" | "CARD";
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  updatedAt?: string;
  table: { id: string; tableNumber: string; label: string | null } | null;
  sessionId: string | null;
  session: {
    id: string;
    sessionToken: string;
    status: string;
    openedAt?: string;
    closedAt?: string | null;
    table: { tableNumber: string; label?: string | null };
  } | null;
  items: LiveOrderItem[];
}

export interface ConfiguredTable {
  id: string;
  tableNumber: string;
  label: string | null;
  capacity?: number | null;
  isActive?: boolean;
}

export type TableOperationalState =
  | "NEW_ORDER"
  | "IN_KITCHEN"
  | "SERVED"
  | "PAYMENT_DUE"
  | "PAID_AWAITING_CLOSE"
  | "AVAILABLE";

export interface PhysicalTableModel {
  key: string;
  tableId: string;
  tableNumber: string;
  tableLabel: string | null;
  capacity: number | null;
  displayTitle: string;
  sessionId: string | null;
  sessionStatus: string | null;
  sessionOpenedAt: string | null;
  orders: LiveOrder[];
  eligibleOrderCount: number;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  pendingCount: number;
  kitchenCount: number;
  servedCount: number;
  completedCount: number;
  itemCount: number;
  state: TableOperationalState;
  earliestAt: string | null;
  isSessionActive: boolean;
}

export interface SettleTarget {
  sessionId: string;
  tableLabel: string;
  displayTitle: string;
  orderCount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  unresolvedOrders: LiveOrder[];
}

export const TABLE_STATE_META: Record<
  TableOperationalState,
  {
    label: string;
    shortLabel: string;
    tileClass: string;
    dotClass: string;
    textClass: string;
  }
> = {
  NEW_ORDER: {
    label: "New order",
    shortLabel: "New order",
    tileClass: "border-[#E15A2B] bg-[#FDF0E9]/85 hover:bg-[#FDF0E9]",
    dotClass: "bg-[#E15A2B]",
    textClass: "text-[#C94A1E]",
  },
  IN_KITCHEN: {
    label: "In kitchen",
    shortLabel: "In kitchen",
    tileClass: "border-amber-300 bg-amber-50/70 hover:bg-amber-50",
    dotClass: "bg-[#D97706]",
    textClass: "text-amber-900",
  },
  SERVED: {
    label: "Served",
    shortLabel: "Served",
    tileClass: "border-emerald-300 bg-emerald-50/55 hover:bg-emerald-50",
    dotClass: "bg-[#059669]",
    textClass: "text-emerald-900",
  },
  PAYMENT_DUE: {
    label: "Payment due",
    shortLabel: "Payment due",
    tileClass: "border-stone-400 bg-white hover:bg-[#FAF8F5]",
    dotClass: "bg-[#18181B]",
    textClass: "text-[#18181B]",
  },
  PAID_AWAITING_CLOSE: {
    label: "Paid · Ready to close",
    shortLabel: "Ready to close",
    tileClass: "border-emerald-400 bg-emerald-50/75 hover:bg-emerald-50",
    dotClass: "bg-[#059669]",
    textClass: "text-emerald-900",
  },
  AVAILABLE: {
    label: "Available",
    shortLabel: "Available",
    tileClass: "border-[#E7E2DD] bg-white hover:border-stone-300 hover:bg-[#FAF8F5]",
    dotClass: "bg-stone-300",
    textClass: "text-[#78716C]",
  },
};

export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function getElapsedMinutes(isoDate: string): number {
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60)));
}

export function formatDurationCompact(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const mins = getElapsedMinutes(isoDate);
  if (mins < 1) return "Just opened";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

export function formatTimeInZone(
  isoDate: string,
  timeZone = "Asia/Kolkata"
): string {
  try {
    return new Date(isoDate).toLocaleTimeString("en-IN", {
      timeZone: timeZone || "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return new Date(isoDate).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

export function formatDateTimeInZone(
  isoDate: string,
  timeZone = "Asia/Kolkata"
): string {
  try {
    return new Date(isoDate).toLocaleString("en-IN", {
      timeZone: timeZone || "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return new Date(isoDate).toLocaleString([], {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

export function formatChannelLabel(orderType: LiveOrder["orderType"]): string {
  if (orderType === "DINE_IN") return "Dine-in";
  if (orderType === "TAKEAWAY") return "Takeaway";
  return "Delivery";
}

export function formatPaymentMethodLabel(method: string): string {
  if (method === "CASH_AT_COUNTER") return "Cash";
  if (method === "UPI_ONLINE") return "UPI";
  if (method === "CARD") return "Card";
  return "Other";
}

export function formatOrderStatusLabel(status: LiveOrder["status"]): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "CONFIRMED":
      return "Accepted";
    case "PREPARING":
      return "Preparing";
    case "OUT_FOR_DELIVERY":
      return "Out for delivery";
    case "SERVED":
      return "Served";
    case "COMPLETED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
  }
}

export function getPaymentBadgeStatus(paymentStatus: LiveOrder["paymentStatus"]): string {
  if (paymentStatus === "PAID") return "PAID";
  if (paymentStatus === "REFUNDED") return "REFUNDED";
  return "UNPAID";
}

export function getNextOrderAction(
  order: LiveOrder
): { nextStatus: LiveOrder["status"]; label: string } | null {
  if (order.status === "PENDING") {
    return { nextStatus: "CONFIRMED", label: "Accept order" };
  }
  if (order.status === "CONFIRMED") {
    return { nextStatus: "PREPARING", label: "Start preparing" };
  }
  if (order.status === "PREPARING") {
    return order.orderType === "ROOM_DELIVERY"
      ? { nextStatus: "OUT_FOR_DELIVERY", label: "Out for delivery" }
      : { nextStatus: "SERVED", label: "Mark served" };
  }
  if (order.status === "OUT_FOR_DELIVERY" || order.status === "SERVED") {
    return { nextStatus: "COMPLETED", label: "Complete order" };
  }
  return null;
}

export function buildPhysicalTableModels(
  configuredTables: ConfiguredTable[],
  activeOrders: LiveOrder[]
): PhysicalTableModel[] {
  // Strictly DINE_IN physical table orders bound to a tableId or active TableSession
  const dineInByTableKey = new Map<string, LiveOrder[]>();

  for (const o of activeOrders) {
    if (o.orderType !== "DINE_IN") continue;
    // Never show orders from an already settled/closed session in active table tiles
    if (o.session && o.session.status !== "ACTIVE") continue;
    const tId = o.table?.id;
    const tNum = o.table?.tableNumber ?? o.session?.table?.tableNumber ?? null;
    if (!tId && !tNum) continue;
    const mapKey = tId ?? `num:${tNum}`;
    const list = dineInByTableKey.get(mapKey) ?? [];
    list.push(o);
    dineInByTableKey.set(mapKey, list);
  }

  // Natural-sorted physical tables keep fixed floor positions across real-time updates
  const activeTables = configuredTables
    .filter((t) => t.isActive !== false)
    .sort((a, b) => naturalCompare(a.tableNumber, b.tableNumber));

  return activeTables.map((table) => {
    const matchedById = dineInByTableKey.get(table.id) ?? [];
    const matchedByNum = dineInByTableKey.get(`num:${table.tableNumber}`) ?? [];
    const tOrders = [...matchedById, ...matchedByNum].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    const eligible = tOrders.filter((o) => o.status !== "CANCELLED");
    const subtotal = eligible.reduce((s, o) => s + Number(o.subtotal || 0), 0);
    const taxAmount = eligible.reduce((s, o) => s + Number(o.taxAmount || 0), 0);
    const totalAmount = eligible.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const paidAmount = eligible
      .filter((o) => o.paymentStatus === "PAID")
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const balanceDue = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));

    const pendingCount = tOrders.filter((o) => o.status === "PENDING").length;
    const kitchenCount = tOrders.filter((o) =>
      ["CONFIRMED", "PREPARING"].includes(o.status)
    ).length;
    const servedCount = tOrders.filter((o) =>
      ["SERVED", "OUT_FOR_DELIVERY"].includes(o.status)
    ).length;
    const completedCount = tOrders.filter((o) => o.status === "COMPLETED").length;
    const itemCount = eligible.reduce(
      (s, o) => s + o.items.reduce((acc, it) => acc + it.quantity, 0),
      0
    );

    const sessionOrder = tOrders.find((o) => o.sessionId);
    const sessionStatus = sessionOrder?.session?.status ?? null;
    const isSessionActive =
      sessionStatus === "ACTIVE" ||
      tOrders.some((o) => !["COMPLETED", "CANCELLED"].includes(o.status));

    let state: TableOperationalState = "AVAILABLE";
    if (pendingCount > 0) {
      state = "NEW_ORDER";
    } else if (kitchenCount > 0) {
      state = "IN_KITCHEN";
    } else if (servedCount > 0) {
      state = balanceDue > 0 ? "SERVED" : "PAID_AWAITING_CLOSE";
    } else if (balanceDue > 0) {
      state = "PAYMENT_DUE";
    } else if (eligible.length > 0 && isSessionActive) {
      state = "PAID_AWAITING_CLOSE";
    }

    return {
      key: `table:${table.id}`,
      tableId: table.id,
      tableNumber: table.tableNumber,
      tableLabel: table.label,
      capacity: table.capacity ?? null,
      displayTitle: `Table ${table.tableNumber}`,
      sessionId: sessionOrder?.sessionId ?? null,
      sessionStatus,
      sessionOpenedAt: sessionOrder?.session?.openedAt ?? tOrders[0]?.createdAt ?? null,
      orders: tOrders,
      eligibleOrderCount: eligible.length,
      subtotal: Number(subtotal.toFixed(2)),
      taxAmount: Number(taxAmount.toFixed(2)),
      totalAmount: Number(totalAmount.toFixed(2)),
      paidAmount: Number(paidAmount.toFixed(2)),
      balanceDue,
      pendingCount,
      kitchenCount,
      servedCount,
      completedCount,
      itemCount,
      state,
      earliestAt: tOrders[0]?.createdAt ?? null,
      isSessionActive,
    };
  });
}

export function buildOrderReceiptData(
  order: LiveOrder,
  restaurantMeta: {
    name?: string | null;
    currency?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null,
  kind: "KOT" | "BILL"
): PrintableReceiptData {
  return {
    restaurantName: restaurantMeta?.name || "Tablory Restaurant",
    restaurantPhone: kind === "KOT" ? null : restaurantMeta?.phone ?? null,
    restaurantAddress: kind === "KOT" ? null : restaurantMeta?.address ?? null,
    currency: restaurantMeta?.currency || "INR",
    title: kind === "KOT" ? "KITCHEN ORDER TICKET" : "CUSTOMER BILL",
    orderNumber: order.orderNumber,
    tableNumber: order.table?.tableNumber ?? order.session?.table?.tableNumber ?? null,
    orderType: order.orderType,
    customerName: kind === "KOT" ? null : order.customerName,
    customerPhone: kind === "KOT" ? null : order.customerPhone,
    createdAt: order.createdAt,
    items: order.items.map((it) => ({
      name: it.name,
      variantLabel: it.variantLabel ?? null,
      addonsSnapshot: parseAddonSnapshots(it.addonsSnapshot),
      quantity: it.quantity,
      price: Number(it.price),
      subtotal: Number(it.subtotal),
      notes: it.notes,
    })),
    subtotal: Number(order.subtotal || order.totalAmount),
    taxAmount: Number(order.taxAmount || 0),
    deliveryFee: Number(order.deliveryFee || 0),
    totalAmount: Number(order.totalAmount || 0),
    paymentStatus: kind === "KOT" ? undefined : order.paymentStatus,
    paymentMethod: kind === "KOT" ? undefined : order.paymentMethod,
    notes: order.notes,
  };
}

export function buildSessionBillReceiptData(
  model: {
    tableNumber: string | null;
    orders: LiveOrder[];
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    balanceDue: number;
  },
  restaurantMeta: {
    name?: string | null;
    currency?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null,
  title = "TABLE RUNNING BILL"
): PrintableReceiptData | null {
  const activeOrders = model.orders.filter((o) => o.status !== "CANCELLED");
  if (activeOrders.length === 0) return null;

  const allItems = activeOrders.flatMap((o) =>
    o.items.map((it) => ({
      name: it.name,
      variantLabel: it.variantLabel ?? null,
      addonsSnapshot: parseAddonSnapshots(it.addonsSnapshot),
      quantity: it.quantity,
      price: Number(it.price),
      subtotal: Number(it.subtotal),
      notes: it.notes,
    }))
  );

  const firstGuest = activeOrders.find((o) => o.customerPhone || o.customerName);
  const deliveryFee = activeOrders.reduce((s, o) => s + Number(o.deliveryFee || 0), 0);
  const methods = Array.from(new Set(activeOrders.map((o) => o.paymentMethod)));

  return {
    restaurantName: restaurantMeta?.name || "Tablory Restaurant",
    restaurantPhone: restaurantMeta?.phone ?? null,
    restaurantAddress: restaurantMeta?.address ?? null,
    currency: restaurantMeta?.currency || "INR",
    title,
    orderNumber: activeOrders.map((o) => o.orderNumber).join(", "),
    tableNumber: model.tableNumber,
    orderType: activeOrders[0].orderType,
    customerName: firstGuest?.customerName ?? null,
    customerPhone: firstGuest?.customerPhone ?? null,
    createdAt: activeOrders[0].createdAt,
    items: allItems,
    subtotal: model.subtotal,
    taxAmount: model.taxAmount,
    deliveryFee,
    totalAmount: model.totalAmount,
    paymentStatus: model.balanceDue === 0 ? "PAID" : "PENDING",
    paymentMethod: methods.length === 1 ? methods[0] : undefined,
  };
}
