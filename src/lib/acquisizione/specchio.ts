/**
 * v3.142 — La copia della sera dall'artifact «Commenti LinkedIn» (claude.ai) al CRM. Decisione di Alessio del 3/12:
 * l'artifact resta il posto dove si lavora (commenti, collegamenti, inviti, call chieste); il CRM ne riceve una COPIA,
 * in una sola direzione, per vedere a che punto è ogni persona e i numeri della settimana.
 *
 * Cosa copia, per ogni persona della raccolta "persone" dell'artifact:
 *   la persona (nome, ruolo, azienda, profilo) · i commenti pubblicati e le risposte (raccolta "post") ·
 *   i passi con la data: collegamento chiesto/accettato, invito alla newsletter, iscrizione, richiesta di call, call prenotata.
 * Cosa NON fa: non scrive nell'artifact, non crea bozze, non tocca istruzioni e testi, non fa uscire nessuno,
 * non cancella niente. Si può rilanciare quante volte si vuole: ogni fatto ha una chiave unica (persona+tipo+post/giorno).
 * Con `fai: false` dice soltanto cosa entrerebbe.
 *
 * La logica dei fatti è la stessa dell'import una tantum del 2/12 (scripts/import-prototipo.ts).
 */

import { db } from "@/lib/db";
import { aggiungiPersona, registraInterazione, type NuovaInterazione } from "./server";
import { chiaveInterazione, giornoDaRisentire, type Tipo } from "./stato";

type Doc = Record<string, unknown>;

export interface DatiArtifact {
  /** Raccolta "persone" dell'artifact (una per persona nel percorso). */
  persone: Doc[];
  /** Raccolta "post" dell'artifact (bastano le ultime settimane: il resto è già nel CRM). */
  post: Doc[];
  /** config/linkedin: conns (slug=MM-GG) e subs (slug=grado). */
  linkedin?: { conns?: string; subs?: string } | null;
}

export interface EsitoSpecchio {
  fai: boolean;
  persone: number;
  personeNuove: string[];
  /** Fatti nuovi per tipo (quelli già presenti non contano). */
  nuovi: Record<string, number>;
  /** I nomi di chi riceve fatti nuovi, con cosa. */
  dettaglio: { nome: string; fatti: string[] }[];
  giaPresenti: number;
  problemi: string[];
}

const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function slugDi(url: unknown): string | null {
  const m = /\/in\/([^/?#]+)/i.exec(typeof url === "string" ? url : "");
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return m[1].toLowerCase();
  }
}

/** "2026-11-15" → le 10 del mattino (ora italiana); un ISO completo resta com'è. Mai nel futuro. */
function data(v: unknown, oggi: Date, ore = 10): Date | null {
  const t = s(v);
  if (!t) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(t) ? new Date(`${t}T${String(ore).padStart(2, "0")}:00:00+01:00`) : new Date(t);
  if (Number.isNaN(d.getTime())) return null;
  return d > oggi ? oggi : d;
}

function coppie(testo: unknown): Map<string, string> {
  const m = new Map<string, string>();
  for (const pezzo of (typeof testo === "string" ? testo : "").split(/\s+/)) {
    const i = pezzo.lastIndexOf("=");
    if (i > 0) m.set(pezzo.slice(0, i).toLowerCase(), pezzo.slice(i + 1));
  }
  return m;
}

const aziendaDalRuolo = (ruolo: string | null) => (ruolo?.includes("·") ? ruolo.split("·").slice(1).join("·").trim() || null : null);

/** I fatti di una persona dell'artifact, come li scriverebbe l'import. */
export function fattiDellaPersona(p: Doc, post: Doc[], conns: Map<string, string>, subs: Map<string, string>, slug: string, oggi: Date): Omit<NuovaInterazione, "personaId">[] {
  const passi = (p.passi ?? {}) as Record<string, string>;
  const fatti: Omit<NuovaInterazione, "personaId">[] = [];
  for (const t of post) {
    if (t.stato !== "commentato") continue;
    const quando = data(t.quando, oggi) ?? data(t.data, oggi);
    const link = s(t.link);
    if (!quando || !link) continue;
    fatti.push({ tipo: "COMMENTO", postUrl: link, testo: s(t.testoFinale) ?? s(t.bozza), quando });
    if (t.risposta === true) {
      const dopo = new Date(Math.min(quando.getTime() + 3_600_000, oggi.getTime()));
      fatti.push({ tipo: "RISPOSTA_A_COMMENTO", postUrl: link, testo: s(t.rispostaTesto), quando: dopo });
    }
  }
  // I passi commento1/commento2 NON diventano commenti: quelli vecchi sono già nel CRM (import del 2/12, con il post),
  // e la copia manda solo le ultime settimane di post: ricrearli dai passi li duplicherebbe (prova del 3/12: 348 doppioni).
  const chiesto = data(passi.collegamento, oggi);
  if (chiesto) fatti.push({ tipo: "COLLEGAMENTO_CHIESTO", quando: chiesto });
  const accettato = data(passi.accettato, oggi) ?? (chiesto && conns.has(slug) ? data(`2026-${conns.get(slug)}`, oggi) : null);
  if (accettato) fatti.push({ tipo: "COLLEGAMENTO_ACCETTATO", quando: chiesto && accettato < chiesto ? chiesto : accettato });
  const invito = data(passi.newsletter, oggi);
  if (invito) fatti.push({ tipo: "INVITO_MANDATO", quando: invito, testo: "Invito alla newsletter" });
  const iscritto = data(passi.iscritto, oggi) ?? (invito && subs.has(slug) ? invito : null);
  if (iscritto) fatti.push({ tipo: "ISCRIZIONE", quando: iscritto });
  // v3.164: le risposte in chat, che il giro del mattino legge (v3.165) (passi.rispostaInvito, passi.rispostaCall, passi.rifiuto). `risentire` = AAAA-MM-GG.
  const rispostaInvito = data(passi.rispostaInvito, oggi);
  if (rispostaInvito) fatti.push({ tipo: "RISPOSTA_INVITO", quando: rispostaInvito });
  const proposta = data(passi.proposta, oggi);
  if (proposta) fatti.push({ tipo: "RICHIESTA_CALL", quando: proposta });
  const rispostaCall = data(passi.rispostaCall, oggi, 23); // a fine giornata: viene dopo la proposta dello stesso giorno
  if (rispostaCall) fatti.push({ tipo: "RISPOSTA_CALL", quando: rispostaCall, testo: s(p.rispostaCallTesto), esito: giornoDaRisentire(s(p.risentire)) ? s(p.risentire) : null });
  const rifiuto = data(passi.rifiuto, oggi);
  if (rifiuto) fatti.push({ tipo: "RIFIUTO", quando: rifiuto, testo: s(p.rispostaCallTesto) });
  const prenotata = (p.prenotata ?? {}) as Record<string, string>;
  for (const [quale, giorno] of Object.entries(prenotata)) {
    fatti.push({ tipo: "CALL_PRENOTATA", postUrl: `prototipo:${quale}`, quando: proposta ?? data(p.aggiornato, oggi) ?? oggi, testo: `Call (${quale}) il ${giorno}` });
  }
  return fatti;
}

const NOMI: Record<string, string> = {
  COMMENTO: "commento",
  RISPOSTA_A_COMMENTO: "risposta",
  COLLEGAMENTO_CHIESTO: "collegamento chiesto",
  COLLEGAMENTO_ACCETTATO: "collegato",
  INVITO_MANDATO: "invito newsletter",
  ISCRIZIONE: "iscritto",
  RISPOSTA_INVITO: "risposta all'invito",
  RICHIESTA_CALL: "call chiesta",
  RISPOSTA_CALL: "risposta alla call",
  RIFIUTO: "rifiuto",
  CALL_PRENOTATA: "call prenotata",
};

export async function specchioDaArtifact(dati: DatiArtifact, fai: boolean, oggi = new Date()): Promise<EsitoSpecchio> {
  const conns = coppie(dati.linkedin?.conns);
  const subs = coppie(dati.linkedin?.subs);
  const postPer = new Map<string, Doc[]>();
  for (const t of dati.post ?? []) {
    const slug = slugDi(t.profilo);
    if (slug) postPer.set(slug, [...(postPer.get(slug) ?? []), t]);
  }

  const esito: EsitoSpecchio = { fai, persone: 0, personeNuove: [], nuovi: {}, dettaglio: [], giaPresenti: 0, problemi: [] };
  for (const p of dati.persone ?? []) {
    const slug = slugDi(p.profilo);
    const nome = s(p.nome);
    if (!slug || !nome) {
      esito.problemi.push(`Persona senza nome o profilo LinkedIn: ${String(p.id ?? "?")}`);
      continue;
    }
    esito.persone++;
    const fatti = fattiDellaPersona(p, postPer.get(slug) ?? [], conns, subs, slug, oggi);

    // Chi c'è già nel CRM (l'URL può essere scritto in modi diversi: con / finale, con le lettere accentate codificate).
    const forme = [...new Set([slug, encodeURIComponent(slug)])].flatMap((x) => [`/in/${x}`, `/in/${x}/`]);
    const collegatoOra = p.collegato === true || conns.has(slug);
    const gia = await db.persona.findFirst({
      where: { OR: forme.map((fine) => ({ linkedinUrl: { endsWith: fine, mode: "insensitive" as const } })) },
      select: { id: true, linkedinUrl: true, bniMembroId: true, fonte: true, gradoLinkedin: true },
    });
    if (gia && (gia.bniMembroId || gia.fonte === "bni")) continue; // i membri BNI si seguono dalle pagine BNI
    // v3.164: chi nel frattempo risulta collegato lo diventa anche qui (prima valeva solo per le persone nuove).
    if (fai && gia && collegatoOra && gia.gradoLinkedin !== 1) await db.persona.update({ where: { id: gia.id }, data: { gradoLinkedin: 1 } });

    let personaId = gia?.id ?? null;
    if (!personaId) {
      esito.personeNuove.push(nome);
      if (fai) {
        try {
          const ruolo = s(p.ruolo);
          const r = await aggiungiPersona({
            nome,
            ruolo,
            aziendaNome: s(p.azienda) ?? aziendaDalRuolo(ruolo),
            linkedinUrl: `https://www.linkedin.com/in/${slug}`,
            socialPrincipale: "linkedin",
            gradoLinkedin: collegatoOra ? 1 : null,
            fonte: "prototipo",
            note: ["Dall'artifact «Commenti LinkedIn».", s(p.settore) ? `Settore: ${s(p.settore)}.` : null].filter(Boolean).join(" "),
          });
          personaId = r.id;
        } catch (e) {
          esito.problemi.push(`${nome}: ${(e as Error).message}`);
          continue;
        }
      }
    }

    // Solo i fatti che il CRM non ha ancora (stessa chiave dell'interazione).
    const chiavi = personaId ? fatti.map((f) => chiaveInterazione(personaId!, f.tipo as Tipo, f.postUrl ?? null, f.quando ?? oggi)) : [];
    const esistenti = personaId
      ? new Set((await db.interazione.findMany({ where: { chiave: { in: chiavi } }, select: { chiave: true } })).map((r) => r.chiave))
      : new Set<string>();
    const daScrivere = fatti.filter((_, i) => !personaId || !esistenti.has(chiavi[i]));
    esito.giaPresenti += fatti.length - daScrivere.length;
    if (!daScrivere.length) continue;

    for (const f of daScrivere) esito.nuovi[f.tipo] = (esito.nuovi[f.tipo] ?? 0) + 1;
    esito.dettaglio.push({ nome, fatti: daScrivere.map((f) => `${NOMI[f.tipo] ?? f.tipo} ${(f.quando ?? oggi).toISOString().slice(0, 10)}`) });

    if (fai && personaId) {
      for (const f of daScrivere) {
        try {
          await registraInterazione({ ...f, personaId, piattaforma: f.tipo === "CALL_PRENOTATA" ? "calendario" : "linkedin", registrataDa: "artifact" });
        } catch (e) {
          esito.problemi.push(`${nome}: ${f.tipo}: ${(e as Error).message}`);
        }
      }
    }
  }
  return esito;
}
