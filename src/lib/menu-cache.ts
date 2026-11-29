import { unstable_cache, revalidateTag } from "next/cache";
import type { SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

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
    primaryColor: string;
    template: "MODERN" | "CLASSIC" | "MINIMAL";
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
    isPublished: boolean;
    isDeliveryEnabled: boolean;
    minDeliveryAmount: number;
    deliveryFee: number;
    deliveryAreas: string | null;
    estimatedPrepTimeMin: number;
    subscription: {
      status: SubscriptionStatus;
      trialEndsAt: string | null;
      currentPeriodEnd: string | null;
    } | null;
  };
  generalQrId: string | null;
  categories: Array<{
    id: string;
    name: string;
    description: string | null;
    menuItems: Array<{
      id: string;
      name: string;
      description: string | null;
      imageUrl: string | null;
      galleryImages: string[];
      price: number;
      dietaryType: "VEG" | "NON_VEG" | "EGG";
      isAvailable: boolean;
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
          primaryColor: true,
          template: true,
          status: true,
          isPublished: true,
          isDeliveryEnabled: true,
          minDeliveryAmount: true,
          deliveryFee: true,
          deliveryAreas: true,
          estimatedPrepTimeMin: true,
          subscription: {
            select: { status: true, trialEndsAt: true, currentPeriodEnd: true },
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
            menuItems: {
              orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
              select: {
                id: true,
                name: true,
                description: true,
                imageUrl: true,
                galleryImages: true,
                price: true,
                dietaryType: true,
                isAvailable: true,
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
            dietaryType: true,
            isAvailable: true,
          },
        }),
        prisma.qRCode.findFirst({
          where: { restaurantId: restaurant.id, type: "GENERAL", isActive: true },
          select: { id: true },
        }),
      ]);

      const formattedCategories = categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        menuItems: cat.menuItems.map((i) => ({
          id: i.id,
          name: i.name,
          description: i.description,
          imageUrl: i.imageUrl,
          galleryImages: i.galleryImages,
          price: Number(i.price),
          dietaryType: i.dietaryType,
          isAvailable: i.isAvailable,
        })),
      }));

      if (uncategorizedItems.length > 0) {
        formattedCategories.push({
          id: "other",
          name: "More Items",
          description: null,
          menuItems: uncategorizedItems.map((i) => ({
            id: i.id,
            name: i.name,
            description: i.description,
            imageUrl: i.imageUrl,
            galleryImages: i.galleryImages,
            price: Number(i.price),
            dietaryType: i.dietaryType,
            isAvailable: i.isAvailable,
          })),
        });
      }

      return {
        restaurant: {
          ...restaurant,
          minDeliveryAmount: Number(restaurant.minDeliveryAmount),
          deliveryFee: Number(restaurant.deliveryFee),
          subscription: restaurant.subscription
            ? {
                status: restaurant.subscription.status,
                trialEndsAt: restaurant.subscription.trialEndsAt?.toISOString() ?? null,
                currentPeriodEnd: restaurant.subscription.currentPeriodEnd?.toISOString() ?? null,
              }
            : null,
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
