-- Additive migration: Menu Language Manager (publishedLanguages, manual edit protection, variant/modifier translations)

ALTER TABLE "Restaurant"
  ADD COLUMN IF NOT EXISTS "publishedLanguages" TEXT[] NOT NULL DEFAULT ARRAY['en-IN']::TEXT[];

ALTER TABLE "CategoryTranslation"
  ADD COLUMN IF NOT EXISTS "isManual" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "MenuItemTranslation"
  ADD COLUMN IF NOT EXISTS "variantsJson" JSONB,
  ADD COLUMN IF NOT EXISTS "modifiersJson" JSONB,
  ADD COLUMN IF NOT EXISTS "isManual" BOOLEAN NOT NULL DEFAULT false;
