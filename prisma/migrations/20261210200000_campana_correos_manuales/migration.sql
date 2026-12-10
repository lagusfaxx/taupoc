-- Campañas a correos escritos a mano (un cliente puntual o unos pocos).
ALTER TABLE "EmailCampaign" ADD COLUMN "manualEmails" TEXT[] DEFAULT ARRAY[]::TEXT[];
