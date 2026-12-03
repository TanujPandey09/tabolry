-- Additive migration: DietaryType.UNKNOWN + Menu & Category Translations

ALTER TYPE "DietaryType" ADD VALUE IF NOT EXISTS 'UNKNOWN';

ALTER TABLE "Restaurant"
  ADD COLUMN IF NOT EXISTS "defaultMenuLanguage" TEXT NOT NULL DEFAULT 'en-IN';

CREATE TABLE IF NOT EXISTS "CategoryTranslation" (
  "id" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "languageCode" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "CategoryTranslation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "MenuItemTranslation" (
  "id" TEXT NOT NULL,
  "menuItemId" TEXT NOT NULL,
  "languageCode" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "MenuItemTranslation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CategoryTranslation_categoryId_languageCode_key"
  ON "CategoryTranslation"("categoryId", "languageCode");
CREATE INDEX IF NOT EXISTS "CategoryTranslation_categoryId_idx"
  ON "CategoryTranslation"("categoryId");
CREATE INDEX IF NOT EXISTS "CategoryTranslation_languageCode_idx"
  ON "CategoryTranslation"("languageCode");

CREATE UNIQUE INDEX IF NOT EXISTS "MenuItemTranslation_menuItemId_languageCode_key"
  ON "MenuItemTranslation"("menuItemId", "languageCode");
CREATE INDEX IF NOT EXISTS "MenuItemTranslation_menuItemId_idx"
  ON "MenuItemTranslation"("menuItemId");
CREATE INDEX IF NOT EXISTS "MenuItemTranslation_languageCode_idx"
  ON "MenuItemTranslation"("languageCode");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CategoryTranslation_categoryId_fkey'
  ) THEN
    ALTER TABLE "CategoryTranslation"
      ADD CONSTRAINT "CategoryTranslation_categoryId_fkey"
      FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'MenuItemTranslation_menuItemId_fkey'
  ) THEN
    ALTER TABLE "MenuItemTranslation"
      ADD CONSTRAINT "MenuItemTranslation_menuItemId_fkey"
      FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
