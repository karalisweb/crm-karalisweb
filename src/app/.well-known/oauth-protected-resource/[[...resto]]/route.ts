/** «Per usare il CRM, dove si entra?» (RFC 9728). Risponde anche con /api/mcp dopo il nome: i connettori chiedono in tutti e due i modi. */
import { metadatiRisorsa } from "@/lib/connettore/regole";
import { baseDi, json, preflight } from "@/lib/connettore/risposte";

export const dynamic = "force-dynamic";

export function GET(richiesta: Request) {
  return json(metadatiRisorsa(baseDi(richiesta)));
}

export const OPTIONS = preflight;
