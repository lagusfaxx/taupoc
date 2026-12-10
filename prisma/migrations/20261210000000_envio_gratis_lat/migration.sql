-- Cupones de envío gratis en taupoc.lat, con tope opcional en dólares.
ALTER TABLE "Coupon" ADD COLUMN "intlFreeShipping" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Coupon" ADD COLUMN "intlShippingCapUsd" INTEGER;
