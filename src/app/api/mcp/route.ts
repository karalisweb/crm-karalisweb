/**
 * v3.141 — Il connettore del CRM: l'indirizzo che si incolla in claude.ai (Impostazioni → Connettori).
 * Ogni richiesta porta la chiave del permesso dato da Alessio. Senza chiave, o con una scaduta, si risponde 401
 * e si dice dove si entra: è il segnale con cui Claude apre la pagina di accesso.
 */
import { chiEntra } from "@/lib/connettore/chiavi";
import { rispondiATutto } from "@/lib/connettore/protocollo";
import { richiestaDiAccesso } from "@/lib/connettore/regole";
import { baseDi, json, preflight } from "@/lib/connettore/risposte";
import { Detto, elencoStrumenti, esegui } from "@/lib/connettore/strumenti";
import pkg from "../../../../package.json";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(richiesta: Request) {
  const base = baseDi(richiesta);
  const ctx = await chiEntra(richiesta.headers.get("authorization"));
  if (!ctx) {
    const conChiave = Boolean(richiesta.headers.get("authorization"));
    return json({ error: "invalid_token", error_description: "Serve l'accesso al CRM." }, 401, {
      "WWW-Authenticate": richiestaDiAccesso(base, conChiave ? "invalid_token" : undefined),
    });
  }

  let corpo: unknown;
  try {
    corpo = await richiesta.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Il corpo non è JSON." } }, 400);
  }

  const fuori = await rispondiATutto(corpo, {
    elenco: elencoStrumenti,
    esegui: (nome, arg) => esegui(ctx, nome, arg),
    eDetto: (e) => e instanceof Detto,
    guasto: (e, nome) => console.error(`[connettore] ${nome}:`, e),
    versione: pkg.version,
  });
  if (fuori === null) return new Response(null, { status: 202, headers: { "Cache-Control": "no-store" } });
  return json(fuori);
}

/** Il connettore non manda niente di sua iniziativa: non c'è un flusso da aprire. */
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS" } });
}

export function DELETE() {
  return new Response(null, { status: 405, headers: { Allow: "POST, OPTIONS" } });
}

export const OPTIONS = preflight;
