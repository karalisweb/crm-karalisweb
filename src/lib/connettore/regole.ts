/**
 * v3.141 — Il connettore del CRM per Claude (claude.ai e le routine): le regole, senza database e senza pagine.
 *
 * Copiato dal connettore di Orchestra (DEC-383), che funziona già con Claude Chat: OAuth 2.1 con PKCE e la
 * registrazione automatica dell'applicazione. Alessio incolla l'indirizzo in claude.ai, entra nel CRM come sempre
 * (password e codice) e preme «Consenti»; da lì gli agenti leggono e scrivono il CRM con il suo accesso.
 * Diverso da Orchestra: qui il connettore SCRIVE (persone, interazioni lette sui social, bozze), perché
 * l'archivio dell'agente dei commenti ora è il CRM (PROGETTO-ACQUISIZIONE-FUORI-BNI.md, cap. 5).
 *
 * Le prove sono in src/lib/connettore/__tests__/regole.test.ts.
 */
import { createHash, randomBytes } from "node:crypto";

/** Dove si parla con il CRM: l'indirizzo da incollare in claude.ai. */
export const PERCORSO_CONNETTORE = "/api/mcp";
/** La pagina in cui Alessio entra e dà il permesso. */
export const PERCORSO_PERMESSO = "/collega";
export const PERCORSO_TOKEN = "/api/connettore/token";
export const PERCORSO_REGISTRAZIONE = "/api/connettore/registra";

/** Il codice vale cinque minuti e un passaggio solo: Claude lo scambia subito. */
export const MINUTI_DEL_CODICE = 5;
/** La chiave breve che accompagna ogni richiesta: un'ora. */
export const SECONDI_DELLA_CHIAVE = 60 * 60;
/** Un permesso che nessuno usa da novanta giorni non vale più: si rifà l'accesso. */
export const GIORNI_DI_PERMESSO_FERMO = 90;

/**
 * Le sole applicazioni che possono presentarsi: Claude, da claude.ai e da claude.com. La registrazione è aperta
 * per come è fatto il giro; con questo limite il codice torna solo a Claude.
 */
export const CASE_AMMESSE = ["claude.ai", "claude.com"] as const;

/** Vero se un indirizzo di ritorno è di Claude, in https, senza trucchi. */
export function ritornoAmmesso(valore: unknown): boolean {
  if (typeof valore !== "string" || valore.length > 500) return false;
  let u: URL;
  try {
    u = new URL(valore);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  if (u.username || u.password || u.hash) return false;
  if (u.port && u.port !== "443") return false;
  return (CASE_AMMESSE as readonly string[]).includes(u.hostname);
}

function base64url(b: Buffer): string {
  return b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const VERIFICATORE = /^[A-Za-z0-9\-._~]{43,128}$/;
export const SFIDA = /^[A-Za-z0-9\-_]{43}$/;

/** Vero se chi scambia il codice è lo stesso che l'aveva chiesto. Solo S256. */
export function pkceGiusto(verificatore: unknown, sfida: string | null | undefined): boolean {
  if (typeof verificatore !== "string" || !VERIFICATORE.test(verificatore)) return false;
  if (!sfida || !SFIDA.test(sfida)) return false;
  return base64url(createHash("sha256").update(verificatore).digest()) === sfida;
}

/** Un valore a caso, 32 byte. */
export function aCaso(prefisso: string): string {
  return `${prefisso}_${base64url(randomBytes(32))}`;
}

/** Nel database va l'impronta, mai il valore. */
export function impronta(valore: string): string {
  return createHash("sha256").update(valore).digest("hex");
}

/** «Dove si entra?» (RFC 9728). */
export function metadatiRisorsa(base: string) {
  return {
    resource: `${base}${PERCORSO_CONNETTORE}`,
    resource_name: "CRM Karalisweb",
    authorization_servers: [base],
    bearer_methods_supported: ["header"],
    scopes_supported: ["crm"],
  };
}

/** Come si entra (RFC 8414). */
export function metadatiServer(base: string) {
  return {
    issuer: base,
    authorization_endpoint: `${base}${PERCORSO_PERMESSO}`,
    token_endpoint: `${base}${PERCORSO_TOKEN}`,
    registration_endpoint: `${base}${PERCORSO_REGISTRAZIONE}`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["crm"],
  };
}

/** «Serve la chiave, e la trovi lì». */
export function richiestaDiAccesso(base: string, errore?: "invalid_token"): string {
  const dove = `resource_metadata="${base}/.well-known/oauth-protected-resource${PERCORSO_CONNETTORE}"`;
  return errore ? `Bearer error="${errore}", ${dove}` : `Bearer ${dove}`;
}

export const VERSIONI = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"] as const;

export function versioneDaUsare(chiesta: unknown): string {
  return typeof chiesta === "string" && (VERSIONI as readonly string[]).includes(chiesta) ? chiesta : VERSIONI[0];
}

export interface RichiestaDiPermesso {
  clientId: string;
  redirectUri: string;
  state: string | null;
  codeChallenge: string;
  resource: string | null;
}

export type EsitoRichiesta = { ok: true; richiesta: RichiestaDiPermesso } | { ok: false; motivo: string };

/** La richiesta che arriva alla pagina del permesso: solo la forma (il database lo guarda chi chiama). */
export function leggiRichiesta(p: Record<string, string | string[] | undefined>, base: string): EsitoRichiesta {
  const uno = (k: string) => {
    const v = p[k];
    return typeof v === "string" ? v : Array.isArray(v) ? (v[0] ?? null) : null;
  };
  if (uno("response_type") !== "code") return { ok: false, motivo: "La richiesta non chiede un codice." };
  const clientId = uno("client_id");
  if (!clientId) return { ok: false, motivo: "Manca chi chiede l'accesso." };
  const redirectUri = uno("redirect_uri");
  if (!redirectUri || !ritornoAmmesso(redirectUri)) return { ok: false, motivo: "L'indirizzo a cui tornare non è di Claude." };
  const codeChallenge = uno("code_challenge");
  if (uno("code_challenge_method") !== "S256" || !codeChallenge || !SFIDA.test(codeChallenge)) {
    return { ok: false, motivo: "Manca il controllo PKCE, o non è S256." };
  }
  const resource = uno("resource");
  if (resource && resource.replace(/\/+$/, "") !== `${base}${PERCORSO_CONNETTORE}`) {
    return { ok: false, motivo: "La richiesta è per un altro indirizzo, non per il CRM." };
  }
  return { ok: true, richiesta: { clientId, redirectUri, state: uno("state"), codeChallenge, resource } };
}

export function conParametri(indirizzo: string, parametri: Record<string, string | null>): string {
  const u = new URL(indirizzo);
  for (const [k, v] of Object.entries(parametri)) if (v !== null) u.searchParams.set(k, v);
  return u.toString();
}

/** Dopo l'accesso si torna alla pagina del permesso, e solo lì (niente rimandi altrove). */
export function ritornoDopoLAccesso(valore: unknown): string | null {
  if (typeof valore !== "string" || !valore.startsWith(`${PERCORSO_PERMESSO}?`)) return null;
  if (valore.includes("//") || valore.includes("\\")) return null;
  return valore;
}

/** Il tetto di un risultato: oltre, Claude lo taglierebbe a caso. */
export const TETTO_DEL_RISULTATO = 180_000;

export function taglia(testo: string, tetto = TETTO_DEL_RISULTATO): string {
  if (testo.length <= tetto) return testo;
  return (
    testo.slice(0, tetto) +
    `\n\n[TAGLIATO: il risultato era di ${testo.length.toLocaleString("it-IT")} caratteri, qui ce ne sono ${tetto.toLocaleString("it-IT")}. Chiedi una cosa più precisa.]`
  );
}
