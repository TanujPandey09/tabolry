import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  requireRestaurantContext,
  assertActiveSubscription,
  handleApiError,
  ApiError,
} from "@/lib/tenant";
import { createTableSchema } from "@/lib/validators";
import { generateSecureToken, getAppBaseUrl } from "@/lib/utils";
import { buildMenuUrl, generateQrDataUrl } from "@/lib/qr";
import { getEffectiveBillingModel } from "@/lib/entitlements";

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const baseUrl = getAppBaseUrl(request.url);
    const { searchParams } = new URL(request.url);
    const isLite = searchParams.get("format") === "lite";

    // Fetch general QR and tables in parallel
    const [existingGeneralQr, tables] = await Promise.all([
      prisma.qRCode.findFirst({
        where: {
          restaurantId: ctx.restaurant.id,
          type: "GENERAL",
          isActive: true,
        },
        include: { _count: { select: { scanEvents: true } } },
      }),
      prisma.restaurantTable.findMany({
        where: { restaurantId: ctx.restaurant.id, isActive: true },
        orderBy: [{ createdAt: "asc" }],
        include: {
          qrCodes: {
            where: { isActive: true },
            take: 1,
            orderBy: { createdAt: "desc" },
          },
          _count: {
            select: { scanEvents: true },
          },
        },
      }),
    ]);

    let generalQr = existingGeneralQr;
    if (!generalQr) {
      generalQr = await prisma.qRCode.create({
        data: {
          restaurantId: ctx.restaurant.id,
          type: "GENERAL",
          token: generateSecureToken(),
          isActive: true,
        },
        include: { _count: { select: { scanEvents: true } } },
      });
    }

    const generalUrl = buildMenuUrl(baseUrl, ctx.restaurant.slug);
    const generalQrDataUrl = isLite ? "" : await generateQrDataUrl(generalUrl, 320);

    const enrichedTables = await Promise.all(
      tables.map(async (table) => {
        let activeQr = table.qrCodes[0];
        if (!activeQr) {
          activeQr = await prisma.qRCode.create({
            data: {
              restaurantId: ctx.restaurant.id,
              tableId: table.id,
              type: "TABLE",
              token: generateSecureToken(),
              isActive: true,
            },
          });
        }
        const url = buildMenuUrl(baseUrl, ctx.restaurant.slug, activeQr.token);
        const qrDataUrl = isLite ? "" : await generateQrDataUrl(url, 320);
        return {
          id: table.id,
          tableNumber: table.tableNumber,
          label: table.label,
          capacity: table.capacity,
          isActive: table.isActive,
          createdAt: table.createdAt,
          scanCount: table._count.scanEvents,
          qrCode: {
            id: activeQr.id,
            token: activeQr.token,
            url,
            qrDataUrl,
            regeneratedAt: activeQr.regeneratedAt,
          },
        };
      })
    );

    return NextResponse.json({
      restaurant: {
        id: ctx.restaurant.id,
        name: ctx.restaurant.name,
        slug: ctx.restaurant.slug,
        primaryColor: ctx.restaurant.primaryColor,
        isPublished: ctx.restaurant.isPublished,
        menuMode: ctx.restaurant.menuMode,
        isDineInEnabled: ctx.restaurant.isDineInEnabled,
        isTakeawayEnabled: ctx.restaurant.isTakeawayEnabled,
        isDeliveryEnabled: ctx.restaurant.isDeliveryEnabled,
      },
      generalQr: {
        id: generalQr.id,
        token: generalQr.token,
        url: generalUrl,
        qrDataUrl: generalQrDataUrl,
        scanCount: generalQr._count.scanEvents,
        regeneratedAt: generalQr.regeneratedAt,
      },
      tables: enrichedTables,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    assertActiveSubscription(ctx);
    const baseUrl = getAppBaseUrl(request.url);
    const body = await request.json();

    // Optional sequential bulk table creation (e.g. Table 1..40) respecting plan limits
    if (body && typeof body === "object" && body.bulk && typeof body.bulk === "object") {
      const prefix = typeof body.bulk.prefix === "string" ? body.bulk.prefix.trim() : "";
      const startNumber = Math.floor(Number(body.bulk.startNumber) || 1);
      const endNumber = Math.floor(Number(body.bulk.endNumber) || startNumber);
      const capacity = body.bulk.capacity ? Math.floor(Number(body.bulk.capacity)) : null;
      const label = typeof body.bulk.label === "string" ? body.bulk.label.trim() || null : null;

      if (startNumber < 1 || endNumber < startNumber || endNumber - startNumber + 1 > 100) {
        throw new ApiError(
          400,
          "Bulk creation supports between 1 and 100 tables in a single range.",
          "INVALID_BULK_RANGE"
        );
      }

      const candidateNumbers: string[] = [];
      for (let n = startNumber; n <= endNumber; n++) {
        candidateNumbers.push(prefix ? `${prefix}${n}` : String(n));
      }

      const existingTables = await prisma.restaurantTable.findMany({
        where: { restaurantId: ctx.restaurant.id },
        select: { tableNumber: true, isActive: true },
      });
      const existingSet = new Set(existingTables.map((t) => t.tableNumber.toLowerCase()));
      const activeCount = existingTables.filter((t) => t.isActive).length;
      const toCreate = candidateNumbers.filter((num) => !existingSet.has(num.toLowerCase()));

      if (toCreate.length === 0) {
        throw new ApiError(
          409,
          "All tables in this range already exist in your restaurant.",
          "DUPLICATE_TABLE"
        );
      }

      if (getEffectiveBillingModel(ctx.restaurant) !== "PAY_PER_USE") {
        const maxTables = ctx.restaurant.subscription?.plan?.maxTables ?? 50;
        if (activeCount + toCreate.length > maxTables) {
          throw new ApiError(
            403,
            `Your current plan supports up to ${maxTables} tables (${activeCount} configured). Switch to Pay Per Use in Billing for unlimited tables.`,
            "PLAN_LIMIT_REACHED"
          );
        }
      }

      const created = await prisma.$transaction(
        toCreate.map((tableNumber) =>
          prisma.restaurantTable.create({
            data: {
              restaurantId: ctx.restaurant.id,
              tableNumber,
              label,
              capacity,
              isActive: true,
              qrCodes: {
                create: {
                  restaurantId: ctx.restaurant.id,
                  type: "TABLE",
                  token: generateSecureToken(),
                  isActive: true,
                },
              },
            },
          })
        )
      );

      return NextResponse.json(
        {
          createdCount: created.length,
          skippedCount: candidateNumbers.length - created.length,
        },
        { status: 201 }
      );
    }

    // Pay-per-use tables are billed per active table, not capped by a plan.
    if (getEffectiveBillingModel(ctx.restaurant) !== "PAY_PER_USE") {
      const maxTables = ctx.restaurant.subscription?.plan?.maxTables ?? 50;
      const currentCount = await prisma.restaurantTable.count({
        where: { restaurantId: ctx.restaurant.id, isActive: true },
      });
      if (currentCount >= maxTables) {
        throw new ApiError(
          403,
          `Your current plan supports up to ${maxTables} tables. Contact support to upgrade.`,
          "PLAN_LIMIT_REACHED"
        );
      }
    }

    const data = createTableSchema.parse(body);

    const existing = await prisma.restaurantTable.findUnique({
      where: {
        restaurantId_tableNumber: {
          restaurantId: ctx.restaurant.id,
          tableNumber: data.tableNumber,
        },
      },
    });

    if (existing) {
      throw new ApiError(
        409,
        `Table "${data.tableNumber}" already exists in your restaurant.`,
        "DUPLICATE_TABLE"
      );
    }

    const token = generateSecureToken();

    const table = await prisma.restaurantTable.create({
      data: {
        restaurantId: ctx.restaurant.id,
        tableNumber: data.tableNumber,
        label: data.label || null,
        capacity: data.capacity ?? null,
        isActive: data.isActive ?? true,
        qrCodes: {
          create: {
            restaurantId: ctx.restaurant.id,
            type: "TABLE",
            token,
            isActive: true,
          },
        },
      },
      include: {
        qrCodes: { where: { isActive: true }, take: 1 },
      },
    });

    const activeQr = table.qrCodes[0];
    const url = buildMenuUrl(baseUrl, ctx.restaurant.slug, activeQr.token);
    const qrDataUrl = await generateQrDataUrl(url, 320);

    return NextResponse.json(
      {
        table: {
          id: table.id,
          tableNumber: table.tableNumber,
          label: table.label,
          capacity: table.capacity,
          isActive: table.isActive,
          createdAt: table.createdAt,
          scanCount: 0,
          qrCode: {
            id: activeQr.id,
            token: activeQr.token,
            url,
            qrDataUrl,
            regeneratedAt: activeQr.regeneratedAt,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
