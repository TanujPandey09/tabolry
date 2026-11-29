import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { recordQrScan } from "@/lib/qr-scan";
import { isSubscriptionLive } from "@/lib/trial-guard";
import { getCachedPublicMenu } from "@/lib/menu-cache";
import { PublicMenuView } from "@/components/menu/public-menu-view";

export const dynamic = "force-dynamic";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const menuData = await getCachedPublicMenu(slug);
  const canonicalUrl = `${APP_URL}/menu/${encodeURIComponent(slug)}`;

  return {
    title: menuData ? `${menuData.restaurant.name} — Table Menu` : "Table Menu",
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function PublicTableMenuPage({
  params,
}: {
  params: Promise<{ slug: string; token: string }>;
}) {
  const { slug, token } = await params;

  const [menuData, qrCode, reqHeaders] = await Promise.all([
    getCachedPublicMenu(slug),
    prisma.qRCode.findFirst({
      where: {
        token,
        type: "TABLE",
        isActive: true,
        restaurant: { slug },
      },
      include: {
        table: {
          select: { id: true, tableNumber: true, label: true, isActive: true },
        },
      },
    }),
    headers(),
  ]);

  if (
    !menuData ||
    menuData.restaurant.status !== "ACTIVE" ||
    !menuData.restaurant.isPublished ||
    !isSubscriptionLive(menuData.restaurant.subscription)
  ) {
    notFound();
  }

  if (
    !qrCode ||
    qrCode.restaurantId !== menuData.restaurant.id ||
    !qrCode.table ||
    !qrCode.table.isActive
  ) {
    notFound();
  }

  const ua = reqHeaders.get("user-agent") || null;
  const ip =
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "127.0.0.1";

  const restaurantId = menuData.restaurant.id;
  const qrCodeId = qrCode.id;
  const tableId = qrCode.table.id;

  // Non-blocking QR scan telemetry executed after response is flushed
  after(async () => {
    await recordQrScan({
      restaurantId,
      qrCodeId,
      tableId,
      userAgent: ua,
      ip,
    });
  });

  return (
    <PublicMenuView
      restaurant={menuData.restaurant}
      categories={menuData.categories}
      table={{
        id: qrCode.table.id,
        tableNumber: qrCode.table.tableNumber,
        label: qrCode.table.label,
        token: qrCode.token,
      }}
    />
  );
}
