-- v3.145: la soluzione (cosa cambiare nel sito) accanto a ogni difetto risolto e sulla scheda. Additiva e idempotente.
ALTER TABLE "difetti_risolti" ADD COLUMN IF NOT EXISTS "soluzione" TEXT;
ALTER TABLE "schede_azienda" ADD COLUMN IF NOT EXISTS "soluzione" TEXT;
