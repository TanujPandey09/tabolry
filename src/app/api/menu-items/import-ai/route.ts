import { NextResponse } from "next/server";
import {
  ApiError,
  assertActiveSubscription,
  handleApiError,
  requireRestaurantContext,
  requireRestaurantRole,
} from "@/lib/tenant";
import { checkRateLimitDistributed } from "@/lib/rate-limit";
import { extractMenuItemsFromImage } from "@/lib/ai-menu-import";
import { getLanguageInfo } from "@/lib/sarvam-translate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ctx = await requireRestaurantContext();
    requireRestaurantRole(ctx, ["OWNER", "MANAGER"]);
    assertActiveSubscription(ctx);

    const rl = await checkRateLimitDistributed(
      `ai-menu-import:${ctx.restaurant.id}`,
      8,
      60 * 60 * 1000
    );
    if (!rl.allowed) {
      throw new ApiError(
        429,
        "AI menu import limit reached. Please try again in an hour.",
        "RATE_LIMITED"
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new ApiError(400, "Please choose a menu photo.", "MISSING_FILE");
    }

    const result = await extractMenuItemsFromImage(file);
    const languageInfo = getLanguageInfo(result.detectedLanguage);

    return NextResponse.json({
      success: true,
      items: result.items,
      detectedLanguage: result.detectedLanguage,
      detectedLanguageLabel: languageInfo.label,
      detectedLanguageNative: languageInfo.nativeLabel,
      provider: result.providerUsed,
      fallbackUsed: result.fallbackUsed,
      translatedToEnglish: result.translatedToEnglish,
      note:
        result.items.length === 0
          ? "No menu items were detected. Try a clearer, well-lit photo."
          : result.translatedToEnglish
            ? `Detected ${languageInfo.label} (${languageInfo.nativeLabel}) and auto-translated to English. Review both columns before saving.`
            : "Review each item before saving.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
