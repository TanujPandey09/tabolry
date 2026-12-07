import crypto from "node:crypto";
import { NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createAdminNotification } from "@/lib/admin-audit";
import { checkRateLimitDistributed, getClientIp } from "@/lib/rate-limit";
import { ApiError, handleApiError } from "@/lib/tenant";
import {
  sendContactAcknowledgementEmail,
  sendSupportNotificationEmail,
} from "@/lib/email";

const stripHeaderChars = (val: string) => val.replace(/[\r\n]/g, " ").trim();

const contactSchema = z.object({
  name: z
    .string()
    .transform(stripHeaderChars)
    .pipe(z.string().min(2, "Please enter your name").max(100)),
  email: z
    .string()
    .transform((v) => stripHeaderChars(v).toLowerCase())
    .pipe(z.string().email("Please enter a valid email address").max(160)),
  businessName: z
    .string()
    .transform(stripHeaderChars)
    .pipe(z.string().max(120))
    .optional(),
  category: z.enum([
    "Onboarding & Setup",
    "Billing & Subscriptions",
    "Technical Support",
    "Sales & Demo",
    "Other",
  ]),
  phone: z
    .string()
    .transform(stripHeaderChars)
    .pipe(z.string().max(25))
    .optional(),
  message: z
    .string()
    .trim()
    .min(10, "Please include at least 10 characters describing how we can help")
    .max(3000, "Message must be 3,000 characters or fewer"),
  // Honeypot anti-spam field — must remain empty
  website: z.string().max(0).optional(),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipLimit = await checkRateLimitDistributed(`contact:ip:${ip}`, 8, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      throw new ApiError(
        429,
        "Too many inquiries submitted recently. Please wait a few minutes or email us directly.",
        "RATE_LIMITED"
      );
    }

    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      throw new ApiError(400, "Invalid request payload.", "INVALID_JSON");
    }

    // Reject honeypot spam silently without sending emails
    if (typeof (rawBody as { website?: unknown }).website === "string" && (rawBody as { website: string }).website.trim().length > 0) {
      throw new ApiError(400, "Submission rejected.", "SPAM_DETECTED");
    }

    const data = contactSchema.parse(rawBody);

    const emailLimit = await checkRateLimitDistributed(
      `contact:email:${data.email}`,
      4,
      30 * 60 * 1000
    );
    if (!emailLimit.allowed) {
      throw new ApiError(
        429,
        "You already submitted a request recently. Please check your inbox or wait a bit before sending another.",
        "DUPLICATE_RATE_LIMITED"
      );
    }

    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    const referenceId = `INQ-${dateStamp}-${suffix}`;

    // Persist inquiry in PostgreSQL SupportTicket FIRST (never show success if persistence fails!)
    const ticket = await prisma.supportTicket.create({
      data: {
        referenceId,
        name: data.name,
        email: data.email,
        businessName: data.businessName || null,
        phone: data.phone || null,
        category: data.category,
        message: data.message,
        status: "NEW",
        priority: data.category === "Billing & Subscriptions" ? "HIGH" : "NORMAL",
      },
    });

    // Notify Super Admin inbox + send emails non-blockingly so persisted tickets always succeed
    after(async () => {
      await Promise.all([
        createAdminNotification({
          type: "NEW_CONTACT_INQUIRY",
          severity: data.category === "Billing & Subscriptions" ? "WARNING" : "INFO",
          title: `New ${data.category} inquiry (${referenceId})`,
          message: `${data.name}${data.businessName ? ` · ${data.businessName}` : ""}`,
          href: `/admin/support?ref=${encodeURIComponent(referenceId)}`,
          dedupeKey: `contact:${ticket.id}`,
        }),
        sendSupportNotificationEmail({
          referenceId,
          name: data.name,
          email: data.email,
          businessName: data.businessName,
          category: data.category,
          phone: data.phone,
          message: data.message,
        }).catch(() => {}),
        sendContactAcknowledgementEmail({
          to: data.email,
          name: data.name,
          referenceId,
          category: data.category,
        }).catch(() => {}),
      ]);
    });

    return NextResponse.json(
      {
        success: true,
        referenceId,
        message: "Your inquiry has been saved and routed to our team.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
