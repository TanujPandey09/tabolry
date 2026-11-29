import crypto from "crypto";

const ORDER_TOKEN_PURPOSE = "tablory-guest-order-v1";

function getSigningSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required to sign guest order tokens in production.");
  }
  return "dev-only-tablory-order-token-secret";
}

/**
 * Generates an HMAC-SHA256 tracking token bound to a specific order ID.
 * Prevents unauthenticated third parties from enumerating or tampering with
 * another guest's order via /api/public/orders/[id] or /pay.
 */
export function createOrderTrackingToken(orderId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${ORDER_TOKEN_PURPOSE}:${orderId}`)
    .digest("hex");
}

export function verifyOrderTrackingToken(
  orderId: string,
  providedToken: string | null | undefined
): boolean {
  if (!orderId || !providedToken || typeof providedToken !== "string") {
    return false;
  }
  const trimmed = providedToken.trim();
  if (!trimmed) return false;
  const expected = createOrderTrackingToken(orderId);
  const providedBuf = Buffer.from(trimmed, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function extractOrderTrackingToken(
  req: Request,
  bodyToken?: string | null
): string | null {
  const headerToken = req.headers.get("x-order-token");
  if (headerToken) return headerToken.trim();
  if (bodyToken) return bodyToken.trim();
  try {
    const url = new URL(req.url);
    const queryToken = url.searchParams.get("token");
    if (queryToken) return queryToken.trim();
  } catch {
    // ignore malformed URL
  }
  return null;
}
