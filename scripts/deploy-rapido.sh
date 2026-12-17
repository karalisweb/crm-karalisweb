#!/usr/bin/env bash
# Deploy rapido in produzione (Alessio, 2026-10-28: "basta chiedere sta cosa del deploy").
# Pubblica sul server SOLO quello che è già su origin/main: il WIP non committato resta sul Mac.
# Passi: pull, build, copia della grafica nello standalone (senza = app "smontata"), riavvio,
# controllo che CSS e /api/health rispondano 200.
set -euo pipefail

VPS_HOST="root@185.192.97.108"
VPS_PATH="/opt/sales-app"
SSH_OPTS="-o ControlMaster=auto -o ControlPath=$HOME/.ssh/cm-crm-%r@%h:%p -o ControlPersist=15m -o ServerAliveInterval=30"

cd "$(dirname "$0")/.."
git fetch -q origin main
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo "ERRORE: HEAD locale e origin/main non coincidono: fai push prima del deploy." >&2
  exit 1
fi

# v3.170: i tipi si controllano qui. Sul server la stessa verifica esauriva la memoria e lasciava il CRM senza grafica.
# (.next contiene copie di iCloud che danno errori finti: si guardano solo gli altri file.)
tipi="$(npx tsc --noEmit -p . 2>&1 | grep 'error TS' | grep -v '^\.next' || true)"
if [ -n "$tipi" ]; then echo "ERRORE nei tipi, non pubblico:" >&2; echo "$tipi" | head -20 >&2; exit 1; fi

# shellcheck disable=SC2086
ssh $SSH_OPTS "$VPS_HOST" "bash -s" <<REMOTE
set -e
cd $VPS_PATH
prima=\$(git rev-parse HEAD)
git pull -q origin main
echo "server su: \$(git rev-parse --short HEAD)"
# v3.120: con dipendenze nuove (package-lock cambiato) si installano dal lockfile, esatte.
if git diff --name-only "\$prima" HEAD | grep -q '^package-lock.json$'; then
  echo "dipendenze cambiate: npm ci"
  if ! npm ci --no-audit --no-fund > /tmp/npm-ci-crm.log 2>&1; then echo "NPM CI FALLITO"; tail -20 /tmp/npm-ci-crm.log; exit 1; fi
  npx prisma generate > /tmp/prisma-gen-crm.log 2>&1 || { echo "PRISMA GENERATE FALLITO"; tail -20 /tmp/prisma-gen-crm.log; exit 1; }
elif git diff --name-only "\$prima" HEAD | grep -q '^prisma/schema.prisma$'; then
  # v3.138: schema cambiato senza dipendenze nuove: il client va rigenerato lo stesso (la migrazione SQL si applica prima, a mano).
  echo "schema cambiato: prisma generate"
  npx prisma generate > /tmp/prisma-gen-crm.log 2>&1 || { echo "PRISMA GENERATE FALLITO"; tail -20 /tmp/prisma-gen-crm.log; exit 1; }
fi
if ! TIPI_GIA_CONTROLLATI=1 NODE_OPTIONS="--max-old-space-size=4096" npm run build > /tmp/build-crm.log 2>&1; then
  echo "BUILD FALLITA"; tail -20 /tmp/build-crm.log; exit 1
fi
rm -rf .next/standalone/.next/static .next/standalone/public
cp -r .next/static .next/standalone/.next/static
cp -r public .next/standalone/public
pm2 restart sales-crm --update-env >/dev/null
sleep 6
u=\$(curl -s http://localhost:3003/login | grep -o '/_next/static/[^"]*\.css' | head -1)
css=\$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003\$u)
health=\$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/health)
echo "css: \$css health: \$health"
[ "\$css" = 200 ] && [ "\$health" = 200 ]
REMOTE
