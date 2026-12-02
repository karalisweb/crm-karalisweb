/**
 * v3.141 — Le risposte delle rotte del connettore: intestazioni e indirizzo pubblico.
 * Claude chiama da un altro indirizzo: servono le intestazioni CORS. Non aprono niente (niente biscotti, si usa la chiave).
 */
export const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Expose-Headers": "WWW-Authenticate",
};

export function json(corpo: unknown, stato = 200, altre: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(corpo), {
    status: stato,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS, ...altre },
  });
}

export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

/** L'indirizzo pubblico del CRM: quello configurato, altrimenti quello della richiesta (dietro nginx l'URL interno non serve). */
export function baseDi(richiesta: Request): string {
  const configurato = process.env.NEXTAUTH_URL?.trim().replace(/\/+$/, "");
  if (configurato && !configurato.includes("localhost")) return configurato;
  const host = richiesta.headers.get("x-forwarded-host") ?? richiesta.headers.get("host");
  const schema = richiesta.headers.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${schema}://${host}` : new URL(richiesta.url).origin;
}

/** La rete di chi chiede, per i limiti di tentativi. */
export function reteDi(richiesta: Request): string {
  return (richiesta.headers.get("x-forwarded-for")?.split(",")[0] ?? richiesta.headers.get("x-real-ip") ?? "sconosciuta").trim();
}
