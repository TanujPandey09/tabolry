import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ApiError } from "@/lib/tenant";
import { getClientIp } from "@/lib/rate-limit";
import { recordQrScan } from "@/lib/qr-scan";
import { getRestaurantAccess } from "@/lib/entitlements";
import { getCachedPublicMenu } from "@/lib/menu-cache";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token")?.trim() || null;
    const shouldTrack = searchParams.get("track") === "1";

    const [menuData, tokenQr] = await Promise.all([
      getCachedPublicMenu(slug),
      token
        ? prisma.qRCode.findFirst({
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
        })
        : Promise.resolve(null),
    ]);

    // Strictly block suspended, inactive, unpublished, or billing-blocked restaurants
    if (
      !menuData ||
      menuData.restaurant.status !== "ACTIVE" ||
      !menuData.restaurant.isPublished ||
      !getRestaurantAccess(menuData.restaurant).allowed
    ) {
      throw new ApiError(404, "This restaurant menu is not currently available.", "MENU_UNAVAILABLE");
    }

    let tableInfo: { id: string; tableNumber: string; label: string | null } | null = null;
    let activeQrId: string | null = menuData.generalQrId;

    if (token) {
      if (
        !tokenQr ||
        tokenQr.restaurantId !== menuData.restaurant.id ||
        !tokenQr.table ||
        !tokenQr.table.isActive
      ) {
        throw new ApiError(404, "This table QR code is invalid or has been replaced.", "INVALID_QR_TOKEN");
      }
      activeQrId = tokenQr.id;
      tableInfo = {
        id: tokenQr.table.id,
        tableNumber: tokenQr.table.tableNumber,
        label: tokenQr.table.label,
      };
    }

    // Track real QR scan event non-blockingly if requested
    if (shouldTrack && activeQrId) {
      const restaurantId = menuData.restaurant.id;
      const qrCodeId = activeQrId;
      const tableId = tableInfo?.id ?? null;
      const userAgent = request.headers.get("user-agent") || null;
      const ip = getClientIp(request);

      after(async () => {
        await recordQrScan({
          restaurantId,
          qrCodeId,
          tableId,
          userAgent,
          ip,
        });
      });
    }

    const { restaurant, categories } = menuData;

    return NextResponse.json(
      {
        restaurant: {
          name: restaurant.name,
          slug: restaurant.slug,
          logoUrl: restaurant.logoUrl,
          coverImageUrl: restaurant.coverImageUrl,
          description: restaurant.description,
          phone: restaurant.phone,
          address: restaurant.address,
          city: restaurant.city,
          state: restaurant.state,
          currency: restaurant.currency,
          defaultMenuLanguage: restaurant.defaultMenuLanguage,
          availableLanguages: restaurant.availableLanguages,
          primaryColor: restaurant.primaryColor,
          template: restaurant.template,
          menuMode: restaurant.menuMode,
          isDineInEnabled: restaurant.isDineInEnabled,
          isTakeawayEnabled: restaurant.isTakeawayEnabled,
          isDeliveryEnabled: restaurant.isDeliveryEnabled,
        },
        table: tableInfo,
        categories,
      },
      {
        headers: {
          "Cache-Control": shouldTrack
            ? "no-store"
            : "public, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
