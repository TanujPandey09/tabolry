import crypto from "crypto";

export const EMAIL_VERIFICATION_EXPIRY_HOURS = 24;
const VERIFY_TTL_MS = EMAIL_VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000; // 24 hours

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured.");
  }
  return secret;
}

/**
 * Creates a cryptographically signed HMAC token for email verification.
 * Contains user ID, email, expiration timestamp, and HMAC signature.
 */
export function createEmailVerificationToken(userId: string, email: string): string {
  const exp = Date.now() + VERIFY_TTL_MS;
  const normalizedEmail = email.trim().toLowerCase();
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, eml: normalizedEmail, exp, typ: "verify_email" })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

/**
 * Verifies the email verification token and returns the payload if valid.
 */
export function verifyEmailVerificationToken(token: string): {
  uid: string;
  email: string;
  exp: number;
} | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid?: string;
      eml?: string;
      exp?: number;
      typ?: string;
    };

    if (!parsed.uid || !parsed.eml || !parsed.exp || parsed.typ !== "verify_email") {
      return null;
    }

    if (Date.now() > parsed.exp) {
      return null;
    }

    return {
      uid: parsed.uid,
      email: parsed.eml,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/**
 * Encodes a short-lived verification status cookie so client pages (like /onboarding)
 * know the user has verified their email in this browser session.
 */
export function createVerifiedStatusCookie(userId: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, eml: email.trim().toLowerCase(), v: true })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function isVerifiedStatusCookieValid(cookieValue: string | undefined, userId: string): boolean {
  if (!cookieValue) return false;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return false;

  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid?: string;
      v?: boolean;
    };
    return parsed.uid === userId && parsed.v === true;
  } catch {
    return false;
  }
}
