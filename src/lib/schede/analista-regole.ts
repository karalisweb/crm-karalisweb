/**
 * L'Analista della scheda azienda (Fase 2, v3.145) — le regole pure. L'AI legge il sito e, per ogni difetto che un
 * caso studio ha risolto, dice se questa azienda ha lo stesso problema, con la frase copiata dal sito. Qui si decide
 * cosa vale: la citazione deve ritrovarsi nella pagina indicata, il difetto risolto deve avere il risultato, e tra
 * più difetti presenti vince il caso studio dello stesso settore. L'abbinamento è una regola, non un parere dell'AI.
 */
import type { Voce } from "./stato";

export interface DifettoDaControllare {
  id: string;
  casoStudioId: string;
  voce: Voce;
  difetto: string;
  risultato: string;
  /** Cosa è stato cambiato (o deciso) nel caso studio: la base della soluzione per l'azienda. */
  soluzione: string | null;
  /** Settore e parole di ricerca del caso studio: servono a scegliere il caso più vicino. */
  settore: string | null;
  termini: string[];
  azienda: string | null;
}

export type Presenza = "sì" | "no" | "non si può dire";

export interface Controllo {
  difettoRisoltoId: string;
  presente: Presenza;
  /** Il difetto di QUESTA azienda, in una frase da dire al titolare. */
  frase: string;
  /** Cosa cambiare nel SUO sito, su misura (vuota se non c'è il difetto). */
  soluzione?: string;
  /** Frase copiata dal sito (vuota se il difetto è una mancanza). */
  citazione: string;
  /** L'indirizzo della pagina dove si legge la citazione (o dove manca la cosa). */
  pagina: string;
  /** Se il difetto è una mancanza: cosa si è cercato e non c'è. */
  mancanza: boolean;
}

export interface PaginaLetta {
  url: string;
  testo: string;
  /** Il testo è stato tagliato: su questa pagina non si può dire che una cosa manca. */
  troncata?: boolean;
  /** v3.170: nella pagina intera (anche nei link, che il testo non ha) c'è un telefono o una mail, o non si può escludere. */
  recapiti?: boolean;
}

function normalizza(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’'`"«»“”]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** La citazione si ritrova in quel testo (a meno di spazi, accenti e punteggiatura). Pezzi separati da "…" valgono. */
export function citazioneNelTesto(citazione: string, testo: string): boolean {
  const t = normalizza(testo);
  const pezzi = citazione
    .split(/\.\.\.|…|\s\/\s/)
    .map(normalizza)
    .filter((p) => p.length >= 3);
  return pezzi.join(" ").length >= 8 && pezzi.every((p) => t.includes(p));
}

/**
 * Verifica un controllo dell'AI sulle pagine lette davvero. Restituisce la pagina giusta (se la citazione sta in
 * un'altra pagina letta si corregge l'indirizzo) o il motivo per cui non vale.
 */
export function verificaControllo(c: Controllo, pagine: PaginaLetta[], chi: ChiCercare = {}): { ok: true; pagina: string } | { ok: false; motivo: string } {
  if (c.presente !== "sì") return { ok: false, motivo: `presenza: ${c.presente}` };
  if (!c.frase.trim()) return { ok: false, motivo: "manca la frase" };
  // v3.153: "nessun nome di persona" è falso se il nome del titolare si legge nel sito (Ceramiche Orbana: «Massimo e
  // gli altri», «I fratelli Orbana»). Il cognome nel nome dell'azienda non conta.
  if (PARLA_DI_NOMI.test(c.frase) && DICE_CHE_MANCA.test(c.frase)) {
    const nome = nomeDelTitolareNelSito(chi, pagine);
    if (nome) return { ok: false, motivo: `dice che mancano i nomi, ma nel sito c'è «${nome}»` };
  }
  // v3.170: «nella pagina contatti non c'è telefono né mail» era falso per SELAS e Wap Style, che ce li hanno. Se sul sito
  // c'è un recapito, da qualunque parte, questo difetto non vale.
  if (negaRecapiti(c.frase) && pagine.some((p) => p.recapiti || haRecapiti(p.testo))) return { ok: false, motivo: "dice che mancano i recapiti, ma nel sito ci sono" };
  // Un elenco «interrotto» su una pagina che ha tagliato il CRM: l'ha interrotto lui (Di.Co. Edilizia, «fino alla lettera C»).
  if (/interromp|interrott|incomplet|a metà|si ferma/i.test(c.frase) && pagine.some((p) => p.troncata)) return { ok: false, motivo: "dice che un testo si interrompe, ma la pagina l'ha letta solo in parte il CRM" };
  const letta = (u: string) => pagine.find((p) => p.url.replace(/\/+$/, "") === u.trim().replace(/\/+$/, ""));
  // Una frase che dice che qualcosa manca ("non compare", "nessun", "manca") è una mancanza anche se l'AI ha messo una
  // citazione: la citazione mostra cosa c'è, non che il resto manca. Si controlla come una mancanza.
  if (c.citazione.trim() && !c.mancanza && DICE_CHE_MANCA.test(c.frase)) return verificaControllo({ ...c, citazione: "", mancanza: true }, pagine, chi);
  if (c.citazione.trim()) {
    const indicata = letta(c.pagina);
    if (indicata && citazioneNelTesto(c.citazione, indicata.testo)) return { ok: true, pagina: indicata.url };
    const altra = pagine.find((p) => citazioneNelTesto(c.citazione, p.testo));
    if (altra) return { ok: true, pagina: altra.url };
    return { ok: false, motivo: "la citazione non si trova nel sito" };
  }
  // Senza citazione valgono le parole tra «» della frase (almeno 3 parole ciascuna), se sono davvero nel sito.
  const tra = [...c.frase.matchAll(/«([^»]+)»/g)].map((m) => m[1]).filter((q) => normalizza(q).split(" ").length >= 3);
  if (!c.mancanza) {
    if (!tra.length) return { ok: false, motivo: "manca la citazione" };
    const dove = [letta(c.pagina), ...pagine].find((p) => p && tra.every((q) => citazioneNelTesto(q, p.testo)));
    return dove ? { ok: true, pagina: dove.url } : { ok: false, motivo: "la frase tra «» non si trova nel sito" };
  }
  // Una mancanza non si cita, ma la frase deve riportare tra «» quello che c'è scritto al suo posto,
  // su una pagina letta per intero. E il Lettore vede solo testi: niente giudizi su foto e immagini.
  if (PAROLE_IMMAGINI.test(c.frase)) return { ok: false, motivo: "parla di foto o immagini, che dal testo non si vedono" };
  const indicata = letta(c.pagina);
  if (!indicata) return { ok: false, motivo: "la pagina indicata non è tra quelle lette" };
  if (indicata.troncata) return { ok: false, motivo: "la pagina è stata letta solo in parte: non si può dire che una cosa manca" };
  if (!tra.length) return { ok: false, motivo: "la mancanza non riporta tra «» cosa c'è scritto al suo posto" };
  if (!tra.every((q) => citazioneNelTesto(q, indicata.testo))) return { ok: false, motivo: "la frase tra «» non si trova nella pagina" };
  return { ok: true, pagina: indicata.url };
}

/** Chi è l'azienda: serve a capire se il sito nomina il titolare. */
export interface ChiCercare {
  titolare?: string | null;
  azienda?: string | null;
}

const PARLA_DI_NOMI = /\bnom[ei]\b|\bpersone?\b|\btitolare\b|\bsquadra\b|\bstaff\b|\bteam\b/i;
const FORMA_SOCIETA = /\b(s\.?r\.?l\.?s?|s\.?p\.?a\.?|s\.?a\.?s\.?|s\.?n\.?c\.?|srls?|spa|sas|snc)\b/gi;

/** Il nome o il cognome del titolare, se si legge nel sito fuori dal nome dell'azienda. */
export function nomeDelTitolareNelSito(chi: ChiCercare, pagine: PaginaLetta[]): string | null {
  const parti = normalizza(chi.titolare ?? "").split(" ").filter((w) => w.length >= 3);
  if (!parti.length) return null;
  const azienda = normalizza((chi.azienda ?? "").replace(FORMA_SOCIETA, " "));
  for (const p of pagine) {
    let t = ` ${normalizza(p.testo)} `;
    if (azienda.length >= 4) t = t.split(` ${azienda} `).join(" ");
    const trovato = parti.find((w) => t.includes(` ${w} `));
    if (trovato) return trovato.charAt(0).toUpperCase() + trovato.slice(1);
  }
  return null;
}

const DICE_CHE_MANCA = /\bnon (compare|c'è|ci sono|nomina|indica|mostra|dice|spiega|trova)|\bnessun[oa]?\b|\bmanca(no)?\b|\bsenza\b/i;
const PAROLE_IMMAGINI = /\bfoto|fotograf|immagin|\bvolt[io]\b|\bvideo\b/i;

const RECAPITO = /\brecapit|\bpec\b|posta elettronica|\btelefon(o|ic)|\be-?mail\b|\bnumer[oi] (di telefono|da chiamare|diretto)|\bcontatt[oi] dirett/i;
const NEGA_RECAPITO = /\b(non|nessun[oa]?|senza|manca(no)?|alcun[oa]?|solo|né)\b/i;
/** La frase dice che telefono, mail o recapiti mancano (o che c'è «solo» qualcosa). */
export const negaRecapiti = (frase: string) => {
  const f = frase.replace(/«[^»]*»/g, " ");
  return RECAPITO.test(f) && NEGA_RECAPITO.test(f) && !/si adatta al telefono|dal telefono/i.test(f);
};
/** Un telefono italiano o un indirizzo email, nel testo o nell'HTML di una pagina. */
export const haRecapiti = (t: string) => /\btel:\+?\d|mailto:[^"'\s]+@|[\w.+-]+@[\w-]+\.[a-z]{2,}|(?:\+39[ .]?)?\b(?:0[1-9](?:[ ./-]?\d){6,8}|3\d{2}[ ./-]?\d{3}[ ./-]?\d{3,4})\b/i.test(t);

/** Un sito bucato: pagine di casinò, scommesse o farmaci che con l'azienda non c'entrano. */
export function sitoCompromesso(pagine: PaginaLetta[]): string | null {
  const SPAM = /\b(casin[oò]|slot machine|scommesse|bonus di benvenuto|requisiti di puntata|viagra|cialis|crypto ?casino)\b/i;
  const p = pagine.find((x) => SPAM.test(x.testo) || /casino|slot|bet|viagra/i.test(new URL(x.url).pathname));
  return p ? p.url : null;
}

/** Radici delle parole lunghe (6 lettere): "piscine" e "piscina", "ristrutturazione" e "ristrutturazioni". */
function radici(s: string): Set<string> {
  return new Set(
    normalizza(s)
      .split(" ")
      .filter((w) => w.length >= 5 && !PAROLE_VUOTE.has(w))
      .map((w) => w.slice(0, 6)),
  );
}
const PAROLE_VUOTE = new Set(["ditta", "impresa", "servizi", "servizio", "negozio", "specializzata", "locale", "azienda", "fornitore", "installazione", "costruzione"]);

/** Quanto il caso studio è dello stesso settore dell'azienda: parole in comune tra settore/ricerche e categoria/nome. */
export function vicinanzaSettore(azienda: { categoria: string | null; nome: string }, d: Pick<DifettoDaControllare, "settore" | "termini">): number {
  const a = radici(`${azienda.categoria ?? ""} ${azienda.nome}`);
  const c = radici([d.settore ?? "", ...d.termini].join(" "));
  let n = 0;
  for (const r of c) if (a.has(r)) n++;
  return n;
}

export interface Abbinamento {
  difetto: DifettoDaControllare;
  controllo: Controllo;
  pagina: string;
  vicinanza: number;
}

/** La soluzione da proporre: quella su misura dell'AI, o se manca quella del caso studio. */
export function soluzioneDi(a: Pick<Abbinamento, "difetto" | "controllo">): string | null {
  const t = a.controllo.soluzione?.trim() || a.difetto.soluzione?.trim();
  return t || null;
}

/**
 * La regola dell'abbinamento: un difetto vale solo se (1) l'AI l'ha visto con una prova che si ritrova nel sito e
 * (2) il caso studio che l'ha risolto ha il risultato scritto. Tra più difetti validi vince il caso studio più vicino
 * di settore; a parità, l'ordine dei difetti risolti (il primo è il più recente confermato da Alessio).
 */
export function scegliAbbinamento(
  controlli: Controllo[],
  difetti: DifettoDaControllare[],
  pagine: PaginaLetta[],
  azienda: { categoria: string | null; nome: string; titolare?: string | null },
): Abbinamento | null {
  const validi: Abbinamento[] = [];
  difetti.forEach((d) => {
    if (!d.risultato.trim()) return;
    const c = controlli.find((x) => x.difettoRisoltoId === d.id);
    if (!c) return;
    const v = verificaControllo(c, pagine, { titolare: azienda.titolare, azienda: azienda.nome });
    if (!v.ok) return;
    validi.push({ difetto: d, controllo: c, pagina: v.pagina, vicinanza: vicinanzaSettore(azienda, d) });
  });
  if (!validi.length) return null;
  return validi.reduce((meglio, x) => (x.vicinanza > meglio.vicinanza ? x : meglio));
}

export interface OsservazioneAnalista {
  voce: Voce;
  esito: "ok" | "difetto";
  dettaglio: string;
  fonteUrl: string;
}

/**
 * Le osservazioni da scrivere sulla scheda, una per controllo che si regge su una prova: "difetto" se è presente e
 * verificato, "ok" se l'AI dice che il sito fa bene quella cosa e lo cita. I "non si può dire" non si scrivono.
 */
export function osservazioniDaControlli(controlli: Controllo[], difetti: DifettoDaControllare[], pagine: PaginaLetta[], chi: ChiCercare = {}): OsservazioneAnalista[] {
  const out: OsservazioneAnalista[] = [];
  for (const c of controlli) {
    const d = difetti.find((x) => x.id === c.difettoRisoltoId);
    if (!d) continue;
    const caso = d.azienda ? ` (come ${d.azienda})` : "";
    if (c.presente === "sì") {
      const v = verificaControllo(c, pagine, chi);
      if (!v.ok) continue;
      const prova = c.citazione.trim() ? ` Sul sito: «${c.citazione.trim()}».` : " Cercato nelle pagine lette: non c'è.";
      out.push({ voce: d.voce, esito: "difetto", dettaglio: `${c.frase.trim()}${caso}.${prova}`.replace(/\.\./g, "."), fonteUrl: v.pagina });
    } else if (c.presente === "no" && c.citazione.trim()) {
      const p = pagine.find((x) => citazioneNelTesto(c.citazione, x.testo));
      if (p) out.push({ voce: d.voce, esito: "ok", dettaglio: `Non ha il problema${caso}: «${c.citazione.trim()}».`, fonteUrl: p.url });
    }
  }
  return out;
}

/** Le pagine interne che dicono chi sono, cosa fanno e cosa hanno fatto: quelle che servono per questi difetti. */
export const PAGINE_DA_LEGGERE =
  /chi-?siamo|about|azienda|storia|team|staff|persone|servizi|cosa-?facciamo|prodott|realizzazion|lavori|portfolio|progett|galler|cantier|opere|referenz|clienti|testimonian|recension|certific|garanzi|faq|metodo|come-?lavoriamo/i;
