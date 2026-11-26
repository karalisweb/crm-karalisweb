-- Acquisizione fuori BNI (v3.138) — SOLO ADDITIVA e idempotente. Si applica a mano (psql).

ALTER TABLE "persone" ADD COLUMN IF NOT EXISTS "facebook_url" TEXT;
ALTER TABLE "persone" ADD COLUMN IF NOT EXISTS "instagram_url" TEXT;
ALTER TABLE "persone" ADD COLUMN IF NOT EXISTS "social_principale" TEXT;
ALTER TABLE "persone" ADD COLUMN IF NOT EXISTS "grado_linkedin" INTEGER;

CREATE TABLE IF NOT EXISTS "interazioni" (
    "id" TEXT NOT NULL,
    "persona_id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "piattaforma" TEXT,
    "quando" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "post_url" TEXT,
    "testo" TEXT,
    "esito" TEXT,
    "registrata_da" TEXT NOT NULL DEFAULT 'alessio',
    "chiave" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "interazioni_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "interazioni_persona_id_fkey" FOREIGN KEY ("persona_id") REFERENCES "persone"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "interazioni_chiave_key" ON "interazioni"("chiave");
CREATE INDEX IF NOT EXISTS "interazioni_persona_id_quando_idx" ON "interazioni"("persona_id", "quando");
CREATE INDEX IF NOT EXISTS "interazioni_tipo_quando_idx" ON "interazioni"("tipo", "quando");

CREATE TABLE IF NOT EXISTS "bozze_commento" (
    "id" TEXT NOT NULL,
    "persona_id" TEXT NOT NULL,
    "piattaforma" TEXT NOT NULL,
    "post_url" TEXT NOT NULL,
    "estratto" TEXT,
    "testo" TEXT NOT NULL,
    "stato" TEXT NOT NULL DEFAULT 'DA_PUBBLICARE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decisa_at" TIMESTAMP(3),
    CONSTRAINT "bozze_commento_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "bozze_commento_persona_id_fkey" FOREIGN KEY ("persona_id") REFERENCES "persone"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "bozze_commento_persona_id_post_url_key" ON "bozze_commento"("persona_id", "post_url");
CREATE INDEX IF NOT EXISTS "bozze_commento_stato_created_at_idx" ON "bozze_commento"("stato", "created_at");

CREATE TABLE IF NOT EXISTS "acquisizione_config" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "testi" JSONB NOT NULL DEFAULT '{}',
    "limiti" JSONB NOT NULL DEFAULT '{}',
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "acquisizione_config_pkey" PRIMARY KEY ("id")
);
