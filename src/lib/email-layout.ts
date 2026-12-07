const BRAND = {
  name: "Tablory",
  tagline: "Every Table Has a Story. Serve It Faster.",
  primary: "#E15A2B",
  background: "#FAF8F5",
  surface: "#FFFFFF",
  foreground: "#18181B",
  secondary: "#44403C",
  muted: "#78716C",
  border: "#E7E2DD",
  defaultAppUrl: "https://www.tablory.online",
  defaultSupportEmail: "tanujp09@gmail.com",
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getBaseUrl(appUrl?: string): string {
  return (appUrl || process.env.NEXT_PUBLIC_APP_URL || BRAND.defaultAppUrl).replace(/\/$/, "");
}

export function getPublicAssetBaseUrl(appUrl?: string): string {
  const base = getBaseUrl(appUrl);
  // External email clients (Gmail, Outlook, Apple Mail) cannot reach localhost/127.0.0.1
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base)) {
    return BRAND.defaultAppUrl;
  }
  return base;
}

export function getDefaultSupportEmail(): string {
  return process.env.SUPPORT_EMAIL?.trim() || BRAND.defaultSupportEmail;
}

export interface BrandEmailLayoutOptions {
  title: string;
  preheader: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  fallbackUrl?: string;
  footerNote?: string;
  appUrl?: string;
  supportEmail?: string;
}

export function renderBrandEmailHtml(opts: BrandEmailLayoutOptions): string {
  const baseUrl = getBaseUrl(opts.appUrl);
  const logoUrl = `${getPublicAssetBaseUrl(opts.appUrl)}/assets/logo.png`;
  const supportEmail = opts.supportEmail || getDefaultSupportEmail();
  const safeTitle = escapeHtml(opts.title);
  const safePreheader = escapeHtml(opts.preheader);
  const safeHeading = escapeHtml(opts.heading);

  const ctaBlock =
    opts.ctaLabel && opts.ctaUrl
      ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0 20px;">
          <tr>
            <td align="center" bgcolor="${BRAND.primary}" style="border-radius:6px;">
              <a href="${escapeHtml(opts.ctaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;line-height:20px;color:#FFFFFF;text-decoration:none;border-radius:6px;">
                ${escapeHtml(opts.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : "";

  const fallbackBlock = opts.fallbackUrl
    ? `<p style="margin:0 0 18px;font-size:12px;line-height:1.6;color:${BRAND.muted};word-break:break-all;">
        If the button above doesn&apos;t work, copy and paste this link into your browser:<br />
        <a href="${escapeHtml(opts.fallbackUrl)}" target="_blank" rel="noopener noreferrer" style="color:${BRAND.primary};text-decoration:underline;">${escapeHtml(opts.fallbackUrl)}</a>
      </p>`
    : "";

  const footerNoteBlock = opts.footerNote
    ? `<p style="margin:18px 0 0;padding-top:16px;border-top:1px solid ${BRAND.border};font-size:13px;line-height:1.6;color:${BRAND.muted};">
        ${opts.footerNote}
      </p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:${BRAND.background};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.foreground};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${safePreheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${BRAND.background};padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:${BRAND.surface};border:1px solid ${BRAND.border};border-radius:8px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid ${BRAND.border};background-color:${BRAND.surface};">
              <a href="${baseUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
                <img src="${logoUrl}" alt="Tablory" height="30" style="display:block;height:30px;width:auto;border:0;outline:none;text-decoration:none;font-size:18px;font-weight:800;color:${BRAND.foreground};" />
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;font-weight:700;letter-spacing:-0.02em;color:${BRAND.foreground};">
                ${safeHeading}
              </h1>
              ${opts.bodyHtml}
              ${ctaBlock}
              ${fallbackBlock}
              ${footerNoteBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:${BRAND.background};border-top:1px solid ${BRAND.border};font-size:12px;line-height:1.6;color:${BRAND.muted};">
              <strong style="color:${BRAND.foreground};">${BRAND.name}</strong> &middot; ${BRAND.tagline}<br />
              Need help? Contact <a href="mailto:${escapeHtml(supportEmail)}" style="color:${BRAND.primary};text-decoration:underline;">${escapeHtml(supportEmail)}</a> &middot; <a href="${baseUrl}" target="_blank" rel="noopener noreferrer" style="color:${BRAND.muted};text-decoration:underline;">tablory.online</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
