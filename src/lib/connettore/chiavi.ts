
/**
 * v3.141 — Il connettore: i permessi e le chiavi (copiato da Orchestra, DEC-383).
 *
 *   il codice     nasce quando Alessio preme «Consenti», vale cinque minuti e un passaggio solo.
 *   la chiave     breve, un'ora: accompagna ogni richiesta. È un biglietto firmato con il segreto delle sessioni
 *                 (con un sale diverso, così non vale come sessione) e non sta nel database.
 *   il rinnovo    lungo: con lui Claude chiede una chiave nuova senza rifare l'accesso. Cambia a ogni uso;
 *                 nel database c'è solo la sua impronta.
 *
 * A ogni richiesta si ricontrolla il permesso: ritirato o utente sparito = non apre più, da subito.
 */
import { decode, encode } from "next-auth/jwt";
import { db } from "@/lib/db";
import { GIORNI_DI_PERMESSO_FERMO, MINUTI_DEL_CODICE, SECONDI_DELLA_CHIAVE, aCaso, impronta, pkceGiusto } from "./regole";

const SALE = "crm-connettore";

function segreto(): string {
  const s = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET/NEXTAUTH_SECRET non impostata: senza, il connettore non firma niente.");
  return s;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function applicazione(id: string) {
  if (!UUID.test(id)) return null;
  return db.connettoreApp.findUnique({ where: { id } });
}

export async function registraApplicazione(nome: string, ritorni: string[]) {
  return db.connettoreApp.create({ data: { nome: nome.slice(0, 120), ritorni } });
}

/** Alessio ha premuto «Consenti»: nasce il permesso, con il suo codice. */
export async function creaCodice(d: { appId: string; userId: string; ritorno: string; sfida: string }): Promise<string> {
  // I codici mai scambiati e scaduti da più di un giorno si tolgono.
  await db.connettorePermesso.deleteMany({ where: { rinnovoHash: null, codiceScade: { lt: new Date(Date.now() - 86_400_000) } } });
  const codice = aCaso("crm_codice");
  await db.connettorePermesso.create({
    data: {
      appId: d.appId,
      userId: d.userId,
      ritorno: d.ritorno,
      codiceHash: impronta(codice),
      sfida: d.sfida,
      codiceScade: new Date(Date.now() + MINUTI_DEL_CODICE * 60_000),
    },
  });
  return codice;
}

export interface Chiavi {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
}

/** Perché non si dà una chiave. Le parole sono quelle di OAuth, perché le legge Claude. */
export class NoChiave extends Error {
  constructor(
    public codice: "invalid_grant" | "invalid_client" | "invalid_request",
    messaggio: string,
  ) {
    super(messaggio);
  }
}

async function chiaveBreve(g: { id: string; userId: string }) {
  return encode({ token: { sub: g.userId, g: g.id }, secret: segreto(), salt: SALE, maxAge: SECONDI_DELLA_CHIAVE });
}

async function utenteValido(userId: string): Promise<boolean> {
  return !!(await db.user.findUnique({ where: { id: userId }, select: { id: true } }));
}

/** Il codice diventa la coppia di chiavi. Una volta sola. */
export async function scambiaCodice(d: { codice: string; clientId: string; redirectUri: string; verificatore: string }): Promise<Chiavi> {
  const h = impronta(d.codice);
  const g = await db.connettorePermesso.findUnique({ where: { codiceHash: h } });
  if (!g || g.ritiratoAt) throw new NoChiave("invalid_grant", "Il codice non vale.");
  if (g.appId !== d.clientId) throw new NoChiave("invalid_grant", "Il codice è di un'altra applicazione.");
  if (g.ritorno !== d.redirectUri) throw new NoChiave("invalid_grant", "L'indirizzo di ritorno non è quello di prima.");
  if (!g.codiceScade || g.codiceScade.getTime() < Date.now()) throw new NoChiave("invalid_grant", "Il codice è scaduto.");
  if (!pkceGiusto(d.verificatore, g.sfida)) throw new NoChiave("invalid_grant", "Il controllo PKCE non torna.");
  if (!(await utenteValido(g.userId))) throw new NoChiave("invalid_grant", "L'utenza non c'è più.");

  const rinnovo = aCaso("crm_rinnovo");
  // Il codice si consuma nello stesso momento in cui nasce il rinnovo: due scambi in parallelo, il secondo non trova niente.
  const fatto = await db.connettorePermesso.updateMany({
    where: { id: g.id, codiceHash: h },
    data: { codiceHash: null, sfida: null, codiceScade: null, rinnovoHash: impronta(rinnovo), ultimoUso: new Date() },
  });
  if (fatto.count !== 1) throw new NoChiave("invalid_grant", "Il codice è già stato usato.");
  return { access_token: await chiaveBreve(g), token_type: "Bearer", expires_in: SECONDI_DELLA_CHIAVE, refresh_token: rinnovo, scope: "crm" };
}

/** Una chiave breve nuova, e un rinnovo nuovo al posto del vecchio. */
export async function rinnova(d: { rinnovo: string; clientId: string }): Promise<Chiavi> {
  const h = impronta(d.rinnovo);
  const g = await db.connettorePermesso.findUnique({ where: { rinnovoHash: h } });
  if (!g || g.ritiratoAt) throw new NoChiave("invalid_grant", "Il permesso non c'è più.");
  if (g.appId !== d.clientId) throw new NoChiave("invalid_grant", "Il permesso è di un'altra applicazione.");
  if (!(await utenteValido(g.userId))) throw new NoChiave("invalid_grant", "L'utenza non c'è più.");
  const ultimo = (g.ultimoUso ?? g.createdAt).getTime();
  if (Date.now() - ultimo > GIORNI_DI_PERMESSO_FERMO * 86_400_000) throw new NoChiave("invalid_grant", "Il permesso è fermo da troppo: si rifà l'accesso.");

  const nuovo = aCaso("crm_rinnovo");
  const fatto = await db.connettorePermesso.updateMany({
    where: { id: g.id, rinnovoHash: h, ritiratoAt: null },
    data: { rinnovoHash: impronta(nuovo), ultimoUso: new Date() },
  });
  if (fatto.count !== 1) throw new NoChiave("invalid_grant", "Il rinnovo è già stato usato.");
  return { access_token: await chiaveBreve(g), token_type: "Bearer", expires_in: SECONDI_DELLA_CHIAVE, refresh_token: nuovo, scope: "crm" };
}

const OGNI_QUANTO_SI_SEGNA = 5 * 60_000;

/** Chi sta usando il connettore, dalla chiave. Nullo se la chiave non c'è, è scaduta o il permesso non vale più. */
export async function chiEntra(intestazione: string | null): Promise<{ userId: string; permessoId: string } | null> {
  const m = /^Bearer\s+(\S+)$/i.exec(intestazione ?? "");
  if (!m) return null;
  let gettone: Record<string, unknown> | null = null;
  try {
    gettone = (await decode({ token: m[1]!, secret: segreto(), salt: SALE })) as Record<string, unknown> | null;
  } catch {
    return null;
  }
  const permessoId = typeof gettone?.g === "string" ? gettone.g : null;
  const userId = typeof gettone?.sub === "string" ? gettone.sub : null;
  if (!permessoId || !userId || !UUID.test(permessoId)) return null;

  const g = await db.connettorePermesso.findUnique({ where: { id: permessoId }, select: { userId: true, ritiratoAt: true, rinnovoHash: true, ultimoUso: true } });
  if (!g || g.ritiratoAt || !g.rinnovoHash || g.userId !== userId) return null;
  if (!(await utenteValido(userId))) return null;
  if (!g.ultimoUso || Date.now() - g.ultimoUso.getTime() > OGNI_QUANTO_SI_SEGNA) {
    await db.connettorePermesso.update({ where: { id: permessoId }, data: { ultimoUso: new Date() } });
  }
  return { userId, permessoId };
}

/** I collegamenti attivi (per Impostazioni). */
export async function collegamenti() {
  return db.connettorePermesso.findMany({
    where: { ritiratoAt: null, rinnovoHash: { not: null } },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, ultimoUso: true, app: { select: { nome: true } } },
  });
}

/** Scollega: il permesso non apre più, da subito. */
export async function scollega(permessoId: string): Promise<boolean> {
  if (!UUID.test(permessoId)) return false;
  const fatto = await db.connettorePermesso.updateMany({ where: { id: permessoId, ritiratoAt: null }, data: { ritiratoAt: new Date(), rinnovoHash: null } });
  return fatto.count === 1;
}
