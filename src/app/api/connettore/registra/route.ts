/**
 * Claude si presenta: «sono io, e i codici rimandameli qui» (RFC 7591). Aperta per come è fatto il giro, ma solo con
 * indirizzi di ritorno di Claude e venti presentazioni l'ora per rete. Da sola non apre niente: serve che Alessio
 * entri e prema «Consenti».
 */
import { rateLimit } from "@/lib/rate-limit";
import { registraApplicazione } from "@/lib/connettore/chiavi";
import { ritornoAmmesso } from "@/lib/connettore/regole";
import { json, preflight, reteDi } from "@/lib/connettore/risposte";

export const dynamic = "force-dynamic";

export async function POST(richiesta: Request) {
  if (!rateLimit(`connettore-registra:${reteDi(richiesta)}`, 20, 3_600_000).ok) {
    return json({ error: "invalid_client_metadata", error_description: "Troppe presentazioni: riprova fra un'ora." }, 429);
  }
  let corpo: Record<string, unknown>;
  try {
    corpo = (await richiesta.json()) as Record<string, unknown>;
  } catch {
    return json({ error: "invalid_client_metadata", error_description: "Il corpo non è JSON." }, 400);
  }
  const ritorni = corpo.redirect_uris;
  if (!Array.isArray(ritorni) || ritorni.length === 0 || ritorni.length > 5) {
    return json({ error: "invalid_redirect_uri", error_description: "Servono da uno a cinque indirizzi di ritorno." }, 400);
  }
  if (!ritorni.every(ritornoAmmesso)) {
    return json({ error: "invalid_redirect_uri", error_description: "Il CRM si collega solo a Claude: gli indirizzi di ritorno devono essere di claude.ai o claude.com." }, 400);
  }
  const nome = typeof corpo.client_name === "string" && corpo.client_name.trim() ? corpo.client_name.trim() : "Claude";
  const app = await registraApplicazione(nome, ritorni as string[]);
  return json(
    {
      client_id: app.id,
      client_name: app.nome,
      client_id_issued_at: Math.floor(app.createdAt.getTime() / 1000),
      redirect_uris: app.ritorni,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: "crm",
    },
    201,
  );
}

export const OPTIONS = preflight;
