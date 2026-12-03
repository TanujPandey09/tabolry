export interface MenuLanguageInfo {
  code: string;
  label: string;
  nativeLabel: string;
  rtl?: boolean;
}

/**
 * Supported menu languages: English (India) + 22 scheduled Indian languages
 * aligned with Sarvam AI's `sarvam-translate:v1` BCP-47 codes (Odia = `od-IN`).
 */
export const SARVAM_LANGUAGES: readonly MenuLanguageInfo[] = [
  { code: "en-IN", label: "English", nativeLabel: "English" },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी" },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം" },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা" },
  { code: "pa-IN", label: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ" },
  { code: "od-IN", label: "Odia", nativeLabel: "ଓଡ଼ିଆ" },
  { code: "as-IN", label: "Assamese", nativeLabel: "অসমীয়া" },
  { code: "ur-IN", label: "Urdu", nativeLabel: "اردو" },
  { code: "kok-IN", label: "Konkani", nativeLabel: "कोंकणी" },
  { code: "ne-IN", label: "Nepali", nativeLabel: "नेपाली" },
  { code: "mai-IN", label: "Maithili", nativeLabel: "मैथिली" },
  { code: "doi-IN", label: "Dogri", nativeLabel: "डोगरी" },
  { code: "brx-IN", label: "Bodo", nativeLabel: "बड़ो" },
  { code: "sa-IN", label: "Sanskrit", nativeLabel: "संस्कृतम्" },
  { code: "sd-IN", label: "Sindhi", nativeLabel: "सिंधी" },
  { code: "ks-IN", label: "Kashmiri", nativeLabel: "कॉशुर" },
  { code: "mni-IN", label: "Manipuri", nativeLabel: "মৈতৈলোন্" },
  { code: "sat-IN", label: "Santali", nativeLabel: "ᱥᱟᱱᱛᱟᱲᱤ" },
] as const;

const LANGUAGE_BY_CODE = new Map<string, MenuLanguageInfo>(
  SARVAM_LANGUAGES.map((lang) => [lang.code.toLowerCase(), lang])
);

const SHORT_CODE_ALIASES: Record<string, string> = {
  en: "en-IN",
  "en-us": "en-IN",
  "en-gb": "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  gu: "gu-IN",
  ta: "ta-IN",
  te: "te-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  bn: "bn-IN",
  pa: "pa-IN",
  od: "od-IN",
  or: "od-IN",
  "or-in": "od-IN",
  as: "as-IN",
  ur: "ur-IN",
  kok: "kok-IN",
  ne: "ne-IN",
  mai: "mai-IN",
  doi: "doi-IN",
  brx: "brx-IN",
  sa: "sa-IN",
  sd: "sd-IN",
  ks: "ks-IN",
  mni: "mni-IN",
  sat: "sat-IN",
};

export const SUPPORTED_LANGUAGE_CODES: readonly string[] = SARVAM_LANGUAGES.map(
  (l) => l.code
);

export function normalizeLanguageCode(raw: string | null | undefined): string {
  if (!raw) return "en-IN";
  const cleaned = raw.trim().toLowerCase().replace("_", "-");
  if (!cleaned || cleaned === "auto" || cleaned === "unknown") return "en-IN";

  const exact = LANGUAGE_BY_CODE.get(cleaned);
  if (exact) return exact.code;

  const aliased = SHORT_CODE_ALIASES[cleaned];
  if (aliased) return aliased;

  const base = cleaned.split("-")[0];
  if (base && SHORT_CODE_ALIASES[base]) {
    return SHORT_CODE_ALIASES[base];
  }

  return "en-IN";
}

const RTL_LANGUAGE_CODES = new Set(["ur-in", "ks-in", "sd-in"]);

export function isRtlLanguage(code: string | null | undefined): boolean {
  if (!code) return false;
  return RTL_LANGUAGE_CODES.has(normalizeLanguageCode(code).toLowerCase());
}

export function getLanguageInfo(code: string | null | undefined): MenuLanguageInfo {
  const normalized = normalizeLanguageCode(code);
  const found =
    LANGUAGE_BY_CODE.get(normalized.toLowerCase()) ?? {
      code: "en-IN",
      label: "English",
      nativeLabel: "English",
    };
  return { ...found, rtl: RTL_LANGUAGE_CODES.has(found.code.toLowerCase()) };
}

/**
 * Deterministic script-range detector used as a safeguard when OCR/LLM omits
 * or mislabels an Indian script.
 */
export function detectScriptLanguage(sampleText: string): string {
  if (!sampleText) return "en-IN";

  const counts: Array<[string, number]> = [
    ["hi-IN", (sampleText.match(/[\u0900-\u097F]/g) ?? []).length], // Devanagari
    ["bn-IN", (sampleText.match(/[\u0980-\u09FF]/g) ?? []).length], // Bengali/Assamese
    ["pa-IN", (sampleText.match(/[\u0A00-\u0A7F]/g) ?? []).length], // Gurmukhi
    ["gu-IN", (sampleText.match(/[\u0A80-\u0AFF]/g) ?? []).length], // Gujarati
    ["od-IN", (sampleText.match(/[\u0B00-\u0B7F]/g) ?? []).length], // Odia
    ["ta-IN", (sampleText.match(/[\u0B80-\u0BFF]/g) ?? []).length], // Tamil
    ["te-IN", (sampleText.match(/[\u0C00-\u0C7F]/g) ?? []).length], // Telugu
    ["kn-IN", (sampleText.match(/[\u0C80-\u0CFF]/g) ?? []).length], // Kannada
    ["ml-IN", (sampleText.match(/[\u0D00-\u0D7F]/g) ?? []).length], // Malayalam
    ["ur-IN", (sampleText.match(/[\u0600-\u06FF]/g) ?? []).length], // Urdu/Arabic
    ["sat-IN", (sampleText.match(/[\u1C50-\u1C7F]/g) ?? []).length], // Ol Chiki (Santali)
  ];

  counts.sort((a, b) => b[1] - a[1]);
  const [topLang, topCount] = counts[0];
  return topCount >= 3 ? topLang : "en-IN";
}

const SARVAM_TRANSLATE_URL = "https://api.sarvam.ai/translate";
const MAX_CHUNK_CHARS = 1600;
const TRANSLATE_TIMEOUT_MS = 15_000;
const MAX_CONCURRENCY = 3;

export async function translateTextWithSarvam(
  input: string,
  options: {
    sourceLanguageCode?: string;
    targetLanguageCode: string;
  }
): Promise<string> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  const trimmed = input.trim();
  if (!apiKey || !trimmed) return trimmed;

  const sourceCode =
    !options.sourceLanguageCode || options.sourceLanguageCode === "auto"
      ? "auto"
      : normalizeLanguageCode(options.sourceLanguageCode);
  const targetCode = normalizeLanguageCode(options.targetLanguageCode);

  if (sourceCode !== "auto" && sourceCode === targetCode) {
    return trimmed;
  }

  const res = await fetch(SARVAM_TRANSLATE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": apiKey,
    },
    signal: AbortSignal.timeout(TRANSLATE_TIMEOUT_MS),
    body: JSON.stringify({
      input: trimmed.slice(0, 1950),
      source_language_code: sourceCode,
      target_language_code: targetCode,
      model: "sarvam-translate:v1",
      mode: "formal",
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Sarvam translate failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json().catch(() => null)) as {
    translated_text?: string;
  } | null;

  return data?.translated_text?.trim() || trimmed;
}

/**
 * Translates an array of unique menu strings in safe <1600-char newline batches.
 * Falls back to per-item translation if a batch response changes line count,
 * ensuring translated fields never shift across menu items.
 */
export async function translateMenuBatchWithSarvam(
  texts: string[],
  options: {
    sourceLanguageCode?: string;
    targetLanguageCode: string;
  }
): Promise<{
  translations: Map<string, string>;
  translatedCount: number;
  failedCount: number;
}> {
  const result = new Map<string, string>();
  const apiKey = process.env.SARVAM_API_KEY?.trim();

  const uniqueTexts: string[] = [];
  const seen = new Set<string>();
  for (const raw of texts) {
    const clean = raw.replace(/\r?\n+/g, " ").trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    uniqueTexts.push(clean);
  }

  if (!apiKey || uniqueTexts.length === 0) {
    return { translations: result, translatedCount: 0, failedCount: 0 };
  }

  const chunks: string[][] = [];
  let current: string[] = [];
  let currentChars = 0;

  for (const text of uniqueTexts) {
    const nextChars = currentChars + text.length + (current.length > 0 ? 1 : 0);
    if (current.length > 0 && nextChars > MAX_CHUNK_CHARS) {
      chunks.push(current);
      current = [text];
      currentChars = text.length;
    } else {
      current.push(text);
      currentChars = nextChars;
    }
  }
  if (current.length > 0) chunks.push(current);

  let translatedCount = 0;
  let failedCount = 0;

  async function processChunk(chunk: string[]) {
    if (chunk.length === 1) {
      try {
        const translated = await translateTextWithSarvam(chunk[0], options);
        result.set(chunk[0], translated);
        translatedCount += 1;
      } catch {
        result.set(chunk[0], chunk[0]);
        failedCount += 1;
      }
      return;
    }

    try {
      const joined = chunk.join("\n");
      const translatedJoined = await translateTextWithSarvam(joined, options);
      const lines = translatedJoined
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      if (lines.length === chunk.length) {
        for (let i = 0; i < chunk.length; i += 1) {
          result.set(chunk[i], lines[i]);
          translatedCount += 1;
        }
        return;
      }
    } catch {
      // Fall through to per-item translation below
    }

    for (const item of chunk) {
      try {
        const translated = await translateTextWithSarvam(item, options);
        result.set(item, translated);
        translatedCount += 1;
      } catch {
        result.set(item, item);
        failedCount += 1;
      }
    }
  }

  for (let i = 0; i < chunks.length; i += MAX_CONCURRENCY) {
    const batch = chunks.slice(i, i + MAX_CONCURRENCY);
    await Promise.all(batch.map((chunk) => processChunk(chunk)));
  }

  return { translations: result, translatedCount, failedCount };
}
