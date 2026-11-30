import { NextResponse } from "next/server";
import { requireAuth, requireRestaurantContext, handleApiError, ApiError } from "@/lib/tenant";
import {
  deleteRestaurantImage,
  isOwnedRestaurantImageUrl,
  uploadRestaurantImage,
} from "@/lib/storage";
import { checkRateLimitDistributed } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    // Allow uploads during step 1 onboarding (before restaurant exists) scoped to userId,
    // or scoped to verified restaurantId once restaurant is created.
    const user = await requireAuth();

    const rl = await checkRateLimitDistributed(`upload:${user.id}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(
        429,
        "Upload rate limit exceeded. Please wait a few minutes.",
        "RATE_LIMITED"
      );
    }

    let tenantScope = `user-${user.id}`;
    let isPaidActive = false;
    try {
      const ctx = await requireRestaurantContext();
      tenantScope = ctx.restaurant.id;
      isPaidActive = ctx.restaurant.subscription?.status === "ACTIVE";
    } catch {
      // User is in onboarding Step 1 before restaurant creation
    }

    // Daily per-tenant upload quota to protect cloud storage costs
    const dailyCap = isPaidActive ? 150 : 40;
    const dailyRl = await checkRateLimitDistributed(
      `upload-daily:${tenantScope}`,
      dailyCap,
      24 * 60 * 60 * 1000
    );
    if (!dailyRl.allowed) {
      throw new ApiError(
        429,
        `Daily image upload limit (${dailyCap}/day) reached. Try again tomorrow or upgrade your plan.`,
        "DAILY_UPLOAD_LIMIT"
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "menu");
    const folder = folderRaw === "branding" ? "branding" : "menu";

    if (!(file instanceof File)) {
      throw new ApiError(400, "No image file provided.", "MISSING_FILE");
    }

    const result = await uploadRestaurantImage(file, tenantScope, folder);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireAuth();
    let body: { url?: unknown };
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, "Invalid request body.", "INVALID_BODY");
    }

    const url = typeof body.url === "string" ? body.url : "";
    if (!url) {
      throw new ApiError(400, "Image URL is required.", "MISSING_IMAGE_URL");
    }

    let tenantScope = `user-${user.id}`;
    try {
      const ctx = await requireRestaurantContext();
      tenantScope = ctx.restaurant.id;
    } catch {
      // User is in onboarding Step 1 before restaurant creation
    }

    const scope = [tenantScope, `user-${user.id}`].find((candidate) =>
      isOwnedRestaurantImageUrl(url, candidate)
    );
    if (!scope) {
      throw new ApiError(403, "You cannot delete this image.", "FORBIDDEN_IMAGE");
    }

    await deleteRestaurantImage(url, scope);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
