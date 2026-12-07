import { NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, handleApiError, ApiError } from "@/lib/tenant";
import { recordAdminAudit } from "@/lib/admin-audit";
import { revalidateMenuCache } from "@/lib/menu-cache";
import { sendWelcomeEmail, sendEmailVerificationEmail } from "@/lib/email";
import { createEmailVerificationToken } from "@/lib/email-verification";

const adminRestaurantActionSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED", "INACTIVE"]).optional(),
  isPublished: z.boolean().optional(),
  planId: z.string().min(1).optional(),
  subscriptionStatus: z
    .enum(["TRIALING", "ACTIVE", "EXPIRED", "SUSPENDED", "CANCELLED"])
    .optional(),
  billingCycle: z.enum(["TRIAL", "MONTHLY", "YEARLY"]).optional(),
  trialEndsAt: z.string().datetime().optional().nullable(),
  currentPeriodEnd: z.string().datetime().optional().nullable(),
  extendTrialDays: z.coerce.number().int().min(1).max(90).optional(),
  notes: z.string().max(1500).optional().nullable(),
  reason: z.string().trim().max(400).optional(),
  acknowledgeActiveSessions: z.boolean().optional(),
  emailAction: z.enum(["RESEND_VERIFICATION", "RESEND_WELCOME"]).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await params;

    const [restaurant, activeSessionsCount, completedOrdersCount, recentOrders] = await Promise.all([
      prisma.restaurant.findUnique({
        where: { id },
        include: {
          memberships: {
            orderBy: { createdAt: "asc" },
            include: {
              user: { select: { id: true, name: true, email: true, isActive: true, createdAt: true } },
            },
          },
          subscription: { include: { plan: true } },
          subscriptionPayments: {
            take: 10,
            orderBy: { createdAt: "desc" },
            include: { plan: { select: { name: true } } },
          },
          payPerUseInvoices: {
            take: 10,
            orderBy: { periodStart: "desc" },
          },
          _count: {
            select: {
              categories: true,
              menuItems: true,
              tables: { where: { isActive: true } },
              scanEvents: true,
              orders: true,
            },
          },
        },
      }),
      prisma.tableSession.count({
        where: { restaurantId: id, status: "ACTIVE" },
      }),
      prisma.order.count({
        where: { restaurantId: id, status: "COMPLETED" },
      }),
      prisma.order.findMany({
        where: { restaurantId: id },
        take: 10,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          orderType: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          createdAt: true,
        },
      }),
    ]);

    if (!restaurant) {
      throw new ApiError(404, "Restaurant not found.", "NOT_FOUND");
    }

    return NextResponse.json({
      restaurant: {
        ...restaurant,
        subscriptionPayments: restaurant.subscriptionPayments.map((p) => ({
          ...p,
          amount: Number(p.amount),
        })),
        payPerUseInvoices: restaurant.payPerUseInvoices.map((inv) => ({
          ...inv,
          subtotal: Number(inv.subtotal),
          taxAmount: Number(inv.taxAmount),
          totalAmount: Number(inv.totalAmount),
        })),
      },
      operational: {
        activeSessionsCount,
        completedOrdersCount,
        recentOrders: recentOrders.map((o) => ({
          ...o,
          totalAmount: Number(o.totalAmount),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const adminUser = await requireSuperAdmin();
    const { id } = await params;

    const existing = await prisma.restaurant.findUnique({
      where: { id },
      include: {
        subscription: true,
        memberships: {
          where: { role: "OWNER" },
          include: { user: { select: { id: true, name: true, email: true } } },
          take: 1,
        },
      },
    });

    if (!existing) {
      throw new ApiError(404, "Restaurant not found.", "NOT_FOUND");
    }

    const body = await request.json();
    const data = adminRestaurantActionSchema.parse(body);

    // Handle authorized outreach email actions
    if (data.emailAction) {
      const owner = existing.memberships[0]?.user;
      if (!owner) {
        throw new ApiError(400, "No owner user associated with this restaurant.", "OWNER_MISSING");
      }
      const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
      if (data.emailAction === "RESEND_WELCOME") {
        after(async () => {
          await sendWelcomeEmail({
            to: owner.email,
            ownerName: owner.name || "Partner",
            appUrl,
          }).catch(() => {});
        });
      } else if (data.emailAction === "RESEND_VERIFICATION") {
        const token = createEmailVerificationToken(owner.id, owner.email);
        const verificationUrl = `${appUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
        after(async () => {
          await sendEmailVerificationEmail({
            to: owner.email,
            ownerName: owner.name || "Partner",
            verificationUrl,
            appUrl,
          }).catch(() => {});
        });
      }

      console.info(
        JSON.stringify({
          audit: "ADMIN_EMAIL_ACTION",
          actorId: adminUser.id,
          actorEmail: adminUser.email,
          restaurantId: id,
          action: data.emailAction,
          timestamp: new Date().toISOString(),
        })
      );

      return NextResponse.json({
        success: true,
        message:
          data.emailAction === "RESEND_WELCOME"
            ? "Welcome email queued for delivery."
            : "Verification email queued for delivery.",
      });
    }

    // Require mandatory reason for suspension or trial extension
    if (data.status === "SUSPENDED" && existing.status !== "SUSPENDED") {
      if (!data.reason || data.reason.length < 5) {
        throw new ApiError(
          400,
          "A reason (at least 5 characters) is required to suspend a restaurant.",
          "REASON_REQUIRED"
        );
      }
      const openSessions = await prisma.tableSession.count({
        where: { restaurantId: id, status: "ACTIVE" },
      });
      if (openSessions > 0 && !data.acknowledgeActiveSessions) {
        throw new ApiError(
          409,
          `This restaurant has ${openSessions} active dining session(s). Confirm acknowledgement before suspending.`,
          "ACTIVE_SESSIONS_WARNING"
        );
      }
    }

    if (data.extendTrialDays !== undefined) {
      if (!data.reason || data.reason.length < 5) {
        throw new ApiError(
          400,
          "A reason (at least 5 characters) is required to extend a trial.",
          "REASON_REQUIRED"
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const restaurantUpdateData: Record<string, unknown> = {};
      if (data.status !== undefined) {
        restaurantUpdateData.status = data.status;
        if (data.status !== "ACTIVE") {
          restaurantUpdateData.isPublished = false;
        }
      }
      if (data.isPublished !== undefined && (data.status ?? existing.status) === "ACTIVE") {
        restaurantUpdateData.isPublished = data.isPublished;
      }

      if (Object.keys(restaurantUpdateData).length > 0) {
        await tx.restaurant.update({
          where: { id },
          data: restaurantUpdateData,
        });
      }

      // Compute extended trial date safely
      let computedTrialEndsAt: Date | null | undefined = undefined;
      if (data.extendTrialDays !== undefined && existing.subscription) {
        const baseDate =
          existing.subscription.trialEndsAt && existing.subscription.trialEndsAt > new Date()
            ? existing.subscription.trialEndsAt
            : new Date();
        computedTrialEndsAt = new Date(
          baseDate.getTime() + data.extendTrialDays * 24 * 60 * 60 * 1000
        );
      } else if (data.trialEndsAt !== undefined) {
        computedTrialEndsAt = data.trialEndsAt ? new Date(data.trialEndsAt) : null;
      }

      // Append structured audit trail line to subscription notes when reason is provided
      let mergedNotes = data.notes;
      if (data.reason && existing.subscription) {
        const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
        const actionTag = data.extendTrialDays
          ? `TRIAL +${data.extendTrialDays}d`
          : data.status
            ? `STATUS=${data.status}`
            : "UPDATE";
        const auditEntry = `[${stamp} UTC · ${adminUser.email} · ${actionTag}] ${data.reason}`;
        const prev = (data.notes ?? existing.subscription.notes ?? "").trim();
        mergedNotes = prev ? `${auditEntry}\n${prev}`.slice(0, 1500) : auditEntry;
      }

      const hasSubUpdates =
        data.planId !== undefined ||
        data.subscriptionStatus !== undefined ||
        data.billingCycle !== undefined ||
        computedTrialEndsAt !== undefined ||
        data.currentPeriodEnd !== undefined ||
        mergedNotes !== undefined;

      if (hasSubUpdates && existing.subscription) {
        await tx.subscription.update({
          where: { id: existing.subscription.id },
          data: {
            ...(data.planId !== undefined && { planId: data.planId }),
            ...(data.subscriptionStatus !== undefined && { status: data.subscriptionStatus }),
            ...(data.extendTrialDays !== undefined && { status: "TRIALING" }),
            ...(data.billingCycle !== undefined && { billingCycle: data.billingCycle }),
            ...(computedTrialEndsAt !== undefined && { trialEndsAt: computedTrialEndsAt }),
            ...(data.currentPeriodEnd !== undefined && {
              currentPeriodEnd: data.currentPeriodEnd ? new Date(data.currentPeriodEnd) : null,
            }),
            ...(mergedNotes !== undefined && { notes: mergedNotes }),
          },
        });
      }

      return tx.restaurant.findUniqueOrThrow({
        where: { id },
        include: {
          memberships: {
            include: {
              user: { select: { id: true, name: true, email: true, isActive: true } },
            },
          },
          subscription: { include: { plan: true } },
          _count: {
            select: {
              categories: true,
              menuItems: true,
              tables: true,
              scanEvents: true,
            },
          },
        },
      });
    });

    await recordAdminAudit({
      actorId: adminUser.id,
      actorEmail: adminUser.email,
      action: data.extendTrialDays
        ? "RESTAURANT_TRIAL_EXTENDED"
        : data.status
          ? `RESTAURANT_STATUS_${data.status}`
          : "RESTAURANT_UPDATED",
      entityType: "Restaurant",
      entityId: id,
      restaurantId: id,
      reason: data.reason ?? null,
      beforeJson: { status: existing.status, isPublished: existing.isPublished },
      afterJson: {
        status: updated.status,
        isPublished: updated.isPublished,
        extendTrialDays: data.extendTrialDays ?? null,
      },
    });

    revalidateMenuCache(updated.slug);
    return NextResponse.json({ restaurant: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
