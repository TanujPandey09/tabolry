import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyEmailVerificationToken,
  createVerifiedStatusCookie,
} from "@/lib/email-verification";
import { sendWelcomeEmail } from "@/lib/email";
import { handleApiError, ApiError } from "@/lib/tenant";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token")?.trim();

    if (!token) {
      throw new ApiError(400, "Verification token is missing.", "TOKEN_MISSING");
    }

    const payload = verifyEmailVerificationToken(token);
    if (!payload) {
      throw new ApiError(
        400,
        "This verification link is invalid or has expired. Please request a new verification link.",
        "TOKEN_INVALID"
      );
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: payload.uid },
      select: { id: true, name: true, email: true, isActive: true },
    });

    if (!user || user.email.toLowerCase() !== payload.email.toLowerCase()) {
      throw new ApiError(
        404,
        "The user account associated with this verification link was not found.",
        "USER_NOT_FOUND"
      );
    }

    // Persist email verification in PostgreSQL so login & onboarding are unlocked
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date() },
    });

    // Set secure verified status cookie
    const verifiedCookie = createVerifiedStatusCookie(user.id, user.email);
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.NODE_ENV !== "production"
        ? new URL(request.url).origin
        : "https://www.tablory.online")
    ).replace(/\/$/, "");

    const redirectUrl = new URL(`${appUrl}/login`);
    redirectUrl.searchParams.set("verified", "true");
    redirectUrl.searchParams.set("email", user.email);

    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set("tablory_email_verified", verifiedCookie, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    // Dispatch idempotent welcome email non-blockingly so email issues never fail verification
    after(async () => {
      await sendWelcomeEmail({
        to: user.email,
        ownerName: user.name || "Partner",
        userId: user.id,
        appUrl,
      }).catch(() => {});
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
