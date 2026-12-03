-- Additive migration: Structured Dish Variants, Modifier Groups & Immutable OrderItem Snapshots

ALTER TABLE "MenuItem"
  ADD COLUMN IF NOT EXISTS "servingSize" TEXT,
  ADD COLUMN IF NOT EXISTS "variants" JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "modifierGroups" JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE "OrderItem"
  ADD COLUMN IF NOT EXISTS "variantLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "basePrice" DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS "variantSnapshot" JSONB,
  ADD COLUMN IF NOT EXISTS "addonsSnapshot" JSONB;
