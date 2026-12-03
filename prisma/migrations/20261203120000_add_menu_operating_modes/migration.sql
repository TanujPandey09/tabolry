-- Additive migration: Restaurant Menu Operating Modes & Order-Type Toggles

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MenuMode') THEN
    CREATE TYPE "MenuMode" AS ENUM ('VIEW_ONLY', 'ORDERING');
  END IF;
END $$;

ALTER TABLE "Restaurant"
  ADD COLUMN IF NOT EXISTS "menuMode" "MenuMode" NOT NULL DEFAULT 'ORDERING',
  ADD COLUMN IF NOT EXISTS "isDineInEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "isTakeawayEnabled" BOOLEAN NOT NULL DEFAULT true;
