/**
 * L'Analista della scheda azienda (Fase 2, v3.145). Legge il sito dell'azienda (home + le pagine che dicono chi sono,
 * cosa fanno e cosa hanno fatto) e, per ogni difetto che un caso studio attivo ha risolto, chiede all'AI se questa
 * azienda ha lo stesso problema, con la frase copiata dal sito. Le regole (analista-regole.ts) tengono solo quello
 * che si ritrova nel sito e scelgono il caso studio: poi la scheda passa ad "Analizzata" o viene scartata con
 * "nessun difetto risolvibile".
 */
import * as cheerio from "cheerio";
import { db } from "@/lib/db";
import { chiediJSON, REGOLE_COMUNI, type Schema } from "@/lib/agents/ai";
import { scaricaPagina, scaricaTesto } from "@/lib/agents/pagina";
import { schedaAzienda } from "@/lib/agents/materiali";
import {
  osservazioniDaControlli,
  PAGINE_DA_LEGGERE,
  scegliAbbinamento,
  sitoCompromesso,
  soluzioneDi,
  verificaControllo,
  type ChiCercare,
  type Controllo,
  type DifettoDaControllare,
  type PaginaLetta,
  haRecapiti,
  type Presenza,
} from "./analista-regole";
import { NOMI_VOCE, VOCI, type Voce } from "./stato";
import { difettiMisurati, difettoDaiTestiNo, nega, type DifettoMail } from "./mail-regole";
import { aggiornaScheda, aggiungiPasso, ErroreSchede, leggiScheda } from "./server";

const MAX_PAGINE = 6;
const MAX_TESTO_PAGINA = 6000;

function testoDi(html: string): string {
  const $ = cheerio.load(html);
  $("script, style, noscript, iframe, svg, form").remove();
  return $("body").text().replace(/\s+/g, " ").trim();
}

/** Le pagine del sito che servono: la home e fino a 6 pagine interne su chi sono, cosa fanno, cosa hanno fatto. */
export async function leggiSito(website: string): Promise<PaginaLetta[]> {
  const home = await scaricaPagina(website);
  // v3.170: una pagina di sole foto (i lavori di Wap Style: 50 immagini e due righe) non si può dire vuota leggendo i testi.
  const soloFoto = (t: string, html: string) => t.length < 1000 && (html.match(/<img\b/gi)?.length ?? 0) >= 10;
  const taglia = (url: string, t: string, html: string): PaginaLetta => ({ url, testo: t.slice(0, MAX_TESTO_PAGINA), troncata: t.length > MAX_TESTO_PAGINA || soloFoto(t, html), recapiti: haRecapiti(t) || /href=["'](?:tel|mailto):/i.test(html) });
  let htmlHome = home.html;
  let testoHome = testoDi(htmlHome);
  // v3.146: un sito fatto col JavaScript (Wix, React…) dà quasi niente all'HTML: si apre col browser del server.
  const conBrowser = testoHome.length < 300;
  if (conBrowser) {
    const { leggiPaginaPubblica } = await import("@/lib/agents/fotografo");
    const r = await leggiPaginaPubblica(home.url, 3000).catch(() => null);
    if (r && r.testo.length > testoHome.length) {
      htmlHome = r.html;
      testoHome = r.testo.replace(/\s+/g, " ").trim();
    }
  }
  const pagine: PaginaLetta[] = [taglia(home.url, testoHome, htmlHome)];
  const $ = cheerio.load(htmlHome);
  const link = new Map<string, string>();
  let contatti: string | null = null;
  $("a[href]").each((_, a) => {
    const h = $(a).attr("href") ?? "";
    if (!contatti && /contatt|contact/i.test(`${h} ${$(a).text()}`)) {
      try {
        const u = new URL(h, home.origin);
        if (u.origin === home.origin && u.pathname.length > 1) contatti = u.origin + u.pathname;
      } catch {
        /* link non valido */
      }
    }
    if (!PAGINE_DA_LEGGERE.test(`${h} ${$(a).text()}`)) return;
    try {
      const u = new URL(h, home.origin);
      const chiave = u.origin + u.pathname.replace(/\/+$/, "");
      if (u.origin === home.origin && u.pathname.length > 1 && !/\.(pdf|jpe?g|png|webp|zip)$/i.test(u.pathname) && !link.has(chiave)) link.set(chiave, u.origin + u.pathname);
    } catch {
      /* link non valido */
    }
  });
  let aperteColBrowser = 0;
  for (const url of [...link.values()].slice(0, MAX_PAGINE)) {
    const h = await scaricaTesto(url);
    let testo = h ? testoDi(h) : "";
    if (testo.length <= 150 && conBrowser && aperteColBrowser < 3) {
      aperteColBrowser++;
      const { leggiPaginaPubblica } = await import("@/lib/agents/fotografo");
      const r = await leggiPaginaPubblica(url, 2500).catch(() => null);
      if (r) testo = r.testo.replace(/\s+/g, " ").trim();
    }
    if (testo.length > 150) pagine.push(taglia(url, testo, h ?? ""));
  }
  // v3.170: la pagina contatti si legge sempre. Senza, il CRM diceva che mancavano telefono e mail di una pagina mai
  // aperta (SELAS, Wap Style). Se c'è ma non si legge, non si può dire che i recapiti mancano.
  if (contatti && !pagine.some((p) => p.url === contatti)) {
    const h = await scaricaTesto(contatti);
    const testo = h ? testoDi(h) : "";
    if (testo.length > 50) pagine.push(taglia(contatti, testo, h ?? ""));
    else pagine[0].recapiti = true;
  }
  return pagine;
}

/** Il sito non c'è più o non risponde: l'azienda per questa tattica non serve. */
export const SITO_MORTO = /non risolvibile|ENOTFOUND|ECONNREFUSED|risponde (4|5)\d\d|fetch failed|certificate|timeout|aborted/i;
/** Il sito non ha testo leggibile neanche col browser. */
export const SITO_ILLEGGIBILE = /troppo poco testo leggibile/i;

/** I difetti risolti dei casi studio attivi, il più recente prima. */
export async function difettiDaControllare(): Promise<DifettoDaControllare[]> {
  const righe = await db.difettoRisolto.findMany({
    where: { attivo: true, casoStudio: { stato: "ATTIVO" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, casoStudioId: true, voce: true, difetto: true, risultato: true, soluzione: true, casoStudio: { select: { settore: true, termini: true, aziendaNome: true, titolo: true } } },
  });
  return righe
    .filter((r) => (VOCI as readonly string[]).includes(r.voce))
    .map((r) => ({
      id: r.id,
      casoStudioId: r.casoStudioId,
      voce: r.voce as Voce,
      difetto: r.difetto,
      risultato: r.risultato,
      soluzione: r.soluzione,
      settore: r.casoStudio.settore,
      termini: Array.isArray(r.casoStudio.termini) ? r.casoStudio.termini.map(String) : [],
      azienda: r.casoStudio.aziendaNome ?? r.casoStudio.titolo,
    }));
}

interface RispostaAnalista {
  controlli: { difetto_id: string; presente: Presenza; frase: string; soluzione: string; citazione: string; pagina: string; mancanza: boolean }[];
  /** v3.150: il problema più concreto del sito, anche se nessun caso studio l'ha risolto (il problema non scarta più). */
  problema_principale: { voce: string; frase: string; soluzione: string; citazione: string; pagina: string; mancanza: boolean };
}

const SCHEMA: Schema = {
  type: "object",
  properties: {
    controlli: {
      type: "array",
      description: "Un controllo per ogni difetto dell'elenco, nello stesso ordine",
      items: {
        type: "object",
        properties: {
          difetto_id: { type: "string", description: "L'id del difetto dell'elenco (copiato)" },
          presente: { type: "string", enum: ["sì", "no", "non si può dire"], description: "Questa azienda ha lo stesso problema?" },
          frase: {
            type: "string",
            description: "Se 'sì': il problema di QUESTA azienda in una frase, detta al titolare, con un fatto preciso del suo sito (cosa c'è scritto o cosa manca). Altrimenti stringa vuota.",
          },
          soluzione: {
            type: "string",
            description:
              "Se 'sì': cosa cambiare nel SUO sito, in una o due frasi concrete, partendo dalla soluzione del caso studio e adattata a questa azienda (quale pagina, cosa scrivere). Niente promesse di risultati. Altrimenti stringa vuota.",
          },
          citazione: { type: "string", description: "Frase COPIATA ALLA LETTERA dal sito che lo dimostra (anche per 'no'). Vuota solo se il problema è una mancanza." },
          pagina: { type: "string", description: "L'indirizzo (copiato dall'elenco PAGINE) della pagina dove sta la citazione, o dove manca la cosa" },
          mancanza: {
            type: "boolean",
            description: "true se il problema è che una cosa NON c'è: allora la frase deve riportare tra «» le parole (almeno 3) che il sito usa al suo posto",
          },
        },
        required: ["difetto_id", "presente", "frase", "soluzione", "citazione", "pagina", "mancanza"],
      },
    },
    problema_principale: {
      type: "object",
      description:
        "Il problema più concreto e importante di questo sito per un cliente che sta scegliendo a chi chiedere un preventivo, anche se non è nell'elenco. Con la stessa prova dei controlli (frase copiata, pagina). Se non ne trovi uno vero: frase vuota.",
      properties: {
        voce: { type: "string", enum: [...VOCI], description: "La voce della lista di controllo a cui appartiene" },
        frase: { type: "string", description: "Il problema in una frase, detta al titolare, con il fatto preciso del sito. Vuota se non c'è un problema vero." },
        soluzione: { type: "string", description: "Cosa cambiare nel suo sito, in una o due frasi concrete" },
        citazione: { type: "string", description: "Frase COPIATA ALLA LETTERA dal sito che lo dimostra; vuota solo per una mancanza" },
        pagina: { type: "string", description: "L'indirizzo (dall'elenco PAGINE) della pagina" },
        mancanza: { type: "boolean", description: "true se il problema è che una cosa non c'è (allora la frase riporta tra «» almeno 3 parole che il sito usa al suo posto)" },
      },
      required: ["voce", "frase", "soluzione", "citazione", "pagina", "mancanza"],
    },
  },
  required: ["controlli", "problema_principale"],
};

const SISTEMA = `${REGOLE_COMUNI}

Sei l'Analista. Ricevi i testi del sito di un'azienda e un elenco di difetti che Karalisweb ha già risolto per altri clienti (i casi studio). Per ogni difetto dell'elenco dici se QUESTA azienda ha lo stesso problema. Poi indichi il problema principale del sito (anche fuori dall'elenco), con le stesse regole di prova.
- "sì" solo se lo vedi nei testi, con una frase copiata alla lettera dal sito, o, se il problema è una mancanza, indicando la pagina letta dove la cosa dovrebbe esserci e non c'è.
- "no" se il sito fa bene proprio quella cosa: copia la frase che lo dimostra.
- "non si può dire" se i testi non bastano. Vedi solo i testi: non parlare mai di foto, volti, immagini o video, che non vedi.
- Se il problema è una mancanza (es. nessun nome delle persone), la frase riporta tra «» le parole che il sito usa al posto della cosa che manca (es. «il nostro staff qualificato»), copiate alla lettera, almeno 3 parole. Una persona nominata anche una sola volta (es. il fondatore) vuol dire che le persone non mancano.
- Le parole del sito che usi nella frase mettile sempre tra «», copiate alla lettera; e copia la frase intera da cui vengono nel campo citazione (vuoto solo per una mancanza).
- Una pagina marcata [TAGLIATA] l'hai letta solo in parte: lì non puoi dire che una cosa manca.
La frase va detta al titolare, concreta e verificabile ("Nella pagina Chi siamo c'è scritto solo «il nostro staff», senza un nome"), mai un giudizio generico ("comunicazione poco efficace", "linguaggio poco chiaro"). Non promettere niente e non citare il caso studio nella frase.
- Deve essere LO STESSO problema, non uno che gli assomiglia. Esempi di "no": un elenco di servizi non è "più definizioni di sé" (servono due categorie diverse con cui l'azienda si definisce, es. «software house» e «web agency»); la ragione sociale accanto al marchio o una categoria merceologica non sono "nomi diversi" (servono due nomi diversi dell'azienda, es. «Tecno Signal» e «Tecnosin»); una negazione («non siamo un'agenzia») non è una definizione.
Sii severo: un difetto falso fa perdere la faccia ad Alessio con il titolare. Nel dubbio, "non si può dire".`;

export interface EsitoAnalista {
  schedaId: string;
  azienda: string;
  sito: string | null;
  esito: "analizzata" | "scartata" | "errore";
  difetto: string | null;
  soluzione: string | null;
  caso: string | null;
  voce: string | null;
  pagina: string | null;
  controlli: { caso: string | null; voce: string; presente: Presenza; frase: string; soluzione: string; citazione: string; pagina: string; vale: boolean; perche: string | null }[];
  pagineLette: string[];
  costCents: number;
  errore: string | null;
}

export interface AziendaDaAnalizzare {
  name: string;
  website: string;
  category: string | null;
  address: string | null;
  googleRating: number | null;
  googleReviewsCount: number | null;
  /** Il titolare già trovato: se il sito lo nomina, "nessun nome di persona" non vale. */
  titolare?: string | null;
}

export interface Analisi {
  pagine: PaginaLetta[];
  difetti: DifettoDaControllare[];
  controlli: Controllo[];
  abbinamento: ReturnType<typeof scegliAbbinamento>;
  /** Il problema più concreto, verificato sul sito, quando nessun caso studio combacia (v3.150). */
  principale: { voce: Voce; frase: string; soluzione: string; citazione: string; pagina: string } | null;
  /** La pagina che mostra che il sito è stato bucato (casinò, scommesse…), se c'è. */
  compromesso: string | null;
  /** Chi è l'azienda, per le verifiche sui nomi. */
  chi: ChiCercare;
  costCents: number;
}

/** Il lavoro dell'Analista senza scrivere niente: legge il sito, chiede all'AI, applica le regole. */
export async function analizzaSito(az: AziendaDaAnalizzare, difetti: DifettoDaControllare[]): Promise<Analisi> {
  const pagine = await leggiSito(az.website);
  const totale = pagine.reduce((n, p) => n + p.testo.length, 0);
  if (totale < 300) throw new ErroreSchede(422, `Il sito ha troppo poco testo leggibile (${totale} caratteri): probabilmente è fatto tutto di immagini o si carica col JavaScript.`);

  const elenco = difetti.map((d, i) => `${i + 1}. id ${d.id} — ${NOMI_VOCE[d.voce]} — risolto per ${d.azienda ?? "un cliente"} (${d.settore ?? "settore non indicato"}):\n${d.difetto}${d.soluzione ? `\nSoluzione nel caso studio: ${d.soluzione}` : ""}`).join("\n\n");
  const ai = await chiediJSON<RispostaAnalista>({
    sistema: SISTEMA,
    testo: [schedaAzienda({ id: "", phone: null, citta: null, ...az }), "", "DIFETTI DA CONTROLLARE:", elenco, "", "PAGINE DEL SITO (lette oggi):", ...pagine.map((p) => `--- ${p.url}${p.troncata ? " [TAGLIATA]" : ""}\n${p.testo}`)].join("\n"),
    schema: SCHEMA,
    maxTokens: 4000,
  });
  const controlli: Controllo[] = ai.dati.controlli
    .filter((c) => difetti.some((d) => d.id === c.difetto_id))
    .map((c) => ({ difettoRisoltoId: c.difetto_id, presente: c.presente, frase: c.frase ?? "", soluzione: c.soluzione ?? "", citazione: c.citazione ?? "", pagina: c.pagina ?? "", mancanza: !!c.mancanza }));
  // Un sito bucato non si giudica: i testi non sono dell'azienda. Si segnala e lo guarda Alessio.
  const compromesso = sitoCompromesso(pagine);
  const abbinamento = compromesso ? null : scegliAbbinamento(controlli, difetti, pagine, { categoria: az.category, nome: az.name, titolare: az.titolare });
  const chi: ChiCercare = { titolare: az.titolare, azienda: az.name };
  let principale: Analisi["principale"] = null;
  const pp = ai.dati.problema_principale;
  if (!compromesso && pp?.frase?.trim() && (VOCI as readonly string[]).includes(pp.voce)) {
    const v = verificaControllo({ difettoRisoltoId: "", presente: "sì", frase: pp.frase, citazione: pp.citazione ?? "", pagina: pp.pagina ?? "", mancanza: !!pp.mancanza }, pagine, chi);
    if (v.ok) principale = { voce: pp.voce as Voce, frase: pp.frase.trim(), soluzione: (pp.soluzione ?? "").trim(), citazione: (pp.citazione ?? "").trim(), pagina: v.pagina };
  }
  return { pagine, difetti, controlli, compromesso, abbinamento, principale, chi, costCents: ai.costCents };
}

// ─── Gli altri difetti, per la mail (v3.167) ────────────────────────────────

/** I difetti che si misurano senza AI: lucchetto, telefono, testi finti, titolo, recensioni, anno vecchio. */
export async function misuraSito(
  lead: { website: string; googleReviewsCount: number | null; googleRating: unknown; googleMapsUrl: string | null },
  pagine: PaginaLetta[],
): Promise<DifettoMail[]> {
  const home = await scaricaPagina(lead.website);
  const httpsFunziona = home.url.startsWith("https://") ? true : (await scaricaTesto(home.url.replace(/^http:/, "https:"))) !== null;
  return difettiMisurati({ url: home.url, html: home.html, httpsFunziona, recensioni: lead.googleReviewsCount, voto: lead.googleRating == null ? null : Number(lead.googleRating), mapsUrl: lead.googleMapsUrl, pagine });
}

/** Le voci che si possono provare leggendo i testi del sito. */
const VOCI_DAI_TESTI: Voce[] = ["chiarezza_offerta", "modo_contatto", "prove_visibili", "ultimo_aggiornamento"];

const SCHEMA_ALTRI: Schema = {
  type: "object",
  required: ["problemi"],
  properties: {
    problemi: {
      type: "array",
      description: "Da 3 a 5 problemi diversi, il più grave per primo",
      items: {
        type: "object",
        required: ["voce", "frase", "soluzione", "citazione", "pagina", "mancanza"],
        properties: {
          voce: { type: "string", enum: [...VOCI_DAI_TESTI], description: "La voce della lista di controllo a cui appartiene" },
          frase: { type: "string", description: "Il problema in una frase, detta all'azienda dando del voi, con il fatto preciso del sito" },
          soluzione: { type: "string", description: "Cosa cambiare nel loro sito, in una frase concreta (quale pagina, cosa metterci)" },
          citazione: { type: "string", description: "Frase COPIATA ALLA LETTERA dal sito che lo dimostra; vuota solo per una mancanza" },
          pagina: { type: "string", description: "L'indirizzo (dall'elenco PAGINE) della pagina" },
          mancanza: { type: "boolean", description: "true se una cosa non c'è: allora la frase riporta tra «» almeno 3 parole che quella pagina usa al suo posto" },
        },
      },
    },
  },
};

const SISTEMA_ALTRI = `${REGOLE_COMUNI}

Sei l'Analista. Leggi i testi del sito di un'azienda con gli occhi di un cliente che sta scegliendo a chi chiedere un preventivo e trovi i problemi concreti che lo fanno rinunciare. Il CRM controlla ogni prova sul sito: senza, il problema si butta.
Cerca in queste voci, problemi diversi tra loro: cosa vendono e a chi (chiarezza_offerta), come si contattano o si chiede un preventivo (modo_contatto), lavori fatti, clienti, garanzie, persone (prove_visibili), notizie o date vecchie (ultimo_aggiornamento).
- Ogni problema ha la sua prova: una frase copiata alla lettera dal sito nel campo citazione, oppure, se una cosa manca, la pagina letta dove dovrebbe stare e tra «» almeno 3 parole che quella pagina usa al suo posto.
- Una cosa che c'è in un'altra pagina letta non manca. Una pagina marcata [TAGLIATA] l'hai letta solo in parte: lì non puoi dire che una cosa manca.
- Vedi solo i testi: mai parlare di foto, immagini, video, colori, grafica, moduli da compilare, pulsanti o link.
- Una data è vecchia solo se ha almeno 2 anni rispetto a OGGI ed è la più recente del sito: la data di un singolo lavoro passato non è un problema.
- La soluzione serve al cliente che cerca ("una pagina con i lavori dell'ultimo anno"), non a sistemare il dettaglio ("togliere la data").
- Mai giudizi generici ("poco chiaro", "poco efficace"): il fatto, che chiunque può controllare aprendo la pagina.
Un difetto falso fa perdere la faccia ad Alessio: meglio uno in meno.`;

/**
 * Altri difetti del sito oltre a quello della scheda, ognuno con la prova che si ritrova nelle pagine. Non scrive niente.
 * L'AI ne propone fino a 5; restano solo quelli che passano verificaControllo.
 */
export async function cercaAltriDifetti(
  az: { nome: string; categoria: string | null; titolare: string | null },
  pagine: PaginaLetta[],
  giaNoti: string[],
  respinti: string[] = [],
): Promise<{ difetti: { voce: Voce; fatto: string; soluzione: string; prova: string }[]; scartati: string[]; costCents: number }> {
  const chi: ChiCercare = { titolare: az.titolare, azienda: az.nome };
  const ai = await chiediJSON<{ problemi: { voce: string; frase: string; soluzione: string; citazione: string; pagina: string; mancanza: boolean }[] }>({
    sistema: SISTEMA_ALTRI,
    testo: [
      `OGGI: ${new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}`,
      `AZIENDA: ${az.nome}${az.categoria ? ` (${az.categoria})` : ""}`,
      giaNoti.length ? `PROBLEMI GIÀ TROVATI (non ripeterli, neanche con altre parole):\n${giaNoti.map((g) => `- ${g}`).join("\n")}` : null,
      respinti.length ? `PROVE RESPINTE AL PRIMO GIRO (trovane altre, con una prova che regge):\n${respinti.map((x) => `- ${x}`).join("\n")}` : null,
      "PAGINE DEL SITO (lette oggi):",
      ...pagine.map((p) => `--- ${p.url}${p.troncata ? " [TAGLIATA]" : ""}\n${p.testo}`),
    ].filter(Boolean).join("\n\n"),
    schema: SCHEMA_ALTRI,
    maxTokens: 3000,
  });
  const difetti: { voce: Voce; fatto: string; soluzione: string; prova: string }[] = [];
  const scartati: string[] = [];
  for (const p of ai.dati.problemi ?? []) {
    if (!VOCI_DAI_TESTI.includes(p.voce as Voce) || !p.soluzione?.trim()) continue;
    const no = difettoDaiTestiNo({ voce: p.voce, frase: p.frase ?? "", citazione: p.citazione ?? "", mancanza: !!p.mancanza }, new Date(), pagine.map((x) => x.testo));
    const manca = !!p.mancanza || nega(p.frase ?? "");
    const v = no ? { ok: false as const, motivo: no } : verificaControllo({ difettoRisoltoId: "", presente: "sì", frase: p.frase ?? "", citazione: manca ? "" : p.citazione ?? "", pagina: p.pagina ?? "", mancanza: manca }, pagine, chi);
    if (v.ok) difetti.push({ voce: p.voce as Voce, fatto: p.frase.trim(), soluzione: p.soluzione.trim(), prova: v.pagina });
    else scartati.push(`${p.frase} → ${v.motivo}`);
  }
  return { difetti, scartati, costCents: ai.costCents };
}

/** I controlli come si leggono: per ogni difetto, cosa ha detto l'AI e se la prova regge. */
export function controlliLeggibili(a: Analisi) {
  return a.controlli.map((c) => {
    const d = a.difetti.find((x) => x.id === c.difettoRisoltoId)!;
    const v = verificaControllo(c, a.pagine, a.chi);
    return { caso: d.azienda, voce: d.voce, presente: c.presente, frase: c.frase, soluzione: c.soluzione ?? "", citazione: c.citazione, pagina: v.ok ? v.pagina : c.pagina, vale: v.ok, perche: v.ok ? null : v.motivo };
  });
}

/**
 * Analizza una scheda "Trovata": legge il sito, controlla i difetti dei casi studio, scrive le osservazioni (con
 * fonte e data) e aggiunge il passo ANALIZZATA (con il difetto e il caso abbinati) o SCARTATA (NESSUN_DIFETTO).
 */
export async function analizzaScheda(schedaId: string, chi = "analista"): Promise<EsitoAnalista> {
  const s = await leggiScheda(schedaId);
  const esito: EsitoAnalista = {
    schedaId,
    azienda: s.lead.name,
    sito: s.lead.website,
    esito: "errore",
    difetto: null,
    soluzione: null,
    caso: null,
    voce: null,
    pagina: null,
    controlli: [],
    pagineLette: [],
    costCents: 0,
    errore: null,
  };
  if (s.stato.codice !== "TITOLARE_TROVATO") throw new ErroreSchede(409, `La scheda è «${s.stato.nome}»: l'Analista lavora dopo che il titolare è stato trovato.`);
  if (!s.lead.website) throw new ErroreSchede(400, "L'azienda non ha il sito: l'Analista non ha niente da leggere.");

  const difetti = await difettiDaControllare();
  if (!difetti.length) throw new ErroreSchede(409, "Nessun difetto risolto attivo nei casi studio: non c'è niente da cercare.");

  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: "analista_scheda", status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId } } });
  try {
    const a = await analizzaSito({ ...s.lead, website: s.lead.website, googleRating: s.lead.googleRating == null ? null : Number(s.lead.googleRating), titolare: s.titolareNome }, difetti);
    esito.costCents = a.costCents;
    esito.pagineLette = a.pagine.map((p) => p.url);
    esito.controlli = controlliLeggibili(a);

    const oggi = new Date().toISOString();
    for (const o of osservazioniDaControlli(a.controlli, difetti, a.pagine, a.chi)) {
      await aggiornaScheda(schedaId, "osservazione", { voce: o.voce, esito: o.esito, dettaglio: o.dettaglio, fonte: o.fonteUrl, letto_il: oggi }, chi);
    }

    const ab = a.abbinamento;
    // v3.167: prima di scartare si guardano i difetti che si misurano (testo finto, telefono, lucchetto, recensioni…).
    const misurato = a.compromesso || ab || a.principale ? null : ((await misuraSito({ ...s.lead, website: s.lead.website }, a.pagine).catch(() => []))[0] ?? null);
    if (a.compromesso) {
      // v3.150: un sito bucato è il problema più concreto di tutti (e si dimostra con la pagina).
      const frase = "Il sito pubblica pagine che non sono vostre (recensioni di casinò e scommesse): qualcuno ci è entrato e lo usa per sé.";
      const soluzione = "Ripulire il sito, metterlo in sicurezza e aggiornarlo: oggi chi lo apre e Google vedono quelle pagine.";
      await aggiornaScheda(schedaId, "osservazione", { voce: "ultimo_aggiornamento", esito: "difetto", dettaglio: `${frase} Pagina: ${a.compromesso}`, fonte: a.compromesso, letto_il: oggi }, chi);
      await aggiornaScheda(schedaId, "analisi", { difetto: frase, soluzione }, chi);
      await aggiungiPasso(schedaId, "ANALIZZATA", { chi, nota: "Sito bucato." });
      Object.assign(esito, { esito: "analizzata", difetto: frase, soluzione, caso: null, voce: "ultimo_aggiornamento", pagina: a.compromesso });
    } else if (ab) {
      await aggiornaScheda(schedaId, "analisi", { difetto: ab.controllo.frase.trim(), soluzione: soluzioneDi(ab), difetto_risolto_id: ab.difetto.id }, chi);
      await aggiornaScheda(schedaId, "azienda", { caso_studio_id: ab.difetto.casoStudioId }, chi);
      await aggiungiPasso(schedaId, "ANALIZZATA", { chi, nota: `Pagine lette: ${a.pagine.length}` });
      Object.assign(esito, { esito: "analizzata", difetto: ab.controllo.frase.trim(), soluzione: soluzioneDi(ab), caso: ab.difetto.azienda, voce: ab.difetto.voce, pagina: ab.pagina });
    } else if (a.principale) {
      // v3.150: nessun caso studio combacia, ma il sito ha un problema concreto e dimostrato: si tiene. Il caso studio
      // della ricerca (stesso settore) resta come esempio.
      const pr = a.principale;
      await aggiornaScheda(schedaId, "osservazione", { voce: pr.voce, esito: "difetto", dettaglio: `${pr.frase}${pr.citazione ? ` Sul sito: «${pr.citazione}».` : ""}`, fonte: pr.pagina, letto_il: oggi }, chi);
      await aggiornaScheda(schedaId, "analisi", { difetto: pr.frase, soluzione: pr.soluzione || null }, chi);
      await aggiungiPasso(schedaId, "ANALIZZATA", { chi, nota: `Problema del sito (nessun caso studio con lo stesso). Pagine lette: ${a.pagine.length}` });
      Object.assign(esito, { esito: "analizzata", difetto: pr.frase, soluzione: pr.soluzione || null, caso: s.casoStudio?.titolo ?? null, voce: pr.voce, pagina: pr.pagina });
    } else if (misurato) {
      await aggiornaScheda(schedaId, "osservazione", { voce: misurato.voce, esito: "difetto", dettaglio: misurato.fatto, fonte: misurato.prova, letto_il: oggi }, chi);
      await aggiornaScheda(schedaId, "analisi", { difetto: misurato.fatto, soluzione: misurato.soluzione }, chi);
      await aggiungiPasso(schedaId, "ANALIZZATA", { chi, nota: `Problema misurato sul sito. Pagine lette: ${a.pagine.length}` });
      Object.assign(esito, { esito: "analizzata", difetto: misurato.fatto, soluzione: misurato.soluzione, caso: s.casoStudio?.titolo ?? null, voce: misurato.voce, pagina: misurato.prova });
    } else {
      await aggiungiPasso(schedaId, "SCARTATA", {
        chi,
        motivo: "NESSUN_DIFETTO",
        nota: `Letto il sito (${a.pagine.length} pagine): nessun problema concreto che si possa dimostrare con una frase del sito.`,
      });
      esito.esito = "scartata";
    }
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: esito.costCents } });
    return esito;
  } catch (err) {
    esito.errore = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: esito.costCents, error: esito.errore.slice(0, 500) } });
    if (err instanceof ErroreSchede) throw err;
    throw new ErroreSchede(502, `Analista: ${esito.errore}`);
  }
}
