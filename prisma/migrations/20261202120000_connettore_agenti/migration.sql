-- v3.141 Connettore degli agenti e import del prototipo — SOLO ADDITIVA e idempotente. Si applica a mano (psql).

ALTER TABLE "bozze_commento" ADD COLUMN IF NOT EXISTS "tipo" TEXT NOT NULL DEFAULT 'COMMENTO';
ALTER TABLE "acquisizione_config" ADD COLUMN IF NOT EXISTS "istruzioni" JSONB NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS "connettore_app" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "redirect_uris" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "connettore_app_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "connettore_permessi" (
    "id" TEXT NOT NULL,
    "app_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "redirect_uri" TEXT NOT NULL,
    "code_hash" TEXT,
    "code_challenge" TEXT,
    "code_expires_at" TIMESTAMP(3),
    "refresh_hash" TEXT,
    "last_used_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "connettore_permessi_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "connettore_permessi_app_id_fkey" FOREIGN KEY ("app_id") REFERENCES "connettore_app"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "connettore_permessi_code_hash_key" ON "connettore_permessi"("code_hash");
CREATE UNIQUE INDEX IF NOT EXISTS "connettore_permessi_refresh_hash_key" ON "connettore_permessi"("refresh_hash");
CREATE INDEX IF NOT EXISTS "connettore_permessi_user_id_idx" ON "connettore_permessi"("user_id");
