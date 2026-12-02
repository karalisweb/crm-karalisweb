/** Dove Claude scambia il codice con le chiavi e rinnova la chiave breve. Trenta tentativi sbagliati ogni quarto d'ora per rete. */
import { rateLimit } from "@/lib/rate-limit";
import { NoChiave, rinnova, scambiaCodice } from "@/lib/connettore/chiavi";
import { json, preflight, reteDi } from "@/lib/connettore/risposte";

export const dynamic = "force-dynamic";

async function leggi(richiesta: Request): Promise<Record<string, string>> {
  const tipo = richiesta.headers.get("content-type") ?? "";
  if (tipo.includes("application/json")) {
    const j = (await richiesta.json().catch(() => ({}))) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(j).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  }
  return Object.fromEntries(new URLSearchParams(await richiesta.text()));
}

export async function POST(richiesta: Request) {
  const chiave = `connettore-token:${reteDi(richiesta)}`;
  const c = await leggi(richiesta);
  try {
    if (c.grant_type === "authorization_code") {
      if (!c.code || !c.client_id || !c.redirect_uri || !c.code_verifier) {
        throw new NoChiave("invalid_request", "Mancano il codice, l'applicazione, l'indirizzo di ritorno o il verificatore.");
      }
      return json(await scambiaCodice({ codice: c.code, clientId: c.client_id, redirectUri: c.redirect_uri, verificatore: c.code_verifier }));
    }
    if (c.grant_type === "refresh_token") {
      if (!c.refresh_token || !c.client_id) throw new NoChiave("invalid_request", "Mancano il rinnovo o l'applicazione.");
      return json(await rinnova({ rinnovo: c.refresh_token, clientId: c.client_id }));
    }
    return json({ error: "unsupported_grant_type", error_description: "Si scambia un codice o si rinnova, niente altro." }, 400);
  } catch (e) {
    if (e instanceof NoChiave) {
      // Contano solo i tentativi sbagliati.
      if (!rateLimit(chiave, 30, 15 * 60_000).ok) return json({ error: "invalid_request", error_description: "Troppi tentativi: riprova fra un quarto d'ora." }, 429);
      return json({ error: e.codice, error_description: e.message }, 400);
    }
    throw e;
  }
}

export const OPTIONS = preflight;
