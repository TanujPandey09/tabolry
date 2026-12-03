-- Additive migration: Harden TableSession concurrency & Order idempotency

-- Ensure at most one ACTIVE dining session per table (PostgreSQL partial unique index)
CREATE UNIQUE INDEX IF NOT EXISTS "TableSession_one_active_per_table_idx"
  ON "TableSession"("tableId")
  WHERE "status" = 'ACTIVE';

-- Ensure idempotency keys are unique per restaurant (NULLs remain unrestricted in PostgreSQL)
CREATE UNIQUE INDEX IF NOT EXISTS "Order_restaurantId_idempotencyKey_key"
  ON "Order"("restaurantId", "idempotencyKey");
