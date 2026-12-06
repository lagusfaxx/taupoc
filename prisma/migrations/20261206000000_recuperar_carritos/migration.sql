-- Captura de correo en el carrito y recordatorios de carrito abandonado.
ALTER TABLE "Cart" ADD COLUMN "activityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Cart" ADD COLUMN "email" TEXT;
ALTER TABLE "Cart" ADD COLUMN "firstName" TEXT;
ALTER TABLE "Cart" ADD COLUMN "emailSource" TEXT;
ALTER TABLE "Cart" ADD COLUMN "emailCapturedAt" TIMESTAMP(3);
ALTER TABLE "Cart" ADD COLUMN "storefront" TEXT NOT NULL DEFAULT 'CL';
ALTER TABLE "Cart" ADD COLUMN "recoveryToken" TEXT;
ALTER TABLE "Cart" ADD COLUMN "remindersSent" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Cart" ADD COLUMN "lastReminderAt" TIMESTAMP(3);
ALTER TABLE "Cart" ADD COLUMN "recoveredAt" TIMESTAMP(3);
ALTER TABLE "Cart" ADD COLUMN "recoveredOrder" TEXT;

-- Los carritos existentes conservan su última actividad real: sin esto todos
-- parecerían recién tocados y recibirían recordatorio al desplegar.
UPDATE "Cart" SET "activityAt" = "updatedAt";

CREATE UNIQUE INDEX "Cart_recoveryToken_key" ON "Cart"("recoveryToken");
CREATE INDEX "Cart_email_idx" ON "Cart"("email");
CREATE INDEX "Cart_activityAt_idx" ON "Cart"("activityAt");

CREATE TABLE "MailOptOut" (
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MailOptOut_pkey" PRIMARY KEY ("email")
);
