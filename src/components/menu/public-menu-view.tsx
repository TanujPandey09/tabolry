"use client";

import * as React from "react";
import Image from "next/image";
import {
  Search,
  MapPin,
  Phone,
  Utensils,
  X,
  Eye,
  Share2,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  SlidersHorizontal,
  Info,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ChevronRight,
  Trash2,
  ShoppingBag,
  Plus,
  Minus,
  ArrowRight,
  QrCode as QrIcon,
  Receipt,
  Loader2,
  Copy,
  Check,
  AlertTriangle,
  ShieldCheck,
  Smartphone,
} from "@/components/ui/icons";
import { toast } from "sonner";
import { chimeEngine } from "@/lib/audio-chime";
import { formatCurrency, formatWhatsAppPhone, cn } from "@/lib/utils";
import { validateAndNormalizeIndianPhone } from "@/lib/phone";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DietaryIndicator } from "@/components/ui/states";
import { getLanguageInfo, isRtlLanguage } from "@/lib/sarvam-translate";
import {
  formatScheduleWindow,
  getDishTagMeta,
  getMenuSectionLabel,
  isCategoryAvailableNow,
} from "@/lib/menu-schedule";
import { DishCustomizerDialog } from "@/components/menu/dish-customizer-dialog";
import { buildWhatsAppReceiptUrl } from "@/lib/print-receipt";
import {
  buildCartLineKey,
  getDisplayStartingPrice,
  type MenuItemVariant,
  type ModifierGroup,
  type OrderItemAddonSnapshot,
} from "@/lib/menu-variants";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface PublicMenuTranslation {
  languageCode: string;
  name: string;
  description: string | null;
  variantsJson?: unknown;
  modifiersJson?: unknown;
}

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  galleryImages?: string[];
  price: number;
  servingSize?: string | null;
  variants?: MenuItemVariant[];
  modifierGroups?: ModifierGroup[];
  dietaryType: "VEG" | "NON_VEG" | "EGG" | "UNKNOWN";
  tags?: string[];
  isAvailable: boolean;
  translations?: PublicMenuTranslation[];
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  description: string | null;
  menuSection?: string | null;
  availableFrom?: string | null;
  availableUntil?: string | null;
  translations?: PublicMenuTranslation[];
  menuItems: PublicMenuItem[];
}

export interface PublicMenuRestaurant {
  name: string;
  slug: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  description: string | null;
  phone: string | null;
  whatsappNumber?: string | null;
  upiId?: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  currency: string;
  timezone?: string;
  defaultMenuLanguage?: string;
  availableLanguages?: string[];
  primaryColor: string;
  template: "MODERN" | "CLASSIC" | "MINIMAL";
  menuMode?: "VIEW_ONLY" | "ORDERING";
  isDineInEnabled?: boolean;
  isTakeawayEnabled?: boolean;
  isDeliveryEnabled?: boolean;
  minDeliveryAmount?: number;
  deliveryFee?: number;
  deliveryAreas?: string | null;
  estimatedPrepTimeMin?: number;
}

export interface PublicMenuViewProps {
  restaurant: PublicMenuRestaurant;
  categories: PublicMenuCategory[];
  table?: {
    id?: string;
    tableNumber: string;
    label?: string | null;
    token?: string;
  } | null;
  initialMode?: "TAKEAWAY" | "ROOM_DELIVERY";
  isPreview?: boolean;
}

type SortMode = "RECOMMENDED" | "PRICE_ASC" | "PRICE_DESC";

interface CartEntry {
  lineKey: string;
  item: PublicMenuItem;
  quantity: number;
  unitPrice: number;
  variant?: MenuItemVariant | null;
  addons?: OrderItemAddonSnapshot[];
  notes?: string;
}

interface ActiveOrder {
  id: string;
  trackingToken?: string;
  orderNumber: string;
  orderType?: "DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY";
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress?: string | null;
  deliveryNotes?: string | null;
  deliveryFee?: number;
  estimatedPrepTime?: number | null;
  status: "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "SERVED" | "COMPLETED" | "CANCELLED";
  paymentStatus: "PENDING" | "PAID" | "REFUNDED";
  paymentMethod: "CASH_AT_COUNTER" | "UPI_ONLINE" | "CARD";
  subtotal: number;
  totalAmount: number;
  tableNumber: string | null;
  notes: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    variantLabel?: string | null;
    addonsSnapshot?: OrderItemAddonSnapshot[] | null;
    price: number;
    quantity: number;
    subtotal: number;
    notes?: string | null;
  }>;
}

export function PublicMenuView({
  restaurant,
  categories,
  table,
  initialMode,
  isPreview = false,
}: PublicMenuViewProps) {
  const [search, setSearch] = React.useState("");
  const [dietFilter, setDietFilter] = React.useState<"ALL" | "VEG" | "NON_VEG" | "EGG">("ALL");
  const [tagFilter, setTagFilter] = React.useState<"ALL" | "BESTSELLER" | "JAIN">("ALL");
  const [hideSoldOut, setHideSoldOut] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<SortMode>("RECOMMENDED");
  const [sortSheetOpen, setSortSheetOpen] = React.useState(false);
  const [activeCategoryId, setActiveCategoryId] = React.useState<string>("ALL");

  const availableLanguages = React.useMemo(() => {
    const raw = restaurant.availableLanguages ?? [];
    if (raw.length <= 1) return [];
    // Keep English first, followed by all published regional languages
    const unique = Array.from(new Set(raw));
    unique.sort((a, b) => (a === "en-IN" ? -1 : b === "en-IN" ? 1 : 0));
    return unique;
  }, [restaurant.availableLanguages]);

  const [selectedLanguage, setSelectedLanguage] = React.useState<string>(
    restaurant.defaultMenuLanguage || "en-IN"
  );

  // Interactive UI states
  const [selectedDish, setSelectedDish] = React.useState<
    (PublicMenuItem & { categoryName: string }) | null
  >(null);
  const [customizingDish, setCustomizingDish] = React.useState<PublicMenuItem | null>(null);
  const [activeDishPhotoIdx, setActiveDishPhotoIdx] = React.useState(0);
  const [photoViewerOpen, setPhotoViewerOpen] = React.useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = React.useState(false);
  const [infoOpen, setInfoOpen] = React.useState(false);
  const [shortlistOpen, setShortlistOpen] = React.useState(false);
  const [shortlistIds, setShortlistIds] = React.useState<string[]>([]);

  // Strict QR channel separation (prevents Table vs Hostel/Delivery session conflicts):
  // - Table QR (?table=...) => Dine-In only (multi-round table session)
  // - Online / General QR (no ?table=...) => Online Delivery (Hostel/PG/Home) & Takeaway only
  const enabledOrderTypes = React.useMemo(() => {
    const types: Array<"DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY"> = [];
    if (table) {
      if (restaurant.isDineInEnabled !== false) types.push("DINE_IN");
      return types;
    }
    if (restaurant.isDeliveryEnabled === true) types.push("ROOM_DELIVERY");
    if (restaurant.isTakeawayEnabled !== false) types.push("TAKEAWAY");
    return types;
  }, [table, restaurant.isDineInEnabled, restaurant.isTakeawayEnabled, restaurant.isDeliveryEnabled]);

  const orderingEnabled =
    restaurant.menuMode !== "VIEW_ONLY" && enabledOrderTypes.length > 0;

  // Cart & Ordering States
  const [cart, setCart] = React.useState<Record<string, CartEntry>>({});
  const [orderModalOpen, setOrderModalOpen] = React.useState(false);
  const [submittingOrder, setSubmittingOrder] = React.useState(false);
  const [orderType, setOrderType] = React.useState<"DINE_IN" | "TAKEAWAY" | "ROOM_DELIVERY">(
    () => {
      if (!table && initialMode && enabledOrderTypes.includes(initialMode)) {
        return initialMode;
      }
      return enabledOrderTypes[0] ?? "DINE_IN";
    }
  );
  const [deliveryAddress, setDeliveryAddress] = React.useState("");
  const [deliveryNotes, setDeliveryNotes] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [editingGuestContact, setEditingGuestContact] = React.useState(false);
  const [orderNotes, setOrderNotes] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<"CASH_AT_COUNTER" | "UPI_ONLINE">(
    () => {
      const startType =
        !table && initialMode && enabledOrderTypes.includes(initialMode)
          ? initialMode
          : enabledOrderTypes[0] ?? "DINE_IN";
      if (startType === "ROOM_DELIVERY" && restaurant.upiId?.trim()) {
        return "UPI_ONLINE";
      }
      return "CASH_AT_COUNTER";
    }
  );

  // Automatically default to Pay Online (UPI) when switching to Delivery if merchant UPI is configured
  React.useEffect(() => {
    if (orderType === "ROOM_DELIVERY" && restaurant.upiId?.trim()) {
      setPaymentMethod("UPI_ONLINE");
    }
  }, [orderType, restaurant.upiId]);

  // Active Placed Orders Tracking (server-hydrated for active table sessions + sessionStorage fallback)
  const [placedOrders, setPlacedOrders] = React.useState<ActiveOrder[]>([]);
  const [activeSessionToken, setActiveSessionToken] = React.useState<string | null>(null);
  const orderIdempotencyKeyRef = React.useRef<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null);
  const [orderStatusOpen, setOrderStatusOpen] = React.useState(false);
  const [upiQrDataUrl, setUpiQrDataUrl] = React.useState<string | null>(null);
  const [showQrOnScreen, setShowQrOnScreen] = React.useState(false);
  const [upiRefInput, setUpiRefInput] = React.useState("");
  const [copiedUpi, setCopiedUpi] = React.useState(false);
  const [payingNow, setPayingNow] = React.useState(false);
  const dishThumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const selectedDishPhotos = React.useMemo(() => {
    if (!selectedDish) return [] as string[];
    return [
      ...(selectedDish.imageUrl ? [selectedDish.imageUrl] : []),
      ...(selectedDish.galleryImages || []),
    ];
  }, [selectedDish]);

  React.useEffect(() => {
    dishThumbRefs.current[activeDishPhotoIdx]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activeDishPhotoIdx]);

  React.useEffect(() => {
    if (!photoViewerOpen || selectedDishPhotos.length === 0) return;
    const total = selectedDishPhotos.length;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setPhotoViewerOpen(false);
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const direction = event.key === "ArrowLeft" ? -1 : 1;
        setActiveDishPhotoIdx((current) => (current + direction + total) % total);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [photoViewerOpen, selectedDishPhotos.length]);

  // Restore saved delivery info from localStorage
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedAddr = window.localStorage.getItem("tablory_delivery_address");
      const savedPhone = window.localStorage.getItem("tablory_delivery_phone");
      const savedName = window.localStorage.getItem("tablory_delivery_name");
      if (savedAddr) setDeliveryAddress(savedAddr);
      if (savedPhone) setCustomerPhone(savedPhone);
      if (savedName) setCustomerName(savedName);
    } catch { }
  }, []);

  const sessionStorageKey = React.useMemo(
    () => `tablory_orders:${restaurant.slug}:${table?.id || "general"}`,
    [restaurant.slug, table?.id]
  );

  // Restore only still-active (unsettled / in-progress) orders from sessionStorage on load
  React.useEffect(() => {
    if (isPreview || typeof window === "undefined") return;
    try {
      const raw = window.sessionStorage.getItem(sessionStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ActiveOrder[];
        const liveOnly = Array.isArray(parsed)
          ? parsed.filter(
              (o) =>
                o.status !== "CANCELLED" &&
                !(o.status === "COMPLETED" && o.paymentStatus === "PAID")
            )
          : [];
        if (liveOnly.length > 0) {
          setPlacedOrders(liveOnly);
          setSelectedOrderId(liveOnly[0].id);
        } else {
          window.sessionStorage.removeItem(sessionStorageKey);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [sessionStorageKey, isPreview]);

  React.useEffect(() => {
    if (isPreview || typeof window === "undefined") return;
    try {
      const liveOnly = placedOrders.filter(
        (o) =>
          o.status !== "CANCELLED" &&
          !(o.status === "COMPLETED" && o.paymentStatus === "PAID")
      );
      if (liveOnly.length > 0) {
        window.sessionStorage.setItem(sessionStorageKey, JSON.stringify(liveOnly));
      } else {
        window.sessionStorage.removeItem(sessionStorageKey);
      }
    } catch {
      // ignore storage errors
    }
  }, [placedOrders, sessionStorageKey, isPreview]);

  // Reset idempotency key whenever the cart contents change so each distinct checkout attempt is uniquely keyed
  const cartSignature = React.useMemo(
    () =>
      Object.values(cart)
        .map((c) => `${c.lineKey}:${c.quantity}:${c.notes || ""}`)
        .sort()
        .join("|"),
    [cart]
  );

  React.useEffect(() => {
    orderIdempotencyKeyRef.current = null;
  }, [cartSignature, orderType]);

  // Hydrate active table session from the server so refresh, new tabs, and other diners
  // at the same table share the same running bill without relying solely on sessionStorage.
  React.useEffect(() => {
    if (isPreview || !orderingEnabled || !table?.token) return;
    let cancelled = false;

    async function hydrateActiveSession() {
      try {
        const res = await fetch(
          `/api/public/table-session?slug=${encodeURIComponent(restaurant.slug)}&tableToken=${encodeURIComponent(table!.token!)}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          session?: {
            sessionToken: string;
            orders: ActiveOrder[];
          } | null;
        };
        if (cancelled) return;

        if (data.session && Array.isArray(data.session.orders)) {
          setActiveSessionToken(data.session.sessionToken);
          setPlacedOrders(data.session.orders);
          setSelectedOrderId((prev) =>
            prev && data.session!.orders.some((o) => o.id === prev)
              ? prev
              : (data.session!.orders[0]?.id ?? null)
          );
        } else {
          // Staff closed/settled the prior session (or fresh table): clear any stale cached orders
          setActiveSessionToken(null);
          setPlacedOrders([]);
          setSelectedOrderId(null);
          try {
            window.sessionStorage.removeItem(sessionStorageKey);
          } catch { }
        }
      } catch {
        // Silent fallback to sessionStorage cache on transient offline load
      }
    }

    void hydrateActiveSession();
    return () => {
      cancelled = true;
    };
  }, [isPreview, orderingEnabled, restaurant.slug, table, sessionStorageKey]);

  const activeOrder = React.useMemo(
    () =>
      placedOrders.find((o) => o.id === selectedOrderId) ||
      placedOrders[0] ||
      null,
    [placedOrders, selectedOrderId]
  );

  const runningTableBill = React.useMemo(() => {
    let totalAmount = 0;
    let paidAmount = 0;
    let orderCount = 0;
    for (const ord of placedOrders) {
      if (ord.status === "CANCELLED") continue;
      orderCount += 1;
      totalAmount += Number(ord.totalAmount || 0);
      if (ord.paymentStatus === "PAID") {
        paidAmount += Number(ord.totalAmount || 0);
      }
    }
    return {
      totalAmount: Number(totalAmount.toFixed(2)),
      paidAmount: Number(paidAmount.toFixed(2)),
      pendingAmount: Math.max(0, Number((totalAmount - paidAmount).toFixed(2))),
      orderCount,
    };
  }, [placedOrders]);

  // Track already-ordered quantities across active (non-cancelled, non-completed) table rounds
  const orderedQtyByName = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const ord of placedOrders) {
      if (ord.status === "CANCELLED" || ord.status === "COMPLETED") continue;
      for (const it of ord.items || []) {
        const key = it.name.trim().toLowerCase();
        map.set(key, (map.get(key) || 0) + it.quantity);
      }
    }
    return map;
  }, [placedOrders]);

  const duplicateCartItems = React.useMemo(
    () =>
      Object.values(cart).filter(
        (entry) => (orderedQtyByName.get(entry.item.name.trim().toLowerCase()) || 0) > 0
      ),
    [cart, orderedQtyByName]
  );

  const rawAccent = restaurant.primaryColor;
  const accent = !rawAccent || rawAccent.toUpperCase() === "#2563EB" ? "#E15A2B" : rawAccent;
  const template = restaurant.template || "MODERN";

  const nonEmptyCategories = React.useMemo(() => {
    const tz = restaurant.timezone || "Asia/Kolkata";
    return categories
      .filter((c) => c.menuItems.length > 0)
      .map((cat) => {
        const catTr = cat.translations?.find(
          (t) => t.languageCode === selectedLanguage
        );
        const catAvailableNow = isCategoryAvailableNow(
          cat.availableFrom,
          cat.availableUntil,
          tz
        );
        return {
          ...cat,
          name: catTr?.name || cat.name,
          description: catTr?.description ?? cat.description,
          menuItems: cat.menuItems.map((item) => {
            const itemTr = item.translations?.find(
              (t) => t.languageCode === selectedLanguage
            );
            const variantLabels =
              itemTr?.variantsJson &&
                typeof itemTr.variantsJson === "object" &&
                !Array.isArray(itemTr.variantsJson)
                ? (itemTr.variantsJson as Record<string, string>)
                : null;
            const modifierLabels =
              itemTr?.modifiersJson &&
                typeof itemTr.modifiersJson === "object" &&
                !Array.isArray(itemTr.modifiersJson)
                ? (itemTr.modifiersJson as Record<
                  string,
                  { name?: string; options?: Record<string, string> }
                >)
                : null;

            const localizedVariants =
              variantLabels && item.variants
                ? item.variants.map((v) => ({
                  ...v,
                  label: variantLabels[v.id] || v.label,
                }))
                : item.variants;

            const localizedModifierGroups =
              modifierLabels && item.modifierGroups
                ? item.modifierGroups.map((g) => {
                  const trG = modifierLabels[g.id];
                  if (!trG) return g;
                  return {
                    ...g,
                    name: trG.name || g.name,
                    options: g.options.map((opt) => ({
                      ...opt,
                      label: trG.options?.[opt.id] || opt.label,
                    })),
                  };
                })
                : item.modifierGroups;

            return {
              ...item,
              name: itemTr?.name || item.name,
              description: itemTr?.description ?? item.description,
              isAvailable: item.isAvailable && catAvailableNow,
              variants: localizedVariants,
              modifierGroups: localizedModifierGroups,
            };
          }),
        };
      });
  }, [categories, selectedLanguage, restaurant.timezone]);

  const allItemsFlat = React.useMemo(
    () =>
      nonEmptyCategories.flatMap((cat) =>
        cat.menuItems.map((item) => ({ ...item, categoryName: cat.name }))
      ),
    [nonEmptyCategories]
  );

  const vegCount = React.useMemo(
    () => allItemsFlat.filter((i) => i.dietaryType === "VEG").length,
    [allItemsFlat]
  );
  const isPureVeg = allItemsFlat.length > 0 && vegCount === allItemsFlat.length;

  const shortlistedItems = React.useMemo(
    () => allItemsFlat.filter((i) => shortlistIds.includes(i.id)),
    [allItemsFlat, shortlistIds]
  );

  const shortlistTotal = React.useMemo(
    () => shortlistedItems.reduce((sum, i) => sum + i.price, 0),
    [shortlistedItems]
  );

  // Cart calculations
  const cartEntries = React.useMemo(() => Object.values(cart), [cart]);
  const cartItemCount = React.useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.quantity, 0),
    [cartEntries]
  );
  const cartSubtotal = React.useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.unitPrice * e.quantity, 0),
    [cartEntries]
  );

  function addConfiguredItemToCart(
    item: PublicMenuItem,
    selection?: {
      variant: MenuItemVariant | null;
      addons: OrderItemAddonSnapshot[];
      unitPrice: number;
    }
  ) {
    const variant = selection?.variant ?? null;
    const addons = selection?.addons ?? [];
    const unitPrice = selection?.unitPrice ?? item.price;
    const lineKey = buildCartLineKey(
      item.id,
      variant?.id,
      addons.map((a) => a.optionId)
    );
    const alreadyOrdered = orderedQtyByName.get(item.name.trim().toLowerCase()) || 0;

    setCart((prev) => {
      const existing = prev[lineKey];
      const quantity = (existing?.quantity || 0) + 1;
      return {
        ...prev,
        [lineKey]: {
          lineKey,
          item,
          quantity,
          unitPrice,
          variant,
          addons,
          notes: existing?.notes || "",
        },
      };
    });

    const displayTitle = variant ? `${item.name} (${variant.label})` : item.name;
    if (alreadyOrdered > 0) {
      toast.warning(`Already ordered ×${alreadyOrdered} ${item.name} on this table`, {
        description: "Added 1 more to your new round. Remove in cart if accidental.",
      });
    } else {
      toast.success(`Added ${displayTitle} to order`);
    }
  }

  function addToCart(item: PublicMenuItem) {
    if (!item.isAvailable) {
      toast.error(`${item.name} is currently sold out`);
      return;
    }
    const hasOptions =
      (item.variants?.length ?? 0) > 0 || (item.modifierGroups?.length ?? 0) > 0;
    if (hasOptions) {
      setCustomizingDish(item);
      return;
    }
    addConfiguredItemToCart(item);
  }

  function updateCartQuantity(lineKey: string, delta: number) {
    setCart((prev) => {
      const existing = prev[lineKey];
      if (!existing) return prev;
      const newQty = existing.quantity + delta;
      if (newQty <= 0) {
        const copy = { ...prev };
        delete copy[lineKey];
        return copy;
      }
      return {
        ...prev,
        [lineKey]: { ...existing, quantity: newQty },
      };
    });
  }

  function removeFromCart(lineKey: string) {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[lineKey];
      return copy;
    });
  }

  const activeUpiUri = React.useMemo(() => {
    if (!activeOrder || !restaurant.upiId?.trim()) return null;
    return `upi://pay?pa=${encodeURIComponent(restaurant.upiId.trim())}&pn=${encodeURIComponent(
      restaurant.name
    )}&am=${activeOrder.totalAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(
      `Order ${activeOrder.orderNumber}`
    )}`;
  }, [activeOrder, restaurant.name, restaurant.upiId]);

  // Generate UPI QR code ONLY when restaurant has a real merchant UPI ID configured
  React.useEffect(() => {
    let cancelled = false;
    if (
      activeOrder &&
      activeOrder.paymentMethod === "UPI_ONLINE" &&
      activeOrder.paymentStatus !== "PAID" &&
      activeUpiUri
    ) {
      import("qrcode")
        .then(({ default: QRCode }) => {
          if (!cancelled) {
            QRCode.toDataURL(activeUpiUri, { width: 220, margin: 1 })
              .then((url) => {
                if (!cancelled) setUpiQrDataUrl(url);
              })
              .catch(console.error);
          }
        })
        .catch(console.error);
    } else {
      setUpiQrDataUrl(null);
    }
    return () => {
      cancelled = true;
    };
  }, [activeOrder, activeUpiUri]);

  // Real-time live sync for ALL active orders (table session rounds OR standalone delivery/takeaway)
  const hasLiveOrders = React.useMemo(
    () =>
      placedOrders.some(
        (o) => o.status !== "COMPLETED" && o.status !== "CANCELLED"
      ),
    [placedOrders]
  );

  React.useEffect(() => {
    if (!hasLiveOrders) return;

    const notifyTransitions = (prevList: ActiveOrder[], incomingList: ActiveOrder[]) => {
      const prevById = new Map(prevList.map((o) => [o.id, o]));
      for (const nextOrd of incomingList) {
        const prevOrd = prevById.get(nextOrd.id);
        if (!prevOrd) continue;
        if (prevOrd.status !== nextOrd.status) {
          const s = nextOrd.status;
          const orderNum = nextOrd.orderNumber;
          const tableStr = table ? `Table ${table.tableNumber}` : "your order";
          if (s === "CONFIRMED") {
            chimeEngine.playStatusPing();
            toast.success(`Kitchen Confirmed Order #${orderNum}`, {
              description: `Staff confirmed your dishes for ${tableStr}.`,
              duration: 5000,
            });
          } else if (s === "PREPARING") {
            chimeEngine.playStatusPing();
            toast.info(`Chef Started Preparing Order #${orderNum}`, {
              description: "Your food is now being prepared fresh in the kitchen.",
              duration: 6000,
            });
          } else if (s === "OUT_FOR_DELIVERY") {
            chimeEngine.playOrderBell();
            toast.success(`Order #${orderNum} Out for Delivery! 🛵`, {
              description: "Your order is on the way to your location. Please keep phone handy.",
              duration: 8000,
            });
          } else if (s === "SERVED") {
            chimeEngine.playOrderBell();
            toast.success(`Order #${orderNum} Served!`, {
              description: `Your food has arrived at ${tableStr}. Enjoy your meal!`,
              duration: 7000,
            });
          } else if (s === "COMPLETED") {
            chimeEngine.playPaymentChime();
            toast.success("Order Complete", {
              description: `Thank you for dining at ${restaurant.name}!`,
              duration: 7000,
            });
          } else if (s === "CANCELLED") {
            toast.error(`Order #${orderNum} Cancelled`, {
              description: "Please speak with the restaurant staff for assistance.",
            });
          }
        }
        if (prevOrd.paymentStatus !== "PAID" && nextOrd.paymentStatus === "PAID") {
          chimeEngine.playPaymentChime();
          toast.success(`Payment Verified for #${nextOrd.orderNumber}`, {
            description: "Staff confirmed your payment.",
            duration: 5000,
          });
        }
      }
    };

    const pollStatus = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      try {
        if (table && table.token) {
          const res = await fetch(
            `/api/public/table-session?slug=${encodeURIComponent(restaurant.slug)}&tableToken=${encodeURIComponent(table.token)}`,
            { cache: "no-store" }
          );
          if (!res.ok) return;
          const data = await res.json();
          if (data.session && Array.isArray(data.session.orders)) {
            setActiveSessionToken(data.session.sessionToken);
            setPlacedOrders((prevList) => {
              const prevById = new Map(prevList.map((o) => [o.id, o]));
              const merged = (data.session.orders as ActiveOrder[]).map((incoming) => ({
                ...prevById.get(incoming.id),
                ...incoming,
                trackingToken:
                  incoming.trackingToken || prevById.get(incoming.id)?.trackingToken,
              }));
              notifyTransitions(prevList, merged);
              return merged;
            });
          } else if (data.session === null) {
            // Session was settled and closed by staff — clear guest tracker & storage immediately
            setActiveSessionToken(null);
            setPlacedOrders([]);
            setSelectedOrderId(null);
            setOrderStatusOpen(false);
            try {
              window.sessionStorage.removeItem(sessionStorageKey);
            } catch {}
            chimeEngine.playPaymentChime();
            toast.success("Bill settled & closed", {
              description: `Thank you for dining at ${restaurant.name}!`,
              duration: 5000,
            });
          }
          return;
        }

        // Standalone Delivery / Takeaway order polling (preserve trackingToken!)
        if (!activeOrder || !activeOrder.trackingToken) return;
        const polledId = activeOrder.id;
        const polledToken = activeOrder.trackingToken;
        const res = await fetch(`/api/public/orders/${polledId}`, {
          cache: "no-store",
          headers: { "x-order-token": polledToken },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.order) {
          setPlacedOrders((prevList) => {
            const nextList = prevList.map((ord) =>
              ord.id === polledId
                ? {
                  ...ord,
                  ...data.order,
                  trackingToken: data.order.trackingToken || ord.trackingToken,
                }
                : ord
            );
            notifyTransitions(prevList, nextList);
            return nextList;
          });
        }
      } catch {
        // silent retry on transient network glitch
      }
    };

    void pollStatus();
    const interval = setInterval(pollStatus, 4000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void pollStatus();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hasLiveOrders, activeOrder?.id, activeOrder?.trackingToken, restaurant.slug, restaurant.name, table]);

  async function handlePlaceOrder() {
    if (!orderingEnabled || cartEntries.length === 0) return;

    const requiresContact = orderType === "ROOM_DELIVERY" || orderType === "TAKEAWAY";
    if (requiresContact && !customerName.trim()) {
      toast.error("Please enter your name so staff can identify your order.");
      return;
    }

    let cleanPhone = customerPhone.trim();
    if (requiresContact || cleanPhone.length > 0) {
      const phoneValidation = validateAndNormalizeIndianPhone(cleanPhone);
      if (!phoneValidation.isValid) {
        toast.error(phoneValidation.error || "Please enter a valid 10-digit Indian mobile number.");
        return;
      }
      cleanPhone = phoneValidation.normalized;
    }

    if (orderType === "ROOM_DELIVERY") {
      if (!deliveryAddress.trim() || deliveryAddress.trim().length < 3) {
        toast.error("Please provide your Hostel/Building name and Room/Door number.");
        return;
      }
      // Save for 1-click repeat orders
      try {
        window.localStorage.setItem("tablory_delivery_address", deliveryAddress.trim());
        window.localStorage.setItem("tablory_delivery_phone", cleanPhone);
        if (customerName.trim()) window.localStorage.setItem("tablory_delivery_name", customerName.trim());
      } catch { }
    }

    setSubmittingOrder(true);
    try {
      if (!orderIdempotencyKeyRef.current) {
        const rand =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        orderIdempotencyKeyRef.current = `ord_${rand}`;
      }

      const payload = {
        restaurantSlug: restaurant.slug,
        tableToken: orderType === "DINE_IN" ? (table?.token || null) : null,
        sessionToken: orderType === "DINE_IN" ? activeSessionToken : null,
        idempotencyKey: orderIdempotencyKeyRef.current,
        orderType,
        customerName: customerName.trim() || null,
        customerPhone: cleanPhone || null,
        deliveryAddress: orderType === "ROOM_DELIVERY" ? deliveryAddress.trim() : null,
        deliveryNotes: orderType === "ROOM_DELIVERY" ? deliveryNotes.trim() || null : null,
        paymentMethod,
        notes: orderNotes.trim() || null,
        items: cartEntries.map((e) => ({
          menuItemId: e.item.id,
          variantId: e.variant?.id ?? null,
          selectedAddons: (e.addons ?? []).map((a) => ({
            groupId: a.groupId,
            optionId: a.optionId,
          })),
          quantity: e.quantity,
          notes: e.notes || null,
        })),
      };

      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to place order");
      }

      chimeEngine.playOrderBell();
      const channelInfo =
        orderType === "ROOM_DELIVERY"
          ? "Delivery"
          : orderType === "TAKEAWAY"
            ? "Takeaway"
            : table
              ? `Table ${table.tableNumber}`
              : "Dine-in";
      toast.success(`Order #${data.order.orderNumber} Placed!`, {
        description: `Sent to the kitchen for ${channelInfo} (${cartEntries.length} dishes · ${formatCurrency(Number(data.order.totalAmount), restaurant.currency)})`,
        duration: 7000,
      });

      const savedOrder: ActiveOrder = {
        ...data.order,
        trackingToken: data.trackingToken || data.order?.trackingToken,
      };
      if (data.sessionToken) {
        setActiveSessionToken(data.sessionToken);
      }
      orderIdempotencyKeyRef.current = null;
      setPlacedOrders((prev) => [
        savedOrder,
        ...prev.filter((existing) => existing.id !== savedOrder.id),
      ]);
      setSelectedOrderId(data.order.id);
      setCart({});
      setOrderNotes("");
      setUpiRefInput("");
      setShowQrOnScreen(false);
      setOrderModalOpen(false);
      setOrderStatusOpen(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to place order");
    } finally {
      setSubmittingOrder(false);
    }
  }

  async function handleCopyUpiId() {
    if (!restaurant.upiId?.trim()) return;
    try {
      await navigator.clipboard.writeText(restaurant.upiId.trim());
      setCopiedUpi(true);
      toast.success("UPI ID copied");
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      toast.error("Could not copy UPI ID");
    }
  }

  async function handleNotifyUpiPaid() {
    if (!activeOrder) return;
    setPayingNow(true);
    try {
      const res = await fetch(`/api/public/orders/${activeOrder.id}/pay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeOrder.trackingToken ? { "x-order-token": activeOrder.trackingToken } : {}),
        },
        body: JSON.stringify({
          paymentMethod: "UPI_ONLINE",
          transactionRef: upiRefInput.trim() || undefined,
          trackingToken: activeOrder.trackingToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not record payment");

      setPlacedOrders((prev) =>
        prev.map((ord) =>
          ord.id === activeOrder.id
            ? {
              ...ord,
              paymentMethod: "UPI_ONLINE",
              paymentStatus: data.order?.paymentStatus || ord.paymentStatus,
              notes: data.order?.notes ?? ord.notes,
            }
            : ord
        )
      );
      chimeEngine.playStatusPing();
      toast.success("Payment Sent for Staff Verification", {
        description: "Show your UPI confirmation if asked — staff will mark it Paid shortly.",
        duration: 6000,
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Payment update failed");
    } finally {
      setPayingNow(false);
    }
  }

  const filteredCategories = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return nonEmptyCategories
      .filter((c) => activeCategoryId === "ALL" || c.id === activeCategoryId)
      .map((cat) => {
        const filtered = cat.menuItems.filter((item) => {
          const matchesDiet =
            dietFilter === "ALL" || item.dietaryType === dietFilter;
          const matchesTag =
            tagFilter === "ALL" || Boolean(item.tags?.includes(tagFilter));
          const matchesAvailability = !hideSoldOut || item.isAvailable;
          const matchesSearch =
            !q ||
            item.name.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q) ||
            (item.description && item.description.toLowerCase().includes(q)) ||
            Boolean(
              item.translations?.some(
                (t) =>
                  t.name.toLowerCase().includes(q) ||
                  (t.description && t.description.toLowerCase().includes(q))
              )
            );
          return matchesDiet && matchesTag && matchesAvailability && matchesSearch;
        });

        const sorted =
          sortBy === "PRICE_ASC"
            ? [...filtered].sort((a, b) => a.price - b.price)
            : sortBy === "PRICE_DESC"
              ? [...filtered].sort((a, b) => b.price - a.price)
              : filtered;

        return { ...cat, menuItems: sorted };
      })
      .filter((cat) => cat.menuItems.length > 0);
  }, [nonEmptyCategories, activeCategoryId, dietFilter, tagFilter, hideSoldOut, search, sortBy]);

  const totalVisibleItems = React.useMemo(
    () => filteredCategories.reduce((sum, c) => sum + c.menuItems.length, 0),
    [filteredCategories]
  );

  const locationLine = [restaurant.address, restaurant.city, restaurant.state]
    .filter(Boolean)
    .join(", ");

  function toggleShortlist(itemId: string, itemName: string) {
    setShortlistIds((prev) => {
      const exists = prev.includes(itemId);
      if (exists) {
        toast.info(`Removed ${itemName} from your table shortlist`);
        return prev.filter((id) => id !== itemId);
      }
      toast.success(`Saved ${itemName} to your table shortlist`);
      return [...prev, itemId];
    });
  }

  async function handleShare() {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : `/menu/${restaurant.slug}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: `${restaurant.name} — Digital Menu`,
          text: `Explore the digital menu of ${restaurant.name}`,
          url: shareUrl,
        });
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Menu link copied to clipboard");
      }
    } catch {
      // User cancelled native share sheet
    }
  }

  function changeDishPhoto(direction: number) {
    const total = selectedDishPhotos.length;
    if (!total) return;
    setActiveDishPhotoIdx((current) => (current + direction + total) % total);
  }

  function getCategoryPreview(category: PublicMenuCategory): string | null {
    for (const item of category.menuItems) {
      if (item.imageUrl) return item.imageUrl;
      if (item.galleryImages?.length) return item.galleryImages[0];
    }
    return null;
  }

  function jumpToCategory(catId: string) {
    setActiveCategoryId("ALL");
    setMenuDrawerOpen(false);
    setTimeout(() => {
      const el = document.getElementById(`menu-cat-${catId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 60);
  }

  const isClassic = template === "CLASSIC";
  const isMinimal = template === "MINIMAL";

  return (
    <div
      dir={isRtlLanguage(selectedLanguage) ? "rtl" : "ltr"}
      className={cn(
        "min-h-screen overflow-x-clip pb-28",
        isClassic
          ? "bg-[#FAF7F2] text-stone-900"
          : isMinimal
            ? "bg-white text-slate-900"
            : "bg-slate-50 text-slate-900",
        isPreview && "min-h-0 pb-12"
      )}
    >
      {/* Editorial Hero Header */}
      <header className="relative">
        {/* Cover Banner (compact on 320x538 screens so dishes appear above the fold) */}
        {/* Optional Real Cover Photo ONLY (no artificial gradient bloat when unconfigured) */}
        {restaurant.coverImageUrl && !isMinimal && (
          <div className="relative h-32 w-full overflow-hidden sm:h-48">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={restaurant.coverImageUrl}
              alt={restaurant.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/25" />
            <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/70 active:scale-95 cursor-pointer"
                aria-label="Share Menu"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/70 active:scale-95 cursor-pointer"
                aria-label="Restaurant Details"
              >
                <Info className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Restaurant Identity Header — Compact, food-first, table context shown ONCE */}
        <div
          className={cn(
            "relative mx-auto max-w-2xl px-4 z-20",
            restaurant.coverImageUrl && !isMinimal
              ? "-mt-6 sm:-mt-8"
              : "pt-[max(0.875rem,env(safe-area-inset-top))] pb-1"
          )}
        >
          <div
            className={cn(
              isMinimal
                ? "py-2"
                : restaurant.coverImageUrl
                  ? "rounded-2xl border border-[#E7E2DD] bg-white p-4 shadow-sm sm:p-5"
                  : "rounded-2xl border border-[#E7E2DD] bg-white p-4 sm:p-5",
              isClassic && !isMinimal && "border-stone-200 bg-[#FAF7F2]"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={cn(
                    "relative flex shrink-0 items-center justify-center overflow-hidden border bg-white",
                    isMinimal
                      ? "h-11 w-11 rounded-xl border-[#E7E2DD]"
                      : restaurant.coverImageUrl
                        ? "-mt-9 h-14 w-14 rounded-2xl border-2 border-white shadow-sm sm:-mt-11 sm:h-16 sm:w-16"
                        : "h-12 w-12 rounded-xl border-[#E7E2DD] sm:h-14 sm:w-14",
                    isClassic && "rounded-full border-stone-200"
                  )}
                >
                  {restaurant.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={restaurant.logoUrl}
                      alt={restaurant.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-full w-full items-center justify-center text-lg font-bold text-white"
                      style={{ backgroundColor: accent }}
                    >
                      {restaurant.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <h1
                    className={cn(
                      "line-clamp-2 break-words font-bold tracking-tight text-[#18181B] leading-tight",
                      isMinimal
                        ? "text-lg sm:text-xl"
                        : isClassic
                          ? "font-serif text-xl sm:text-2xl tracking-normal text-stone-900"
                          : "text-lg sm:text-2xl"
                    )}
                  >
                    {restaurant.name}
                  </h1>
                  {locationLine && (
                    <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-[#78716C]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#78716C]" />
                      <span className="truncate">{locationLine}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Compact Utility Controls when no cover image is rendered */}
              {(!restaurant.coverImageUrl || isMinimal) && (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] sm:min-h-0 sm:min-w-0 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E] active:scale-95 cursor-pointer"
                    aria-label="Share Menu"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setInfoOpen(true)}
                    className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] sm:min-h-0 sm:min-w-0 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#E7E2DD] bg-[#FAF8F5] text-[#57534E] active:scale-95 cursor-pointer"
                    aria-label="Restaurant Details"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {restaurant.description && !isMinimal && (
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#57534E] line-clamp-2">
                {restaurant.description}
              </p>
            )}

            {/* Single Contextual Meta Strip (Table / Online Channel + Pure Veg) */}
            {(table || (!table && orderingEnabled) || isPureVeg) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {table ? (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: `${accent}12`,
                      borderColor: `${accent}30`,
                      color: accent,
                    }}
                  >
                    <Utensils className="h-3.5 w-3.5" />
                    <span>{`Table ${table.tableNumber}`}</span>
                    {table.label && (
                      <span className="opacity-80 font-medium">· {table.label}</span>
                    )}
                  </span>
                ) : orderingEnabled ? (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: `${accent}12`,
                      borderColor: `${accent}30`,
                      color: accent,
                    }}
                  >
                    {orderType === "ROOM_DELIVERY" ? (
                      <MapPin className="h-3.5 w-3.5" />
                    ) : (
                      <ShoppingBag className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {initialMode === "ROOM_DELIVERY" && enabledOrderTypes.includes("ROOM_DELIVERY")
                        ? "Delivery Menu"
                        : initialMode === "TAKEAWAY" && enabledOrderTypes.includes("TAKEAWAY")
                          ? "Takeaway Menu"
                          : enabledOrderTypes.includes("ROOM_DELIVERY") && enabledOrderTypes.includes("TAKEAWAY")
                            ? "Delivery & Takeaway"
                            : enabledOrderTypes.includes("ROOM_DELIVERY")
                              ? "Delivery Menu"
                              : "Takeaway Menu"}
                    </span>
                  </span>
                ) : null}
                {isPureVeg && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    Pure Veg
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Sticky Interactive Filter Bar */}
      <div className="sticky top-0 z-30 mt-3 sm:mt-4 border-y border-slate-200/80 bg-white/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto max-w-2xl px-3 sm:px-4 py-2 sm:py-3 space-y-2 sm:space-y-3">
          {/* Search Input & Filter Pills */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Search dishes"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes..."
                className="h-9 sm:h-10 w-full rounded-xl bg-slate-100 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:bg-slate-200/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/20"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Flipkart-Style Native Sort Pill Trigger (No Raw <select>) */}
            <button
              type="button"
              onClick={() => setSortSheetOpen(true)}
              aria-label="Sort dishes"
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all active:scale-95 cursor-pointer",
                sortBy !== "RECOMMENDED"
                  ? "border-[#E15A2B] bg-[#E15A2B]/10 text-[#C94A1E]"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                {sortBy === "PRICE_ASC"
                  ? "Low–High"
                  : sortBy === "PRICE_DESC"
                    ? "High–Low"
                    : "Sort"}
              </span>
            </button>
          </div>

          {/* Native Sort Bottom Sheet */}
          <Dialog open={sortSheetOpen} onOpenChange={setSortSheetOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Sort Menu</DialogTitle>
                <DialogDescription>Choose how dishes are ordered</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 pt-1">
                {(
                  [
                    { id: "RECOMMENDED", label: "Featured & Recommended", sub: "Chef's curated menu order" },
                    { id: "PRICE_ASC", label: "Price: Low to High", sub: "Most budget-friendly dishes first" },
                    { id: "PRICE_DESC", label: "Price: High to Low", sub: "Signature & premium dishes first" },
                  ] as const
                ).map((opt) => {
                  const active = sortBy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSortBy(opt.id);
                        setSortSheetOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all active:scale-[0.98] cursor-pointer",
                        active
                          ? "border-[#E15A2B] bg-[#E15A2B]/8"
                          : "border-stone-200/85 bg-white hover:bg-stone-50"
                      )}
                    >
                      <div>
                        <p className={cn("text-sm font-bold", active ? "text-[#C94A1E]" : "text-stone-900")}>
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-stone-500">{opt.sub}</p>
                      </div>
                      {active && <Check className="h-4 w-4 text-[#E15A2B] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </DialogContent>
          </Dialog>

          {/* Dietary Filters */}
          <div className="flex min-w-0 max-w-full items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setDietFilter("ALL")}
              className={cn(
                "min-h-[38px] sm:min-h-[32px] rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0",
                dietFilter === "ALL"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              All Dishes
            </button>
            <button
              type="button"
              onClick={() => setDietFilter((prev) => (prev === "VEG" ? "ALL" : "VEG"))}
              className={cn(
                "inline-flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0 border",
                dietFilter === "VEG"
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-emerald-700 hover:bg-emerald-50"
              )}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Veg Only
            </button>
            <button
              type="button"
              onClick={() => setDietFilter((prev) => (prev === "NON_VEG" ? "ALL" : "NON_VEG"))}
              className={cn(
                "inline-flex min-h-[38px] sm:min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0 border",
                dietFilter === "NON_VEG"
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-slate-200 bg-white text-red-700 hover:bg-red-50"
              )}
            >
              <span className="h-2 w-2 rounded-full bg-red-600" />
              Non-Veg
            </button>
            <button
              type="button"
              onClick={() => setHideSoldOut((prev) => !prev)}
              className={cn(
                "min-h-[38px] sm:min-h-[32px] rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer shrink-0 border",
                hideSoldOut
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              )}
            >
              {hideSoldOut ? "✓ In-Stock Only" : "Hide Sold Out"}
            </button>
            {allItemsFlat.some((i) => i.tags?.includes("BESTSELLER")) && (
              <button
                type="button"
                onClick={() =>
                  setTagFilter((prev) => (prev === "BESTSELLER" ? "ALL" : "BESTSELLER"))
                }
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer shrink-0 border",
                  tagFilter === "BESTSELLER"
                    ? "border-amber-600 bg-amber-600 text-white"
                    : "border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100"
                )}
              >
                ★ Bestsellers
              </button>
            )}
            {allItemsFlat.some((i) => i.tags?.includes("JAIN")) && (
              <button
                type="button"
                onClick={() =>
                  setTagFilter((prev) => (prev === "JAIN" ? "ALL" : "JAIN"))
                }
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer shrink-0 border",
                  tagFilter === "JAIN"
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
                )}
              >
                Jain
              </button>
            )}
            {availableLanguages.length > 1 && (
              <div
                role="group"
                aria-label="Menu language"
                className="ml-auto inline-flex shrink-0 items-center rounded-full border border-slate-200 bg-white p-0.5"
              >
                {availableLanguages.map((code) => {
                  const info = getLanguageInfo(code);
                  const active = selectedLanguage === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSelectedLanguage(code)}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold transition cursor-pointer",
                        active
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {info.nativeLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category Tabs Pill Bar */}
          {nonEmptyCategories.length > 1 && (
            <div className="flex min-w-0 max-w-full items-center gap-1.5 overflow-x-auto pt-1 pb-1 scrollbar-none border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveCategoryId("ALL")}
                className={cn(
                  "min-h-[38px] sm:min-h-[34px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer border",
                  activeCategoryId === "ALL"
                    ? "text-white border-transparent shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
                style={
                  activeCategoryId === "ALL" ? { backgroundColor: accent } : undefined
                }
              >
                Full Menu ({allItemsFlat.length})
              </button>
              {nonEmptyCategories.map((cat) => {
                const preview = getCategoryPreview(cat);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategoryId(cat.id)}
                    className={cn(
                      "inline-flex min-h-[38px] sm:min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                      activeCategoryId === cat.id
                        ? "text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    )}
                    style={
                      activeCategoryId === cat.id ? { backgroundColor: accent } : undefined
                    }
                  >
                    {preview && (
                      <Image
                        src={preview}
                        alt=""
                        aria-hidden="true"
                        width={20}
                        height={20}
                        className="h-5 w-5 shrink-0 rounded-full object-cover"
                      />
                    )}
                    <span>{cat.name}</span>
                    <span className="opacity-75">({cat.menuItems.length})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Menu Sections */}
      <main className="mx-auto max-w-2xl px-4 pt-6 space-y-8">
        {(search || dietFilter !== "ALL" || hideSoldOut || activeCategoryId !== "ALL") && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-900">{totalVisibleItems}</strong>{" "}
              {totalVisibleItems === 1 ? "dish" : "dishes"}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDietFilter("ALL");
                setHideSoldOut(false);
                setActiveCategoryId("ALL");
                setSortBy("RECOMMENDED");
              }}
              className="font-semibold text-[#E15A2B] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}

        {filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-2xs">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Utensils className="h-6 w-6" />
            </div>
            <p className="mt-3 text-base font-semibold text-slate-900">No matching dishes</p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different keyword or clear your dietary / availability filters.
            </p>
          </div>
        ) : (
          filteredCategories.map((cat) => (
            <section
              key={cat.id}
              id={`menu-cat-${cat.id}`}
              className="scroll-mt-44 space-y-3.5"
            >
              {/* Section Heading */}
              {(() => {
                const sectionLabel = getMenuSectionLabel(cat.menuSection);
                const windowLabel = formatScheduleWindow(
                  cat.availableFrom,
                  cat.availableUntil
                );
                const inWindow = isCategoryAvailableNow(
                  cat.availableFrom,
                  cat.availableUntil,
                  restaurant.timezone || "Asia/Kolkata"
                );
                return (
                  <div
                    className={cn(
                      "flex items-end justify-between gap-2 pb-2",
                      isClassic
                        ? "border-b-2 border-stone-300/80"
                        : "border-b border-slate-200"
                    )}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2
                          className={cn(
                            "text-lg font-bold tracking-tight text-slate-900 sm:text-xl",
                            isClassic && "font-serif tracking-normal text-stone-900"
                          )}
                        >
                          {cat.name}
                        </h2>
                        {sectionLabel && (
                          <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                            {sectionLabel}
                          </span>
                        )}
                        {windowLabel && (
                          <span
                            className={cn(
                              "rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                              inWindow
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-stone-200 bg-stone-100 text-stone-600"
                            )}
                          >
                            {inWindow ? windowLabel : `Available ${windowLabel}`}
                          </span>
                        )}
                      </div>
                      {cat.description && (
                        <p className="mt-0.5 text-xs text-slate-500">{cat.description}</p>
                      )}
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 shrink-0">
                      {cat.menuItems.length}
                    </span>
                  </div>
                );
              })()}

              {/* Items List */}
              <div
                className={cn(
                  isMinimal ? "divide-y divide-slate-100" : "space-y-3.5"
                )}
              >
                {cat.menuItems.map((item) => {
                  const isSaved = shortlistIds.includes(item.id);
                  const itemCartLines = cartEntries.filter((e) => e.item.id === item.id);
                  const inCartQty = itemCartLines.reduce((sum, e) => sum + e.quantity, 0);
                  const lastLineKey = itemCartLines[itemCartLines.length - 1]?.lineKey;
                  const hasCustomizations =
                    (item.variants?.length ?? 0) > 0 ||
                    (item.modifierGroups?.length ?? 0) > 0;
                  const priceMeta = getDisplayStartingPrice(item);
                  const alreadyOrderedQty = orderedQtyByName.get(item.name.trim().toLowerCase()) || 0;

                  return (
                    <article
                      key={item.id}
                      onClick={() => {
                        setActiveDishPhotoIdx(0);
                        setPhotoViewerOpen(false);
                        setSelectedDish({ ...item, categoryName: cat.name });
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActiveDishPhotoIdx(0);
                          setPhotoViewerOpen(false);
                          setSelectedDish({ ...item, categoryName: cat.name });
                        }
                      }}
                      className={cn(
                        "group relative flex min-w-0 max-w-full items-start justify-between gap-3 sm:gap-4 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/40",
                        template === "MODERN" &&
                        "rounded-2xl border border-stone-200/90 bg-white p-3.5 sm:p-4 hover:border-stone-300",
                        isClassic &&
                        "rounded-2xl border border-stone-200 bg-[#FAF7F2] p-3.5 sm:p-4 hover:border-stone-300",
                        isMinimal && "py-4 hover:bg-slate-50/60 px-2.5 rounded-xl",
                        !item.isAvailable && "opacity-70"
                      )}
                    >
                      {/* Left Column: Meta, Title, Clean Price, Description */}
                      <div className="flex min-w-0 flex-1 flex-col space-y-1.5">
                        {/* Meta Row: Dietary + Ordered Badge + Subtle Bookmark */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <DietaryIndicator type={item.dietaryType} />
                            {(item.tags ?? []).map((tagId) => {
                              const meta = getDishTagMeta(tagId);
                              if (!meta) return null;
                              const tone =
                                tagId === "BESTSELLER"
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : tagId === "CHEFS_SPECIAL"
                                    ? "border-orange-200 bg-orange-50 text-orange-800"
                                    : tagId === "SPICY"
                                      ? "border-red-200 bg-red-50 text-red-700"
                                      : "border-emerald-200 bg-emerald-50 text-emerald-800";
                              return (
                                <span
                                  key={tagId}
                                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${tone}`}
                                >
                                  {meta.shortLabel}
                                </span>
                              );
                            })}
                            {alreadyOrderedQty > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-800 tabular-nums">
                                <Check className="h-2.5 w-2.5" />
                                Ordered ×{alreadyOrderedQty}
                              </span>
                            )}
                            {!item.isAvailable && (
                              <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
                                Sold Out
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleShortlist(item.id, item.name);
                            }}
                            aria-label={
                              isSaved ? "Remove from shortlist" : "Save to shortlist"
                            }
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition cursor-pointer",
                              isSaved
                                ? "text-[#E15A2B] bg-orange-50"
                                : "text-stone-400 hover:bg-stone-100 hover:text-stone-600"
                            )}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Dish Name */}
                        <h3
                          className={cn(
                            "text-[15px] sm:text-base font-bold leading-snug text-stone-950 group-hover:text-[#E15A2B] transition-colors",
                            isClassic && "font-serif text-[17px]"
                          )}
                        >
                          {item.name}
                        </h3>

                        {/* Dedicated Clean Price Line (never squished on 360px phones) */}
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span
                            className={cn(
                              "text-[15px] sm:text-base font-extrabold tracking-tight tabular-nums",
                              item.isAvailable ? "text-stone-950" : "text-stone-400 line-through"
                            )}
                          >
                            {priceMeta.hasMultiplePrices ? "From " : ""}
                            {formatCurrency(priceMeta.startingPrice, restaurant.currency)}
                          </span>
                          {hasCustomizations && (
                            <span className="text-[10px] font-semibold text-stone-500">
                              Customizable
                            </span>
                          )}
                        </div>

                        {/* Dish Description */}
                        {item.description && (
                          <p className="text-xs sm:text-[13px] leading-relaxed text-stone-500 line-clamp-2 pt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {/* Right Column: Dish Photo + Anchored ADD / Stepper (sized cleanly for 320px width) */}
                      <div className="flex shrink-0 flex-col items-center">
                        {item.imageUrl ? (
                          <div className="relative h-22 w-22 sm:h-28 sm:w-28 overflow-hidden rounded-2xl border border-stone-200/70 bg-stone-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              loading="lazy"
                              className={cn(
                                "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105",
                                !item.isAvailable && "grayscale"
                              )}
                            />
                            {!item.isAvailable ? (
                              <div className="absolute inset-x-0 bottom-0 bg-stone-950/80 py-0.5 text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white">
                                Sold Out
                              </div>
                            ) : (item.galleryImages?.length || 0) > 0 ? (
                              <span className="absolute top-1.5 right-1.5 rounded-full bg-stone-950/75 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold text-white backdrop-blur-xs">
                                +{(item.galleryImages?.length || 0)}
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        {/* Interactive Order Add / Stepper (hidden in View-Only mode) */}
                        {orderingEnabled && item.isAvailable && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className={cn(
                              "relative z-10 flex items-center justify-center",
                              item.imageUrl ? "-mt-3.5 sm:-mt-4" : "mt-1.5"
                            )}
                          >
                            {inCartQty === 0 ? (
                              <button
                                type="button"
                                onClick={() => addToCart(item)}
                                className="inline-flex h-8 sm:h-9 w-[80px] sm:w-[96px] items-center justify-center gap-1 rounded-xl border border-stone-200 bg-white text-[11px] sm:text-xs font-extrabold tracking-wide shadow-sm transition hover:bg-stone-50 active:scale-[0.97] cursor-pointer"
                                style={{ color: accent }}
                              >
                                <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                ADD
                              </button>
                            ) : (
                              <div
                                className="inline-flex h-8 sm:h-9 w-[80px] sm:w-[96px] items-center justify-between rounded-xl px-1 text-white shadow-sm"
                                style={{ backgroundColor: accent }}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (lastLineKey) updateCartQuantity(lastLineKey, -1);
                                  }}
                                  aria-label={`Remove one ${item.name}`}
                                  className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
                                >
                                  <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                </button>
                                <span className="text-[11px] sm:text-xs font-extrabold tabular-nums">
                                  {inCartQty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (hasCustomizations) {
                                      setCustomizingDish(item);
                                    } else if (lastLineKey) {
                                      updateCartQuantity(lastLineKey, 1);
                                    }
                                  }}
                                  aria-label={`Add one more ${item.name}`}
                                  className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
                                >
                                  <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}

        {/* Menu Footer Disclaimer */}
        <footer className="border-t border-slate-200/80 pt-6 pb-4 text-center space-y-1.5">
          <p className="text-xs text-slate-500">
            Prices are in {restaurant.currency}. Please inform your server of any food allergies.
          </p>
          <p className="text-[11px] text-slate-400">
            Digital Menu powered by{" "}
            <span className="font-semibold text-slate-600">Tablory</span>
          </p>
        </footer>
      </main>

      {/* Floating Bottom Bar: Active Order Status or Table Cart Bar */}
      {!isPreview && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-col gap-2 px-3 sm:px-4">
          {/* Show live status pill ONLY while there is an active / unsettled order */}
          {orderingEnabled &&
            activeOrder &&
            activeOrder.status !== "CANCELLED" &&
            !(activeOrder.status === "COMPLETED" && activeOrder.paymentStatus === "PAID") && (
            <button
              type="button"
              onClick={() => setOrderStatusOpen(true)}
              className="pointer-events-auto flex items-center justify-between rounded-2xl bg-stone-900 px-4 py-3 text-white shadow-xl transition-all hover:bg-stone-800 active:scale-[0.98] cursor-pointer border border-stone-700/80"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                </span>
                <div className="text-left">
                  <p className="text-xs font-bold leading-tight">
                    Order {activeOrder.orderNumber} ({activeOrder.status})
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {activeOrder.paymentStatus === "PAID"
                      ? "✓ Paid"
                      : "⚠ Payment Pending"}
                    {activeOrder.tableNumber ? ` · Table ${activeOrder.tableNumber}` : ""}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                View Status <ChevronRight className="h-4 w-4" />
              </span>
            </button>
          )}

          {/* Cart Floating Bar */}
          {orderingEnabled && cartItemCount > 0 && (
            <div
              className="pointer-events-auto flex items-center justify-between gap-2 rounded-2xl p-2.5 sm:p-3 text-white shadow-2xl"
              style={{ backgroundColor: accent }}
            >
              <div className="flex items-center gap-2.5 pl-0.5 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <ShoppingBag className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-white/80 truncate">
                    {table ? `Table ${table.tableNumber} Order` : "Your Order"}
                  </p>
                  <p className="text-xs sm:text-sm font-extrabold tabular-nums truncate">
                    {cartItemCount} {cartItemCount === 1 ? "item" : "items"} ·{" "}
                    {formatCurrency(cartSubtotal, restaurant.currency)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOrderModalOpen(true)}
                className="flex shrink-0 items-center gap-1 rounded-xl bg-white px-3.5 sm:px-4 py-2.5 text-xs font-bold text-stone-900 shadow-sm transition-all hover:bg-stone-100 active:scale-95 cursor-pointer"
              >
                <span>View Order</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>
          )}

          {/* Quick Menu Categories Jump Button (when no cart bar or in View-Only mode) */}
          {(!orderingEnabled || cartItemCount === 0) && nonEmptyCategories.length > 1 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMenuDrawerOpen(true)}
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xl transition-all hover:opacity-95 active:scale-95 cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                <BookOpen className="h-4 w-4" />
                Menu Categories
              </button>
            </div>
          )}
        </div>
      )}

      {/* Dish Detail Modal */}
      <Dialog
        open={!!selectedDish}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDish(null);
            setPhotoViewerOpen(false);
          }
        }}
      >
        <DialogContent className="max-w-md overflow-hidden p-0">
          {selectedDish && (
            <div>
              {(() => {
                const dishPhotos = selectedDishPhotos;
                const currentPhoto = dishPhotos[activeDishPhotoIdx] || dishPhotos[0];

                if (dishPhotos.length === 0) {
                  return (
                    <div
                      className="flex h-28 items-center justify-center"
                      style={{ backgroundColor: `${accent}14` }}
                    >
                      <Utensils className="h-10 w-10" style={{ color: accent }} />
                    </div>
                  );
                }

                return (
                  <div className="bg-stone-100">
                    <div className="relative h-60 w-full overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={currentPhoto}
                        alt={selectedDish.name}
                        className={cn(
                          "h-full w-full object-cover",
                          !selectedDish.isAvailable && "grayscale"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoViewerOpen(true)}
                        aria-label="View photo full screen"
                        className="absolute right-2 top-2 z-10 inline-flex items-center gap-1.5 rounded-full bg-stone-950/65 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-stone-950/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                        Full screen
                      </button>
                      {dishPhotos.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => changeDishPhoto(-1)}
                            aria-label="Previous dish photo"
                            className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-stone-950/65 text-white transition hover:bg-stone-950/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
                          >
                            <ArrowLeft className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => changeDishPhoto(1)}
                            aria-label="Next dish photo"
                            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-stone-950/65 text-white transition hover:bg-stone-950/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
                          >
                            <ChevronRight className="h-5 w-5" />
                          </button>
                        </>
                      )}
                      {dishPhotos.length > 1 && (
                        <span className="absolute right-3 bottom-3 rounded-full bg-stone-950/75 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-xs">
                          {activeDishPhotoIdx + 1} / {dishPhotos.length}
                        </span>
                      )}
                      {!selectedDish.isAvailable && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                          <span className="rounded-full bg-red-600 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg">
                            Currently Sold Out
                          </span>
                        </div>
                      )}
                    </div>
                    {dishPhotos.length > 1 && (
                      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto bg-white px-4 py-2.5 border-b border-stone-100 scroll-smooth">
                        {dishPhotos.map((photoUrl, idx) => (
                          <button
                            key={`${photoUrl}-${idx}`}
                            ref={(el) => {
                              dishThumbRefs.current[idx] = el;
                            }}
                            type="button"
                            onClick={() => setActiveDishPhotoIdx(idx)}
                            className={cn(
                              "h-12 w-12 shrink-0 snap-center overflow-hidden rounded-lg border-2 transition cursor-pointer",
                              idx === activeDishPhotoIdx
                                ? "border-[#E15A2B] ring-2 ring-[#E15A2B]/25"
                                : "border-transparent opacity-65 hover:opacity-100"
                            )}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photoUrl}
                              alt={`${selectedDish.name} ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="p-5 space-y-4">
                <DialogHeader>
                  <div className="flex items-center gap-2">
                    <DietaryIndicator type={selectedDish.dietaryType} showLabel />
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-medium text-slate-500">
                      {selectedDish.categoryName}
                    </span>
                  </div>
                  <DialogTitle className="pt-1 text-xl font-bold text-slate-900">
                    {selectedDish.name}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-slate-600">
                    {selectedDish.description || "Freshly prepared by our kitchen."}
                  </DialogDescription>
                </DialogHeader>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Price
                    </p>
                    <p className="text-xl font-extrabold text-slate-900">
                      {formatCurrency(selectedDish.price, restaurant.currency)}
                    </p>
                  </div>

                  {selectedDish.isAvailable ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Available
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 border border-red-200">
                      <XCircle className="h-3.5 w-3.5" />
                      Sold Out
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {orderingEnabled && selectedDish.isAvailable && (
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(selectedDish);
                        setSelectedDish(null);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-95 cursor-pointer shadow-sm"
                      style={{ backgroundColor: accent }}
                    >
                      <Plus className="h-4 w-4" />
                      Add to Order
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleShortlist(selectedDish.id, selectedDish.name)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {shortlistIds.includes(selectedDish.id) ? (
                      <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                    Save
                  </button>
                </div>

                <p className="text-center text-[11px] text-slate-400">
                  {table
                    ? `Seated at Table ${table.tableNumber} · Order through your phone anytime`
                    : "Digital viewing menu · Place your order directly"}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DialogPrimitive.Root open={photoViewerOpen} onOpenChange={setPhotoViewerOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-black" />
          <DialogPrimitive.Content className="fixed inset-0 z-[101] flex h-[100dvh] w-full flex-col bg-black text-white outline-none">
            <DialogPrimitive.Title className="sr-only">
              {selectedDish?.name || "Dish"} photos
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Use the arrow buttons or your keyboard to view all dish photos.
            </DialogPrimitive.Description>
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <p className="min-w-0 truncate text-sm font-bold">{selectedDish?.name}</p>
              <div className="flex shrink-0 items-center gap-2">
                {selectedDishPhotos.length > 1 && (
                  <span className="text-xs font-semibold tabular-nums text-white/70">
                    {activeDishPhotoIdx + 1} / {selectedDishPhotos.length}
                  </span>
                )}
                <DialogPrimitive.Close
                  aria-label="Close full screen photo"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </DialogPrimitive.Close>
              </div>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-3 sm:px-16">
              {selectedDishPhotos.length > 0 && (
                <Image
                  key={selectedDishPhotos[activeDishPhotoIdx]}
                  src={selectedDishPhotos[activeDishPhotoIdx] || selectedDishPhotos[0]}
                  alt={`${selectedDish?.name || "Dish"} photo ${activeDishPhotoIdx + 1}`}
                  width={1400}
                  height={1400}
                  className="max-h-full max-w-full object-contain"
                />
              )}
              {selectedDishPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => changeDishPhoto(-1)}
                    aria-label="Previous full screen photo"
                    className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer sm:left-5"
                  >
                    <ArrowLeft className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => changeDishPhoto(1)}
                    aria-label="Next full screen photo"
                    className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 cursor-pointer sm:right-5"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>
            {selectedDishPhotos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-center">
                {selectedDishPhotos.map((photoUrl, idx) => (
                  <button
                    key={`${photoUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveDishPhotoIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={cn(
                      "h-12 w-12 shrink-0 snap-center overflow-hidden rounded-lg border-2 transition cursor-pointer",
                      idx === activeDishPhotoIdx
                        ? "border-white"
                        : "border-transparent opacity-60 hover:opacity-100"
                    )}
                  >
                    <Image
                      src={photoUrl}
                      alt=""
                      aria-hidden="true"
                      width={48}
                      height={48}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Dish Variant & Add-on Customizer Sheet */}
      <DishCustomizerDialog
        dish={customizingDish}
        currency={restaurant.currency}
        accent={accent}
        onClose={() => setCustomizingDish(null)}
        onConfirm={(selection) => {
          if (customizingDish) {
            addConfiguredItemToCart(customizingDish, selection);
          }
        }}
      />

      {/* Complete Table Order / Checkout Bottom Sheet (Mobile-First, Pixel-Perfect) */}
      <Dialog open={orderModalOpen} onOpenChange={setOrderModalOpen}>
        <DialogContent
          data-lenis-prevent
          className="fixed inset-x-0 bottom-0 top-auto left-auto translate-x-0 translate-y-0 w-full max-w-none rounded-t-3xl rounded-b-none border-x-0 border-b-0 sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[calc(100%-2rem)] sm:max-w-lg sm:rounded-3xl sm:border p-0 gap-0 overflow-hidden flex flex-col max-h-[92dvh] bg-white"
        >
          {/* Sticky Header */}
          <div className="px-5 pt-2 pb-3.5 sm:pt-5 border-b border-stone-200/80 bg-white shrink-0 pr-12">
            <DialogHeader>
              <div className="flex items-center gap-2.5 flex-wrap">
                <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl font-extrabold tracking-tight text-stone-900">
                  <ShoppingBag className="h-5 w-5 shrink-0" style={{ color: accent }} />
                  <span>
                    {placedOrders.length > 0
                      ? "Add More Dishes"
                      : orderType === "ROOM_DELIVERY"
                      ? "Your Delivery Order"
                      : orderType === "TAKEAWAY"
                      ? "Your Takeaway Order"
                      : "Your Table Order"}
                  </span>
                </DialogTitle>
                {table && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: accent }}
                  >
                    {`Table ${table.tableNumber}`}
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs text-stone-500 mt-0.5">
                Review your dishes and choose how you&apos;d like to pay.
              </DialogDescription>
            </DialogHeader>
          </div>

          {cartEntries.length === 0 ? (
            <div className="py-12 px-5 text-center text-sm text-stone-500 bg-[#FAF8F5]/60">
              Your cart is empty. Add items from the menu to place an order.
            </div>
          ) : (
            <>
              {/* Scrollable Sheet Body */}
              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#FAF8F5]/60"
              >
                {/* Duplicate Item Protection Warning */}
                {duplicateCartItems.length > 0 && (
                  <div className="rounded-2xl border border-amber-300/80 bg-amber-50 p-3.5 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-950 leading-relaxed">
                        <p className="font-bold">Already ordered on this table</p>
                        <p className="text-amber-800 mt-0.5">
                          You already ordered{" "}
                          {duplicateCartItems
                            .map(
                              (e) =>
                                `${e.item.name} (×${orderedQtyByName.get(e.item.name.trim().toLowerCase())})`
                            )
                            .join(", ")}
                          . Keep only if you want another serving.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-6">
                      {duplicateCartItems.map((e) => (
                        <button
                          key={e.lineKey}
                          type="button"
                          onClick={() => removeFromCart(e.lineKey)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          Remove {e.item.name}
                          {e.variant ? ` (${e.variant.label})` : ""}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Items List Card */}
                <div className="rounded-2xl border border-stone-200/80 bg-white divide-y divide-stone-100 overflow-hidden">
                  {cartEntries.map((entry) => (
                    <div key={entry.lineKey} className="flex items-center justify-between gap-2.5 p-3.5">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <div className="pt-0.5 shrink-0">
                          <DietaryIndicator type={entry.item.dietaryType} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stone-900 leading-snug truncate">
                            {entry.item.name}
                            {entry.variant && (
                              <span className="ml-1.5 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                                {entry.variant.label}
                              </span>
                            )}
                          </p>
                          {(entry.addons?.length ?? 0) > 0 && (
                            <p className="text-[11px] text-stone-500 truncate mt-0.5">
                              + {entry.addons!.map((a) => a.label).join(", ")}
                            </p>
                          )}
                          <p className="text-xs text-stone-500 tabular-nums mt-0.5">
                            {formatCurrency(entry.unitPrice, restaurant.currency)} each
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50 p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(entry.lineKey, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-stone-700 hover:bg-stone-100 cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-extrabold text-stone-900 tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(entry.lineKey, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-stone-700 hover:bg-stone-100 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="w-16 text-right font-extrabold text-sm text-stone-900 tabular-nums">
                          {formatCurrency(entry.unitPrice * entry.quantity, restaurant.currency)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromCart(entry.lineKey)}
                          className="text-stone-400 hover:text-red-600 cursor-pointer p-1"
                          aria-label={`Remove ${entry.item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mode-Aware Payment Method Selector (Single Authoritative Picker) */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {restaurant.upiId?.trim() && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("UPI_ONLINE")}
                        className={cn(
                          "text-left rounded-2xl border p-3.5 cursor-pointer transition flex items-start gap-3",
                          paymentMethod === "UPI_ONLINE"
                            ? "border-[#E15A2B] bg-white ring-2 ring-[#E15A2B]/20"
                            : "border-stone-200 bg-white hover:border-stone-300",
                          orderType === "ROOM_DELIVERY" && "sm:order-first"
                        )}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                          <Smartphone className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-stone-900">
                              {orderType === "ROOM_DELIVERY" ? "Pay Online (UPI)" : "UPI Direct"}
                            </span>
                            <span
                              className={cn(
                                "h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0",
                                paymentMethod === "UPI_ONLINE"
                                  ? "border-[#E15A2B]"
                                  : "border-stone-300"
                              )}
                            >
                              {paymentMethod === "UPI_ONLINE" && (
                                <span className="h-2 w-2 rounded-full bg-[#E15A2B]" />
                              )}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-stone-500 leading-snug">
                            Pay directly via GPay, PhonePe, or Paytm (0% fee).
                          </p>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPaymentMethod("CASH_AT_COUNTER")}
                      className={cn(
                        "text-left rounded-2xl border p-3.5 cursor-pointer transition flex items-start gap-3",
                        paymentMethod === "CASH_AT_COUNTER"
                          ? "border-[#E15A2B] bg-white ring-2 ring-[#E15A2B]/20"
                          : "border-stone-200 bg-white hover:border-stone-300"
                      )}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                        <Receipt className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-stone-900">
                            {orderType === "ROOM_DELIVERY"
                              ? "Cash on Delivery"
                              : orderType === "TAKEAWAY"
                                ? "Pay at Pickup"
                                : "Pay at Counter"}
                          </span>
                          <span
                            className={cn(
                              "h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0",
                              paymentMethod === "CASH_AT_COUNTER"
                                ? "border-[#E15A2B]"
                                : "border-stone-300"
                            )}
                          >
                            {paymentMethod === "CASH_AT_COUNTER" && (
                              <span className="h-2 w-2 rounded-full bg-[#E15A2B]" />
                            )}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-stone-500 leading-snug">
                          {orderType === "ROOM_DELIVERY"
                            ? "Pay cash or UPI to the rider upon delivery."
                            : orderType === "TAKEAWAY"
                              ? "Cash, card, or UPI when collecting your order."
                              : "Cash, card, or UPI at the counter after dining."}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Order Mode Switcher (Shown when multiple order types are enabled) */}
                {enabledOrderTypes.length > 1 && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-3 space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                      Order Type
                    </span>
                    <div
                      className={cn(
                        "grid gap-2",
                        enabledOrderTypes.length === 3 ? "grid-cols-3" : "grid-cols-2"
                      )}
                    >
                      {enabledOrderTypes.includes("DINE_IN") && (
                        <button
                          type="button"
                          onClick={() => setOrderType("DINE_IN")}
                          className={cn(
                            "rounded-xl py-2 px-2.5 text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5",
                            orderType === "DINE_IN"
                              ? "bg-stone-900 text-white border-stone-900 shadow-xs"
                              : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                          )}
                        >
                          <Utensils className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {table ? `Table ${table.tableNumber}` : "Dine-in"}
                          </span>
                        </button>
                      )}
                      {enabledOrderTypes.includes("TAKEAWAY") && (
                        <button
                          type="button"
                          onClick={() => setOrderType("TAKEAWAY")}
                          className={cn(
                            "rounded-xl py-2 px-2.5 text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5",
                            orderType === "TAKEAWAY"
                              ? "bg-stone-900 text-white border-stone-900 shadow-xs"
                              : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                          )}
                        >
                          <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">Takeaway</span>
                        </button>
                      )}
                      {enabledOrderTypes.includes("ROOM_DELIVERY") && (
                        <button
                          type="button"
                          onClick={() => setOrderType("ROOM_DELIVERY")}
                          className={cn(
                            "rounded-xl py-2 px-2.5 text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5",
                            orderType === "ROOM_DELIVERY"
                              ? "bg-stone-900 text-white border-stone-900 shadow-xs"
                              : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                          )}
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">Delivery</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Delivery Address Fields for Hostel / Campus / Room Orders */}
                {restaurant.isDeliveryEnabled && orderType === "ROOM_DELIVERY" && (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#E15A2B]" />
                        Hostel / PG / Home / Room Delivery Address
                      </span>
                      <span className="text-[10px] bg-stone-200/80 text-stone-700 font-semibold px-2 py-0.5 rounded-full">
                        Required
                      </span>
                    </div>
                    {restaurant.deliveryAreas && (
                      <p className="text-[11px] text-stone-600 bg-white rounded-lg border border-stone-200/80 px-2.5 py-1.5">
                        <strong>Delivering to:</strong> {restaurant.deliveryAreas}
                      </p>
                    )}

                    <div>
                      <label className="text-[11px] font-semibold text-stone-700 mb-1 block">
                        Hostel / Building Name &amp; Room / Flat No *
                      </label>
                      <input
                        type="text"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="e.g. Hostel 4, Room 312 or Tower B, Flat 402"
                        className="w-full rounded-xl bg-[#FAF8F5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-stone-700 mb-1 block">
                        Delivery Instructions (Optional)
                      </label>
                      <input
                        type="text"
                        value={deliveryNotes}
                        onChange={(e) => setDeliveryNotes(e.target.value)}
                        placeholder="e.g. Call when outside hostel gate, leave at security"
                        className="w-full rounded-xl bg-[#FAF8F5] px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                      />
                    </div>
                  </div>
                )}

                {/* Cooking Instructions & Optional Guest Details */}
                <div className="rounded-2xl border border-stone-200/80 bg-white p-3.5 space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 mb-1 block">
                      Cooking Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="e.g. Less spicy, extra crispy, no onions..."
                      className="w-full rounded-xl bg-[#FAF8F5] px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>

                  {orderType === "DINE_IN" && placedOrders.length > 0 && !editingGuestContact ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-emerald-900">
                          Adding to {table ? `Table ${table.tableNumber}` : "your table"} · Round {placedOrders.length + 1}
                        </p>
                        <p className="text-[11px] text-emerald-800/90 truncate">
                          {customerName || customerPhone
                            ? `${customerName || "Guest"}${customerPhone ? ` · +91 ${customerPhone}` : ""}`
                            : "Using your active table session — no need to re-enter details"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingGuestContact(true)}
                        className="shrink-0 font-bold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-xs font-semibold text-stone-700 mb-1 block">
                          Your Name {orderType === "ROOM_DELIVERY" || orderType === "TAKEAWAY" ? <span className="text-red-600 font-bold">*</span> : "(Optional)"}
                        </label>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Guest name"
                          className="w-full rounded-xl bg-[#FAF8F5] px-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors hover:bg-stone-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-semibold text-stone-700">
                            Mobile Number {orderType === "ROOM_DELIVERY" || orderType === "TAKEAWAY" ? <span className="text-red-600 font-bold">*</span> : "(Optional)"}
                          </label>
                          {customerPhone && (
                            <span
                              className={cn(
                                "text-[10px] font-bold",
                                validateAndNormalizeIndianPhone(customerPhone).isValid
                                  ? "text-emerald-600"
                                  : "text-amber-600"
                              )}
                            >
                              {validateAndNormalizeIndianPhone(customerPhone).isValid ? "✓ Valid 10-Digit" : "10 digits (6-9)"}
                            </span>
                          )}
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 select-none">
                            +91
                          </span>
                          <input
                            type="tel"
                            maxLength={15}
                            value={customerPhone}
                            onChange={(e) => {
                              // Automatically strip any letters or symbols, keep only digits
                              const digits = e.target.value.replace(/\D/g, "");
                              setCustomerPhone(digits);
                            }}
                            placeholder="98765 43210"
                            className={cn(
                              "w-full rounded-xl pl-11 pr-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:outline-none focus:ring-2 tabular-nums font-medium",
                              customerPhone.length > 0 && !validateAndNormalizeIndianPhone(customerPhone).isValid
                                ? "bg-amber-50 ring-2 ring-amber-200 focus:bg-amber-50 focus:ring-amber-300"
                                : "bg-[#FAF8F5] hover:bg-stone-100 focus:bg-white focus:ring-brand/20"
                            )}
                          />
                        </div>
                        {customerPhone.length > 0 && !validateAndNormalizeIndianPhone(customerPhone).isValid && (
                          <p className="mt-1 text-[11px] text-amber-700 leading-tight">
                            {validateAndNormalizeIndianPhone(customerPhone).error}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Clean Bill Summary (Includes Delivery Fee when Room Delivery is active) */}
                {(() => {
                  const activeDeliveryFee =
                    restaurant.isDeliveryEnabled && orderType === "ROOM_DELIVERY"
                      ? Number(restaurant.deliveryFee || 0)
                      : 0;
                  const payableTotal = cartSubtotal + activeDeliveryFee;
                  return (
                    <div className="rounded-2xl bg-white border border-stone-200/80 p-4 space-y-2 text-xs">
                      <div className="flex justify-between text-stone-600">
                        <span>Items Subtotal ({cartItemCount})</span>
                        <span className="font-semibold text-stone-900 tabular-nums">
                          {formatCurrency(cartSubtotal, restaurant.currency)}
                        </span>
                      </div>
                      {activeDeliveryFee > 0 && (
                        <div className="flex justify-between text-stone-600">
                          <span>Room Delivery Fee</span>
                          <span className="font-semibold text-stone-900 tabular-nums">
                            {formatCurrency(activeDeliveryFee, restaurant.currency)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-stone-500">
                        <span>Platform Fee</span>
                        <span className="font-semibold text-emerald-700">Free (0%)</span>
                      </div>
                      <div className="flex justify-between items-baseline border-t border-stone-200/80 pt-2.5 text-sm font-extrabold text-stone-900">
                        <span>Total Payable</span>
                        <span className="text-lg tabular-nums" style={{ color: accent }}>
                          {formatCurrency(payableTotal, restaurant.currency)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Sticky Bottom CTA Footer */}
              <div className="px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-stone-200 bg-white shrink-0">
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={submittingOrder}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm font-bold text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: accent }}
                >
                  {submittingOrder ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Order to Kitchen...
                    </>
                  ) : (
                    <>
                      <span className="tabular-nums">
                        Place Order ·{" "}
                        {formatCurrency(
                          cartSubtotal +
                          (restaurant.isDeliveryEnabled && orderType === "ROOM_DELIVERY"
                            ? Number(restaurant.deliveryFee || 0)
                            : 0),
                          restaurant.currency
                        )}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Live Order Status & Mobile Payment Bottom Sheet */}
      <Dialog open={orderStatusOpen} onOpenChange={setOrderStatusOpen}>
        <DialogContent
          data-lenis-prevent
          className="fixed inset-x-0 bottom-0 top-auto left-auto translate-x-0 translate-y-0 w-full max-w-none rounded-t-3xl rounded-b-none border-x-0 border-b-0 sm:left-1/2 sm:top-1/2 sm:bottom-auto sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-[calc(100%-2rem)] sm:max-w-md sm:rounded-3xl sm:border p-0 gap-0 overflow-hidden flex flex-col max-h-[92dvh] bg-white"
        >

          {activeOrder ? (
            <>
              {/* Sticky Header */}
              <div className="px-5 pt-3 pb-3.5 sm:pt-5 border-b border-stone-200/80 bg-white shrink-0 pr-12">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                      activeOrder.status === "CANCELLED"
                        ? "bg-red-50 text-red-600"
                        : "bg-emerald-50 text-emerald-600"
                    )}
                  >
                    {activeOrder.status === "CANCELLED" ? (
                      <XCircle className="h-5 w-5" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 text-left">
                    <DialogTitle className="text-base sm:text-lg font-extrabold text-stone-900 tracking-tight truncate">
                      Order {activeOrder.orderNumber}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-stone-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span>{restaurant.name}</span>
                      {activeOrder.tableNumber && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-stone-700">
                            Table {activeOrder.tableNumber}
                          </span>
                        </>
                      )}
                    </DialogDescription>
                  </div>
                </div>

                {/* Combined Running Table Bill Summary */}
                {table && runningTableBill.orderCount > 1 && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3 py-2 text-xs">
                    <div>
                      <p className="font-bold text-stone-900">
                        Running Table Bill ({runningTableBill.orderCount} rounds)
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Paid {formatCurrency(runningTableBill.paidAmount, restaurant.currency)}
                        {runningTableBill.pendingAmount > 0
                          ? ` · Due ${formatCurrency(runningTableBill.pendingAmount, restaurant.currency)}`
                          : " · All Settled"}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold tabular-nums text-stone-950">
                      {formatCurrency(runningTableBill.totalAmount, restaurant.currency)}
                    </span>
                  </div>
                )}

                {/* Multi-Round Order Switcher */}
                {placedOrders.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pt-3 scrollbar-none">
                    {placedOrders.map((ord, idx) => (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => setSelectedOrderId(ord.id)}
                        className={cn(
                          "shrink-0 rounded-full px-3 py-1 text-[11px] font-bold border transition cursor-pointer tabular-nums",
                          ord.id === activeOrder.id
                            ? "bg-stone-900 text-white border-stone-900"
                            : "bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100"
                        )}
                      >
                        Round {placedOrders.length - idx} · {ord.orderNumber}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Scrollable Body */}
              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#FAF8F5]/60 text-left"
              >
                {/* Progress Steps */}
                {(() => {
                  const isDelivery = activeOrder.orderType === "ROOM_DELIVERY";
                  const steps = isDelivery
                    ? ([
                      { key: "PENDING", label: "Received" },
                      { key: "CONFIRMED", label: "Accepted" },
                      { key: "PREPARING", label: "Cooking" },
                      { key: "OUT_FOR_DELIVERY", label: "On The Way" },
                      { key: "COMPLETED", label: "Delivered" },
                    ] as const)
                    : ([
                      { key: "PENDING", label: "Received" },
                      { key: "CONFIRMED", label: "Accepted" },
                      { key: "PREPARING", label: "Cooking" },
                      { key: "SERVED", label: "Served" },
                    ] as const);

                  const statusIndexMap: Record<ActiveOrder["status"], number> = {
                    PENDING: 0,
                    CONFIRMED: 1,
                    PREPARING: 2,
                    OUT_FOR_DELIVERY: 3,
                    SERVED: 3,
                    COMPLETED: isDelivery ? 4 : 3,
                    CANCELLED: -1,
                  };
                  const currentIdx = statusIndexMap[activeOrder.status];

                  return (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                          {isDelivery ? "Delivery Tracking" : "Kitchen Status"}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                            activeOrder.status === "CANCELLED"
                              ? "bg-red-50 text-red-700"
                              : activeOrder.status === "COMPLETED" || activeOrder.status === "SERVED"
                                ? "bg-emerald-50 text-emerald-700"
                                : activeOrder.status === "OUT_FOR_DELIVERY"
                                  ? "bg-orange-100 text-orange-900"
                                  : "bg-amber-50 text-amber-800"
                          )}
                        >
                          {activeOrder.status === "PENDING" && "Waiting for Kitchen"}
                          {activeOrder.status === "CONFIRMED" && "Order Accepted"}
                          {activeOrder.status === "PREPARING" && "Preparing Fresh"}
                          {activeOrder.status === "OUT_FOR_DELIVERY" && "Out for Delivery"}
                          {activeOrder.status === "SERVED" && "Served at Table"}
                          {activeOrder.status === "COMPLETED" && (isDelivery ? "Delivered" : "Completed")}
                          {activeOrder.status === "CANCELLED" && "Cancelled"}
                        </span>
                      </div>

                      {activeOrder.status !== "CANCELLED" && (
                        <div className={cn("grid gap-1.5 pt-0.5", isDelivery ? "grid-cols-5" : "grid-cols-4")}>
                          {steps.map((step, i) => {
                            const done = i <= currentIdx;
                            return (
                              <div key={step.key} className="space-y-1.5">
                                <div
                                  className={cn(
                                    "h-1.5 rounded-full transition-colors",
                                    done ? "bg-emerald-500" : "bg-stone-200"
                                  )}
                                />
                                <p
                                  className={cn(
                                    "text-[10px] font-semibold text-center",
                                    done ? "text-stone-900" : "text-stone-400"
                                  )}
                                >
                                  {step.label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Pixel-Perfect Payment Card */}
                {activeOrder.status !== "CANCELLED" && (
                  <div className="rounded-2xl border border-stone-200/80 bg-white overflow-hidden">
                    {/* Payment Card Header */}
                    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-stone-100 bg-stone-50/70">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span className="text-xs font-bold text-stone-900">
                          {activeOrder.paymentMethod === "UPI_ONLINE"
                            ? "Direct UPI Payment"
                            : "Counter Payment"}
                        </span>
                      </div>

                      {activeOrder.paymentStatus === "PAID" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Check className="h-3 w-3" /> Paid
                        </span>
                      ) : activeOrder.notes?.includes("verify on UPI") ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                          Verifying with Staff
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-200/80 px-2.5 py-0.5 text-[11px] font-bold text-stone-700">
                          {activeOrder.paymentMethod === "UPI_ONLINE" ? "Payment Due" : "Pay Later"}
                        </span>
                      )}
                    </div>

                    <div className="p-4 space-y-3.5">
                      {/* Amount Hero Row */}
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-medium text-stone-500">Amount Payable</span>
                        <span className="text-2xl font-black tracking-tight text-stone-900 tabular-nums">
                          {formatCurrency(activeOrder.totalAmount, restaurant.currency)}
                        </span>
                      </div>

                      {activeOrder.paymentStatus === "PAID" ? (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-2.5 text-xs font-medium text-emerald-900 flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>Payment verified by staff. Thank you for dining with us!</span>
                        </div>
                      ) : activeOrder.paymentMethod === "UPI_ONLINE" ? (
                        <div className="space-y-3">
                          {/* Direct UPI App Launch Button (Primary on Phones!) */}
                          {activeUpiUri && (
                            <a
                              href={activeUpiUri}
                              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-stone-800 active:scale-[0.99]"
                            >
                              <Smartphone className="h-4 w-4" />
                              <span className="tabular-nums">
                                Open UPI App · {formatCurrency(activeOrder.totalAmount, "INR")}
                              </span>
                            </a>
                          )}

                          {/* Merchant UPI ID Copy Bar */}
                          {restaurant.upiId?.trim() && (
                            <div className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2">
                              <div className="min-w-0">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                                  Merchant UPI ID (0% Fee)
                                </p>
                                <p className="text-xs font-bold text-stone-800 truncate font-mono">
                                  {restaurant.upiId.trim()}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={handleCopyUpiId}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer shrink-0"
                              >
                                {copiedUpi ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          {/* Optional Collapsible QR for Scanning from Another Phone */}
                          {upiQrDataUrl && (
                            <div className="text-center">
                              <button
                                type="button"
                                onClick={() => setShowQrOnScreen((v) => !v)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                              >
                                <QrIcon className="h-3.5 w-3.5" />
                                {showQrOnScreen
                                  ? "Hide QR code"
                                  : "Paying from another phone? Show UPI QR"}
                              </button>
                              {showQrOnScreen && (
                                <div className="mt-2.5 flex flex-col items-center rounded-xl border border-stone-200 bg-stone-50/80 p-3">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={upiQrDataUrl}
                                    alt="UPI Payment QR"
                                    className="h-40 w-40 rounded-xl border border-stone-200 bg-white p-2"
                                  />
                                  <p className="mt-2 text-[11px] text-stone-500">
                                    Scan with GPay, PhonePe, Paytm, or BHIM
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Honest Staff-Verification Confirmation Step */}
                          {activeOrder.notes?.includes("verify on UPI") ? (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">
                              <p className="font-bold">Payment marked as sent</p>
                              <p className="text-amber-800 mt-0.5">
                                Staff will verify it on their UPI soundbox and update your receipt to Paid.
                              </p>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-stone-100 space-y-2">
                              <input
                                type="text"
                                value={upiRefInput}
                                onChange={(e) => setUpiRefInput(e.target.value)}
                                placeholder="Optional: Last 4 digits of UTR / Ref No."
                                className="h-11 w-full rounded-lg border border-[#E7E2DD] bg-white px-3 text-sm text-[#18181B] placeholder:text-[#78716C] transition-colors focus:border-[#E15A2B] focus:outline-none focus:ring-2 focus:ring-[#E15A2B]/15"
                              />
                              <button
                                type="button"
                                onClick={handleNotifyUpiPaid}
                                disabled={payingNow}
                                className="h-11 w-full rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 cursor-pointer disabled:opacity-50 transition"
                              >
                                {payingNow
                                  ? "Notifying Staff..."
                                  : "Notify Staff of UPI Payment"}
                              </button>
                              <p className="text-[11px] text-stone-500 text-center">
                                Payment stays awaiting confirmation until verified by restaurant staff.
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-stone-600 leading-relaxed">
                          Relax and enjoy your meal. Pay via cash, card, or UPI at the counter when you&apos;re ready to leave.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Itemized Order Receipt */}
                <div className="rounded-2xl border border-stone-200/80 bg-white p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                    <span className="font-bold text-stone-900">Ordered Items</span>
                    <span className="text-stone-400 tabular-nums">
                      {activeOrder.items?.reduce((s, i) => s + i.quantity, 0) || 0} items
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {activeOrder.items?.map((it) => (
                      <div key={it.id} className="flex items-center justify-between gap-2 text-stone-700">
                        <span className="truncate">
                          <strong className="text-stone-900 tabular-nums">{it.quantity}×</strong>{" "}
                          {it.name}
                        </span>
                        <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                          {formatCurrency(it.subtotal, restaurant.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between border-t border-stone-100 pt-2.5 text-sm font-extrabold text-stone-900">
                    <span>Order Total</span>
                    <span className="tabular-nums">
                      {formatCurrency(activeOrder.totalAmount, restaurant.currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Footer */}
              <div className="px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-stone-200 bg-white shrink-0 flex flex-col sm:flex-row gap-2">
                {(restaurant.whatsappNumber || restaurant.phone) && (
                  <a
                    href={buildWhatsAppReceiptUrl(
                      {
                        restaurantName: restaurant.name,
                        currency: restaurant.currency,
                        title: "Order Summary",
                        orderNumber: `#${activeOrder.orderNumber}`,
                        tableNumber: activeOrder.tableNumber || null,
                        orderType: activeOrder.orderType,
                        createdAt: activeOrder.createdAt || new Date().toISOString(),
                        items: (activeOrder.items || []).map((i) => ({
                          name: i.name,
                          variantLabel: i.variantLabel ?? null,
                          addonsSnapshot: Array.isArray(i.addonsSnapshot)
                            ? i.addonsSnapshot
                            : null,
                          quantity: i.quantity,
                          price: Number(i.price),
                          subtotal: Number(i.subtotal),
                          notes: i.notes ?? null,
                        })),
                        subtotal: Number(activeOrder.subtotal ?? activeOrder.totalAmount),
                        totalAmount: Number(activeOrder.totalAmount),
                        paymentStatus: activeOrder.paymentStatus,
                        paymentMethod: activeOrder.paymentMethod,
                      },
                      formatWhatsAppPhone(restaurant.whatsappNumber || restaurant.phone)
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-3 px-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    Send on WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setOrderStatusOpen(false)}
                  className="flex-1 rounded-xl bg-stone-900 py-3 px-3 text-xs font-bold text-white hover:bg-stone-800 cursor-pointer transition"
                >
                  Order More Dishes
                </button>
              </div>
            </>
          ) : (
            <div className="py-10 px-5 text-center text-sm text-stone-500">No active order</div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating Category Jump Directory Dialog */}
      <Dialog open={menuDrawerOpen} onOpenChange={setMenuDrawerOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#E15A2B]" />
              Menu Categories
            </DialogTitle>
            <DialogDescription>Quickly jump to any section of the menu</DialogDescription>
          </DialogHeader>
          <ul className="divide-y divide-slate-100">
            {nonEmptyCategories.map((cat) => {
              const preview = getCategoryPreview(cat);
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => jumpToCategory(cat.id)}
                    className="flex w-full items-center gap-3 py-3 text-left text-sm font-medium text-slate-800 transition hover:text-[#E15A2B] cursor-pointer"
                  >
                    {preview ? (
                      <Image
                        src={preview}
                        alt=""
                        aria-hidden="true"
                        width={44}
                        height={44}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                        <Utensils className="h-5 w-5" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1 truncate">{cat.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400">
                      {cat.menuItems.length}
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>

      {/* Personal Table Shortlist Modal (Reference) */}
      <Dialog open={shortlistOpen} onOpenChange={setShortlistOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookmarkCheck className="h-5 w-5 text-emerald-600" />
              Your Table Shortlist
              {table && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: accent }}
                >
                  {`Table ${table.tableNumber}`}
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              Personal reference list — show or read these dishes to your server.
            </DialogDescription>
          </DialogHeader>

          {shortlistedItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No dishes saved yet. Tap &ldquo;Save&rdquo; on any dish to remember it.
            </p>
          ) : (
            <div className="space-y-4">
              <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {shortlistedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <DietaryIndicator type={item.dietaryType} />
                      <span className="truncate font-medium text-slate-900">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(item.price, restaurant.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleShortlist(item.id, item.name)}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 border border-slate-200">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Estimated Subtotal
                </span>
                <span className="text-lg font-extrabold text-slate-900">
                  {formatCurrency(shortlistTotal, restaurant.currency)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => {
                    setShortlistIds([]);
                    setShortlistOpen(false);
                  }}
                  className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                >
                  Clear shortlist
                </button>
                <button
                  type="button"
                  onClick={() => setShortlistOpen(false)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Restaurant Details Info Dialog */}
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{restaurant.name}</DialogTitle>
            <DialogDescription>Restaurant Details</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-slate-700">
            {restaurant.description && <p className="leading-relaxed">{restaurant.description}</p>}
            {locationLine && (
              <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 p-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>{locationLine}</span>
              </div>
            )}
            {restaurant.phone && (
              <a
                href={`tel:${restaurant.phone}`}
                className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-3 hover:bg-slate-100"
              >
                <Phone className="h-4 w-4 shrink-0 text-slate-500" />
                <span className="font-medium text-[#E15A2B]">{restaurant.phone}</span>
              </a>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
