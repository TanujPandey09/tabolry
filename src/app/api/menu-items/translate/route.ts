import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ApiError,
  assertActiveSubscription,
  handleApiError,
  requireRestaurantContext,
  requireRestaurantRole,
} from "@/lib/tenant";
import { checkRateLimitDistributed } from "@/lib/rate-limit";
import { revalidateMenuCache } from "@/lib/menu-cache";
import {
  getLanguageInfo,
  normalizeLanguageCode,
  SARVAM_LANGUAGES,
  translateMenuBatchWithSarvam,
} from "@/lib/sarvam-translate";
import { parseMenuItemVariants, parseModifierGroups } from "@/lib/menu-variants";

export const dynamic = "force-dynamic";

const translateRequestSchema = z.object({
  targetLanguageCode: z.string().trim().min(2).max(12),
  overwriteManual: z.boolean().optional().default(false),
  forceRefresh: z.boolean().optional().default(false),
  publishImmediately: z.boolean().optional().default(true),
});

const patchSchema = z.union([
  z.object({
    action: z.literal("setPublishedLanguages"),
    publishedLanguages: z.array(z.string().trim().min(2).max(12)).min(1).max(23),
  }),
  z.object({
    action: z.literal("editCategoryTranslation"),
    categoryId: z.string().min(1),
    languageCode: z.string().trim().min(2).max(12),
    name: z.string().trim().min(1).max(140),
    description: z.string().trim().max(500).optional().nullable(),
  }),
  z.object({
    action: z.literal("editItemTranslation"),
    menuItemId: z.string().min(1),
    languageCode: z.string().trim().min(2).max(12),
    name: z.string().trim().min(1).max(140),
    description: z.string().trim().max(500).optional().nullable(),
  }),
]);

export async function GET(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    const { searchParams } = new URL(request.url);
    const requestedLang = searchParams.get("languageCode")?.trim();
    const languageCode = requestedLang ? normalizeLanguageCode(requestedLang) : null;

    const [restaurant, categories, items] = await Promise.all([
      prisma.restaurant.findUnique({
        where: { id: ctx.restaurant.id },
        select: {
          defaultMenuLanguage: true,
          publishedLanguages: true,
        },
      }),
      prisma.category.findMany({
        where: { restaurantId: ctx.restaurant.id },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          description: true,
          translations: {
            select: {
              languageCode: true,
              name: true,
              description: true,
              isManual: true,
            },
          },
        },
      }),
      prisma.menuItem.findMany({
        where: { restaurantId: ctx.restaurant.id },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          name: true,
          description: true,
          translations: {
            select: {
              languageCode: true,
              name: true,
              description: true,
              isManual: true,
            },
          },
        },
      }),
    ]);

    const coverageMap = new Map<
      string,
      { categories: number; items: number; manualCount: number }
    >();

    for (const c of categories) {
      for (const tr of c.translations) {
        const entry = coverageMap.get(tr.languageCode) ?? {
          categories: 0,
          items: 0,
          manualCount: 0,
        };
        entry.categories += 1;
        if (tr.isManual) entry.manualCount += 1;
        coverageMap.set(tr.languageCode, entry);
      }
    }

    for (const it of items) {
      for (const tr of it.translations) {
        const entry = coverageMap.get(tr.languageCode) ?? {
          categories: 0,
          items: 0,
          manualCount: 0,
        };
        entry.items += 1;
        if (tr.isManual) entry.manualCount += 1;
        coverageMap.set(tr.languageCode, entry);
      }
    }

    const publishedSet = new Set(
      restaurant?.publishedLanguages?.length
        ? restaurant.publishedLanguages
        : [restaurant?.defaultMenuLanguage || "en-IN"]
    );

    const languages = Array.from(coverageMap.entries()).map(([code, stats]) => ({
      ...getLanguageInfo(code),
      published: publishedSet.has(code),
      translatedCategories: stats.categories,
      translatedItems: stats.items,
      manualEdits: stats.manualCount,
    }));

    const detail = languageCode
      ? {
          languageCode,
          categories: categories.map((c) => {
            const tr = c.translations.find((t) => t.languageCode === languageCode);
            return {
              id: c.id,
              originalName: c.name,
              originalDescription: c.description,
              translatedName: tr?.name ?? "",
              translatedDescription: tr?.description ?? "",
              isManual: Boolean(tr?.isManual),
            };
          }),
          items: items.map((it) => {
            const tr = it.translations.find((t) => t.languageCode === languageCode);
            return {
              id: it.id,
              originalName: it.name,
              originalDescription: it.description,
              translatedName: tr?.name ?? "",
              translatedDescription: tr?.description ?? "",
              isManual: Boolean(tr?.isManual),
            };
          }),
        }
      : null;

    return NextResponse.json({
      defaultMenuLanguage: restaurant?.defaultMenuLanguage || "en-IN",
      publishedLanguages: Array.from(publishedSet),
      totalCategories: categories.length,
      totalItems: items.length,
      languages,
      supportedLanguages: SARVAM_LANGUAGES,
      detail,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER"]);
    assertActiveSubscription(ctx);

    if (!process.env.SARVAM_API_KEY?.trim()) {
      throw new ApiError(
        503,
        "Translation service is not configured. Add SARVAM_API_KEY on the server.",
        "TRANSLATION_NOT_CONFIGURED"
      );
    }

    const rl = await checkRateLimitDistributed(
      `menu-translate:${ctx.restaurant.id}`,
      10,
      60 * 60 * 1000
    );
    if (!rl.allowed) {
      throw new ApiError(
        429,
        "Menu translation rate limit reached. Please try again in an hour.",
        "RATE_LIMITED"
      );
    }

    const body = translateRequestSchema.parse(await request.json());
    const targetLanguageCode = normalizeLanguageCode(body.targetLanguageCode);

    const [restaurant, categories, items] = await Promise.all([
      prisma.restaurant.findUnique({
        where: { id: ctx.restaurant.id },
        select: { defaultMenuLanguage: true, publishedLanguages: true },
      }),
      prisma.category.findMany({
        where: { restaurantId: ctx.restaurant.id },
        select: {
          id: true,
          name: true,
          description: true,
          translations: {
            where: { languageCode: targetLanguageCode },
            select: { id: true, isManual: true },
          },
        },
      }),
      prisma.menuItem.findMany({
        where: { restaurantId: ctx.restaurant.id },
        select: {
          id: true,
          name: true,
          description: true,
          variants: true,
          modifierGroups: true,
          translations: {
            where: { languageCode: targetLanguageCode },
            select: { id: true, isManual: true },
          },
        },
      }),
    ]);

    const sourceLanguageCode = restaurant?.defaultMenuLanguage || "en-IN";
    const textsToTranslate: string[] = [];
    let skippedManualCount = 0;

    const eligibleCategories = categories.filter((c) => {
      const existing = c.translations[0];
      if (existing?.isManual && !body.overwriteManual) {
        skippedManualCount += 1;
        return false;
      }
      if (existing && !body.forceRefresh && !body.overwriteManual) {
        return false;
      }
      textsToTranslate.push(c.name);
      if (c.description) textsToTranslate.push(c.description);
      return true;
    });

    const eligibleItems = items.filter((it) => {
      const existing = it.translations[0];
      if (existing?.isManual && !body.overwriteManual) {
        skippedManualCount += 1;
        return false;
      }
      if (existing && !body.forceRefresh && !body.overwriteManual) {
        return false;
      }
      textsToTranslate.push(it.name);
      if (it.description) textsToTranslate.push(it.description);
      for (const v of parseMenuItemVariants(it.variants)) {
        textsToTranslate.push(v.label);
      }
      for (const g of parseModifierGroups(it.modifierGroups)) {
        textsToTranslate.push(g.name);
        for (const o of g.options) textsToTranslate.push(o.label);
      }
      return true;
    });

    const batch = await translateMenuBatchWithSarvam(textsToTranslate, {
      sourceLanguageCode,
      targetLanguageCode,
    });

    const lookup = (text: string) => {
      const clean = text.replace(/\r?\n+/g, " ").trim();
      return batch.translations.get(clean) || clean;
    };

    await prisma.$transaction(async (tx) => {
      for (const c of eligibleCategories) {
        await tx.categoryTranslation.upsert({
          where: {
            categoryId_languageCode: {
              categoryId: c.id,
              languageCode: targetLanguageCode,
            },
          },
          create: {
            categoryId: c.id,
            languageCode: targetLanguageCode,
            name: lookup(c.name),
            description: c.description ? lookup(c.description) : null,
            isManual: false,
          },
          update: {
            name: lookup(c.name),
            description: c.description ? lookup(c.description) : null,
            isManual: false,
          },
        });
      }

      for (const it of eligibleItems) {
        const variants = parseMenuItemVariants(it.variants);
        const groups = parseModifierGroups(it.modifierGroups);

        const variantsJson =
          variants.length > 0
            ? Object.fromEntries(variants.map((v) => [v.id, lookup(v.label)]))
            : undefined;

        const modifiersJson =
          groups.length > 0
            ? Object.fromEntries(
                groups.map((g) => [
                  g.id,
                  {
                    name: lookup(g.name),
                    options: Object.fromEntries(
                      g.options.map((o) => [o.id, lookup(o.label)])
                    ),
                  },
                ])
              )
            : undefined;

        await tx.menuItemTranslation.upsert({
          where: {
            menuItemId_languageCode: {
              menuItemId: it.id,
              languageCode: targetLanguageCode,
            },
          },
          create: {
            menuItemId: it.id,
            languageCode: targetLanguageCode,
            name: lookup(it.name),
            description: it.description ? lookup(it.description) : null,
            ...(variantsJson
              ? { variantsJson: variantsJson as unknown as Prisma.InputJsonValue }
              : {}),
            ...(modifiersJson
              ? { modifiersJson: modifiersJson as unknown as Prisma.InputJsonValue }
              : {}),
            isManual: false,
          },
          update: {
            name: lookup(it.name),
            description: it.description ? lookup(it.description) : null,
            ...(variantsJson
              ? { variantsJson: variantsJson as unknown as Prisma.InputJsonValue }
              : {}),
            ...(modifiersJson
              ? { modifiersJson: modifiersJson as unknown as Prisma.InputJsonValue }
              : {}),
            isManual: false,
          },
        });
      }

      if (body.publishImmediately) {
        const nextPublished = Array.from(
          new Set([
            ...(restaurant?.publishedLanguages ?? [sourceLanguageCode]),
            sourceLanguageCode,
            targetLanguageCode,
          ])
        );
        await tx.restaurant.update({
          where: { id: ctx.restaurant.id },
          data: { publishedLanguages: nextPublished },
        });
      }
    });

    revalidateMenuCache(ctx.restaurant.slug);

    return NextResponse.json({
      success: true,
      language: getLanguageInfo(targetLanguageCode),
      translatedCategories: eligibleCategories.length,
      translatedItems: eligibleItems.length,
      skippedManualCount,
      failedCount: batch.failedCount,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER"]);
    const data = patchSchema.parse(await request.json());

    if (data.action === "setPublishedLanguages") {
      const restaurant = await prisma.restaurant.findUnique({
        where: { id: ctx.restaurant.id },
        select: { defaultMenuLanguage: true },
      });
      const defaultLang = restaurant?.defaultMenuLanguage || "en-IN";
      const normalized = Array.from(
        new Set([defaultLang, ...data.publishedLanguages.map(normalizeLanguageCode)])
      );

      await prisma.restaurant.update({
        where: { id: ctx.restaurant.id },
        data: { publishedLanguages: normalized },
      });
      revalidateMenuCache(ctx.restaurant.slug);
      return NextResponse.json({ success: true, publishedLanguages: normalized });
    }

    if (data.action === "editCategoryTranslation") {
      const cat = await prisma.category.findFirst({
        where: { id: data.categoryId, restaurantId: ctx.restaurant.id },
        select: { id: true },
      });
      if (!cat) throw new ApiError(404, "Category not found.", "NOT_FOUND");
      const languageCode = normalizeLanguageCode(data.languageCode);

      const saved = await prisma.categoryTranslation.upsert({
        where: {
          categoryId_languageCode: { categoryId: cat.id, languageCode },
        },
        create: {
          categoryId: cat.id,
          languageCode,
          name: data.name,
          description: data.description || null,
          isManual: true,
        },
        update: {
          name: data.name,
          description: data.description || null,
          isManual: true,
        },
      });
      revalidateMenuCache(ctx.restaurant.slug);
      return NextResponse.json({ success: true, translation: saved });
    }

    const item = await prisma.menuItem.findFirst({
      where: { id: data.menuItemId, restaurantId: ctx.restaurant.id },
      select: { id: true },
    });
    if (!item) throw new ApiError(404, "Menu item not found.", "NOT_FOUND");
    const languageCode = normalizeLanguageCode(data.languageCode);

    const saved = await prisma.menuItemTranslation.upsert({
      where: {
        menuItemId_languageCode: { menuItemId: item.id, languageCode },
      },
      create: {
        menuItemId: item.id,
        languageCode,
        name: data.name,
        description: data.description || null,
        isManual: true,
      },
      update: {
        name: data.name,
        description: data.description || null,
        isManual: true,
      },
    });
    revalidateMenuCache(ctx.restaurant.slug);
    return NextResponse.json({ success: true, translation: saved });
  } catch (error) {
    return handleApiError(error);
  }
}
