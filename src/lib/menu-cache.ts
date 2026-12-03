import { unstable_cache, revalidateTag } from "next/cache";
import type {
  PayPerUseInvoiceStatus,
  SubscriptionStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parseMenuItemVariants,
  parseModifierGroups,
  type MenuItemVariant,
  type ModifierGroup,
} from "@/lib/menu-variants";

export const MENU_TAG_PREFIX = "menu:";
export const PLANS_CACHE_TAG = "subscription-plans";

export function menuCacheTag(slug: string): string {
  return `${MENU_TAG_PREFIX}${slug}`;
}

export function revalidateMenuCache(slug?: string | null): void {
  if (!slug) return;
  try {
    revalidateTag(menuCacheTag(slug));
  } catch {
    // Ignore when invoked outside Next.js request lifecycle (e.g. standalone scripts)
  }
}

export function revalidatePlansCache(): void {
  try {
    revalidateTag(PLANS_CACHE_TAG);
  } catch {
    // Ignore outside Next.js request lifecycle
  }
}

export interface CachedPublicMenuData {
  restaurant: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    coverImageUrl: string | null;
    description: string | null;
    phone: string | null;
    whatsappNumber: string | null;
    upiId: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    currency: string;
    timezone: string;
    defaultMenuLanguage: string;
    availableLanguages: string[];
    primaryColor: string;
    template: "MODERN" | "CLASSIC" | "MINIMAL";
    menuMode: "VIEW_ONLY" | "ORDERING";
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
    isPublished: boolean;
    isDineInEnabled: boolean;
    isTakeawayEnabled: boolean;
    isDeliveryEnabled: boolean;
    minDeliveryAmount: number;
    deliveryFee: number;
    deliveryAreas: string | null;
    estimatedPrepTimeMin: number;
    billingModel: "SUBSCRIPTION" | "PAY_PER_USE";
    billingModelEffectiveAt: string | null;
    subscription: {
      status: SubscriptionStatus;
      trialEndsAt: string | null;
      currentPeriodEnd: string | null;
    } | null;
    payPerUseInvoices: Array<{
      status: PayPerUseInvoiceStatus;
      periodEnd: string;
    }>;
  };
  generalQrId: string | null;
  categories: Array<{
    id: string;
    name: string;
    description: string | null;
    menuSection: string | null;
    availableFrom: string | null;
    availableUntil: string | null;
    translations: Array<{
      languageCode: string;
      name: string;
      description: string | null;
    }>;
    menuItems: Array<{
      id: string;
      name: string;
      description: string | null;
      imageUrl: string | null;
      galleryImages: string[];
      price: number;
      servingSize: string | null;
      variants: MenuItemVariant[];
      modifierGroups: ModifierGroup[];
      dietaryType: "VEG" | "NON_VEG" | "EGG" | "UNKNOWN";
      tags: string[];
      isAvailable: boolean;
      translations: Array<{
        languageCode: string;
        name: string;
        description: string | null;
        variantsJson?: Record<string, string> | null;
        modifiersJson?: Record<string, { name?: string; options?: Record<string, string> }> | null;
      }>;
    }>;
  }>;
}

export function getCachedPublicMenu(slug: string): Promise<CachedPublicMenuData | null> {
  const loader = unstable_cache(
    async (): Promise<CachedPublicMenuData | null> => {
      const restaurant = await prisma.restaurant.findUnique({
        where: { slug },
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          coverImageUrl: true,
          description: true,
          phone: true,
          whatsappNumber: true,
          upiId: true,
          address: true,
          city: true,
          state: true,
          currency: true,
          timezone: true,
          defaultMenuLanguage: true,
          publishedLanguages: true,
          primaryColor: true,
          template: true,
          menuMode: true,
          status: true,
          isPublished: true,
          isDineInEnabled: true,
          isTakeawayEnabled: true,
          isDeliveryEnabled: true,
          minDeliveryAmount: true,
          deliveryFee: true,
          deliveryAreas: true,
          estimatedPrepTimeMin: true,
          billingModel: true,
          billingModelEffectiveAt: true,
          subscription: {
            select: { status: true, trialEndsAt: true, currentPeriodEnd: true },
          },
          payPerUseInvoices: {
            where: { status: { in: ["PENDING", "OVERDUE"] } },
            orderBy: { periodEnd: "desc" },
            take: 3,
            select: { status: true, periodEnd: true },
          },
        },
      });

      if (!restaurant) return null;

      const [categories, uncategorizedItems, generalQr] = await Promise.all([
        prisma.category.findMany({
          where: { restaurantId: restaurant.id, isActive: true },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            name: true,
            description: true,
            menuSection: true,
            availableFrom: true,
            availableUntil: true,
            translations: {
              select: {
                languageCode: true,
                name: true,
                description: true,
              },
            },
            menuItems: {
              orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
              select: {
                id: true,
                name: true,
                description: true,
                imageUrl: true,
                galleryImages: true,
                price: true,
                servingSize: true,
                variants: true,
                modifierGroups: true,
                dietaryType: true,
                tags: true,
                isAvailable: true,
                translations: {
                  select: {
                    languageCode: true,
                    name: true,
                    description: true,
                    variantsJson: true,
                    modifiersJson: true,
                  },
                },
              },
            },
          },
        }),
        prisma.menuItem.findMany({
          where: { restaurantId: restaurant.id, categoryId: null },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            name: true,
            description: true,
            imageUrl: true,
            galleryImages: true,
            price: true,
            servingSize: true,
            variants: true,
            modifierGroups: true,
            dietaryType: true,
            tags: true,
            isAvailable: true,
            translations: {
              select: {
                languageCode: true,
                name: true,
                description: true,
                variantsJson: true,
                modifiersJson: true,
              },
            },
          },
        }),
        prisma.qRCode.findFirst({
          where: { restaurantId: restaurant.id, type: "GENERAL", isActive: true },
          select: { id: true },
        }),
      ]);

      const languageSet = new Set<string>([restaurant.defaultMenuLanguage || "en-IN"]);

      const formattedCategories = categories.map((cat) => {
        for (const tr of cat.translations) languageSet.add(tr.languageCode);
        return {
          id: cat.id,
          name: cat.name,
          description: cat.description,
          menuSection: cat.menuSection ?? null,
          availableFrom: cat.availableFrom ?? null,
          availableUntil: cat.availableUntil ?? null,
          translations: cat.translations,
          menuItems: cat.menuItems.map((i) => {
            for (const tr of i.translations) languageSet.add(tr.languageCode);
            return {
              id: i.id,
              name: i.name,
              description: i.description,
              imageUrl: i.imageUrl,
              galleryImages: i.galleryImages,
              price: Number(i.price),
              servingSize: i.servingSize,
              variants: parseMenuItemVariants(i.variants),
              modifierGroups: parseModifierGroups(i.modifierGroups),
              dietaryType: i.dietaryType,
              tags: i.tags ?? [],
              isAvailable: i.isAvailable,
              translations: i.translations.map((tr) => ({
                languageCode: tr.languageCode,
                name: tr.name,
                description: tr.description,
                variantsJson:
                  tr.variantsJson && typeof tr.variantsJson === "object"
                    ? (tr.variantsJson as Record<string, string>)
                    : null,
                modifiersJson:
                  tr.modifiersJson && typeof tr.modifiersJson === "object"
                    ? (tr.modifiersJson as Record<
                        string,
                        { name?: string; options?: Record<string, string> }
                      >)
                    : null,
              })),
            };
          }),
        };
      });

      if (uncategorizedItems.length > 0) {
        formattedCategories.push({
          id: "other",
          name: "More Items",
          description: null,
          menuSection: null,
          availableFrom: null,
          availableUntil: null,
          translations: [],
          menuItems: uncategorizedItems.map((i) => {
            for (const tr of i.translations) languageSet.add(tr.languageCode);
            return {
              id: i.id,
              name: i.name,
              description: i.description,
              imageUrl: i.imageUrl,
              galleryImages: i.galleryImages,
              price: Number(i.price),
              servingSize: i.servingSize,
              variants: parseMenuItemVariants(i.variants),
              modifierGroups: parseModifierGroups(i.modifierGroups),
              dietaryType: i.dietaryType,
              tags: i.tags ?? [],
              isAvailable: i.isAvailable,
              translations: i.translations.map((tr) => ({
                languageCode: tr.languageCode,
                name: tr.name,
                description: tr.description,
                variantsJson:
                  tr.variantsJson && typeof tr.variantsJson === "object"
                    ? (tr.variantsJson as Record<string, string>)
                    : null,
                modifiersJson:
                  tr.modifiersJson && typeof tr.modifiersJson === "object"
                    ? (tr.modifiersJson as Record<
                        string,
                        { name?: string; options?: Record<string, string> }
                      >)
                    : null,
              })),
            };
          }),
        });
      }

      const defaultLang = restaurant.defaultMenuLanguage || "en-IN";
      const publishedSet = new Set<string>(
        restaurant.publishedLanguages?.length
          ? [defaultLang, ...restaurant.publishedLanguages]
          : [defaultLang]
      );
      const availableLanguages = Array.from(languageSet).filter((code) =>
        publishedSet.has(code)
      );

      return {
        restaurant: {
          ...restaurant,
          defaultMenuLanguage: restaurant.defaultMenuLanguage || "en-IN",
          availableLanguages,
          minDeliveryAmount: Number(restaurant.minDeliveryAmount),
          deliveryFee: Number(restaurant.deliveryFee),
          billingModelEffectiveAt:
            restaurant.billingModelEffectiveAt?.toISOString() ?? null,
          subscription: restaurant.subscription
            ? {
                status: restaurant.subscription.status,
                trialEndsAt: restaurant.subscription.trialEndsAt?.toISOString() ?? null,
                currentPeriodEnd: restaurant.subscription.currentPeriodEnd?.toISOString() ?? null,
              }
            : null,
          payPerUseInvoices: restaurant.payPerUseInvoices.map((invoice) => ({
            status: invoice.status,
            periodEnd: invoice.periodEnd.toISOString(),
          })),
        },
        generalQrId: generalQr?.id ?? null,
        categories: formattedCategories,
      };
    },
    ["public-menu-v1", slug],
    {
      revalidate: 60,
      tags: [menuCacheTag(slug)],
    }
  );

  return loader();
}

export const getCachedActivePlans = unstable_cache(
  async () => {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
    return plans.map((p) => ({
      ...p,
      monthlyPrice: Number(p.monthlyPrice),
      yearlyPrice: Number(p.yearlyPrice),
    }));
  },
  ["active-subscription-plans-v1"],
  {
    revalidate: 300,
    tags: [PLANS_CACHE_TAG],
  }
);
