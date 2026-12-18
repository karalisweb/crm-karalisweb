/**
 * La catena delle schede azienda (v3.146, rimessa sui 6 punti in v3.148). Alessio, 2026-12-08: "fai tutto in
 * autonomia" voleva dire lo sviluppo, NON l'invio: i 6 punti della specifica restano.
 *
 *   1. Trovare aziende simili  → CRM (Ricercatore: le aziende trovate con le chiavi dei casi studio attivi)
 *   2. Il problema già risolto → CRM (Analista)
 *   3. Il titolare             → CRM (Investigatore: due fonti, o il sito che lo dice col ruolo; una fonte sola →
 *                                 "da verificare", lo guarda Alessio)
 *   4. Sì o no                 → ALESSIO (lista del mattino)
 *   5. Scaldare il titolare    → ALESSIO clicca; il CRM lo mette nei giri dei commenti (profili_da_controllare)
 *   6. Primo messaggio e call  → il CRM prepara la bozza al primo segno del titolare; la manda ALESSIO
 * Il CRM non approva e non manda niente da solo.
 */
import * as cheerio from "cheerio";
import type { Prisma } from "@prisma/client";
import { simpleParser } from "mailparser";
import { db } from "@/lib/db";
import { casellaImap, sendInternalEmail } from "@/lib/email";
import { chiediJSON, REGOLE_COMUNI, type Schema } from "@/lib/agents/ai";
import { budgetDisponibile } from "@/lib/agents/costi";
import { dataForSeoConfigurato, linkDiGoogle, linkVero } from "@/lib/agents/dataforseo";
import { cercaSuGoogle } from "@/lib/agents/chi-decide-server";
import { nomePulito, parlaDi, type Fonte } from "@/lib/agents/chi-decide-regole";
import { scaricaPagina, scaricaTesto } from "@/lib/agents/pagina";
import { eAutomatica, filtroMittente, stessoMittente, testoRisposta } from "@/lib/agents/risposte-regole";
import { SCHEDE_IN_ATTESA_DURANTE_ASSENZA, situazioneAssenze } from "@/lib/acquisizione/assenze";
import { caricaAssenze, caricaConfig, proponiBozza } from "@/lib/acquisizione/server";
import { mezzanotteRoma } from "@/lib/agents/bni-regole";
import { analizzaScheda, cercaAltriDifetti, leggiSito, misuraSito, SITO_ILLEGGIBILE, SITO_MORTO } from "./analista";
import { FILTRO_LIBERE } from "./serbatoio";
import { componiMessaggio, dominioDi, emailNelleFonti, indirizzoNelleFonti, LIMITI_CATENA, partiteIvaNelleFonti, pocheAllaVolta, REGISTRO, ricercheRegistro, scegliPagine, soloDelDominio, messaggioSocialValido, messaggioValido, nomeDiBattesimo, nomePerSaluto, pezziMancanti, profiloDaRisultati, sceltaEmail, socialAziendaDaLink, soloZona, tentativoVale, titolareDaFonti, titolareGiaEscluso, TRE_SOCIAL, type PezziMessaggio, type Social } from "./catena-regole";
import { aggiornaScheda, aggiungiPasso, ErroreSchede, leggiScheda, schedePerStato, socialDi } from "./server";
import { negaRecapiti } from "./analista-regole";
import { leggiPostDi } from "./post-server";
import { canaleSocialFermi, fontiDistinte } from "./stato";
import { problemiDi, voceDelDifetto, vociSocial, type Problema } from "./social-regole";
import { accorciaCitazioni, componiMail, difettiMailDi, mailDaRifare, mailNonValida, QUANTI_DIFETTI, scegliDifetti, type DifettoMail, type PezziMail } from "./mail-regole";

const AGENTE_INDAGINE = "investigatore_scheda";
const AGENTE_MESSAGGIO = "bozza_messaggio_scheda";
/** v3.169: il titolare cercato dopo l'analisi, sulle aziende che aspettano il sì senza un nome. */
const AGENTE_TITOLARE_DOPO = "titolare_dopo_scheda";
const giorni = (n: number) => n * 86_400_000;

export interface EsitoGiro {
  nuoveSchede: number;
  /** Le scartate rientrate per la strada della mail (v3.167.1). */
  riprese: string[];
  /** v3.170: le aziende da scaldare di cui il CRM ha letto i post, e gli indirizzi corretti. */
  lette: string[];
  indirizzi: string[];
  analizzate: { scheda: string; azienda: string; esito: string }[];
  titolari: { scheda: string; azienda: string; esito: string }[];
  bozze: { scheda: string; azienda: string; titolare: string | null; perche: string; caso: string | null; soluzione: string | null }[];
  risposte: number;
  saltati: string[];
  errori: { passo: string; scheda?: string; errore: string }[];
}

// ─── 1. Ricercatore ─────────────────────────────────────────────────────────

/** Le aziende trovate con le chiavi dei casi studio attivi, libere, senza scheda: le più recenti prima. */
export async function ricercatore(oggi = new Date(), massimo?: number): Promise<number> {
  const fatte = await db.schedaAzienda.count({ where: { createdAt: { gte: mezzanotteRoma(oggi) } } });
  const quante = Math.min(massimo ?? Infinity, LIMITI_CATENA.schedeAlGiorno - fatte);
  if (quante <= 0) return 0;
  const trovati = await db.ritrovamento.findMany({
    where: FILTRO_LIBERE,
    orderBy: { createdAt: "desc" },
    select: { leadId: true, chiave: { select: { casoStudioId: true } } },
    take: quante * 3,
  });
  let nuove = 0;
  const visti = new Set<string>();
  for (const r of trovati) {
    const leadId = r.leadId;
    if (!leadId || nuove >= quante || visti.has(leadId)) continue;
    visti.add(leadId);
    const gia = await db.schedaAzienda.findUnique({ where: { leadId }, select: { id: true } });
    if (gia) continue;
    const s = await db.schedaAzienda.create({ data: { leadId, casoStudioId: r.chiave.casoStudioId, profilo: { da: "ricercatore" } }, select: { id: true } });
    await db.schedaPasso.create({ data: { schedaId: s.id, tipo: "TROVATA", chi: "ricercatore", chiave: `${s.id}:TROVATA` } });
    nuove++;
  }
  return nuove;
}

// ─── Utilità: tentativi recenti ─────────────────────────────────────────────

/**
 * Le schede su cui un agente ha già lavorato di recente, per non rifare a ogni giro lo stesso lavoro. Un lavoro finito
 * vale 30 giorni; uno fallito (es. Google in errore per qualche minuto) si riprova dopo 6 ore; uno rimasto a metà
 * perché il CRM si è riavviato si riprova dopo un'ora (v3.169.1: prima restava fermo 30 giorni).
 */
async function tentateDiRecente(agente: string, oggi: Date, soloFallite = false): Promise<Set<string>> {
  const runs = await db.agentRun.findMany({
    where: { agent: agente, startedAt: { gte: new Date(oggi.getTime() - giorni(LIMITI_CATENA.giorniPrimaDiRiprovare)) } },
    select: { input: true, status: true, startedAt: true },
  });
  return new Set(
    runs
      .filter((r) => tentativoVale(r, oggi, soloFallite))
      .map((r) => (r.input as { schedaId?: string } | null)?.schedaId)
      .filter((x): x is string => !!x),
  );
}

/** v3.169: le analizzate che aspettano il sì senza il nome di chi decide, le più vecchie prima. */
export async function senzaTitolare(escluse: Set<string>, quante: number): Promise<string[]> {
  const righe = await db.schedaAzienda.findMany({
    where: { titolareNome: null, personaId: null, passi: { some: { tipo: "ANALIZZATA" }, none: { tipo: { in: ["SCARTATA", "APPROVATA"] } } }, lead: { website: { not: null } } },
    select: { id: true },
    orderBy: { createdAt: "asc" },
  });
  const out: string[] = [];
  for (const { id } of righe) {
    if (out.length >= quante) break;
    if (!escluse.has(id) && (await leggiScheda(id)).stato.codice === "ANALIZZATA") out.push(id);
  }
  return out;
}

/** Le schede in un certo stato, le più vecchie prima. */
async function schedeIn(codice: string, oggi: Date, escluse: Set<string>, quante: number): Promise<string[]> {
  const tutte = await db.schedaAzienda.findMany({ select: { id: true }, orderBy: { createdAt: "asc" } });
  const out: string[] = [];
  for (const { id } of tutte) {
    if (out.length >= quante) break;
    if (escluse.has(id)) continue;
    const s = await leggiScheda(id, oggi);
    if (s.stato.codice === codice) out.push(id);
  }
  return out;
}

// ─── Le scartate da riprendere (v3.167.1) ───────────────────────────────────

/**
 * Alessio, 14/12 ("Sì, riprendile"): le aziende scartate dall'Investigatore perché senza titolare o senza social, se
 * hanno sito e indirizzo email, rientrano: adesso c'è la strada della mail. Lo scarto non si cancella: il passo diventa
 * SCARTO_ANNULLATO e resta nello storico col suo motivo. Quelle scartate da Alessio non si toccano.
 */
export async function riprendiScartate(quante = LIMITI_CATENA.ripresePerGiro): Promise<string[]> {
  const passi = await db.schedaPasso.findMany({
    where: {
      tipo: "SCARTATA",
      chi: "investigatore",
      motivo: { in: ["SENZA_TITOLARE", "SENZA_SOCIAL"] },
      scheda: { personaId: null, lead: { AND: [{ email: { not: null } }, { email: { not: "" } }, { website: { not: null } }, { pipelineStage: { not: "NON_TARGET" } }] } },
    },
    orderBy: { quando: "desc" },
    take: quante,
    select: { id: true, schedaId: true, motivo: true, scheda: { select: { lead: { select: { name: true } } } } },
  });
  for (const p of passi) {
    await db.schedaPasso.update({ where: { id: p.id }, data: { tipo: "SCARTO_ANNULLATO", chiave: `${p.schedaId}:SCARTO_ANNULLATO:${p.id}` } });
    if (p.motivo === "SENZA_TITOLARE") {
      await aggiungiPasso(p.schedaId, "SOLO_AZIENDA", { chi: "regola", nota: "Ripresa: chi decide e i social non si trovano, ma c'è un indirizzo email. Si scrive una mail all'azienda." });
    }
  }
  return passi.map((p) => p.scheda.lead.name);
}

/** v3.168: gli scarti «chi decide non si trova» di prima della ricerca allargata. */
export const RICERCA_ALLARGATA_DAL = new Date("2026-12-16T00:00:00+01:00");

/**
 * Alessio, 15/12 ("Sì, allargala"): le aziende scartate perché chi decide non si trova, senza indirizzo email, si
 * cercano una volta con la ricerca allargata (privacy e note legali, registro delle imprese, email su Google). Lo
 * scarto diventa SCARTO_ANNULLATO e la scheda torna «Trovata»: l'Investigatore la riprende al giro stesso. Una volta
 * sola: una scheda che ha già uno scarto annullato non torna più; se non si trova di nuovo, si riscarta col motivo.
 * Restituisce le schede da indagare subito.
 */
export async function riprendiSenzaTitolare(quante = LIMITI_CATENA.ripresePerGiro): Promise<{ id: string; azienda: string }[]> {
  const passi = await db.schedaPasso.findMany({
    where: {
      tipo: "SCARTATA",
      chi: "investigatore",
      motivo: "SENZA_TITOLARE",
      quando: { lt: RICERCA_ALLARGATA_DAL },
      scheda: {
        personaId: null,
        passi: { none: { tipo: "SCARTO_ANNULLATO" } },
        lead: { website: { not: null }, pipelineStage: { not: "NON_TARGET" }, OR: [{ email: null }, { email: "" }] },
      },
    },
    orderBy: { quando: "desc" },
    take: quante,
    select: { id: true, schedaId: true, scheda: { select: { lead: { select: { name: true } } } } },
  });
  for (const p of passi) {
    await db.schedaPasso.update({ where: { id: p.id }, data: { tipo: "SCARTO_ANNULLATO", chiave: `${p.schedaId}:SCARTO_ANNULLATO:${p.id}` } });
  }
  return passi.map((p) => ({ id: p.schedaId, azienda: p.scheda.lead.name }));
}

// ─── 3. Investigatore ───────────────────────────────────────────────────────

const testoDi = (html: string) => {
  const $ = cheerio.load(html);
  const mailto = $("a[href^='mailto:']").map((_, a) => ($(a).attr("href") ?? "").replace(/^mailto:/i, "").split("?")[0]).get().join(" ");
  $("script,style,noscript,svg").remove();
  const testo = $("body").text().replace(/\s+/g, " ").trim();
  // v3.170: nelle privacy lunghe la mail sta in fondo, oltre il taglio (Deltasegnaletica): gli indirizzi si tengono tutti.
  return `${testo.slice(0, 6000)} ${emailNelleFonti([testo.slice(6000)]).join(" ")} ${mailto}`;
};

/**
 * La home e le pagine su chi sono e come contattarli (fino a 4), con i mailto. Dal v3.168 anche privacy e note legali
 * (fino a 2): lì ci sono spesso l'indirizzo email, la partita IVA e il legale rappresentante.
 */
async function pagineTitolare(website: string): Promise<{ fonti: Fonte[]; social: ReturnType<typeof socialAziendaDaLink> }> {
  const home = await scaricaPagina(website);
  const fonti: Fonte[] = [{ url: home.url, titolo: "Sito: home", testo: testoDi(home.html), delSito: true }];
  const $ = cheerio.load(home.html);
  const esterni = $("a[href]").map((_, el) => $(el).attr("href") ?? "").get();
  const link = $("a[href]").map((_, el) => ({ href: $(el).attr("href") ?? "", testo: $(el).text() })).get();
  for (const u of scegliPagine(link, home.url)) {
    const html = await scaricaTesto(u);
    if (!html) continue;
    fonti.push({ url: u, titolo: "Sito", testo: testoDi(html), delSito: true });
    const $p = cheerio.load(html);
    esterni.push(...$p("a[href]").map((_, el) => $p(el).attr("href") ?? "").get());
  }
  return { fonti, social: socialAziendaDaLink(esterni) };
}

/**
 * v3.168: la partita IVA del sito porta ai siti della Camera di Commercio (amministratore, legale rappresentante).
 * Si cerca per partita IVA (univoca) e per nome nei siti del registro; delle pagine del registro che parlano
 * dell'azienda se ne leggono 2 per intero, perché il riassunto di Google spesso taglia il nome.
 * La partita IVA vale solo se un risultato per quel numero parla dell'azienda (non è quella di chi ha fatto il sito).
 */
async function cercaNelRegistro(azienda: string, nome: string, sito: Fonte[]): Promise<{ fonti: Fonte[]; piva: string | null; costo: number }> {
  if (!dataForSeoConfigurato()) return { fonti: [], piva: null, costo: 0 };
  const candidata = partiteIvaNelleFonti(sito.map((f) => f.testo))[0] ?? null;
  const ricerche = await Promise.all(ricercheRegistro(nome, candidata).map((q) => cercaConRiprova(q).catch(() => ({ fonti: [] as Fonte[], costo: 0 }))));
  const costo = ricerche.reduce((n, r) => n + r.costo, 0);
  const risultati = (await indirizziVeri(ricerche.flatMap((r) => r.fonti))).filter((f) => parlaDi(`${f.titolo} ${f.testo} ${f.url.replace(/[-_/]/g, " ")}`, azienda));
  const piva = candidata && ricerche[0].fonti.some((f) => parlaDi(`${f.titolo} ${f.testo} ${f.url.replace(/[-_/]/g, " ")}`, azienda)) ? candidata : null;
  const pagine = [...new Set(risultati.filter((f) => REGISTRO.test(f.url)).map((f) => f.url))].slice(0, 2);
  const lette: Fonte[] = [];
  for (const u of pagine) {
    const html = await scaricaTesto(u).catch(() => null);
    if (html) lette.push({ url: u, titolo: "Registro delle imprese", testo: testoDi(html), delSito: false });
  }
  return { fonti: [...risultati, ...lette], piva, costo };
}

/** v3.168: se il sito non ha un indirizzo, Google li trova sulle pagine che citano il dominio. Vale solo il dominio dell'azienda. */
async function emailDaGoogle(website: string, titolare: string | null): Promise<{ email: string | null; costo: number }> {
  const dominio = dominioDi(website);
  if (!dominio || !dataForSeoConfigurato()) return { email: null, costo: 0 };
  const r = await cercaConRiprova(`"@${dominio}"`).catch(() => ({ fonti: [] as Fonte[], costo: 0 }));
  const indirizzi = soloDelDominio(emailNelleFonti(r.fonti.map((f) => `${f.titolo} ${f.testo}`)), website);
  return { email: sceltaEmail(indirizzi, website, titolare), costo: r.costo };
}

/**
 * v3.156: i profili dell'azienda che il sito non linka si cercano su Google, uno per social (Facebook, Instagram,
 * pagina LinkedIn). Alessio vuole vedere sempre tutti e tre per dire se l'azienda pubblica.
 */
async function cercaSocialMancanti(nomeAzienda: string, gia: { social: string }[]): Promise<{ trovati: { social: Social; url: string }[]; costo: number }> {
  if (!dataForSeoConfigurato()) return { trovati: [], costo: 0 };
  const nome = nomePulito(nomeAzienda);
  const mancanti = TRE_SOCIAL.filter((x) => !gia.some((g) => g.social === x));
  const DOVE: Record<Social, string> = { facebook: "site:facebook.com", instagram: "site:instagram.com", linkedin: "site:linkedin.com/company" };
  const esiti = await Promise.all(
    mancanti.map(async (social) => {
      try {
        const r = await cercaSuGoogle(`${DOVE[social]} "${nome}"`);
        const url = profiloDaRisultati(social, await indirizziVeri(r.fonti), nome);
        return { social, url, costo: r.costo };
      } catch {
        return { social, url: null, costo: 0 };
      }
    }),
  );
  return { trovati: esiti.filter((e) => e.url).map((e) => ({ social: e.social, url: e.url! })), costo: esiti.reduce((n, e) => n + e.costo, 0) };
}

/** Completa i social dell'azienda su una scheda già fatta (per le schede nate prima del v3.156). */
export async function completaSocial(schedaId: string): Promise<string[]> {
  const s = await leggiScheda(schedaId);
  const social = (Array.isArray(s.titolareSocial) ? s.titolareSocial : []) as { social?: string; di?: string }[];
  const gia = social.filter((x) => x.di === "azienda" && x.social).map((x) => ({ social: x.social! }));
  const { trovati } = await cercaSocialMancanti(s.lead.name, gia);
  if (trovati.length) {
    const letto = new Date().toISOString();
    await aggiornaScheda(schedaId, "social", { social: trovati.map((x) => ({ social: x.social, url: x.url, di: "azienda", letto_il: letto })) }, "investigatore");
  }
  return trovati.map((x) => `${x.social}: ${x.url}`);
}

/** v3.169: DataForSEO ogni tanto risponde "Internal SE Server Error": si riprova una volta, poi l'errore passa. */
async function cercaConRiprova(q: string): ReturnType<typeof cercaSuGoogle> {
  try {
    return await cercaSuGoogle(q);
  } catch {
    await new Promise((r) => setTimeout(r, 2000));
    return cercaSuGoogle(q);
  }
}

/** I link di Google ("google.com/goto?…") si seguono fino alla pagina vera: due link allo stesso profilo sono una fonte. */
async function indirizziVeri(fonti: Fonte[]): Promise<Fonte[]> {
  const out = await Promise.all(fonti.map(async (f) => (linkDiGoogle(f.url) ? { ...f, url: (await linkVero(f.url)) ?? "" } : f)));
  return out.filter((f) => f.url);
}

const SISTEMA_TITOLARE = `${REGOLE_COMUNI}

Trova CHI DECIDE in un'azienda italiana: titolare, amministratore, fondatore, socio, legale rappresentante. Mai un dipendente, un commerciale, un ex.
Nella privacy il «titolare del trattamento» è chi decide solo se è una persona con nome e cognome; se è l'azienda stessa, cerca il legale rappresentante. Mai il DPO o responsabile della protezione dei dati, né chi ha fatto il sito.
Usa SOLO le fonti. Per ogni persona: nome e cognome come sono scritti nelle fonti, e il ruolo. Se il nome della persona è nel nome dell'azienda ("Studio Mario Rossi") è il titolare. Al massimo 2 persone, prima la più importante. Se non sei sicuro: elenco vuoto.`;
const SCHEMA_TITOLARE: Schema = {
  type: "object",
  required: ["persone"],
  properties: { persone: { type: "array", items: { type: "object", required: ["nome", "ruolo"], properties: { nome: { type: "string" }, ruolo: { type: "string" } } } } },
};

type SchedaLetta = Awaited<ReturnType<typeof leggiScheda>>;

/**
 * v3.170 (Alessio, 17/12: "mi segnava Cagliari invece è Falconara"): delle aziende trovate su Google si salvava la zona
 * cercata al posto dell'indirizzo. Si legge dal sito; se non c'è, meglio «mancante» che sbagliato.
 */
async function sistemaIndirizzo(s: SchedaLetta, sito: Fonte[]): Promise<string | null> {
  const l = await db.lead.findUnique({ where: { id: s.leadId }, select: { address: true, source: true, placeId: true } });
  if (!l || (l.address && !soloZona(l))) return l?.address ?? null;
  const address = indirizzoNelleFonti(sito.map((f) => f.testo));
  if (address !== l.address) await db.lead.update({ where: { id: s.leadId }, data: { address } });
  return address;
}

/**
 * Le schede ancora in gioco con la zona al posto dell'indirizzo, o senza una mail mai cercata con le regole del v3.170: si
 * riguardano una volta sola (`profilo.recapiti_visti`).
 */
export async function sistemaIndirizzi(quante = 20): Promise<string[]> {
  const righe = await db.schedaAzienda.findMany({
    where: { passi: { none: { tipo: "SCARTATA" }, some: { tipo: "ANALIZZATA" } }, lead: { website: { not: null } } },
    select: { id: true, profilo: true, lead: { select: { source: true, placeId: true, address: true, email: true } } },
  });
  const daVedere = righe.filter((r) => soloZona(r.lead) || (!r.lead.email?.trim() && !(r.profilo as { recapiti_visti?: string } | null)?.recapiti_visti));
  const out: string[] = [];
  await pocheAllaVolta(daVedere.slice(0, quante).map((r) => r.id), LIMITI_CATENA.ricercheInsieme, async (id) => {
    const s = await leggiScheda(id);
    const pagine = await pagineTitolare(s.lead.website!).catch(() => null);
    if (!pagine) return; // il sito adesso non risponde: si riprova al giro dopo
    const indirizzo = await sistemaIndirizzo(s, pagine.fonti);
    const email = s.lead.email?.trim() ? null : sceltaEmail(emailNelleFonti(pagine.fonti.map((f) => f.testo)), s.lead.website, s.titolareNome);
    if (email) await db.lead.update({ where: { id: s.leadId }, data: { email } });
    await db.schedaAzienda.update({ where: { id }, data: { profilo: { ...((s.profilo ?? {}) as Record<string, unknown>), recapiti_visti: new Date().toISOString() } as Prisma.InputJsonValue } });
    if (email || indirizzo !== s.lead.address) out.push(`${s.lead.name}: ${indirizzo ?? "indirizzo non trovato"}${email ? ` · ${email}` : ""}`);
  });
  return out;
}

/**
 * v3.170: il commento di Alessio che l'azienda ha già visto, con il post di cui parlava. Si ricorda in mezza frase: è la
 * differenza tra chi si è fatto vedere e un messaggio a freddo. null se non ha commentato.
 */
function commentoFatto(s: SchedaLetta): string | null {
  const c = s.persona?.interazioni.filter((i) => i.tipo === "COMMENTO").at(-1);
  if (!c) return null;
  const b = s.persona?.bozze.find((x) => x.postUrl === c.postUrl);
  const dove = b ? ({ linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" } as Record<string, string>)[b.piattaforma] ?? b.piattaforma : null;
  return `ALESSIO HA GIÀ COMMENTATO un loro post${dove ? ` su ${dove}` : ""} pochi giorni fa${b?.estratto ? ` (il post: «${b.estratto.replace(/\s+/g, " ").slice(0, 200)}»)` : ""}. Ricordalo in mezza frase dove dici chi è Alessio (di' che ha commentato il post, non che ha scritto), senza far pesare che non hanno risposto.`;
}

/** Chi decide: sito (anche privacy), social dell'azienda, Google, LinkedIn, registro delle imprese; poi l'AI e le regole. */
async function cercaChiDecide(s: SchedaLetta) {
  let costo = 0;
  const nome = nomePulito(s.lead.name);
  const { fonti: sito, social: socialDalSito } = await pagineTitolare(s.lead.website!);
  const indirizzo = await sistemaIndirizzo(s, sito);
  const zona = (indirizzo ?? "").split(",").slice(-2).join(" ").replace(/\d{5}/g, " ").replace(/\s+/g, " ").trim();
  // v3.169.1: social, Google e registro partono insieme. Una ricerca può durare 45 secondi: una dopo l'altra erano minuti.
  const cercaPersone = async (): Promise<{ fonti: Fonte[]; costo: number }> => {
    if (!dataForSeoConfigurato()) return { fonti: [], costo: 0 };
    // v3.150: più fonti. Oltre a Google e LinkedIn, i siti che riportano i dati della Camera di Commercio
    // (amministratore, legale rappresentante) e la pagina "chi siamo" del sito.
    const ricerche = await Promise.all([
      cercaConRiprova(`"${nome}" ${zona} titolare OR amministratore OR fondatore`),
      cercaConRiprova(`site:linkedin.com/in "${nome}"`),
      cercaConRiprova(`"${nome}" "legale rappresentante" OR "amministratore unico" OR "socio"`),
    ]);
    return { fonti: await indirizziVeri(ricerche.flatMap((r) => r.fonti)), costo: ricerche.reduce((n, r) => n + r.costo, 0) };
  };
  const [extra, persone, registro] = await Promise.all([
    cercaSocialMancanti(s.lead.name, socialDalSito),
    cercaPersone(),
    // v3.168: la partita IVA del sito e i siti della Camera di Commercio.
    cercaNelRegistro(s.lead.name, nome, sito),
  ]);
  costo += extra.costo + persone.costo + registro.costo;
  const socialAzienda = [...socialDalSito, ...extra.trovati];
  const google = persone.fonti;
  if (registro.piva && !s.partitaIva) {
    // Una P.IVA già in un'altra scheda è un doppione: lo dice la scheda, qui non si ferma la ricerca.
    await aggiornaScheda(s.id, "azienda", { partita_iva: registro.piva }, "investigatore").catch(() => null);
  }
  const fonti = [...sito, ...google, ...registro.fonti];
  const ai = await chiediJSON<{ persone: { nome: string; ruolo: string }[] }>({
    sistema: SISTEMA_TITOLARE,
    testo: `AZIENDA: ${s.lead.name}\nINDIRIZZO: ${indirizzo ?? "non noto"}\n\nFONTI:\n${fonti.map((f, i) => `[${i + 1}] ${f.url}\n${f.titolo}\n${f.testo}`).join("\n\n")}`,
    schema: SCHEMA_TITOLARE,
  });
  costo += ai.costCents;
  let t = titolareDaFonti(ai.dati.persone ?? [], fonti, s.lead.name);
  // Una fonte sola: una ricerca sul nome della persona può portare la seconda (il suo LinkedIn), che serve anche per
  // scaldarlo.
  if (t && (t.fonti.length < 2 || !t.linkedin) && dataForSeoConfigurato()) {
    const c = await cercaConRiprova(`"${t.nome}" ${nome} site:linkedin.com/in`);
    costo += c.costo;
    t = titolareDaFonti([{ nome: t.nome, ruolo: t.ruolo }], [...fonti, ...(await indirizziVeri(c.fonti))], s.lead.name) ?? t;
  }
  return { t, sito, socialAzienda, registro, costo };
}

/** L'indirizzo email per il primo contatto: dal sito, se no (v3.168) dal registro o da Google, solo col dominio dell'azienda. */
async function trovaEmail(s: SchedaLetta, sito: Fonte[], registro: { fonti: Fonte[] }, titolare: string | null): Promise<{ email: string | null; emailDiPrima: string | null; costo: number }> {
  let costo = 0;
  const website = s.lead.website!;
  let email = sceltaEmail(emailNelleFonti(sito.map((f) => f.testo)), website, titolare);
  const emailDiPrima = (await db.lead.findUnique({ where: { id: s.leadId }, select: { email: true } }))?.email?.trim() || null;
  if (!email && !emailDiPrima) {
    email = sceltaEmail(soloDelDominio(emailNelleFonti(registro.fonti.map((f) => `${f.titolo} ${f.testo}`)), website), website, titolare);
    if (!email) {
      const g = await emailDaGoogle(website, titolare);
      costo += g.costo;
      email = g.email;
    }
  }
  if (email && !emailDiPrima) await db.lead.update({ where: { id: s.leadId }, data: { email } });
  return { email, emailDiPrima, costo };
}

/**
 * v3.169 (Alessio, 15/12: "Sì, cercalo"): le aziende analizzate senza il nome di chi decide, che aspettano il suo sì o
 * no, si cercano con la ricerca allargata. Lo stato non cambia: la scheda resta «Problema trovato», ma adesso con il
 * titolare (e il suo LinkedIn), così dopo il sì si scrive a lui. Il nome si scrive solo se è sicuro: due pagine diverse,
 * o il sito o il registro che lo dicono con il ruolo. Con una fonte sola altrove va in `profilo.titolare_possibile` e lo
 * conferma Alessio nella scheda («È lui» / «Non è lui»). Il LinkedIn si aggiunge ai social che ci sono (quello che ha segnato Alessio resta).
 */
export async function completaTitolare(schedaId: string, oggi = new Date()): Promise<string> {
  const s = await leggiScheda(schedaId, oggi);
  if (s.stato.codice !== "ANALIZZATA" || s.titolareNome) throw new ErroreSchede(409, `La scheda è «${s.stato.nome}»${s.titolareNome ? ` e ha già il titolare (${s.titolareNome})` : ""}.`);
  if (!s.lead.website) throw new ErroreSchede(400, "Senza sito.");
  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_TITOLARE_DOPO, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId } } });
  let costo = 0;
  try {
    const r = await cercaChiDecide(s);
    costo += r.costo;
    const { t } = r;
    const em = await trovaEmail(s, r.sito, r.registro, t?.nome ?? null);
    costo += em.costo;
    const sicuro = !!t && (fontiDistinte(t.fonti) >= 2 || t.dalSito);
    let esito: string;
    if (t && titolareGiaEscluso(t.nome, s.profilo)) {
      esito = `${t.nome}: Alessio ha detto che non è lui`;
    } else if (t && sicuro) {
      const letto = oggi.toISOString();
      const fonti = (t.fonti.length ? t.fonti : [{ url: r.sito[0].url, cosa: "nome dell'azienda" }]).map((f) => ({ url: f.url, cosa: f.cosa, letto_il: letto }));
      await aggiornaScheda(schedaId, "titolare", { nome: t.nome, ruolo: t.ruolo, fonti }, "investigatore");
      if (t.linkedin) await aggiornaScheda(schedaId, "social", { social: [{ social: "linkedin", url: t.linkedin, di: "titolare", letto_il: letto }] }, "investigatore");
      esito = `${t.nome} (${t.ruolo})${t.linkedin ? ", con LinkedIn" : ", senza LinkedIn"}`;
    } else if (t) {
      const letto = oggi.toISOString();
      await aggiornaScheda(schedaId, "azienda", { profilo: { titolare_possibile: { nome: t.nome, ruolo: t.ruolo, linkedin: t.linkedin, fonti: t.fonti.map((f) => ({ ...f, letto_il: letto })) } } }, "investigatore");
      esito = `${t.nome} (${t.ruolo}): una fonte sola, lo conferma Alessio`;
    } else {
      esito = "titolare non trovato";
    }
    if (em.email && !em.emailDiPrima) esito += ` · email ${em.email}`;
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo, error: t && sicuro ? null : esito } });
    return esito;
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: e.slice(0, 500) } });
    throw err;
  }
}

export async function investigatore(schedaId: string, oggi = new Date()): Promise<string> {
  const s = await leggiScheda(schedaId, oggi);
  if (s.stato.codice !== "TROVATA") throw new ErroreSchede(409, `La scheda è «${s.stato.nome}»: il titolare si cerca sulle «Trovate».`);
  if (!s.lead.website) throw new ErroreSchede(400, "Senza sito.");
  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_INDAGINE, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId } } });
  let costo = 0;
  try {
    const r = await cercaChiDecide(s);
    costo += r.costo;
    const { t, sito, socialAzienda, registro } = r;
    const { email, emailDiPrima, costo: costoEmail } = await trovaEmail(s, sito, registro, t?.nome ?? null);
    costo += costoEmail;
    const haEmail = !!(emailDiPrima ?? email);

    let esito: string;
    if (!t && socialAzienda.some((x) => x.social !== "linkedin")) {
      // v3.151 (Alessio: "scalda l'azienda"): chi decide non si trova, ma l'azienda è su Facebook o Instagram: si scalda
      // la sua pagina e il messaggio andrà alla pagina, all'attenzione del titolare.
      const letto = oggi.toISOString();
      await aggiornaScheda(schedaId, "social", { social: socialAzienda.map((x) => ({ social: x.social, url: x.url, di: "azienda", letto_il: letto })) }, "investigatore");
      await aggiungiPasso(schedaId, "SOLO_AZIENDA", { chi: "investigatore", nota: `Chi decide non si trova (sito, Google, LinkedIn): si scalda la pagina dell'azienda (${socialAzienda.map((x) => x.social).join(", ")}).` });
      esito = "titolare non trovato: si scalda la pagina dell'azienda";
    } else if (!t && haEmail) {
      // v3.167 (Alessio, 14/12): niente LinkedIn e niente social → non si molla, gli si scrive una mail con 3 difetti.
      if (socialAzienda.length) await aggiornaScheda(schedaId, "social", { social: socialAzienda.map((x) => ({ social: x.social, url: x.url, di: "azienda", letto_il: oggi.toISOString() })) }, "investigatore");
      await aggiungiPasso(schedaId, "SOLO_AZIENDA", { chi: "investigatore", nota: `Chi decide non si trova (sito, Google, LinkedIn) e l'azienda non è su Facebook o Instagram: si scrive una mail all'azienda.` });
      esito = "titolare e social non trovati: si scrive una mail";
    } else if (!t) {
      // Né il titolare né una pagina dell'azienda da scaldare: non c'è relazione possibile ("senza relazione molla").
      esito = "titolare non trovato e azienda non sui social";
      await aggiungiPasso(schedaId, "SCARTATA", {
        chi: "investigatore",
        motivo: "SENZA_TITOLARE",
        nota: `Cercato sul sito (${sito.length} pagine, anche privacy e note legali), su Google, LinkedIn e nel registro delle imprese${registro.piva ? ` (P.IVA ${registro.piva})` : ""}: nessun titolare con una fonte, il sito non porta a Facebook o Instagram e un indirizzo email non si trova.`,
      });
    } else {
      const letto = oggi.toISOString();
      const fontiScheda = (t.fonti.length ? t.fonti : [{ url: sito[0].url, cosa: "nome dell'azienda" }]).map((f) => ({ url: f.url, cosa: f.cosa, letto_il: letto }));
      await aggiornaScheda(schedaId, "titolare", {
        nome: t.nome,
        ruolo: t.ruolo,
        fonti: fontiScheda,
        social: [
          ...(t.linkedin ? [{ social: "linkedin", url: t.linkedin, di: "titolare", letto_il: letto }] : []),
          ...socialAzienda.map((x) => ({ social: x.social, url: x.url, di: "azienda", letto_il: letto })),
        ],
      }, "investigatore");
      if (fontiScheda.length >= 2 && new Set(fontiScheda.map((f) => f.url)).size >= 2) {
        await aggiungiPasso(schedaId, "TITOLARE_DUE_FONTI", { chi: "investigatore" });
        esito = `${t.nome} (${t.ruolo}), due fonti`;
      } else {
        await aggiungiPasso(schedaId, "TITOLARE_UNA_FONTE", { chi: "investigatore" });
        if (t.dalSito) {
          await aggiungiPasso(schedaId, "TITOLARE_CONFERMATO", { chi: "regola", nota: "Lo dice il sito dell'azienda o il registro delle imprese, con il ruolo (o il nome è nel nome dell'azienda)." });
          esito = `${t.nome} (${t.ruolo}), confermato dal sito o dal registro`;
        } else {
          esito = `${t.nome} (${t.ruolo}), una fonte sola: da verificare`;
        }
      }
    }
    // v3.150: titolare trovato ma né lui né l'azienda sui social → non si può scaldare: dal v3.167 gli si scrive una mail;
    // senza neanche un indirizzo si scarta subito (prima di spendere per l'analisi del sito).
    if (t && !t.linkedin && !socialAzienda.length && !haEmail) {
      const st = (await leggiScheda(schedaId, oggi)).stato.codice;
      if (st === "TITOLARE_TROVATO" || st === "DA_VERIFICARE") {
        await aggiungiPasso(schedaId, "SCARTATA", { chi: "investigatore", motivo: "SENZA_SOCIAL", nota: `${t.nome}: nessun profilo LinkedIn trovato e il sito non porta a pagine social dell'azienda e non ha un indirizzo email.` });
        esito += " · nessun social: scartata";
      }
    }
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo, error: t ? null : esito } });
    return `${esito}${socialAzienda.length ? ` · pagine azienda: ${socialAzienda.map((x) => x.social).join(", ")}` : ""}${email ? ` · email ${email}` : ""}`;
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: e.slice(0, 500) } });
    throw err;
  }
}

// ─── 6. La bozza del primo messaggio (la manda Alessio) ──────────────────────

/** v3.166 (Alessio, 14/12: "vanno accentuati i problemi, resi vividi, e anche come li possiamo risolvere"). */
const PROBLEMA_VIVIDO = `Il problema si deve VEDERE: racconta la scena del cliente che li cerca, cosa trova, cosa pensa, cosa fa dopo (chiude, chiama un altro). Una persona precisa con un bisogno preciso, al presente, in 3 o 4 frasi di poche parole l'una, mai un periodo unico con le virgole. Sempre in terza persona ("Una famiglia…", "Un geometra…"), mai rivolta a chi legge. Esempio per un idraulico (il tono, non le parole): "Sabato sera, una perdita in cucina. Cerca il vostro nome, apre la pagina: l'ultimo intervento è di primavera. Pensa che abbiate chiuso. Chiama il secondo della lista." COSA SUCCEDE AL CLIENTE nei materiali è solo lo spunto: non ricopiarlo, costruisci la scena su un lavoro che fa proprio quest'azienda (chi è il cliente, di cosa ha bisogno, cosa vede). Non sgonfiarlo mai ("capita a molti", "è una situazione comune") e non offendere: il problema è cosa vede il cliente, non quanto sono bravi.
La scena è un esempio, non un dato: niente percentuali, numeri di clienti persi o cifre che non sono nei materiali, e niente fatti sull'azienda che non hai. Il CRM legge solo i testi del sito: non dire mai che mancano foto, immagini, volti o video, se il FATTO non lo dice.`;

const righeProblemi = (p: Problema[]) => p.map((x, i) => `${i + 1}. FATTO: ${x.fatto}\n   COSA SUCCEDE AL CLIENTE: ${x.succede}${x.soluzione ? `\n   COME SI RISOLVE: ${x.soluzione}` : ""}`).join("\n");

const SISTEMA_MESSAGGIO = `${REGOLE_COMUNI}

Scrivi il PRIMO messaggio privato di Alessio Loi al titolare di un'azienda. Il titolare ha appena dato un segno ad Alessio sui social (ha risposto a un suo commento, accettato il collegamento o messo un mi piace): il messaggio parte da lì, sul social dove si sono incrociati. Lo manda Alessio, a mano. Scopo: una call di 20 minuti.
Struttura, in poche righe (massimo 120 parole), dando del lei:
1. Saluto con il nome di battesimo e un aggancio al contatto avuto sui social, senza inventare di cosa si è parlato.
2. Il problema notato sul suo sito, con il dettaglio che lo dimostra, e subito cosa succede al cliente che lo incontra.
3. Come si risolve: cosa cambiare proprio nel suo sito, in una frase concreta.
4. Il caso simile: con quale azienda e di che settore Karalisweb ha lavorato proprio su questo punto, in una frase. Niente risultati inventati né piani interni del cliente.
5. La proposta: parlarne 20 minuti, con il link al calendario scritto per intero.
6. Firma: "Alessio".
${PROBLEMA_VIVIDO}
Forma: i testi del problema e della soluzione che ricevi possono dare del "voi": riscrivili dando del lei. Paragrafi brevi separati da una riga vuota.
Vietato: parole interne come "Documento Strategico", "Metodo", "piano", "brand check"; offrire qualcosa di gratuito (analisi, consulenza, audit, regali), "senza impegno", toni da venditore, punti esclamativi, segnaposto tra parentesi.`;
const SCHEMA_MESSAGGIO: Schema = { type: "object", required: ["testo"], properties: { testo: { type: "string" } } };

/** Scrive la bozza del primo messaggio di una scheda "Pronta per il contatto". Non manda niente. */
export async function preparaMessaggio(schedaId: string, oggi = new Date()): Promise<EsitoGiro["bozze"][number]> {
  const s = await leggiScheda(schedaId, oggi);
  if (s.stato.codice !== "PRONTA_CONTATTO") throw new ErroreSchede(409, `La scheda è «${s.stato.nome}»: la bozza si prepara al primo segno del titolare.`);
  if (!s.difetto) throw new ErroreSchede(409, "Manca il problema.");
  const { testi } = await caricaConfig();
  const link = testi.linkCalendario.trim();
  if (!link) throw new ErroreSchede(409, "Manca il link al calendario (Sviluppo LinkedIn → Testi e limiti).");
  const caso = s.difettoRisolto
    ? await db.difettoRisolto.findUnique({ where: { id: s.difettoRisolto.id }, select: { difetto: true, casoStudio: { select: { aziendaNome: true, settore: true, titolo: true } } } })
    : null;
  const soluzione = s.soluzione ?? s.difettoRisolto?.soluzione ?? null;
  const segno = [...(s.persona?.interazioni ?? [])].reverse().find((i) => ["RISPOSTA_A_COMMENTO", "COLLEGAMENTO_ACCETTATO", "MI_PIACE_RICEVUTO", "RISPOSTA_INVITO", "ISCRIZIONE"].includes(i.tipo));

  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_MESSAGGIO, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId } } });
  let costo = 0;
  try {
    let motivo = "";
    let testo = "";
    for (let tentativo = 0; tentativo < 2; tentativo++) {
      const ai = await chiediJSON<{ testo: string }>({
        sistema: SISTEMA_MESSAGGIO,
        testo: [
          `AZIENDA: ${nomePulito(s.lead.name)}`,
          s.titolareNome
            ? `TITOLARE: ${s.titolareNome} (saluto: ${nomeDiBattesimo(s.titolareNome)})`
            : `TITOLARE: non si sa chi è. Il messaggio va alla pagina dell'azienda (Facebook o Instagram), che ha messo mi piace o risposto ad Alessio: saluto "Buongiorno," e una riga che chiede di girarlo al titolare.`,
          segno ? `IL SUO SEGNO: ${segno.tipo.toLowerCase().replace(/_/g, " ")}${segno.testo ? ` — «${segno.testo.slice(0, 300)}»` : ""}` : null,
          `PROBLEMA NOTATO SUL SUO SITO:\n${righeProblemi(problemiDi({ social: [], difetto: s.difetto, soluzione, osservazioni: s.osservazioni }))}`,
          caso
            ? `CASO SIMILE: ${caso.casoStudio.aziendaNome ?? caso.casoStudio.titolo} (${caso.casoStudio.settore ?? "settore simile"}). Il problema che aveva: ${caso.difetto}`
            : s.casoStudio
              ? `CASO DELLO STESSO SETTORE (non ha avuto questo problema: citalo solo come azienda simile con cui Karalisweb ha lavorato): ${s.casoStudio.titolo}${s.casoStudio.settore ? ` (${s.casoStudio.settore})` : ""}`
              : "CASO SIMILE: nessuno. Salta il punto 4: non dire che Karalisweb ha già fatto questo lavoro per altri.",
          `LINK AL CALENDARIO: ${link}`,
          motivo ? `ATTENZIONE: la versione di prima era sbagliata (${motivo}). Correggi.` : null,
        ]
          .filter(Boolean)
          .join("\n"),
        schema: SCHEMA_MESSAGGIO,
        maxTokens: 1200,
      });
      costo += ai.costCents;
      testo = ai.dati.testo.trim();
      const no = messaggioValido(testo, link);
      if (!no) break;
      motivo = no;
      testo = "";
    }
    if (!testo) throw new ErroreSchede(422, `La bozza non va bene neanche al secondo tentativo: ${motivo}.`);
    await aggiornaScheda(schedaId, "contatto", { bozza_messaggio: testo }, AGENTE_MESSAGGIO);
    // v3.152: lo stesso messaggio compare anche in «Sviluppo LinkedIn», come richiesta di call per questa persona.
    if (s.personaId) await proponiBozza({ personaId: s.personaId, tipo: "CALL", testo }).catch(() => null);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo } });
    return { scheda: schedaId, azienda: s.lead.name, titolare: s.titolareNome, perche: s.difetto, caso: caso?.casoStudio.aziendaNome ?? s.casoStudio?.titolo ?? null, soluzione };
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: e.slice(0, 500) } });
    throw err;
  }
}

// ─── 6b. Il messaggio a chi ha i social fermi (v3.160) ──────────────────────

const SISTEMA_SOCIAL = `${REGOLE_COMUNI}

Scrivi il PRIMO messaggio privato di Alessio Loi a un'azienda che non si conoscono ancora. I loro social sono fermi. Il messaggio lo manda Alessio, a mano. Scopo: una call di 20 minuti.
Il gancio: far vedere cosa costa avere i social fermi, come si risolve, e 3 idee di post sul LORO lavoro, che possono fare con le foto del telefono.
Lo scrivi a pezzi, il CRM li mette in fila. In tutto massimo 130 parole e 850 CARATTERI:
- saluto: "Ciao" e il nome di battesimo (o il nome dell'azienda, se scrivi alla pagina), poi chi è Alessio, in mezza riga.
- scena: il problema dei social fermi, cioè la scena, a frasi corte, del cliente che ha bisogno di un lavoro che fanno loro (preso dal sito) e apre la loro pagina. Non inventare niente che non sia nel sito; dell'ultimo post sai solo quello che dice I PROBLEMI: se c'è la data usala, se dice "più di 3 mesi" di' "fermo da mesi". Mai una data inventata.
- problema_sito: se tra i problemi ce n'è uno del sito, il dettaglio che lo dimostra e cosa ne pensa quel cliente, in una o due frasi corte. Se non c'è, vuoto.
- soluzione: come si risolve, in una o due frasi concrete: cosa facciamo noi e cosa resta da fare a loro, per i social e per il sito. Presa da COME SI RISOLVE ma detta con parole tue.
- idee: 3 idee di post, massimo 10 parole ciascuna, concrete e legate a quello che fanno davvero. Senza numero davanti.
- proposta: una domanda sola e naturale (es. "Ci sentiamo venti minuti questa settimana?"). Niente link, niente firma (la mette il CRM).
${PROBLEMA_VIVIDO}
Forma: paragrafi brevi separati da una riga vuota. Al titolare dai del tu; alla pagina dell'azienda dai del voi.
Vietato: offrire qualcosa di gratuito o "in regalo", "senza impegno", parole interne come "Documento Strategico" o "Metodo", toni da venditore, punti esclamativi, segnaposto tra parentesi, link.`;

/** v3.170: chi pubblica (o non si sa) ma non ha risposto ai commenti. Il messaggio parla solo del sito: dire che ha i social fermi sarebbe falso. */
const SISTEMA_PRIVATO = `${REGOLE_COMUNI}

Scrivi il PRIMO messaggio privato di Alessio Loi a un'azienda che non si conoscono ancora. Il messaggio lo manda Alessio, a mano. Scopo: una call di 20 minuti.
Il gancio: un problema preciso del loro sito, cosa fa il cliente che lo trova, e come si risolve.
Lo scrivi a pezzi, il CRM li mette in fila. In tutto massimo 110 parole e 800 CARATTERI:
- saluto: "Ciao" e il nome di battesimo (o il nome dell'azienda, se scrivi alla pagina), poi chi è Alessio, in mezza riga.
- scena: a frasi corte, il cliente che ha bisogno di un lavoro che fanno loro (preso dal sito) e apre il loro sito.
- problema_sito: il problema, con il dettaglio che lo dimostra (le parole tra «» copiate alla lettera), e cosa fa quel cliente. Due frasi corte.
- soluzione: come si risolve, in una o due frasi concrete, presa da COME SI RISOLVE ma detta con parole tue.
- idee: elenco vuoto.
- proposta: una domanda sola e naturale (es. "Ci sentiamo venti minuti questa settimana?"). Niente link, niente firma (la mette il CRM).
${PROBLEMA_VIVIDO}
Non dire niente sui loro social, se non il commento di Alessio quando c'è: i social non sono il problema.
Forma: paragrafi brevi separati da una riga vuota. Al titolare dai del tu; alla pagina dell'azienda dai del voi.
Vietato: offrire qualcosa di gratuito o "in regalo", "senza impegno", parole interne come "Documento Strategico" o "Metodo", toni da venditore, punti esclamativi, segnaposto tra parentesi, link.`;

const testoBreve = (description: string): Schema => ({ type: "string", description });
const SCHEMA_SOCIAL: Schema = {
  type: "object",
  required: ["saluto", "scena", "problema_sito", "soluzione", "idee", "proposta"],
  properties: {
    saluto: testoBreve("Il saluto e chi è Alessio"),
    scena: testoBreve("La scena del cliente che trova i social fermi, a frasi corte"),
    problema_sito: testoBreve("Il problema del sito in una frase; vuoto solo se nei materiali non c'è"),
    soluzione: testoBreve("Come si risolve: cosa facciamo noi, cosa fanno loro"),
    idee: { type: "array", items: { type: "string" }, description: "Esattamente 3 idee di post (vuoto se le istruzioni dicono così)" },
    proposta: testoBreve("La domanda per sentirsi venti minuti"),
  },
};

/**
 * Scrive la bozza del messaggio di una scheda «Da scrivere in privato»: con i social fermi, il loro lavoro dal sito e 3
 * idee di post; se no (v3.170) il problema del sito. Non manda niente. Con `altro` ne scrive uno diverso da quello che c'è («Un altro» nella scheda).
 */
export async function preparaMessaggioSocial(schedaId: string, oggi = new Date(), altro = false): Promise<string> {
  const s = await leggiScheda(schedaId, oggi);
  if (s.stato.codice !== "SOCIAL_FERMI") throw new ErroreSchede(409, `La scheda è «${s.stato.nome}»: questo messaggio è per chi si contatta in privato.`);
  const canale = canaleSocialFermi(socialDi(s.titolareSocial));
  if (!canale) throw new ErroreSchede(409, "Né LinkedIn del titolare né Instagram: la scheda va via BNI.");
  const pagine = s.lead.website ? await leggiSito(s.lead.website).catch(() => []) : [];
  const sito = pagine.map((p) => p.testo).join("\n").slice(0, 6000);
  const aChi =
    canale === "linkedin" && s.titolareNome
      ? `A CHI: ${s.titolareNome} (saluto: ${nomeDiBattesimo(s.titolareNome)}), su LinkedIn. Dai del tu.`
      : `A CHI: la pagina Instagram di ${nomePulito(s.lead.name)}, in privato. Saluto "Ciao" e dai del voi${s.titolareNome ? ` (il titolare è ${s.titolareNome})` : ""}.`;

  // v3.170: se il sito oggi non si apre (NEROASSOLUTO) non si commenta una sua pagina: chi legge non la ritroverebbe.
  const conSiti = problemiDi({ social: vociSocial(s.titolareSocial), difetto: s.difetto, soluzione: s.soluzione ?? s.difettoRisolto?.soluzione ?? null, osservazioni: s.osservazioni }, oggi);
  const socialFermi = !!conSiti[0] && conSiti[0].fatto !== s.difetto;
  const senzaSito = !pagine.length && socialFermi;
  const problemi = senzaSito ? conSiti.filter((p) => p.fatto !== s.difetto) : conSiti;

  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_MESSAGGIO, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId, tipo: socialFermi ? "social_fermi" : "privato" } } });
  let costo = 0;
  try {
    let motivo = "";
    let testo = "";
    for (let tentativo = 0; tentativo < 2; tentativo++) {
      const ai = await chiediJSON<PezziMessaggio>({
        sistema: socialFermi ? SISTEMA_SOCIAL : SISTEMA_PRIVATO,
        testo: [
          `AZIENDA: ${nomePulito(s.lead.name)}${s.lead.category ? ` (${s.lead.category})` : ""}${s.lead.address ? `, ${s.lead.address}` : ""}`,
          aChi,
          commentoFatto(s),
          `I PROBLEMI (il primo è il più importante):\n${righeProblemi(problemi)}`,
          sito ? `IL LORO SITO (testo letto oggi):\n${sito}` : "Il sito oggi non si apre: non parlarne, lascia vuoto problema_sito e resta su quello che dice la categoria, senza inventare lavori precisi.",
          altro && s.bozzaMessaggio ? `ATTENZIONE: Alessio vuole un messaggio diverso da questo, con un'altra scena (un altro cliente, un altro lavoro)${socialFermi ? " e 3 idee diverse" : ""}:\n${s.bozzaMessaggio}` : null,
          motivo ? `ATTENZIONE: la versione di prima era sbagliata (${motivo}). Correggi.` : null,
        ]
          .filter(Boolean)
          .join("\n\n"),
        schema: SCHEMA_SOCIAL,
        maxTokens: 1200,
      });
      costo += ai.costCents;
      const pezzi = socialFermi ? ai.dati : { ...ai.dati, idee: [] };
      testo = componiMessaggio(pezzi);
      const no = pezziMancanti(pezzi, !!s.difetto && !senzaSito, socialFermi) ?? messaggioSocialValido(testo, canale, socialFermi);
      if (!no) break;
      motivo = no;
      testo = "";
    }
    if (!testo) throw new ErroreSchede(422, `Il messaggio non va bene neanche al secondo tentativo: ${motivo}.`);
    await aggiornaScheda(schedaId, "contatto", { bozza_messaggio: testo, social: canale }, AGENTE_MESSAGGIO);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo } });
    return testo;
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: e.slice(0, 500) } });
    throw err;
  }
}

// ─── 6c. La mail a chi non ha né LinkedIn né social vivi (v3.167) ───────────

const SISTEMA_MAIL = `${REGOLE_COMUNI}

Scrivi la PRIMA mail di Alessio Loi a un'azienda che non lo conosce. La manda Alessio, a mano. Scopo: sentirsi venti minuti.
La mail mostra i difetti che fanno scappare i clienti e, per ognuno, come si risolve. La scrivi a pezzi, il CRM li mette in fila e aggiunge saluto e firma. Dai del voi. In tutto massimo 230 parole.
- oggetto: massimo 60 caratteri, concreto, legato a quello che fanno e a quello che il cliente non trova. Niente promesse, niente toni da pubblicità.
- apertura: chi è Alessio e cosa ha fatto: ha guardato il loro sito (e i social, se tra i fatti ci sono) come farebbe un cliente che ha bisogno di un loro lavoro preciso, nominato (es. "chi deve rifare il tetto"). Due frasi corte al massimo.
- difetti: uno per ogni FATTO ricevuto, nello stesso ordine, nessuno in più e nessuno in meno.
  - titolo: il difetto in 3-8 parole.
  - problema: il fatto, con il dettaglio che lo dimostra (le parole tra «» copiate alla lettera, al massimo 12: se sul sito c'è un elenco di nomi o di luoghi non ricopiarlo, di' in breve cosa contiene, es. "un elenco di luoghi e basta"), e subito cosa fa il cliente. Due o tre frasi corte. Quello che pensa il cliente viene da QUEL fatto e deve essere vero: due nomi diversi = si chiede se è la stessa azienda; personale senza nomi = non sa con chi parlerà; testo finto = pensa a un'azienda che lascia le cose a metà. Non scrivere che il cliente non capisce cosa fanno, se il sito lo dice. Non scrivere che mancano lavori, cantieri o realizzazioni, se il FATTO non lo dice: il CRM non guarda le foto, e spesso ci sono.
  - soluzione: cosa si cambia, in una frase concreta, presa da COME SI RISOLVE ma sempre con il voi ("togliete", non "togli").
- proposta: una domanda sola e naturale per sentirsi venti minuti, sempre con il voi ("Ci sentiamo venti minuti?").
${PROBLEMA_VIVIDO}
Vietato: offrire qualcosa di gratuito, "senza impegno", "in regalo", link, parole interne come "Documento Strategico" o "Metodo", toni da venditore, punti esclamativi, segnaposto tra parentesi, dire che Karalisweb ha già risolto questi problemi per altri.`;

const SCHEMA_MAIL: Schema = {
  type: "object",
  required: ["oggetto", "apertura", "difetti", "proposta"],
  properties: {
    oggetto: testoBreve("L'oggetto della mail"),
    apertura: testoBreve("Chi è Alessio e cosa ha guardato, senza saluto"),
    difetti: { type: "array", items: { type: "object", required: ["titolo", "problema", "soluzione"], properties: { titolo: testoBreve("Senza numero davanti"), problema: testoBreve("Il fatto e cosa fa il cliente"), soluzione: testoBreve("Cosa si cambia") } } },
    proposta: testoBreve("La domanda per sentirsi venti minuti, senza firma"),
  },
};

/** I difetti in più del sito, misurati e letti, salvati nella scheda (profilo.difetti_mail): si cercano una volta sola. */
async function trovaDifettiMail(s: Awaited<ReturnType<typeof leggiScheda>>): Promise<{ difetti: DifettoMail[]; costo: number }> {
  const salvati = difettiMailDi(s.profilo);
  // v3.170: quelli salvati prima del controllo sui recapiti si ricercano (dicevano che mancavano telefono e mail).
  const gia = salvati.some((d) => negaRecapiti(d.fatto)) ? [] : salvati;
  if (gia.length || !s.lead.website) return { difetti: gia, costo: 0 };
  const pagine = await leggiSito(s.lead.website);
  const misurati = await misuraSito({ ...s.lead, website: s.lead.website }, pagine);
  const az = { nome: s.lead.name, categoria: s.lead.category, titolare: s.titolareNome };
  const noti = [...(s.difetto ? [s.difetto] : []), ...misurati.map((m) => m.fatto)];
  const primo = await cercaAltriDifetti(az, pagine, noti);
  const letti = [...primo.difetti];
  let costo = primo.costCents;
  // Prima i difetti tecnici gravi (lucchetto, telefono, testi finti, poche recensioni), poi quelli letti nei testi, poi titolo e anno vecchio.
  const gravi = misurati.filter((m) => ["modo_contatto", "sito_telefono", "prove_visibili", "recensioni"].includes(m.voce));
  const scegli = () => scegliDifetti([...gravi, ...letti, ...misurati.filter((m) => !gravi.includes(m))], s.difetto ? voceDelDifetto(s.osservazioni) : null, s.difetto);
  let difetti = scegli();
  // Con quello della scheda ne servono 3: se mancano, una seconda passata sola, dicendo all'AI quali prove non reggevano.
  if (difetti.length + (s.difetto ? 1 : 0) < QUANTI_DIFETTI) {
    const secondo = await cercaAltriDifetti(az, pagine, [...noti, ...letti.map((x) => x.fatto)], primo.scartati);
    letti.push(...secondo.difetti);
    costo += secondo.costCents;
    difetti = scegli();
  }
  if (difetti.length) {
    const ora = await db.schedaAzienda.findUnique({ where: { id: s.id }, select: { profilo: true } });
    await db.schedaAzienda.update({ where: { id: s.id }, data: { profilo: JSON.parse(JSON.stringify({ ...((ora?.profilo ?? {}) as object), difetti_mail: difetti })) } });
  }
  return { difetti, costo };
}

/**
 * Scrive la mail di una scheda «Da scrivere per mail»: i difetti provati (fino a 3) con le soluzioni. Non manda niente.
 * Se i difetti provati sono meno di 3 la mail ne dice meno: non se ne inventano.
 */
export async function preparaMail(schedaId: string, oggi = new Date(), altro = false): Promise<string> {
  const s = await leggiScheda(schedaId, oggi);
  if (s.stato.codice !== "DA_SCRIVERE") throw new ErroreSchede(409, `La scheda è «${s.stato.nome}»: la mail si scrive alle «Da scrivere per mail».`);
  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_MESSAGGIO, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId, tipo: "mail" } } });
  let costo = 0;
  try {
    const trovati = await trovaDifettiMail(s);
    costo += trovati.costo;
    const problemi = problemiDi({ social: vociSocial(s.titolareSocial), difetto: s.difetto, soluzione: s.soluzione ?? s.difettoRisolto?.soluzione ?? null, osservazioni: s.osservazioni, altri: trovati.difetti }, oggi).slice(0, QUANTI_DIFETTI);
    if (!problemi.length) throw new ErroreSchede(422, "Nessun difetto provato: la mail non si scrive.");
    let motivo = "";
    let testo = "";
    for (let tentativo = 0; tentativo < 2; tentativo++) {
      const ai = await chiediJSON<PezziMail>({
        sistema: SISTEMA_MAIL,
        testo: [
          `AZIENDA: ${nomePulito(s.lead.name)}${s.lead.category ? ` (${s.lead.category})` : ""}${s.lead.address ? `, ${s.lead.address}` : ""}`,
          commentoFatto(s),
          `I FATTI (${problemi.length}):\n${righeProblemi(problemi.map((p) => ({ ...p, fatto: accorciaCitazioni(p.fatto) })))}`,
          altro && s.bozzaMessaggio && s.messaggioSocial === "email" ? `ATTENZIONE: Alessio vuole una mail diversa da questa: stessi fatti, altre scene e altre parole:\n${s.bozzaMessaggio}` : null,
          motivo ? `ATTENZIONE: la versione di prima era sbagliata (${motivo}). Correggi.` : null,
        ].filter(Boolean).join("\n\n"),
        schema: SCHEMA_MAIL,
        maxTokens: 2000,
      });
      costo += ai.costCents;
      const no = mailNonValida(ai.dati, problemi.length, problemi.map((p) => p.fatto), problemi.map((p) => p.succede));
      if (!no) {
        testo = componiMail(ai.dati, nomePerSaluto(s.titolareNome));
        break;
      }
      motivo = no;
    }
    if (!testo) throw new ErroreSchede(422, `La mail non va bene neanche al secondo tentativo: ${motivo}.`);
    await aggiornaScheda(schedaId, "contatto", { bozza_messaggio: testo, social: "email" }, AGENTE_MESSAGGIO);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo } });
    return testo;
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: e.slice(0, 500) } });
    throw err;
  }
}

// ─── 6. Risposte ────────────────────────────────────────────────────────────

/** Le risposte alle mail del primo contatto: le segna sul titolare e avvisa Alessio. Sola lettura della posta. */
export async function risposteSchede(oggi = new Date()): Promise<number> {
  const inviate = await db.interazione.findMany({
    where: { tipo: "RICHIESTA_CALL", piattaforma: "email", quando: { gte: new Date(oggi.getTime() - giorni(45)) }, persona: { fonte: "scheda" } },
    select: { personaId: true, quando: true, persona: { select: { nome: true, aziendaNome: true, leadId: true, lead: { select: { email: true } }, interazioni: { where: { tipo: "RISPOSTA_MAIL" }, select: { chiave: true } } } } },
  });
  if (!inviate.length) return 0;
  const client = casellaImap();
  if (!client) return 0;
  let trovate = 0;
  try {
    await client.connect();
    await client.mailboxOpen("INBOX", { readOnly: true });
    for (const i of inviate) {
      const email = i.persona.lead?.email;
      if (!email) continue;
      const filtro = filtroMittente(email);
      const uids = await client.search({ from: filtro, since: i.quando }, { uid: true });
      if (!uids || !uids.length) continue;
      const viste = new Set(i.persona.interazioni.map((x) => x.chiave));
      for (const uid of uids.slice(-3).reverse()) {
        const m = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!m || !m.source) continue;
        const mail = await simpleParser(m.source);
        const mittente = mail.from?.value[0]?.address ?? "";
        const quando = mail.date ?? new Date(0);
        const chiave = `${i.personaId}:RISPOSTA_MAIL:${mail.messageId ?? uid}`;
        const auto = mail.headers.get("auto-submitted");
        if (viste.has(chiave) || !stessoMittente(mittente, filtro) || quando <= i.quando || eAutomatica(mail.subject ?? "", mittente, typeof auto === "string" ? auto : null)) continue;
        const testo = testoRisposta(mail.text ?? "");
        if (!testo) continue;
        await db.interazione.create({ data: { personaId: i.personaId, tipo: "RISPOSTA_MAIL", piattaforma: "email", quando, testo: testo.slice(0, 2000), registrataDa: "crm", chiave } });
        if (i.persona.leadId) await db.activity.create({ data: { leadId: i.persona.leadId, type: "RESPONSE_RECEIVED", notes: `[Schede] Ha risposto via mail (${mittente}): ${testo.replace(/\s+/g, " ").slice(0, 300)}`, createdBy: "crm_auto" } });
        await sendInternalEmail(
          `${i.persona.aziendaNome ?? i.persona.nome} ti ha risposto`,
          `${i.persona.nome} (${i.persona.aziendaNome ?? ""}) ha risposto alla mail del primo contatto:\n\n${testo.slice(0, 1500)}\n\nLa trovi nella tua posta, attaccata alla mail che gli hai mandato.`,
        ).catch(() => false);
        trovate++;
        break;
      }
    }
  } finally {
    await client.logout().catch(() => client.close());
  }
  return trovate;
}

// ─── Il giro ────────────────────────────────────────────────────────────────

/** Le schede che aspettano Alessio o che gli arriveranno a breve: trovate, in lavorazione, da verificare, da decidere. */
async function inAttesaDiAlessio(oggi: Date): Promise<number> {
  const { gruppi } = await schedePerStato(oggi);
  return gruppi.filter((g) => ["TROVATA", "TITOLARE_TROVATO", "DA_VERIFICARE", "ANALIZZATA"].includes(g.codice)).reduce((n, g) => n + g.schede.length, 0);
}

// Il segno «giro in corso» sta nel processo (in produzione è uno solo): se il CRM si riavvia sparisce da sé.
const inCorso = globalThis as unknown as { giroSchedeDa?: number };

/**
 * Un giro della catena: i punti 1-3 e la bozza del punto 6. Decidere, scaldare e mandare restano ad Alessio.
 * v3.169.1: un giro per volta. Se quello di prima non ha finito, questo si salta: due insieme farebbero lo stesso lavoro.
 */
export async function giroSchede(oggi = new Date(), opz: { senzaRicerca?: boolean } = {}): Promise<EsitoGiro> {
  if (inCorso.giroSchedeDa && Date.now() - inCorso.giroSchedeDa < 3 * 3_600_000) {
    const minuti = Math.round((Date.now() - inCorso.giroSchedeDa) / 60_000);
    return { nuoveSchede: 0, riprese: [], analizzate: [], titolari: [], bozze: [], risposte: 0, lette: [], indirizzi: [], saltati: [`il giro di prima è ancora in corso da ${minuti} minuti`], errori: [] };
  }
  const mio = (inCorso.giroSchedeDa = Date.now());
  try {
    return await faiGiro(oggi, opz);
  } finally {
    if (inCorso.giroSchedeDa === mio) inCorso.giroSchedeDa = undefined;
  }
}

async function faiGiro(oggi: Date, opz: { senzaRicerca?: boolean }): Promise<EsitoGiro> {
  const g: EsitoGiro = { nuoveSchede: 0, riprese: [], analizzate: [], titolari: [], bozze: [], risposte: 0, lette: [], indirizzi: [], saltati: [], errori: [] };
  const passo = async <T>(nome: string, scheda: string | undefined, f: () => Promise<T>): Promise<T | null> => {
    try {
      return await f();
    } catch (e) {
      g.errori.push({ passo: nome, scheda, errore: e instanceof Error ? e.message : String(e) });
      return null;
    }
  };
  if (!(await budgetDisponibile(oggi)).ok) {
    g.saltati.push("tetto di spesa del mese raggiunto");
    return g;
  }

  // 5. v3.170: i post delle aziende da scaldare li legge il CRM, una volta al giorno al primo giro. Chi pubblica riceve i
  // commenti pronti; chi è fermo passa da solo al messaggio, che si scrive in fondo a questo stesso giro.
  const daLeggere = await schedeIn("IN_RISCALDAMENTO", oggi, new Set(), 40);
  await pocheAllaVolta(daLeggere, LIMITI_CATENA.ricercheInsieme, async (id) => {
    const r = await passo("lettura dei post", id, () => leggiPostDi(id));
    if (r?.length) g.lette.push((await leggiScheda(id, oggi)).lead.name);
  });
  g.indirizzi = (await passo("indirizzi", undefined, () => sistemaIndirizzi())) ?? [];

  // 1. Trovare aziende simili
  // v3.162: mentre Alessio è via non si accumulano aziende da decidere oltre una lista che si legge in pochi minuti.
  const pieno = situazioneAssenze(await caricaAssenze(), oggi).adesso ? await inAttesaDiAlessio(oggi) : 0;
  if (pieno >= SCHEDE_IN_ATTESA_DURANTE_ASSENZA) g.saltati.push(`Alessio è via e ${pieno} aziende aspettano già il suo sì o no: niente aziende nuove`);
  else if (!opz.senzaRicerca) g.nuoveSchede = (await passo("ricercatore", undefined, () => ricercatore(oggi))) ?? 0;

  if (pieno < SCHEDE_IN_ATTESA_DURANTE_ASSENZA) g.riprese = (await passo("riprese", undefined, () => riprendiScartate())) ?? [];
  // v3.168: le senza titolare e senza email si riprovano una volta con la ricerca allargata, a questo giro.
  const daRiprovare = pieno < SCHEDE_IN_ATTESA_DURANTE_ASSENZA ? ((await passo("riprese senza titolare", undefined, () => riprendiSenzaTitolare())) ?? []) : [];
  g.riprese.push(...daRiprovare.map((x) => `${x.azienda} (titolare cercato di nuovo)`));

  // Sito morto o senza testo: per questa tattica l'azienda non serve, si scarta con il motivo (non torna).
  const scartaSeSitoMorto = async (id: string) => {
    // Più aziende insieme (v3.169.1): l'errore si cerca per scheda, l'ultimo della lista può essere di un'altra.
    const ultimo = g.errori.findLast((e) => e.scheda === id);
    if (!ultimo || !(SITO_MORTO.test(ultimo.errore) || SITO_ILLEGGIBILE.test(ultimo.errore))) return;
    const nota = SITO_MORTO.test(ultimo.errore) ? `Il sito non risponde: ${ultimo.errore}` : `Il sito non ha testo leggibile, neanche col browser.`;
    const ok = await passo("scarto sito", id, () => aggiungiPasso(id, "SCARTATA", { motivo: "FUORI_PROFILO", nota: nota.slice(0, 300), chi: "crm" }));
    if (ok) {
      g.errori.splice(g.errori.indexOf(ultimo), 1);
      g.titolari.push({ scheda: id, azienda: (await leggiScheda(id, oggi)).lead.name, esito: `scartata: ${nota.slice(0, 120)}` });
    }
  };

  // 2. Il titolare (v3.150: prima del problema; senza titolare o senza social si scarta senza spendere per l'analisi)
  const giaIndagate = await tentateDiRecente(AGENTE_INDAGINE, oggi);
  for (const x of daRiprovare) giaIndagate.delete(x.id);
  await pocheAllaVolta(await schedeIn("TROVATA", oggi, giaIndagate, LIMITI_CATENA.indaginiPerGiro), LIMITI_CATENA.ricercheInsieme, async (id) => {
    const r = await passo("investigatore", id, () => investigatore(id, oggi));
    if (r) g.titolari.push({ scheda: id, azienda: (await leggiScheda(id, oggi)).lead.name, esito: r });
    else await scartaSeSitoMorto(id);
  });

  // 2b. v3.169: chi decide anche per le aziende già analizzate senza un nome, che aspettano il sì o no di Alessio.
  const giaCercate = await tentateDiRecente(AGENTE_TITOLARE_DOPO, oggi);
  await pocheAllaVolta(await senzaTitolare(giaCercate, LIMITI_CATENA.titolariDopoPerGiro), LIMITI_CATENA.ricercheInsieme, async (id) => {
    const r = await passo("titolare delle analizzate", id, () => completaTitolare(id, oggi));
    if (r) g.titolari.push({ scheda: id, azienda: (await leggiScheda(id, oggi)).lead.name, esito: r });
  });

  // 3. Il problema (non scarta più: se nessun caso studio combacia si prende il problema più concreto del sito)
  const giaAnalizzate = await tentateDiRecente("analista_scheda", oggi);
  for (const id of await schedeIn("TITOLARE_TROVATO", oggi, giaAnalizzate, LIMITI_CATENA.analisiPerGiro)) {
    const r = await passo("analista", id, () => analizzaScheda(id, "analista"));
    if (r) g.analizzate.push({ scheda: id, azienda: r.azienda, esito: r.esito === "analizzata" ? `problema: ${r.difetto}` : "scartata: nessun problema dimostrabile" });
    else await scartaSeSitoMorto(id);
  }

  // 4-5: decide e scalda Alessio. 6: la bozza al primo segno del titolare (la manda lui).
  // v3.166: si saltano quelle che il messaggio ce l'hanno (non quelle che l'hanno avuto: se Alessio segna una pagina
  // sbagliata il messaggio si cancella e va riscritto) e quelle fallite da poco.
  const falliteDaPoco = await tentateDiRecente(AGENTE_MESSAGGIO, oggi, true);
  const giaPreparate = new Set(falliteDaPoco);
  for (const x of await db.schedaAzienda.findMany({ where: { bozzaMessaggio: { not: null } }, select: { id: true } })) giaPreparate.add(x.id);
  for (const id of await schedeIn("PRONTA_CONTATTO", oggi, giaPreparate, 10)) {
    const s = await leggiScheda(id, oggi);
    if (s.bozzaMessaggio) continue;
    const r = await passo("bozza del messaggio", id, () => preparaMessaggio(id, oggi));
    if (r) g.bozze.push(r);
  }
  // v3.160: chi ha i social fermi riceve subito il messaggio con 3 idee di post (v3.170: anche chi non ha risposto ai commenti).
  for (const id of await schedeIn("SOCIAL_FERMI", oggi, giaPreparate, 10)) {
    const s = await leggiScheda(id, oggi);
    if (s.bozzaMessaggio) continue;
    const r = await passo("messaggio social fermi", id, () => preparaMessaggioSocial(id, oggi));
    if (r) g.bozze.push({ scheda: id, azienda: s.lead.name, titolare: s.titolareNome, perche: "messaggio in privato", caso: null, soluzione: null });
  }

  // v3.167: né LinkedIn né social vivi → la mail con 3 difetti e 3 soluzioni. Un messaggio scritto per Instagram non vale.
  const conMail = new Set(falliteDaPoco);
  for (const x of await db.schedaAzienda.findMany({ where: { bozzaMessaggio: { not: null }, messaggioSocial: "email" }, select: { id: true, bozzaMessaggio: true } })) if (!mailDaRifare(x.bozzaMessaggio!)) conMail.add(x.id);
  for (const id of await schedeIn("DA_SCRIVERE", oggi, conMail, 10)) {
    const r = await passo("mail con i difetti", id, () => preparaMail(id, oggi));
    if (r) {
      const s = await leggiScheda(id, oggi);
      g.bozze.push({ scheda: id, azienda: s.lead.name, titolare: s.titolareNome, perche: "mail con i difetti", caso: null, soluzione: null });
    }
  }

  // Le risposte alle mail già mandate.
  g.risposte = (await passo("risposte", undefined, () => risposteSchede(oggi))) ?? 0;

  await db.agentRun.create({
    data: { agent: "giro_schede", status: g.errori.length ? "FALLITO" : "FATTO", attempts: 1, startedAt: oggi, finishedAt: new Date(), error: g.errori.length ? JSON.stringify(g.errori).slice(0, 500) : null, input: { nuove: g.nuoveSchede, riprese: g.riprese, lette: g.lette, indirizzi: g.indirizzi, analizzate: g.analizzate.length, titolari: g.titolari.length, bozze: g.bozze.length } },
  });
  return g;
}
