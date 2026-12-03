import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ApiError } from "@/lib/tenant";
import {
  detectScriptLanguage,
  normalizeLanguageCode,
  translateMenuBatchWithSarvam,
} from "@/lib/sarvam-translate";
import type { MenuItemVariant, ModifierGroup } from "@/lib/menu-variants";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_ITEMS = 100;

const AI_TIMEOUT_MS = 45_000;
const SARVAM_BASE_URL = "https://api.sarvam.ai/doc-ai/v1/job";
const SARVAM_POLL_MAX_MS = 32_000;
const SARVAM_REQUEST_TIMEOUT_MS = 12_000;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export type AiMenuProvider = "sarvam" | "gemini" | "openai";
export type ExtractedDietaryType = "VEG" | "NON_VEG" | "EGG" | "UNKNOWN";

export interface ExtractedTranslation {
  languageCode: string;
  name: string;
  description: string | null;
}

export interface ExtractedMenuItem {
  name: string;
  description: string | null;
  price: number | null;
  servingSize: string | null;
  variants: MenuItemVariant[];
  modifierGroups: ModifierGroup[];
  categoryName: string | null;
  dietaryType: ExtractedDietaryType;
  isAvailable: boolean;
  confidence: number;
  sourceName: string | null;
  sourceDescription: string | null;
  sourceCategoryName: string | null;
  translations: ExtractedTranslation[];
  categoryTranslations: ExtractedTranslation[];
}

export interface MenuExtractionResult {
  items: ExtractedMenuItem[];
  detectedLanguage: string;
  providerUsed: AiMenuProvider;
  fallbackUsed: boolean;
  translatedToEnglish: boolean;
}

const EXTRACTION_PROMPT = `You extract structured menu data from a restaurant menu photo or PDF in ANY Indian language or English.

Return ONLY a JSON object with this exact shape:
{
  "detectedLanguage": "hi-IN",
  "items": [
    {
      "name": "Dish name exactly as printed in original language",
      "description": "Short description as printed, or null",
      "price": 250,
      "servingSize": "6 pcs or null",
      "variants": [
        { "label": "Half", "price": 160, "servingSize": null },
        { "label": "Full", "price": 260, "servingSize": null }
      ],
      "addons": [
        { "label": "Extra Cheese", "price": 40 }
      ],
      "categoryName": "Section heading as printed, or null",
      "dietaryType": "UNKNOWN",
      "isAvailable": true,
      "confidence": 0.92
    }
  ]
}

Rules:
- detectedLanguage must be a BCP-47 code for the primary language printed on the menu (e.g. "en-IN", "hi-IN", "mr-IN", "gu-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN", "bn-IN", "pa-IN", "od-IN", "as-IN", "ur-IN").
- Keep dish names, descriptions, category names, variant labels, and add-ons in the ORIGINAL script printed on the menu (do not translate here).
- Extract only food and drink menu items. Ignore restaurant name, address, phone, GST text, timestamps, and footers.
- Never invent or hallucinate missing prices, ingredients, variants, or dietary info. If something is unclear, use null or empty array.
- price must be a number in INR without ₹ or commas. If the dish has multiple portion prices (e.g. Half/Full, S/M/L, 2pcs/6pcs), put each in "variants" and set "price" to the lowest variant price. If a single-price dish has no variants, set "variants" to [].
- dietaryType must be VEG, NON_VEG, EGG, or UNKNOWN. NEVER guess VEG when unsure — use UNKNOWN.
- confidence is a number from 0 to 1 reflecting OCR legibility.
- Return at most ${MAX_ITEMS} items.
- Do not wrap the JSON in markdown or add any prose.`;

const SARVAM_INLINE_SCHEMA = {
  type: "object",
  properties: {
    detectedLanguage: {
      type: "string",
      description:
        "BCP-47 language code of the menu text such as en-IN, hi-IN, mr-IN, ta-IN, te-IN, kn-IN, ml-IN, gu-IN, bn-IN, pa-IN, od-IN, ur-IN.",
    },
    items: {
      type: "array",
      description: "Extracted food and drink menu items.",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Dish name as printed on the menu." },
          description: {
            type: ["string", "null"],
            description: "Short dish description if present, else null.",
          },
          price: {
            type: ["number", "null"],
            description: "Base numeric INR price without currency symbol, or null if unclear.",
          },
          servingSize: {
            type: ["string", "null"],
            description: "Serving size or quantity if printed (e.g. 6 pcs, 250 ml), else null.",
          },
          variants: {
            type: "array",
            description: "Multiple portion/size prices if printed (e.g. Half/Full, Small/Large).",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                price: { type: "number" },
                servingSize: { type: ["string", "null"] },
              },
              required: ["label", "price"],
            },
          },
          addons: {
            type: "array",
            description: "Optional dish add-ons with individual prices if printed.",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                price: { type: "number" },
              },
              required: ["label", "price"],
            },
          },
          categoryName: {
            type: ["string", "null"],
            description: "Menu section heading as printed, or null.",
          },
          dietaryType: {
            type: "string",
            enum: ["VEG", "NON_VEG", "EGG", "UNKNOWN"],
            description:
              "Use UNKNOWN if dietary type is not explicitly indicated on the menu.",
          },
          isAvailable: { type: "boolean" },
          confidence: { type: "number" },
        },
        required: ["name"],
      },
    },
  },
  required: ["items"],
};

const numericPricePreprocess = (value: unknown) => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.]/g, "");
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return value;
};

const rawVariantSchema = z.object({
  label: z.string().trim().min(1).max(60),
  price: z.preprocess(numericPricePreprocess, z.number().min(0).max(999999).nullable()),
  servingSize: z.string().trim().max(40).nullable().optional(),
});

const rawAddonSchema = z.object({
  label: z.string().trim().min(1).max(80),
  price: z.preprocess(numericPricePreprocess, z.number().min(0).max(99999).nullable()),
});

const rawItemSchema = z.object({
  name: z.string().trim().min(1).max(140),
  description: z.string().trim().max(500).nullable().optional(),
  price: z.preprocess(numericPricePreprocess, z.number().min(0).max(1_000_000).nullable()),
  servingSize: z.string().trim().max(40).nullable().optional(),
  variants: z.array(rawVariantSchema).max(12).optional().catch([]),
  addons: z.array(rawAddonSchema).max(20).optional().catch([]),
  categoryName: z.string().trim().max(80).nullable().optional(),
  dietaryType: z.preprocess((value) => {
    if (typeof value !== "string") return "UNKNOWN";
    const upper = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
    if (upper === "VEG" || upper === "VEGETARIAN") return "VEG";
    if (upper === "NON_VEG" || upper === "NONVEG" || upper === "NON_VEGETARIAN") {
      return "NON_VEG";
    }
    if (upper === "EGG" || upper === "CONTAINS_EGG") return "EGG";
    return "UNKNOWN";
  }, z.enum(["VEG", "NON_VEG", "EGG", "UNKNOWN"]).catch("UNKNOWN")),
  isAvailable: z.boolean().catch(true),
  confidence: z.number().min(0).max(1).catch(0.75),
});

const extractionSchema = z.object({
  detectedLanguage: z.string().trim().max(24).optional().nullable(),
  items: z.array(rawItemSchema).max(MAX_ITEMS),
});

function verifyFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 5) return false;
  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function parseJsonObject(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new ApiError(
      502,
      "The AI provider returned an unreadable menu response. Please try another file.",
      "AI_INVALID_RESPONSE"
    );
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function unwrapSarvamResults(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const obj = payload as Record<string, unknown>;

  if (Array.isArray(obj.items)) return obj;

  for (const key of ["extracted_data", "data", "result", "output"]) {
    const candidate = obj[key];
    if (candidate && typeof candidate === "object") {
      if (Array.isArray((candidate as Record<string, unknown>).items)) {
        return candidate;
      }
    } else if (typeof candidate === "string") {
      return parseJsonObject(candidate);
    }
  }

  if (Array.isArray(obj.results) && obj.results.length > 0) {
    return unwrapSarvamResults(obj.results[0]);
  }

  return payload;
}

async function extractWithSarvam(
  buffer: Buffer,
  mimeType: string
): Promise<unknown> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      "Sarvam AI menu import is not configured. Add SARVAM_API_KEY on the server.",
      "AI_NOT_CONFIGURED"
    );
  }

  const ext =
    mimeType === "application/pdf"
      ? "pdf"
      : mimeType === "image/png"
        ? "png"
        : mimeType === "image/webp"
          ? "webp"
          : "jpg";
  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(buffer)], { type: mimeType }),
    `menu.${ext}`
  );
  form.append("schema", JSON.stringify(SARVAM_INLINE_SCHEMA));
  const extractMode = process.env.SARVAM_EXTRACT_MODE?.trim() || "basic";
  form.append("mode", extractMode);
  const extractModel = process.env.SARVAM_EXTRACT_MODEL?.trim();
  if (extractModel) {
    form.append("model", extractModel);
  }

  const submitRes = await fetch(`${SARVAM_BASE_URL}/extract`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Idempotency-Key": randomUUID(),
    },
    body: form,
    signal: AbortSignal.timeout(SARVAM_REQUEST_TIMEOUT_MS),
  });

  const submitData = (await submitRes.json().catch(() => null)) as {
    job_id?: string;
    id?: string;
    message?: string;
    error?: { message?: string };
  } | null;

  if (!submitRes.ok) {
    throw new ApiError(
      502,
      submitData?.error?.message ||
        submitData?.message ||
        "Sarvam AI could not accept this menu file.",
      "AI_PROVIDER_FAILED"
    );
  }

  const jobId = submitData?.job_id || submitData?.id;
  if (!jobId) {
    return unwrapSarvamResults(submitData);
  }

  const startedAt = Date.now();
  let delayMs = 1200;

  while (Date.now() - startedAt < SARVAM_POLL_MAX_MS) {
    await sleep(delayMs);
    delayMs = Math.min(2000, delayMs + 250);

    const statusRes = await fetch(
      `${SARVAM_BASE_URL}/${encodeURIComponent(jobId)}/status`,
      {
        method: "GET",
        headers: { "api-subscription-key": apiKey },
        signal: AbortSignal.timeout(SARVAM_REQUEST_TIMEOUT_MS),
      }
    );

    const statusData = (await statusRes.json().catch(() => null)) as {
      status?: string;
      job_state?: string;
      error?: string;
    } | null;

    if (!statusRes.ok) {
      throw new ApiError(
        502,
        "Sarvam AI status check failed while reading the menu.",
        "AI_PROVIDER_FAILED"
      );
    }

    const state = (statusData?.status || statusData?.job_state || "").toLowerCase();

    if (state === "completed" || state === "partially_completed") {
      const resultsRes = await fetch(
        `${SARVAM_BASE_URL}/${encodeURIComponent(jobId)}/results`,
        {
          method: "GET",
          headers: { "api-subscription-key": apiKey },
          signal: AbortSignal.timeout(SARVAM_REQUEST_TIMEOUT_MS),
        }
      );

      if (!resultsRes.ok) {
        throw new ApiError(
          502,
          "Sarvam AI failed to return extracted menu results.",
          "AI_PROVIDER_FAILED"
        );
      }

      const resultsData = await resultsRes.json().catch(() => null);
      return unwrapSarvamResults(resultsData);
    }

    if (state === "failed" || state === "rejected") {
      throw new ApiError(
        502,
        statusData?.error || "Sarvam AI could not extract items from this menu.",
        "AI_PROVIDER_FAILED"
      );
    }
  }

  throw new ApiError(
    504,
    "Sarvam AI timed out while reading the menu file.",
    "AI_TIMEOUT"
  );
}

async function extractWithGemini(
  base64: string,
  mimeType: string
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      "AI menu import is not configured. Add GEMINI_API_KEY on the server.",
      "AI_NOT_CONFIGURED"
    );
  }

  const model = process.env.GEMINI_VISION_MODEL || "gemini-2.0-flash";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: EXTRACTION_PROMPT },
              { inline_data: { mime_type: mimeType, data: base64 } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  const data = (await res.json().catch(() => null)) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    error?: { message?: string };
  } | null;

  if (!res.ok) {
    throw new ApiError(
      502,
      data?.error?.message || "Gemini could not read this menu file.",
      "AI_PROVIDER_FAILED"
    );
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("") || "";

  if (!text) {
    throw new ApiError(
      502,
      "Gemini returned an empty menu response.",
      "AI_EMPTY_RESPONSE"
    );
  }

  return parseJsonObject(text);
}

async function extractWithOpenAI(
  base64: string,
  mimeType: string
): Promise<unknown> {
  if (mimeType === "application/pdf") {
    throw new ApiError(
      400,
      "PDF extraction requires Sarvam or Gemini. Please configure SARVAM_API_KEY or GEMINI_API_KEY.",
      "PDF_UNSUPPORTED_PROVIDER"
    );
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      "AI menu import is not configured. Add OPENAI_API_KEY on the server.",
      "AI_NOT_CONFIGURED"
    );
  }

  const model = process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a precise OCR and menu digitization assistant. Output valid JSON only.",
        },
        {
          role: "user",
          content: [
            { type: "text", text: EXTRACTION_PROMPT },
            {
              type: "image_url",
              image_url: { url: `data:${mimeType};base64,${base64}` },
            },
          ],
        },
      ],
    }),
  });

  const data = (await res.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  } | null;

  if (!res.ok) {
    throw new ApiError(
      502,
      data?.error?.message || "OpenAI could not read this menu image.",
      "AI_PROVIDER_FAILED"
    );
  }

  const text = data?.choices?.[0]?.message?.content || "";
  if (!text) {
    throw new ApiError(
      502,
      "OpenAI returned an empty menu response.",
      "AI_EMPTY_RESPONSE"
    );
  }

  return parseJsonObject(text);
}

function normalizeExtractedPayload(raw: unknown) {
  const parsed = extractionSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      502,
      "The AI response did not match the expected menu format.",
      "AI_INVALID_RESPONSE"
    );
  }

  const seen = new Set<string>();
  const items: Array<{
    name: string;
    description: string | null;
    price: number | null;
    servingSize: string | null;
    variants: MenuItemVariant[];
    modifierGroups: ModifierGroup[];
    categoryName: string | null;
    dietaryType: ExtractedDietaryType;
    isAvailable: boolean;
    confidence: number;
  }> = [];

  for (let idx = 0; idx < parsed.data.items.length; idx += 1) {
    const item = parsed.data.items[idx];
    const cleanVariants: MenuItemVariant[] = (item.variants ?? [])
      .filter((v) => v.price !== null && v.label.trim().length > 0)
      .map((v, vIdx) => ({
        id: `var_${idx}_${vIdx}`,
        label: v.label.trim(),
        price: v.price!,
        isAvailable: true,
        servingSize: v.servingSize?.trim() || null,
      }));

    const cleanAddons = (item.addons ?? [])
      .filter((a) => a.price !== null && a.label.trim().length > 0)
      .map((a, aIdx) => ({
        id: `opt_${idx}_${aIdx}`,
        label: a.label.trim(),
        price: a.price!,
        isAvailable: true,
      }));

    const modifierGroups: ModifierGroup[] =
      cleanAddons.length > 0
        ? [
            {
              id: `grp_addons_${idx}`,
              name: "Add-ons",
              required: false,
              minSelect: 0,
              maxSelect: cleanAddons.length,
              options: cleanAddons,
            },
          ]
        : [];

    const effectivePrice =
      item.price !== null
        ? item.price
        : cleanVariants.length > 0
          ? Math.min(...cleanVariants.map((v) => v.price))
          : null;

    const key = `${item.name.toLowerCase()}|${effectivePrice ?? ""}|${cleanVariants.length}`;
    if (seen.has(key)) continue;
    seen.add(key);

    items.push({
      name: item.name,
      description: item.description?.trim() || null,
      price: effectivePrice,
      servingSize: item.servingSize?.trim() || null,
      variants: cleanVariants,
      modifierGroups,
      categoryName: item.categoryName?.trim() || null,
      dietaryType: item.dietaryType,
      isAvailable: item.isAvailable,
      confidence: item.confidence,
    });
  }

  const sampleText = items
    .slice(0, 20)
    .map((i) => `${i.categoryName ?? ""} ${i.name} ${i.description ?? ""}`)
    .join(" ");

  const scriptLang = detectScriptLanguage(sampleText);
  const declaredLang = parsed.data.detectedLanguage
    ? normalizeLanguageCode(parsed.data.detectedLanguage)
    : "en-IN";

  const detectedLanguage =
    declaredLang !== "en-IN"
      ? declaredLang
      : scriptLang !== "en-IN"
        ? scriptLang
        : "en-IN";

  return { detectedLanguage, items };
}

function resolveProviderChain(mimeType: string): AiMenuProvider[] {
  const configured = (process.env.AI_MENU_PROVIDER || "").trim().toLowerCase();
  const hasSarvam = Boolean(process.env.SARVAM_API_KEY?.trim());
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim()) && mimeType !== "application/pdf";

  const order: AiMenuProvider[] = [];

  if (configured === "sarvam") {
    order.push("sarvam");
    if (hasGemini) order.push("gemini");
    if (hasOpenAI) order.push("openai");
  } else if (configured === "openai" && mimeType !== "application/pdf") {
    order.push("openai");
    if (hasGemini) order.push("gemini");
    if (hasSarvam) order.push("sarvam");
  } else if (configured === "gemini") {
    order.push("gemini");
    if (hasSarvam) order.push("sarvam");
    if (hasOpenAI) order.push("openai");
  } else {
    if (hasSarvam) order.push("sarvam");
    if (hasGemini) order.push("gemini");
    if (hasOpenAI) order.push("openai");
    if (order.length === 0) order.push("sarvam");
  }

  return order;
}

export async function extractMenuItemsFromImage(
  file: File
): Promise<MenuExtractionResult> {
  if (!(file instanceof File) || file.size === 0) {
    throw new ApiError(400, "Please choose a menu photo or PDF.", "MISSING_FILE");
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new ApiError(
      400,
      "Upload a JPEG, PNG, WebP photo, or a PDF menu.",
      "INVALID_FILE_TYPE"
    );
  }
  const maxBytes = file.type === "application/pdf" ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    throw new ApiError(
      400,
      file.type === "application/pdf"
        ? "Menu PDF must be 10 MB or smaller."
        : "Menu photo must be 5 MB or smaller.",
      "FILE_TOO_LARGE"
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyFileMagicBytes(buffer, file.type)) {
    throw new ApiError(
      400,
      "The uploaded file is not a valid image or PDF.",
      "CORRUPT_FILE"
    );
  }

  const base64 = buffer.toString("base64");
  const chain = resolveProviderChain(file.type);

  let normalized: ReturnType<typeof normalizeExtractedPayload> | null = null;
  let providerUsed: AiMenuProvider = chain[0];
  let fallbackUsed = false;
  let lastError: unknown = null;

  for (let idx = 0; idx < chain.length; idx += 1) {
    const candidate = chain[idx];
    try {
      const raw =
        candidate === "sarvam"
          ? await extractWithSarvam(buffer, file.type)
          : candidate === "openai"
            ? await extractWithOpenAI(base64, file.type)
            : await extractWithGemini(base64, file.type);

      normalized = normalizeExtractedPayload(raw);
      providerUsed = candidate;
      fallbackUsed = idx > 0;
      break;
    } catch (err) {
      lastError = err;
      if (idx < chain.length - 1) {
        console.warn(
          `AI menu import provider "${candidate}" failed, falling back to "${chain[idx + 1]}":`,
          err instanceof Error ? err.message : err
        );
        continue;
      }
    }
  }

  if (!normalized) {
    if (lastError instanceof ApiError) throw lastError;
    throw new ApiError(
      502,
      "Could not extract menu items from this file. Please try a clearer image or PDF.",
      "AI_PROVIDER_FAILED"
    );
  }

  const { detectedLanguage, items } = normalized;
  const shouldTranslateToEnglish =
    detectedLanguage !== "en-IN" &&
    items.length > 0 &&
    Boolean(process.env.SARVAM_API_KEY?.trim());

  let translationMap = new Map<string, string>();
  let translatedToEnglish = false;

  if (shouldTranslateToEnglish) {
    const toTranslate: string[] = [];
    for (const item of items) {
      toTranslate.push(item.name);
      if (item.description) toTranslate.push(item.description);
      if (item.categoryName) toTranslate.push(item.categoryName);
      for (const v of item.variants) toTranslate.push(v.label);
      for (const g of item.modifierGroups) {
        for (const o of g.options) toTranslate.push(o.label);
      }
    }

    const batchResult = await translateMenuBatchWithSarvam(toTranslate, {
      sourceLanguageCode: detectedLanguage,
      targetLanguageCode: "en-IN",
    });

    translationMap = batchResult.translations;
    translatedToEnglish = batchResult.translatedCount > 0;
  }

  const enrichedItems: ExtractedMenuItem[] = items.map((item) => {
    const cleanOrigName = item.name.replace(/\r?\n+/g, " ").trim();
    const cleanOrigDesc = item.description
      ? item.description.replace(/\r?\n+/g, " ").trim()
      : null;
    const cleanOrigCat = item.categoryName
      ? item.categoryName.replace(/\r?\n+/g, " ").trim()
      : null;

    if (!translatedToEnglish) {
      return {
        ...item,
        name: cleanOrigName,
        description: cleanOrigDesc,
        categoryName: cleanOrigCat,
        sourceName: detectedLanguage !== "en-IN" ? cleanOrigName : null,
        sourceDescription: detectedLanguage !== "en-IN" ? cleanOrigDesc : null,
        sourceCategoryName: detectedLanguage !== "en-IN" ? cleanOrigCat : null,
        translations: [],
        categoryTranslations: [],
      };
    }

    const enName = translationMap.get(cleanOrigName) || cleanOrigName;
    const enDesc = cleanOrigDesc
      ? translationMap.get(cleanOrigDesc) || cleanOrigDesc
      : null;
    const enCat = cleanOrigCat
      ? translationMap.get(cleanOrigCat) || cleanOrigCat
      : null;

    const translatedVariants = item.variants.map((v) => ({
      ...v,
      label: translationMap.get(v.label) || v.label,
    }));

    const translatedGroups = item.modifierGroups.map((g) => ({
      ...g,
      options: g.options.map((o) => ({
        ...o,
        label: translationMap.get(o.label) || o.label,
      })),
    }));

    return {
      ...item,
      name: enName,
      description: enDesc,
      categoryName: enCat,
      variants: translatedVariants,
      modifierGroups: translatedGroups,
      sourceName: cleanOrigName,
      sourceDescription: cleanOrigDesc,
      sourceCategoryName: cleanOrigCat,
      translations: [
        { languageCode: "en-IN", name: enName, description: enDesc },
        {
          languageCode: detectedLanguage,
          name: cleanOrigName,
          description: cleanOrigDesc,
        },
      ],
      categoryTranslations: cleanOrigCat
        ? [
            { languageCode: "en-IN", name: enCat || cleanOrigCat, description: null },
            {
              languageCode: detectedLanguage,
              name: cleanOrigCat,
              description: null,
            },
          ]
        : [],
    };
  });

  return {
    items: enrichedItems,
    detectedLanguage,
    providerUsed,
    fallbackUsed,
    translatedToEnglish,
  };
}
