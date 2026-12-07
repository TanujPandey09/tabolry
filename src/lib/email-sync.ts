import { prisma } from "@/lib/prisma";
import {
  EMAIL_TEMPLATE_CATALOG,
  DEFAULT_AUTOMATION_RULES,
} from "@/lib/email-catalog";

let templatesSynced = false;
let automationsSynced = false;

/**
 * Idempotently ensures every canonical email template in EMAIL_TEMPLATE_CATALOG
 * exists in PostgreSQL without overwriting admin edits.
 */
export async function ensureEmailTemplatesSeeded(): Promise<void> {
  if (templatesSynced) return;
  const existing = await prisma.emailTemplate.findMany({
    select: { key: true },
  });
  const existingKeys = new Set(existing.map((e) => e.key));
  const missing = EMAIL_TEMPLATE_CATALOG.filter((t) => !existingKeys.has(t.key));

  for (const def of missing) {
    await prisma.emailTemplate
      .create({
        data: {
          key: def.key,
          name: def.name,
          category: def.category,
          triggerEvent: def.triggerEvent,
          description: def.description,
          status: def.defaultStatus,
          activeVersion: 1,
          subject: def.subject,
          preheader: def.preheader,
          heading: def.heading,
          bodyMarkdown: def.bodyMarkdown,
          ctaLabel: def.ctaLabel ?? null,
          ctaUrlKey: def.ctaUrlKey ?? null,
          footerNote: def.footerNote ?? null,
          allowedVariables: def.allowedVariables,
          requiredVariables: def.requiredVariables,
          isSecurityCritical: Boolean(def.isSecurityCritical),
          updatedBy: "system",
          versions: {
            create: {
              version: 1,
              subject: def.subject,
              preheader: def.preheader,
              heading: def.heading,
              bodyMarkdown: def.bodyMarkdown,
              ctaLabel: def.ctaLabel ?? null,
              ctaUrlKey: def.ctaUrlKey ?? null,
              footerNote: def.footerNote ?? null,
              changeNote: "Initial system template",
              publishedBy: "system",
            },
          },
        },
      })
      .catch(() => {
        // Ignore race condition on concurrent cold-start requests
      });
  }

  templatesSynced = true;
}

/**
 * Idempotently ensures default onboarding & trial lifecycle automation rules exist.
 */
export async function ensureAutomationRulesSeeded(): Promise<void> {
  if (automationsSynced) return;
  const existing = await prisma.emailAutomationRule.findMany({
    select: { key: true },
  });
  const existingKeys = new Set(existing.map((e) => e.key));
  const missing = DEFAULT_AUTOMATION_RULES.filter((r) => !existingKeys.has(r.key));

  for (const rule of missing) {
    await prisma.emailAutomationRule
      .create({
        data: {
          key: rule.key,
          name: rule.name,
          category: rule.category,
          trigger: rule.trigger,
          eligibilitySummary: rule.eligibilitySummary,
          delayLabel: rule.delayLabel,
          templateKey: rule.templateKey,
          enabled: rule.defaultEnabled,
          updatedBy: "system",
        },
      })
      .catch(() => {});
  }

  automationsSynced = true;
}
