import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureAutomationRulesSeeded, ensureEmailTemplatesSeeded } from "@/lib/email-sync";
import { sendTemplatedEmail } from "@/lib/email";
import { getBaseUrl } from "@/lib/email-layout";
import { createAdminNotification } from "@/lib/admin-audit";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

function formatDateIn(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

async function runAutomations(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await Promise.all([ensureEmailTemplatesSeeded(), ensureAutomationRulesSeeded()]);

  // Respect global automation master switch if disabled in Communication Settings
  const masterSetting = await prisma.platformSetting
    .findUnique({ where: { key: "comm_automations_enabled" } })
    .catch(() => null);
  if (masterSetting && masterSetting.valueJson === false) {
    return NextResponse.json({
      success: true,
      skipped: true,
      reason: "Email automations are globally paused in Communication Settings.",
    });
  }

  const rules = await prisma.emailAutomationRule.findMany({
    where: { enabled: true },
  });
  const baseUrl = getBaseUrl();
  const now = new Date();
  const nowMs = now.getTime();
  const DAY_MS = 24 * 60 * 60 * 1000;

  // Fetch active restaurants with live owner, subscription, menu, and table state
  const restaurants = await prisma.restaurant.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      isPublished: true,
      createdAt: true,
      memberships: {
        where: { role: "OWNER" },
        take: 1,
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              isActive: true,
            },
          },
        },
      },
      subscription: {
        select: {
          id: true,
          status: true,
          currentPeriodStart: true,
          trialEndsAt: true,
          plan: { select: { code: true } },
        },
      },
      _count: {
        select: {
          menuItems: true,
          tables: true,
        },
      },
    },
    take: 500,
  });

  const summary: Record<string, { sent: number; failed: number; skipped: number }> = {};

  for (const rule of rules) {
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const r of restaurants) {
      const owner = r.memberships[0]?.user;
      if (!owner?.email || !owner.isActive) continue;
      const sub = r.subscription ?? null;
      const isPaidActive =
        sub && sub.status === "ACTIVE" && sub.plan?.code !== "FREE_TRIAL";
      const ageDays = (nowMs - r.createdAt.getTime()) / DAY_MS;

      let eligible = false;
      let variables: Record<string, string> = {};

      if (rule.key === "ONBOARDING_DAY_1_INCOMPLETE") {
        eligible = !r.isPublished && ageDays >= 1 && ageDays < 3;
        variables = {
          ownerName: owner.name || "Partner",
          restaurantName: r.name,
          dashboardUrl: `${baseUrl}/dashboard/menu`,
        };
      } else if (rule.key === "ONBOARDING_DAY_3_MENU_NUDGE") {
        eligible = !r.isPublished && ageDays >= 3 && ageDays < 7;
        variables = {
          ownerName: owner.name || "Partner",
          restaurantName: r.name,
          dashboardUrl: `${baseUrl}/dashboard/menu`,
        };
      } else if (rule.key === "TRIAL_DAY_7_SUMMARY") {
        if (!isPaidActive && sub?.status === "TRIALING" && sub.trialEndsAt) {
          const daysInTrial = (nowMs - sub.currentPeriodStart.getTime()) / DAY_MS;
          eligible = daysInTrial >= 7 && daysInTrial < 9 && sub.trialEndsAt.getTime() > nowMs;
          variables = {
            ownerName: owner.name || "Partner",
            restaurantName: r.name,
            dishCount: String(r._count.menuItems),
            tableCount: String(r._count.tables),
            trialEndDate: formatDateIn(sub.trialEndsAt),
            billingUrl: `${baseUrl}/dashboard/billing`,
          };
        }
      } else if (rule.key === "TRIAL_3_DAYS_LEFT") {
        if (!isPaidActive && sub?.status === "TRIALING" && sub.trialEndsAt) {
          const daysLeft = (sub.trialEndsAt.getTime() - nowMs) / DAY_MS;
          eligible = daysLeft > 2 && daysLeft <= 3.5;
          variables = {
            ownerName: owner.name || "Partner",
            restaurantName: r.name,
            trialEndDate: formatDateIn(sub.trialEndsAt),
            billingUrl: `${baseUrl}/dashboard/billing`,
          };
        }
      } else if (rule.key === "TRIAL_1_DAY_LEFT") {
        if (!isPaidActive && sub?.status === "TRIALING" && sub.trialEndsAt) {
          const daysLeft = (sub.trialEndsAt.getTime() - nowMs) / DAY_MS;
          eligible = daysLeft > 0 && daysLeft <= 1.25;
          variables = {
            ownerName: owner.name || "Partner",
            restaurantName: r.name,
            trialEndDate: formatDateIn(sub.trialEndsAt),
            billingUrl: `${baseUrl}/dashboard/billing`,
          };
        }
      } else if (rule.key === "TRIAL_EXPIRED_NOTICE") {
        if (!isPaidActive && sub?.trialEndsAt) {
          const hoursPast = (nowMs - sub.trialEndsAt.getTime()) / (60 * 60 * 1000);
          eligible = hoursPast >= 0 && hoursPast <= 48;
          variables = {
            ownerName: owner.name || "Partner",
            restaurantName: r.name,
            trialEndDate: formatDateIn(sub.trialEndsAt),
            billingUrl: `${baseUrl}/dashboard/billing`,
          };
        }
      }

      if (!eligible) continue;

      const dedupeKey = `${rule.key}:${r.id}`;
      const existingRun = await prisma.emailAutomationRun.findUnique({
        where: { dedupeKey },
        select: { id: true },
      });
      if (existingRun) {
        skipped += 1;
        continue;
      }

      const dispatch = await sendTemplatedEmail({
        templateKey: rule.templateKey,
        to: owner.email,
        variables,
        restaurantId: r.id,
        idempotencyKey: `auto:${dedupeKey}`,
        allowRetry: true,
      });

      await prisma.emailAutomationRun
        .create({
          data: {
            ruleKey: rule.key,
            restaurantId: r.id,
            userId: owner.id,
            dedupeKey,
            status: dispatch.sent ? "SENT" : "FAILED",
            reason: dispatch.error ?? null,
            emailLogId: dispatch.logId ?? null,
          },
        })
        .catch(() => {});

      if (dispatch.sent) sent += 1;
      else failed += 1;
    }

    await prisma.emailAutomationRule.update({
      where: { id: rule.id },
      data: {
        lastRunAt: now,
        nextRunAt: new Date(nowMs + 6 * 60 * 60 * 1000),
        successCount: { increment: sent },
        failureCount: { increment: failed },
      },
    });

    if (failed > 0) {
      await createAdminNotification({
        type: "AUTOMATION_JOB_FAILED",
        severity: "WARNING",
        title: `Email automation had ${failed} failure(s): ${rule.name}`,
        message: `Rule ${rule.key} sent ${sent}, failed ${failed}.`,
        href: "/admin/email-automations",
        dedupeKey: `auto-fail:${rule.key}:${now.toISOString().slice(0, 13)}`,
      });
    }

    summary[rule.key] = { sent, failed, skipped };
  }

  return NextResponse.json({
    success: true,
    executedAt: now.toISOString(),
    evaluatedRestaurants: restaurants.length,
    summary,
  });
}

export async function GET(request: Request) {
  return runAutomations(request);
}

export async function POST(request: Request) {
  return runAutomations(request);
}
