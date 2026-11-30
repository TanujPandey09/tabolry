import { Resend } from "resend";

const BRAND_THEME = {
  name: "Tablory",
  tagline: "Every Table Has a Story. Serve It Faster.",
  primary: "#E15A2B",
  background: "#FAF8F5",
  foreground: "#18181B",
  muted: "#78716C",
  border: "#E7E5E4",
} as const;

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendWelcomeEmail({
  to,
  ownerName,
  appUrl,
}: {
  to: string;
  ownerName: string;
  appUrl?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const resend = getResendClient();
  if (!resend) {
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || "Tablory <onboarding@resend.dev>";
  const baseUrl = (appUrl || process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
  const onboardingUrl = `${baseUrl}/onboarding`;
  const safeName = escapeHtml(ownerName || "Partner");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to ${BRAND_THEME.name}</title>
</head>
<body style="margin:0;padding:0;background-color:${BRAND_THEME.background};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_THEME.foreground};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid ${BRAND_THEME.border};border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid ${BRAND_THEME.border};">
              <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:8px;background-color:${BRAND_THEME.primary};color:#ffffff;font-weight:800;font-size:15px;vertical-align:middle;">T</span>
              <span style="margin-left:10px;font-size:20px;font-weight:800;letter-spacing:-0.02em;color:${BRAND_THEME.foreground};vertical-align:middle;">Tabl<span style="color:${BRAND_THEME.primary};">ory</span></span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:800;color:${BRAND_THEME.foreground};">
                Welcome to Tablory, ${safeName}!
              </h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#44403C;">
                Your restaurant account is ready with a <strong>14-day free trial</strong>. You can now publish your mobile QR menu, generate table-specific QR standees, and receive live kitchen &amp; UPI payment alerts.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:12px;background-color:${BRAND_THEME.primary};">
                    <a href="${onboardingUrl}" target="_blank" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">
                      Complete Restaurant Setup &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:${BRAND_THEME.muted};">
                Need help setting up your menu? Just reply to this email or open your dashboard anytime.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:${BRAND_THEME.background};border-top:1px solid ${BRAND_THEME.border};font-size:12px;color:${BRAND_THEME.muted};">
              <strong>Tablory</strong> &middot; ${BRAND_THEME.tagline}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject: "Welcome to Tablory — Your 14-Day Free Trial is Ready",
      html,
    });

    if (error) {
      console.error("Resend welcome email error:", error);
      return { sent: false, error: error.message };
    }

    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    console.error("Resend welcome email exception:", message);
    return { sent: false, error: message };
  }
}

export async function sendPasswordResetEmail({
  to,
  ownerName,
  resetUrl,
}: {
  to: string;
  ownerName: string;
  resetUrl: string;
}): Promise<{ sent: boolean; error?: string }> {
  const resend = getResendClient();
  if (!resend) {
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || "Tablory <onboarding@resend.dev>";
  const safeName = escapeHtml(ownerName || "Partner");
  const safeUrl = escapeHtml(resetUrl);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your ${BRAND_THEME.name} password</title>
</head>
<body style="margin:0;padding:0;background-color:${BRAND_THEME.background};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_THEME.foreground};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid ${BRAND_THEME.border};border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid ${BRAND_THEME.border};">
              <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:8px;background-color:${BRAND_THEME.primary};color:#ffffff;font-weight:800;font-size:15px;vertical-align:middle;">T</span>
              <span style="margin-left:10px;font-size:20px;font-weight:800;letter-spacing:-0.02em;color:${BRAND_THEME.foreground};vertical-align:middle;">Tabl<span style="color:${BRAND_THEME.primary};">ory</span></span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:800;color:${BRAND_THEME.foreground};">
                Reset your password
              </h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#44403C;">
                Hi ${safeName}, we received a request to reset your Tablory account password. Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:12px;background-color:${BRAND_THEME.primary};">
                    <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">
                      Reset Password &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:${BRAND_THEME.muted};">
                If you didn&apos;t request a password reset, you can safely ignore this email. Your password will remain unchanged.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:${BRAND_THEME.background};border-top:1px solid ${BRAND_THEME.border};font-size:12px;color:${BRAND_THEME.muted};">
              <strong>Tablory</strong> &middot; ${BRAND_THEME.tagline}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject: "Reset your Tablory password",
      html,
    });

    if (error) {
      console.error("Resend password reset email error:", error);
      return { sent: false, error: error.message };
    }

    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    console.error("Resend password reset email exception:", message);
    return { sent: false, error: message };
  }
}

export async function sendEmailVerificationEmail({
  to,
  ownerName,
  verificationUrl,
}: {
  to: string;
  ownerName: string;
  verificationUrl: string;
}): Promise<{ sent: boolean; error?: string }> {
  const resend = getResendClient();
  if (!resend) {
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || "Tablory <noreply@mail.tablory.online>";
  const safeName = escapeHtml(ownerName || "Partner");
  const safeUrl = escapeHtml(verificationUrl);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your ${BRAND_THEME.name} email address</title>
</head>
<body style="margin:0;padding:0;background-color:${BRAND_THEME.background};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_THEME.foreground};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid ${BRAND_THEME.border};border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.04);">
          <tr>
            <td style="padding:28px 32px;border-bottom:1px solid ${BRAND_THEME.border};background-color:#ffffff;">
              <span style="display:inline-block;width:32px;height:32px;line-height:32px;text-align:center;border-radius:8px;background-color:${BRAND_THEME.primary};color:#ffffff;font-weight:800;font-size:16px;vertical-align:middle;">T</span>
              <span style="margin-left:10px;font-size:22px;font-weight:800;letter-spacing:-0.02em;color:${BRAND_THEME.foreground};vertical-align:middle;">Tabl<span style="color:${BRAND_THEME.primary};">ory</span></span>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px;">
              <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:800;color:${BRAND_THEME.foreground};">
                Verify your email to start onboarding
              </h1>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#44403C;">
                Hi ${safeName}, thank you for registering with Tablory! Please confirm that <strong>${escapeHtml(to)}</strong> belongs to you before starting your restaurant setup.
              </p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#57534E;">
                Clicking the button below verifies your account and directly takes you to your 14-day free trial restaurant onboarding workspace.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0;">
                <tr>
                  <td style="border-radius:12px;background-color:${BRAND_THEME.primary};">
                    <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:12px;">
                      Verify Email &amp; Start Onboarding &rarr;
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:${BRAND_THEME.muted};">
                This verification link is valid for 24 hours. If you did not create an account on Tablory, you can safely disregard this message.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:${BRAND_THEME.background};border-top:1px solid ${BRAND_THEME.border};font-size:12px;color:${BRAND_THEME.muted};">
              <strong>Tablory</strong> &middot; ${BRAND_THEME.tagline}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject: "Verify your email to launch your Tablory restaurant",
      html,
    });

    if (error) {
      console.error("Resend verification email error:", error);
      return { sent: false, error: error.message };
    }

    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    console.error("Resend verification email exception:", message);
    return { sent: false, error: message };
  }
}
