import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import {
  ADMIN_MFA_COOKIE_NAME,
  buildOtpAuthUri,
  decryptMfaSecret,
  encryptMfaSecret,
  generateBase32Secret,
  generateRecoveryCodes,
  getAdminMfaCookieOptions,
  hashRecoveryCode,
  signAdminMfaCookie,
  verifyTotpCode,
} from "@/lib/admin-mfa";

const postMfaSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("START_SETUP") }),
  z.object({
    action: z.literal("CONFIRM_ENABLE"),
    secret: z.string().trim().min(16).max(128),
    code: z.string().trim().min(6).max(12),
  }),
]);

const disableMfaSchema = z.object({
  code: z.string().trim().min(6).max(20),
});

export async function GET() {
  try {
    const adminUser = await requireSuperAdmin();
    const record = await prisma.user.findUnique({
      where: { id: adminUser.id },
      select: {
        email: true,
        mfaEnabled: true,
        mfaRecoveryHashes: true,
      },
    });
    const hashes = Array.isArray(record?.mfaRecoveryHashes)
      ? (record.mfaRecoveryHashes as string[])
      : [];

    return NextResponse.json({
      email: record?.email || adminUser.email,
      mfaEnabled: Boolean(record?.mfaEnabled),
      recoveryCodesRemaining: hashes.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const payload = postMfaSchema.parse(await request.json());

    if (payload.action === "START_SETUP") {
      const secret = generateBase32Secret(20);
      const otpauthUri = buildOtpAuthUri(adminUser.email, secret);
      const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 220,
      });

      return NextResponse.json({
        secret,
        qrDataUrl,
        email: adminUser.email,
      });
    }

    // CONFIRM_ENABLE
    if (!verifyTotpCode(payload.secret, payload.code)) {
      throw new ApiError(
        400,
        "Invalid 6-digit code. Check the code in your Authenticator app and try again.",
        "INVALID_MFA_CODE"
      );
    }

    const encrypted = encryptMfaSecret(payload.secret);
    const { plainCodes, hashes } = generateRecoveryCodes(8);

    await prisma.user.update({
      where: { id: adminUser.id },
      data: {
        mfaEnabled: true,
        mfaSecretEncrypted: encrypted,
        mfaRecoveryHashes: hashes,
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "ADMIN_MFA_ENABLED",
      entityType: "User",
      entityId: adminUser.id,
    });

    const response = NextResponse.json({
      success: true,
      mfaEnabled: true,
      recoveryCodes: plainCodes,
    });
    response.cookies.set(
      ADMIN_MFA_COOKIE_NAME,
      signAdminMfaCookie(adminUser.id),
      getAdminMfaCookieOptions()
    );
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const adminUser = await requireSuperAdmin();
    const { code } = disableMfaSchema.parse(await request.json());

    const record = await prisma.user.findUnique({
      where: { id: adminUser.id },
      select: {
        mfaEnabled: true,
        mfaSecretEncrypted: true,
        mfaRecoveryHashes: true,
      },
    });
    if (!record?.mfaEnabled || !record.mfaSecretEncrypted) {
      throw new ApiError(400, "MFA is not currently enabled on this account.", "MFA_NOT_ENABLED");
    }

    const secret = decryptMfaSecret(record.mfaSecretEncrypted);
    const hashes = Array.isArray(record.mfaRecoveryHashes)
      ? (record.mfaRecoveryHashes as string[])
      : [];
    const codeHash = hashRecoveryCode(code);
    const matchesTotp = secret ? verifyTotpCode(secret, code) : false;
    const matchesRecovery = hashes.includes(codeHash);

    if (!matchesTotp && !matchesRecovery) {
      throw new ApiError(400, "Invalid authenticator or recovery code.", "INVALID_MFA_CODE");
    }

    await prisma.user.update({
      where: { id: adminUser.id },
      data: {
        mfaEnabled: false,
        mfaSecretEncrypted: null,
        mfaRecoveryHashes: [],
      },
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: "ADMIN_MFA_DISABLED",
      entityType: "User",
      entityId: adminUser.id,
    });

    const response = NextResponse.json({ success: true, mfaEnabled: false });
    response.cookies.delete(ADMIN_MFA_COOKIE_NAME);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
