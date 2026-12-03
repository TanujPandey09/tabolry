-- CreateEnum
CREATE TYPE "BillingModel" AS ENUM ('SUBSCRIPTION', 'PAY_PER_USE');

-- CreateEnum
CREATE TYPE "PayPerUseInvoiceStatus" AS ENUM ('DRAFT', 'PENDING', 'PAID', 'OVERDUE', 'VOID', 'REFUNDED');

-- CreateEnum
CREATE TYPE "BillingUsageEventType" AS ENUM ('ACTIVE_TABLE', 'COMPLETED_ORDER', 'CREDIT');

-- AlterTable
ALTER TABLE "Restaurant" ADD COLUMN     "billingModel" "BillingModel" NOT NULL DEFAULT 'SUBSCRIPTION',
ADD COLUMN     "billingModelEffectiveAt" TIMESTAMP(3),
ADD COLUMN     "payPerUseLastBilledAt" TIMESTAMP(3),
ADD COLUMN     "payPerUseRatePerOrder" DECIMAL(10,2),
ADD COLUMN     "payPerUseRatePerTable" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "SubscriptionPlan" ADD COLUMN     "includedCompletedOrders" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "BillingModelChange" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "fromModel" "BillingModel",
    "toModel" "BillingModel" NOT NULL,
    "effectiveAt" TIMESTAMP(3) NOT NULL,
    "changedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingModelChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingUsageEvent" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "invoiceId" TEXT,
    "eventType" "BillingUsageEventType" NOT NULL,
    "referenceId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPrice" DECIMAL(10,2) NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingUsageEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayPerUseInvoice" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "activeTableCount" INTEGER NOT NULL DEFAULT 0,
    "completedOrderCount" INTEGER NOT NULL DEFAULT 0,
    "tableAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "orderAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "subtotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "minimumApplied" BOOLEAN NOT NULL DEFAULT false,
    "taxAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "PayPerUseInvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "dueDate" TIMESTAMP(3),
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayPerUseInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEvent" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payload" JSONB,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "error" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BillingModelChange_restaurantId_createdAt_idx" ON "BillingModelChange"("restaurantId", "createdAt");

-- CreateIndex
CREATE INDEX "BillingUsageEvent_restaurantId_periodStart_idx" ON "BillingUsageEvent"("restaurantId", "periodStart");

-- CreateIndex
CREATE INDEX "BillingUsageEvent_restaurantId_eventType_periodStart_idx" ON "BillingUsageEvent"("restaurantId", "eventType", "periodStart");

-- CreateIndex
CREATE INDEX "BillingUsageEvent_invoiceId_idx" ON "BillingUsageEvent"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "BillingUsageEvent_restaurantId_eventType_referenceId_key" ON "BillingUsageEvent"("restaurantId", "eventType", "referenceId");

-- CreateIndex
CREATE UNIQUE INDEX "PayPerUseInvoice_invoiceNumber_key" ON "PayPerUseInvoice"("invoiceNumber");

-- CreateIndex
CREATE INDEX "PayPerUseInvoice_restaurantId_status_idx" ON "PayPerUseInvoice"("restaurantId", "status");

-- CreateIndex
CREATE INDEX "PayPerUseInvoice_periodStart_periodEnd_idx" ON "PayPerUseInvoice"("periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "PayPerUseInvoice_razorpayOrderId_idx" ON "PayPerUseInvoice"("razorpayOrderId");

-- CreateIndex
CREATE INDEX "PayPerUseInvoice_razorpayPaymentId_idx" ON "PayPerUseInvoice"("razorpayPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "PayPerUseInvoice_restaurantId_periodStart_periodEnd_key" ON "PayPerUseInvoice"("restaurantId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "WebhookEvent_provider_createdAt_idx" ON "WebhookEvent"("provider", "createdAt");

-- CreateIndex
CREATE INDEX "WebhookEvent_status_createdAt_idx" ON "WebhookEvent"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookEvent_provider_eventId_key" ON "WebhookEvent"("provider", "eventId");

-- AddForeignKey
ALTER TABLE "BillingModelChange" ADD CONSTRAINT "BillingModelChange_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingUsageEvent" ADD CONSTRAINT "BillingUsageEvent_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingUsageEvent" ADD CONSTRAINT "BillingUsageEvent_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "PayPerUseInvoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayPerUseInvoice" ADD CONSTRAINT "PayPerUseInvoice_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
