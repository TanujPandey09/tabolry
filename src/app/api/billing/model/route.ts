import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  ApiError,
  handleApiError,
  requireRestaurantContext,
  requireRestaurantRole,
} from "@/lib/tenant";
import { isSubscriptionLive } from "@/lib/trial-guard";
import { revalidateMenuCache } from "@/lib/menu-cache";

const switchSchema = z.object({
  billingModel: z.enum(["SUBSCRIPTION", "PAY_PER_USE"]),
});

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER"]);
    const { billingModel } = switchSchema.parse(await request.json());

    if (ctx.restaurant.billingModel === billingModel) {
      return NextResponse.json({
        success: true,
        billingModel,
        alreadyActive: true,
      });
    }

    if (billingModel === "SUBSCRIPTION") {
      if (!isSubscriptionLive(ctx.restaurant.subscription)) {
        throw new ApiError(
          409,
          "Choose a Standard plan and complete payment before switching to subscription billing.",
          "SUBSCRIPTION_REQUIRED"
        );
      }
    }

    if (
      billingModel === "PAY_PER_USE" &&
      ctx.restaurant.subscription?.status === "ACTIVE" &&
      isSubscriptionLive(ctx.restaurant.subscription)
    ) {
      throw new ApiError(
        409,
        `Your paid subscription is active until ${
          ctx.restaurant.subscription.currentPeriodEnd?.toLocaleDateString("en-IN") ??
          "the end of the current billing period"
        }. You can switch to pay-per-use after it ends.`,
        "SUBSCRIPTION_STILL_ACTIVE"
      );
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      await tx.billingModelChange.create({
        data: {
          restaurantId: ctx.restaurant.id,
          fromModel: ctx.restaurant.billingModel,
          toModel: billingModel,
          effectiveAt: now,
          changedByUserId: ctx.user.id,
        },
      });

      return tx.restaurant.update({
        where: { id: ctx.restaurant.id },
        data: {
          billingModel,
          billingModelEffectiveAt: now,
        },
        select: {
          billingModel: true,
          billingModelEffectiveAt: true,
        },
      });
    });

    revalidateMenuCache(ctx.restaurant.slug);

    return NextResponse.json({
      success: true,
      billingModel: updated.billingModel,
      billingModelEffectiveAt: updated.billingModelEffectiveAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
