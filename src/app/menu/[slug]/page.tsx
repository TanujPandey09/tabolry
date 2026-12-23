import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { recordQrScan } from "@/lib/qr-scan";
import { getRestaurantAccess } from "@/lib/entitlements";
import { getCachedPublicMenu } from "@/lib/menu-cache";
import { PublicMenuView } from "@/components/menu/public-menu-view";

export const dynamic = "force-dynamic";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const menuData = await getCachedPublicMenu(slug);

  if (
    !menuData ||
    menuData.restaurant.status !== "ACTIVE" ||
    !menuData.restaurant.isPublished ||
    !getRestaurantAccess(menuData.restaurant).allowed
  ) {
    return {
      title: "Menu Unavailable",
      robots: { index: false, follow: false },
    };
  }

  const r = menuData.restaurant;
  const dishCount = menuData.categories.reduce((acc, c) => acc + c.menuItems.length, 0);
  const locationText = [r.city, r.state].filter(Boolean).join(", ");
  const title = locationText ? `${r.name} Menu — ${locationText}` : `${r.name} — Digital Menu`;
  const description =
    r.description?.trim() ||
    `Explore ${r.name}'s live digital menu (${dishCount} dishes) with instant QR table ordering${locationText ? ` in ${locationText}` : ""}.`;
  const canonicalUrl = `${APP_URL}/menu/${encodeURIComponent(r.slug)}`;
  const ogImage = r.coverImageUrl || r.logoUrl || "/assets/og-image.png";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      images: [{ url: ogImage, alt: `${r.name} Digital Menu` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PublicRestaurantMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const [{ slug }, resolvedSearch] = await Promise.all([params, searchParams]);
  const rawMode = resolvedSearch?.mode?.toLowerCase();
  const initialMode =
    rawMode === "delivery"
      ? "ROOM_DELIVERY"
      : rawMode === "takeaway"
        ? "TAKEAWAY"
        : undefined;

  const [menuData, reqHeaders] = await Promise.all([
    getCachedPublicMenu(slug),
    headers(),
  ]);

  if (
    !menuData ||
    menuData.restaurant.status !== "ACTIVE" ||
    !menuData.restaurant.isPublished ||
    !getRestaurantAccess(menuData.restaurant).allowed
  ) {
    notFound();
  }

  const ua = reqHeaders.get("user-agent") || null;
  const ip =
    reqHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "127.0.0.1";

  // Non-blocking QR scan telemetry executed after response is flushed
  if (menuData.generalQrId) {
    const restaurantId = menuData.restaurant.id;
    const qrCodeId = menuData.generalQrId;
    after(async () => {
      await recordQrScan({
        restaurantId,
        qrCodeId,
        tableId: null,
        userAgent: ua,
        ip,
      });
    });
  }

  const r = menuData.restaurant;
  const canonicalUrl = `${APP_URL}/menu/${encodeURIComponent(r.slug)}`;
  const restaurantJsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: r.name,
    url: canonicalUrl,
    ...(r.description ? { description: r.description } : {}),
    ...(r.coverImageUrl || r.logoUrl ? { image: r.coverImageUrl || r.logoUrl } : {}),
    ...(r.phone ? { telephone: r.phone } : {}),
    ...(r.address || r.city
      ? {
          address: {
            "@type": "PostalAddress",
            ...(r.address ? { streetAddress: r.address } : {}),
            ...(r.city ? { addressLocality: r.city } : {}),
            ...(r.state ? { addressRegion: r.state } : {}),
          },
        }
      : {}),
    hasMenu: {
      "@type": "Menu",
      name: `${r.name} Menu`,
      url: canonicalUrl,
      hasMenuSection: menuData.categories.slice(0, 20).map((cat) => ({
        "@type": "MenuSection",
        name: cat.name,
        hasMenuItem: cat.menuItems
          .filter((item) => item.isAvailable)
          .slice(0, 30)
          .map((item) => ({
            "@type": "MenuItem",
            name: item.name,
            ...(item.description ? { description: item.description } : {}),
            offers: {
              "@type": "Offer",
              price: Number(item.price).toFixed(2),
              priceCurrency: r.currency || "INR",
              availability: "https://schema.org/InStock",
            },
          })),
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd) }}
      />
      <PublicMenuView
        restaurant={menuData.restaurant}
        categories={menuData.categories}
        table={null}
        initialMode={initialMode}
      />
    </>
  );
}
