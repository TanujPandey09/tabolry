import { renderBrandEmailHtml } from "@/lib/email-layout";

const PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

const FORBIDDEN_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: "<script> tag", pattern: /<\s*script\b/i },
  { label: "<iframe> tag", pattern: /<\s*iframe\b/i },
  { label: "<object>/<embed> tag", pattern: /<\s*(object|embed)\b/i },
  { label: "javascript: URI", pattern: /javascript\s*:/i },
  { label: "inline event handler", pattern: /\bon(load|error|click|mouseover|focus)\s*=/i },
  { label: "raw HTML <style> block", pattern: /<\s*style\b/i },
];

export interface TemplateContentInput {
  subject: string;
  preheader: string;
  heading: string;
  bodyMarkdown: string;
  ctaLabel?: string | null;
  ctaUrlKey?: string | null;
  footerNote?: string | null;
}

export interface TemplateValidationResult {
  valid: boolean;
  errors: string[];
  usedVariables: string[];
}

export function extractTemplateVariables(content: TemplateContentInput): string[] {
  const fields = [
    content.subject,
    content.preheader,
    content.heading,
    content.bodyMarkdown,
    content.ctaLabel ?? "",
    content.footerNote ?? "",
  ];
  const found = new Set<string>();
  for (const field of fields) {
    for (const match of field.matchAll(PLACEHOLDER_REGEX)) {
      if (match[1]) found.add(match[1]);
    }
  }
  if (content.ctaUrlKey) {
    found.add(content.ctaUrlKey);
  }
  return Array.from(found);
}

export function validateTemplateContent(
  content: TemplateContentInput,
  allowedVariables: string[],
  requiredVariables: string[],
  isSecurityCritical = false
): TemplateValidationResult {
  const errors: string[] = [];
  const allText = [
    content.subject,
    content.preheader,
    content.heading,
    content.bodyMarkdown,
    content.ctaLabel ?? "",
    content.footerNote ?? "",
  ].join("\n");

  for (const check of FORBIDDEN_PATTERNS) {
    if (check.pattern.test(allText)) {
      errors.push(`Unsafe content blocked: ${check.label} is not allowed in email templates.`);
    }
  }

  const usedVariables = extractTemplateVariables(content);
  const allowedSet = new Set(allowedVariables);

  const unknownVars = usedVariables.filter((v) => !allowedSet.has(v));
  if (unknownVars.length > 0) {
    errors.push(
      `Unsupported template variable(s): ${unknownVars.map((v) => `{{${v}}}`).join(", ")}. Allowed: ${allowedVariables.join(", ") || "none"}.`
    );
  }

  if (content.ctaUrlKey && !allowedSet.has(content.ctaUrlKey)) {
    errors.push(`CTA URL variable "${content.ctaUrlKey}" is not in the allowed variable list.`);
  }

  for (const reqVar of requiredVariables) {
    const presentInText = usedVariables.includes(reqVar);
    if (!presentInText) {
      errors.push(
        isSecurityCritical
          ? `Security-critical variable "{{${reqVar}}}" must remain present in this template.`
          : `Required variable "{{${reqVar}}}" is missing from this template.`
      );
    }
  }

  if (content.subject.trim().length < 3) {
    errors.push("Subject must be at least 3 characters.");
  }
  if (content.heading.trim().length < 3) {
    errors.push("Heading must be at least 3 characters.");
  }
  if (content.bodyMarkdown.trim().length < 10) {
    errors.push("Body content must be at least 10 characters.");
  }

  return { valid: errors.length === 0, errors, usedVariables };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function interpolateText(template: string, variables: Record<string, string>): string {
  return template.replace(PLACEHOLDER_REGEX, (_, key: string) => {
    return Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : "";
  });
}

function formatInlineMarkdownHtml(line: string): string {
  const escaped = escapeHtml(line);
  return escaped.replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#18181B;">$1</strong>');
}

function markdownToEmailBodyHtml(markdown: string): string {
  const blocks = markdown
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim());
      const isList = lines.every((l) => l.startsWith("- "));
      if (isList) {
        const items = lines
          .map(
            (l) =>
              `<li style="margin:0 0 6px;font-size:14px;line-height:1.6;color:#44403C;">${formatInlineMarkdownHtml(l.slice(2))}</li>`
          )
          .join("");
        return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF8F5;border:1px solid #E7E2DD;border-radius:6px;margin:0 0 16px;"><tr><td style="padding:14px 18px;"><ul style="margin:0;padding-left:18px;">${items}</ul></td></tr></table>`;
      }
      const joined = lines.map(formatInlineMarkdownHtml).join("<br />");
      return `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#44403C;">${joined}</p>`;
    })
    .join("");
}

export function renderControlledTemplate(
  content: TemplateContentInput,
  variables: Record<string, string>,
  options?: {
    appUrl?: string;
    isTest?: boolean;
    includeFallbackUrl?: boolean;
    supportEmail?: string;
  }
): { subject: string; html: string; text: string } {
  const renderedSubject = interpolateText(content.subject, variables);
  const subject = options?.isTest ? `[TEST] ${renderedSubject}` : renderedSubject;
  const preheader = interpolateText(content.preheader, variables);
  const heading = interpolateText(content.heading, variables);
  const bodyMarkdown = interpolateText(content.bodyMarkdown, variables);
  const ctaLabel = content.ctaLabel ? interpolateText(content.ctaLabel, variables) : undefined;
  const ctaUrl = content.ctaUrlKey ? variables[content.ctaUrlKey] : undefined;
  const footerNote = content.footerNote
    ? escapeHtml(interpolateText(content.footerNote, variables))
    : undefined;

  const bodyHtml = markdownToEmailBodyHtml(bodyMarkdown);

  const html = renderBrandEmailHtml({
    title: subject,
    preheader,
    heading,
    bodyHtml,
    ctaLabel,
    ctaUrl,
    fallbackUrl: options?.includeFallbackUrl ? ctaUrl : undefined,
    footerNote: options?.isTest
      ? `${footerNote ? `${footerNote}<br />` : ""}<strong>Test Email:</strong> Sent from Tablory Super Admin using sample preview data.`
      : footerNote,
    appUrl: options?.appUrl,
    supportEmail: options?.supportEmail,
  });

  const plainBody = bodyMarkdown.replace(/\*\*([^*]+)\*\*/g, "$1");
  const textParts = [
    options?.isTest ? "[TEST EMAIL — SAMPLE DATA]" : "",
    heading,
    "",
    plainBody,
    ctaLabel && ctaUrl ? `\n${ctaLabel}: ${ctaUrl}` : "",
    footerNote ? `\n${interpolateText(content.footerNote || "", variables)}` : "",
  ].filter((p) => p !== "");

  return {
    subject,
    html,
    text: textParts.join("\n"),
  };
}
