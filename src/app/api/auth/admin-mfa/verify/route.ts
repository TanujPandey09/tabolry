import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, handleApiError, ApiError } from "@/lib/tenant";
import { checkRateLimitDistributed } from "@/lib/rate-limit";
import { recordAdminAudit } from "@/lib/admin-audit";
import {
  ADMIN_MFA_COOKIE_NAME,
  decryptMfaSecret,
  getAdminMfaCookieOptions,
  hashRecoveryCode,
  signAdminMfaCookie,
  verifyTotpCode,
} from "@/lib/admin-mfa";

const verifySchema = z.object({
  code: z.string().trim().min(6, "Enter your 6-digit code or recovery code").max(24),
});

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== "SUPER_ADMIN") {
      throw new ApiError(403, "Super admin access required", "FORBIDDEN");
    }

    const rl = await checkRateLimitDistributed(`admin-mfa:${user.id}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      throw new ApiError(
        429,
        "Too many verification attempts. Please wait a few minutes and try again.",
        "RATE_LIMITED"
      );
    }

    const { code } = verifySchema.parse(await request.json());

    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        mfaEnabled: true,
        mfaSecretEncrypted: true,
        mfaRecoveryHashes: true,
      },
    });

    if (!record?.mfaEnabled || !record.mfaSecretEncrypted) {
      return NextResponse.json({ success: true, mfaRequired: false });
    }

    const secret = decryptMfaSecret(record.mfaSecretEncrypted);
    const hashes = Array.isArray(record.mfaRecoveryHashes)
      ? (record.mfaRecoveryHashes as string[])
      : [];

    let verified = false;
    let usedRecovery = false;

    if (secret && verifyTotpCode(secret, code)) {
      verified = true;
    } else {
      const candidateHash = hashRecoveryCode(code);
      if (hashes.includes(candidateHash)) {
        verified = true;
        usedRecovery = true;
        const remaining = hashes.filter((h) => h !== candidateHash);
        await prisma.user.update({
          where: { id: user.id },
          data: { mfaRecoveryHashes: remaining },
        });
      }
    }

    if (!verified) {
      await recordAdminAudit({
        actorId: user.id,
        actorEmail: user.email,
        action: "ADMIN_MFA_VERIFY_FAILED",
        entityType: "User",
        entityId: user.id,
        outcome: "FAILURE",
      });
      throw new ApiError(401, "Invalid authenticator or recovery code.", "INVALID_MFA_CODE");
    }

    await recordAdminAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: usedRecovery ? "ADMIN_MFA_VERIFIED_RECOVERY" : "ADMIN_MFA_VERIFIED",
      entityType: "User",
      entityId: user.id,
    });

    const response = NextResponse.json({ success: true, usedRecovery });
    response.cookies.set(
      ADMIN_MFA_COOKIE_NAME,
      signAdminMfaCookie(user.id),
      getAdminMfaCookieOptions()
    );
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
