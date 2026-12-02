/** Come si entra nel CRM da un connettore: permesso, chiave, presentazione (RFC 8414). */
import { metadatiServer } from "@/lib/connettore/regole";
import { baseDi, json, preflight } from "@/lib/connettore/risposte";

export const dynamic = "force-dynamic";

export function GET(richiesta: Request) {
  return json(metadatiServer(baseDi(richiesta)));
}

export const OPTIONS = preflight;
