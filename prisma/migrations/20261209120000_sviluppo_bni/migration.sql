-- v3.159 Sviluppo BNI: le referenze segnate dopo il 121 (azienda, telefono, contattata) e i 121 con le referenze chiuse. Additiva e idempotente.
ALTER TABLE "bni_presentazioni" ADD COLUMN IF NOT EXISTS "azienda" TEXT;
ALTER TABLE "bni_presentazioni" ADD COLUMN IF NOT EXISTS "telefono" TEXT;
ALTER TABLE "bni_presentazioni" ADD COLUMN IF NOT EXISTS "contattata_at" TIMESTAMP(3);
ALTER TABLE "one_to_ones" ADD COLUMN IF NOT EXISTS "referenze_chiuse_at" TIMESTAMP(3);
