import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimitDistributed, getClientIp } from "@/lib/rate-limit";
import { handleApiError, ApiError } from "@/lib/tenant";
import { sendEmailVerificationEmail } from "@/lib/email";
import { createEmailVerificationToken } from "@/lib/email-verification";
import { z } from "zod";

const resendSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const body = await request.json();
    const { email } = resendSchema.parse(body);

    const limit = await checkRateLimitDistributed(
      `resend-verification:${email}:${ip}`,
      3,
      15 * 60 * 1000 // max 3 per 15 min
    );

    if (!limit.allowed) {
      throw new ApiError(
        429,
        "Too many verification requests. Please wait a few minutes before trying again.",
        "RATE_LIMITED"
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    if (user) {
      const token = createEmailVerificationToken(user.id, user.email);
      const appUrl = (
        process.env.NEXT_PUBLIC_APP_URL ||
        (process.env.NODE_ENV !== "production"
          ? new URL(request.url).origin
          : "https://www.tablory.online")
      ).replace(/\/$/, "");

      const verificationUrl = `${appUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
      await sendEmailVerificationEmail({
        to: user.email,
        ownerName: user.name,
        verificationUrl,
      });
    }

    return NextResponse.json({
      success: true,
      message: "If an account exists with this email, a new verification link has been sent.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
