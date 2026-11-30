import { NextResponse, after } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { handleApiError, ApiError } from "@/lib/tenant";
import { checkRateLimitDistributed, getClientIp } from "@/lib/rate-limit";
import { sendWelcomeEmail, sendEmailVerificationEmail } from "@/lib/email";
import { createEmailVerificationToken } from "@/lib/email-verification";
import {
  canonicalizeEmail,
  isDisposableEmail,
  checkEmailTypo,
  hasDeliverableMailServer,
} from "@/lib/trial-guard";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = await checkRateLimitDistributed(`register:${ip}`, 15, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(
        429,
        "Too many registration attempts. Please try again in a few minutes.",
        "RATE_LIMITED"
      );
    }

    const body = await request.json();
    const data = registerSchema.parse(body);

    if (isDisposableEmail(data.email)) {
      throw new ApiError(
        400,
        "Disposable or temporary email addresses are not allowed. Please use your business or personal email.",
        "DISPOSABLE_EMAIL_NOT_ALLOWED"
      );
    }

    const typo = checkEmailTypo(data.email);
    if (typo.hasTypo && typo.suggestedDomain) {
      throw new ApiError(
        400,
        `Did you mean @${typo.suggestedDomain}? Please double-check your email domain.`,
        "INVALID_EMAIL_DOMAIN"
      );
    }

    const isDeliverable = await hasDeliverableMailServer(data.email);
    if (!isDeliverable) {
      throw new ApiError(
        400,
        "The email domain does not appear to exist or cannot receive mail. Please enter a valid, working email address.",
        "INVALID_EMAIL_DOMAIN"
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existing) {
      throw new ApiError(
        409,
        "An account with this email address already exists.",
        "EMAIL_EXISTS"
      );
    }

    // Prevent Gmail dot-trick & "+alias" trial cycling (e.g. user+2@gmail.com)
    const canonical = canonicalizeEmail(data.email);
    const domain = canonical.split("@")[1];
    if (domain) {
      const sameDomainUsers = await prisma.user.findMany({
        where: {
          OR: [
            { email: { endsWith: `@${domain}` } },
            ...(domain === "gmail.com"
              ? [{ email: { endsWith: "@googlemail.com" } }]
              : []),
          ],
        },
        select: { email: true },
      });

      const aliasConflict = sameDomainUsers.some(
        (u) => canonicalizeEmail(u.email) === canonical
      );
      if (aliasConflict) {
        throw new ApiError(
          409,
          "An account with this email address (or an alias of it) already exists. Please sign in instead.",
          "EMAIL_EXISTS"
        );
      }
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: "RESTAURANT_OWNER",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    // Generate cryptographic verification link and send email off the critical path
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.NODE_ENV !== "production" ? new URL(request.url).origin : "https://www.tablory.online")
    ).replace(/\/$/, "");

    const verificationToken = createEmailVerificationToken(user.id, user.email);
    const verificationUrl = `${appUrl}/api/auth/verify-email?token=${encodeURIComponent(verificationToken)}`;

    after(async () => {
      try {
        await sendEmailVerificationEmail({
          to: user.email,
          ownerName: user.name,
          verificationUrl,
        });
      } catch (emailErr) {
        console.error("Verification email failed after registration:", emailErr);
      }
    });

    return NextResponse.json({ user, verificationSent: true }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
