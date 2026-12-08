-- Catena di agenti sulla scheda azienda (v3.143) — SOLO ADDITIVA e idempotente. Si applica a mano (psql).

CREATE TABLE IF NOT EXISTS "difetti_risolti" (
    "id" TEXT NOT NULL,
    "caso_studio_id" TEXT NOT NULL,
    "voce" TEXT NOT NULL,
    "difetto" TEXT NOT NULL,
    "risultato" TEXT NOT NULL,
    "fonte" TEXT,
    "attivo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "difetti_risolti_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "difetti_risolti_caso_studio_id_fkey" FOREIGN KEY ("caso_studio_id") REFERENCES "casi_studio"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "difetti_risolti_caso_studio_id_idx" ON "difetti_risolti"("caso_studio_id");

CREATE TABLE IF NOT EXISTS "schede_azienda" (
    "id" TEXT NOT NULL,
    "lead_id" TEXT NOT NULL,
    "caso_studio_id" TEXT,
    "profilo" JSONB NOT NULL DEFAULT '{}',
    "partita_iva" TEXT,
    "fatturato" INTEGER,
    "dipendenti" INTEGER,
    "dimensione_fonte" TEXT,
    "dimensione_letta_il" TIMESTAMP(3),
    "difetto" TEXT,
    "difetto_risolto_id" TEXT,
    "concorrente" JSONB,
    "titolare_nome" TEXT,
    "titolare_ruolo" TEXT,
    "titolare_fonti" JSONB NOT NULL DEFAULT '[]',
    "titolare_social" JSONB NOT NULL DEFAULT '[]',
    "persona_id" TEXT,
    "bozza_messaggio" TEXT,
    "messaggio_social" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "schede_azienda_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "schede_azienda_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "schede_azienda_caso_studio_id_fkey" FOREIGN KEY ("caso_studio_id") REFERENCES "casi_studio"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "schede_azienda_difetto_risolto_id_fkey" FOREIGN KEY ("difetto_risolto_id") REFERENCES "difetti_risolti"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "schede_azienda_persona_id_fkey" FOREIGN KEY ("persona_id") REFERENCES "persone"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "schede_azienda_lead_id_key" ON "schede_azienda"("lead_id");
CREATE INDEX IF NOT EXISTS "schede_azienda_partita_iva_idx" ON "schede_azienda"("partita_iva");
CREATE INDEX IF NOT EXISTS "schede_azienda_persona_id_idx" ON "schede_azienda"("persona_id");

CREATE TABLE IF NOT EXISTS "scheda_osservazioni" (
    "id" TEXT NOT NULL,
    "scheda_id" TEXT NOT NULL,
    "voce" TEXT NOT NULL,
    "esito" TEXT NOT NULL,
    "dettaglio" TEXT,
    "fonte_url" TEXT NOT NULL,
    "letto_il" TIMESTAMP(3) NOT NULL,
    "agente" TEXT NOT NULL DEFAULT 'alessio',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "scheda_osservazioni_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "scheda_osservazioni_scheda_id_fkey" FOREIGN KEY ("scheda_id") REFERENCES "schede_azienda"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "scheda_osservazioni_scheda_id_idx" ON "scheda_osservazioni"("scheda_id");

CREATE TABLE IF NOT EXISTS "scheda_passi" (
    "id" TEXT NOT NULL,
    "scheda_id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "motivo" TEXT,
    "nota" TEXT,
    "chi" TEXT NOT NULL DEFAULT 'alessio',
    "quando" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "chiave" TEXT NOT NULL,
    CONSTRAINT "scheda_passi_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "scheda_passi_scheda_id_fkey" FOREIGN KEY ("scheda_id") REFERENCES "schede_azienda"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "scheda_passi_chiave_key" ON "scheda_passi"("chiave");
CREATE INDEX IF NOT EXISTS "scheda_passi_scheda_id_quando_idx" ON "scheda_passi"("scheda_id", "quando");
CREATE INDEX IF NOT EXISTS "scheda_passi_tipo_quando_idx" ON "scheda_passi"("tipo", "quando");
