-- Phase 2 (MVP, no GST): Dish tags & time-based menu schedules
ALTER TABLE "Restaurant"
  ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata';

ALTER TABLE "Category"
  ADD COLUMN IF NOT EXISTS "menuSection" TEXT,
  ADD COLUMN IF NOT EXISTS "availableFrom" TEXT,
  ADD COLUMN IF NOT EXISTS "availableUntil" TEXT;

ALTER TABLE "MenuItem"
  ADD COLUMN IF NOT EXISTS "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
