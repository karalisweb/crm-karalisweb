/**
 * La catena automatica delle schede azienda (v3.146). Alessio, 2026-12-08: "fai tutto quello che puoi, non
 * coinvolgermi in processi decisionali, devi contattarla in autonomia, dimmi per quale motivo la contatti".
 *
 * Un giro (cron feriale, ogni ora 8-18) fa, con i limiti di catena-regole.ts:
 *   1. Ricercatore   → schede dalle aziende che il turno di ricerca ha trovato con le chiavi dei casi studio attivi
 *                      (con sito, libere: non clienti, non scartate, non già seguite da un'altra tattica);
 *   2. Analista      → legge il sito, abbina un problema già risolto da un caso studio, con la soluzione;
 *   3. Investigatore → il titolare dal sito e da Google/LinkedIn: due fonti, o il sito che lo dice col ruolo;
 *   4. Approvazione  → automatica (regola), il titolare diventa una persona del CRM (fonte "scheda");
 *   5. Primo contatto→ una mail al titolare (all'indirizzo del sito): il problema, il caso simile, la soluzione,
 *                      il link al calendario. Feriali 9-18, al massimo 5 al giorno, mai a chi si è disiscritto;
 *   6. Risposte      → legge la posta: chi risponde viene segnato e Alessio riceve una mail.
 * A fine giro, se ha scritto a qualcuno, manda ad Alessio l'elenco con il motivo di ogni contatto.
 */
import * as cheerio from "cheerio";
import { simpleParser } from "mailparser";
import { db } from "@/lib/db";
import { casellaImap, mandaOutreach, sendInternalEmail } from "@/lib/email";
import { chiediJSON, REGOLE_COMUNI, type Schema } from "@/lib/agents/ai";
import { budgetDisponibile } from "@/lib/agents/costi";
import { dataForSeoConfigurato, linkDiGoogle, linkVero } from "@/lib/agents/dataforseo";
import { cercaSuGoogle } from "@/lib/agents/chi-decide-server";
import { nomePulito, type Fonte } from "@/lib/agents/chi-decide-regole";
import { scaricaPagina, scaricaTesto } from "@/lib/agents/pagina";
import { eAutomatica, filtroMittente, stessoMittente, testoRisposta } from "@/lib/agents/risposte-regole";
import { caricaConfig } from "@/lib/acquisizione/server";
import { chiaveInterazione } from "@/lib/acquisizione/stato";
import { analizzaScheda, SITO_ILLEGGIBILE, SITO_MORTO } from "./analista";
import { emailNelleFonti, LIMITI_CATENA, messaggiRimasti, messaggioValido, nomeDiBattesimo, oraDiRoma, orarioDiInvio, sceltaEmail, titolareDaFonti } from "./catena-regole";
import { aggiornaScheda, aggiungiPasso, decidiScheda, ErroreSchede, leggiScheda } from "./server";

const STADI_FUORI = ["NON_TARGET", "CLIENTE", "PERSO", "ARCHIVIATO"] as const;
const AGENTE_INDAGINE = "investigatore_scheda";
const AGENTE_CONTATTO = "primo_contatto_scheda";
const AGENTE_RISPOSTE = "risposte_scheda";
const giorni = (n: number) => n * 86_400_000;

export interface EsitoGiro {
  nuoveSchede: number;
  analizzate: { scheda: string; azienda: string; esito: string }[];
  titolari: { scheda: string; azienda: string; esito: string }[];
  approvate: number;
  contattate: { scheda: string; azienda: string; titolare: string | null; email: string; perche: string; caso: string | null; soluzione: string | null }[];
  risposte: number;
  saltati: string[];
  errori: { passo: string; scheda?: string; errore: string }[];
}

// ─── 1. Ricercatore ─────────────────────────────────────────────────────────

/** Le aziende trovate con le chiavi dei casi studio attivi, libere, senza scheda: le più recenti prima. */
export async function ricercatore(oggi = new Date(), massimo?: number): Promise<number> {
  const settimana = new Date(oggi.getTime() - giorni(7));
  const fatte = await db.schedaAzienda.count({ where: { createdAt: { gte: settimana } } });
  const quante = Math.min(massimo ?? Infinity, LIMITI_CATENA.schedeASettimana - fatte);
  if (quante <= 0) return 0;
  const trovati = await db.ritrovamento.findMany({
    where: {
      chiave: { casoStudio: { stato: "ATTIVO" } },
      lead: {
        website: { not: null },
        pipelineStage: { notIn: [...STADI_FUORI] },
        unsubscribed: false,
        scheda: null,
        persone: { none: {} },
        lavorazione: null,
      },
    },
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

/** Le schede su cui un agente ha già lavorato di recente (per non rifare a ogni giro lo stesso tentativo fallito). */
async function tentateDiRecente(agente: string, oggi: Date): Promise<Set<string>> {
  const runs = await db.agentRun.findMany({
    where: { agent: agente, startedAt: { gte: new Date(oggi.getTime() - giorni(LIMITI_CATENA.giorniPrimaDiRiprovare)) } },
    select: { input: true },
  });
  // Le prove (bozza scritta, mail non mandata) non contano: la scheda va ancora contattata davvero.
  return new Set(runs.filter((r) => !(r.input as { prova?: boolean } | null)?.prova).map((r) => (r.input as { schedaId?: string } | null)?.schedaId).filter((x): x is string => !!x));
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

// ─── 3. Investigatore ───────────────────────────────────────────────────────

const PAGINE_TITOLARE = /contatt|chi-?siamo|about|team|staff|azienda|titolare|fondator|storia|persone/i;

const testoDi = (html: string) => {
  const $ = cheerio.load(html);
  const mailto = $("a[href^='mailto:']").map((_, a) => ($(a).attr("href") ?? "").replace(/^mailto:/i, "").split("?")[0]).get().join(" ");
  $("script,style,noscript,svg").remove();
  return `${$("body").text().replace(/\s+/g, " ").trim().slice(0, 6000)} ${mailto}`;
};

/** La home e fino a 4 pagine su chi sono e come contattarli, con i mailto. */
async function pagineTitolare(website: string): Promise<Fonte[]> {
  const home = await scaricaPagina(website);
  const fonti: Fonte[] = [{ url: home.url, titolo: "Sito: home", testo: testoDi(home.html), delSito: true }];
  const $ = cheerio.load(home.html);
  const link = new Set<string>();
  $("a[href]").each((_, el) => {
    const h = $(el).attr("href") ?? "";
    if (!PAGINE_TITOLARE.test(`${h} ${$(el).text()}`)) return;
    try {
      const u = new URL(h, home.url);
      if (u.hostname === new URL(home.url).hostname && u.pathname.length > 1) link.add(u.origin + u.pathname);
    } catch {
      /* link rotto */
    }
  });
  for (const u of [...link].slice(0, 4)) {
    const html = await scaricaTesto(u);
    if (html) fonti.push({ url: u, titolo: "Sito", testo: testoDi(html), delSito: true });
  }
  return fonti;
}

/** I link di Google ("google.com/goto?…") si seguono fino alla pagina vera: due link allo stesso profilo sono una fonte. */
async function indirizziVeri(fonti: Fonte[]): Promise<Fonte[]> {
  const out = await Promise.all(fonti.map(async (f) => (linkDiGoogle(f.url) ? { ...f, url: (await linkVero(f.url)) ?? "" } : f)));
  return out.filter((f) => f.url);
}

const SISTEMA_TITOLARE = `${REGOLE_COMUNI}

Trova CHI DECIDE in un'azienda italiana: titolare, amministratore, fondatore, socio, legale rappresentante. Mai un dipendente, un commerciale, un ex.
Usa SOLO le fonti. Per ogni persona: nome e cognome come sono scritti nelle fonti, e il ruolo. Se il nome della persona è nel nome dell'azienda ("Studio Mario Rossi") è il titolare. Al massimo 2 persone, prima la più importante. Se non sei sicuro: elenco vuoto.`;
const SCHEMA_TITOLARE: Schema = {
  type: "object",
  required: ["persone"],
  properties: { persone: { type: "array", items: { type: "object", required: ["nome", "ruolo"], properties: { nome: { type: "string" }, ruolo: { type: "string" } } } } },
};

export async function investigatore(schedaId: string, oggi = new Date()): Promise<string> {
  const s = await leggiScheda(schedaId, oggi);
  if (s.stato.codice !== "ANALIZZATA") throw new ErroreSchede(409, `La scheda è «${s.stato.nome}».`);
  if (!s.lead.website) throw new ErroreSchede(400, "Senza sito.");
  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_INDAGINE, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId } } });
  let costo = 0;
  try {
    const nome = nomePulito(s.lead.name);
    const zona = (s.lead.address ?? "").split(",").slice(-2).join(" ").replace(/\d{5}/g, " ").replace(/\s+/g, " ").trim();
    const sito = await pagineTitolare(s.lead.website);
    let google: Fonte[] = [];
    if (dataForSeoConfigurato()) {
      const [a, b] = await Promise.all([
        cercaSuGoogle(`"${nome}" ${zona} titolare OR amministratore OR fondatore`),
        cercaSuGoogle(`site:linkedin.com/in "${nome}"`),
      ]);
      google = await indirizziVeri([...a.fonti, ...b.fonti]);
      costo += a.costo + b.costo;
    }
    const fonti = [...sito, ...google];
    const ai = await chiediJSON<{ persone: { nome: string; ruolo: string }[] }>({
      sistema: SISTEMA_TITOLARE,
      testo: `AZIENDA: ${s.lead.name}\nINDIRIZZO: ${s.lead.address ?? "non noto"}\n\nFONTI:\n${fonti.map((f, i) => `[${i + 1}] ${f.url}\n${f.titolo}\n${f.testo}`).join("\n\n")}`,
      schema: SCHEMA_TITOLARE,
    });
    costo += ai.costCents;
    let t = titolareDaFonti(ai.dati.persone ?? [], fonti, s.lead.name);
    // Una fonte sola fuori dal sito: una ricerca sul nome della persona può portare la seconda (il suo LinkedIn).
    if (t && t.fonti.length < 2 && !t.dalSito && dataForSeoConfigurato()) {
      const c = await cercaSuGoogle(`"${t.nome}" site:linkedin.com/in`);
      costo += c.costo;
      t = titolareDaFonti([{ nome: t.nome, ruolo: t.ruolo }], [...fonti, ...(await indirizziVeri(c.fonti))], s.lead.name) ?? t;
    }

    // L'indirizzo email dal sito: serve al primo contatto.
    const email = sceltaEmail(emailNelleFonti(sito.map((f) => f.testo)), s.lead.website, t?.nome ?? null);
    if (email) {
      const l = await db.lead.findUnique({ where: { id: s.leadId }, select: { email: true } });
      if (!l?.email) await db.lead.update({ where: { id: s.leadId }, data: { email } });
    }

    let esito: string;
    if (!t && email) {
      // v3.147: chi decide non si trova, ma l'azienda ha un indirizzo: si scrive all'azienda, senza nome.
      await aggiungiPasso(schedaId, "SENZA_TITOLARE", { chi: "investigatore", nota: `Chi decide non si trova (sito e Google): si scrive a ${email}.` });
      esito = "titolare non trovato: si scrive all'azienda";
    } else if (!t) {
      esito = "titolare non trovato";
    } else {
      const letto = oggi.toISOString();
      const fontiScheda = (t.fonti.length ? t.fonti : [{ url: sito[0].url, cosa: "nome dell'azienda" }]).map((f) => ({ url: f.url, cosa: f.cosa, letto_il: letto }));
      await aggiornaScheda(schedaId, "titolare", {
        nome: t.nome,
        ruolo: t.ruolo,
        fonti: fontiScheda,
        ...(t.linkedin ? { social: [{ social: "linkedin", url: t.linkedin, letto_il: letto }] } : {}),
      }, "investigatore");
      if (fontiScheda.length >= 2 && new Set(fontiScheda.map((f) => f.url)).size >= 2) {
        await aggiungiPasso(schedaId, "TITOLARE_DUE_FONTI", { chi: "investigatore" });
        esito = `${t.nome} (${t.ruolo}), due fonti`;
      } else {
        await aggiungiPasso(schedaId, "TITOLARE_UNA_FONTE", { chi: "investigatore" });
        if (t.dalSito) {
          await aggiungiPasso(schedaId, "TITOLARE_CONFERMATO", { chi: "regola", nota: "Lo dice il sito dell'azienda, con il ruolo (o il nome è nel nome dell'azienda)." });
          esito = `${t.nome} (${t.ruolo}), confermato dal sito`;
        } else {
          esito = `${t.nome} (${t.ruolo}), una fonte sola: da verificare`;
        }
      }
    }
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo, error: t ? null : esito } });
    return `${esito}${email ? ` · email ${email}` : " · nessuna email sul sito"}`;
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: e.slice(0, 500) } });
    throw err;
  }
}

// ─── 5. Primo contatto ──────────────────────────────────────────────────────

interface Bozza {
  oggetto: string;
  testo: string;
}

const SISTEMA_MESSAGGIO = `${REGOLE_COMUNI}

Scrivi la PRIMA mail di Alessio Loi al titolare di un'azienda che non lo conosce. Scopo: una call di 20 minuti.
Struttura, in poche righe (massimo 120 parole), dando del lei:
1. Saluto con il nome di battesimo ("Buongiorno Mario,") e chi è Alessio in mezza riga: Alessio Loi di Karalisweb, a Cagliari; aiuta le aziende a farsi scegliere anche da chi non le conosce.
2. Il problema notato sul suo sito, detto in modo concreto e rispettoso, con il dettaglio che lo dimostra.
3. Il caso simile: con quale azienda e di che settore Karalisweb ha lavorato proprio su questo punto, in una frase. Non inventare risultati né numeri, non raccontare i piani interni del cliente (date, documenti): basta dire che è lo stesso punto su cui ha lavorato con loro.
4. Cosa vorrebbe dire per lui (la soluzione), in una frase.
5. La proposta: parlarne 20 minuti, con il link al calendario scritto per intero.
6. Firma: "Alessio Loi — Karalisweb".
Forma: i testi del problema e della soluzione che ricevi possono dare del "voi": riscrivili dando del lei. Dai sempre del lei al titolare (mai "voi" e "lei" mischiati: per l'azienda "la sua azienda", "il suo sito"); paragrafi brevi separati da una riga vuota.
Vietato: parole interne come "Documento Strategico", "Metodo", "piano", "brand check"; offrire qualcosa di gratuito (analisi, consulenza, audit, regali), "senza impegno", toni da venditore, punti esclamativi, segnaposto tra parentesi.
L'oggetto è breve e concreto, con il nome dell'azienda, senza parole da pubblicità.`;
const SCHEMA_MESSAGGIO: Schema = { type: "object", required: ["oggetto", "testo"], properties: { oggetto: { type: "string" }, testo: { type: "string" } } };

async function scriviMessaggio(d: {
  azienda: string;
  titolare: string | null;
  difetto: string;
  soluzione: string | null;
  caso: { azienda: string | null; settore: string | null; difetto: string; risultato: string } | null;
  link: string;
}): Promise<{ bozza: Bozza; costo: number }> {
  let ultimoMotivo = "";
  let costo = 0;
  for (let tentativo = 0; tentativo < 2; tentativo++) {
    const ai = await chiediJSON<Bozza>({
      sistema: SISTEMA_MESSAGGIO,
      testo: [
        `AZIENDA: ${nomePulito(d.azienda)}`,
        d.titolare ? `TITOLARE: ${d.titolare} (saluto: ${nomeDiBattesimo(d.titolare)})` : `TITOLARE: non si sa chi è. La mail va all'indirizzo dell'azienda: saluto "Buongiorno," e una riga che chiede di girarla al titolare.`,
        `PROBLEMA NOTATO SUL SUO SITO: ${d.difetto}`,
        d.soluzione ? `SOLUZIONE PER LUI: ${d.soluzione}` : null,
        d.caso ? `CASO SIMILE: ${d.caso.azienda ?? "un cliente"} (${d.caso.settore ?? "settore simile"}). Il problema che aveva: ${d.caso.difetto} Cosa è stato fatto: ${d.caso.risultato}` : null,
        `LINK AL CALENDARIO: ${d.link}`,
        ultimoMotivo ? `ATTENZIONE: la versione di prima era sbagliata (${ultimoMotivo}). Correggi.` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      schema: SCHEMA_MESSAGGIO,
      maxTokens: 1500,
    });
    costo += ai.costCents;
    const testo = ai.dati.testo.trim();
    const motivo = messaggioValido(`${ai.dati.oggetto}\n${testo}`, d.link);
    if (!motivo) return { bozza: { oggetto: ai.dati.oggetto.trim(), testo }, costo };
    ultimoMotivo = motivo;
  }
  throw new ErroreSchede(422, `Il messaggio non va bene neanche al secondo tentativo: ${ultimoMotivo}.`);
}

/** Quanti primi messaggi sono partiti oggi (Roma). */
async function mandatiOggi(oggi: Date): Promise<number> {
  const runs = await db.agentRun.findMany({ where: { agent: AGENTE_CONTATTO, status: "FATTO", startedAt: { gte: new Date(oggi.getTime() - giorni(1.5)) } }, select: { startedAt: true } });
  const giorno = oraDiRoma(oggi).data;
  return runs.filter((r) => r.startedAt && oraDiRoma(r.startedAt).data === giorno).length;
}

/**
 * Scrive e manda il primo messaggio di una scheda approvata. `prova`: scrive la bozza ma non manda (per controllare).
 */
export async function primoContatto(schedaId: string, oggi = new Date(), opz: { prova?: boolean } = {}): Promise<EsitoGiro["contattate"][number]> {
  const s = await leggiScheda(schedaId, oggi);
  if (!["IN_RISCALDAMENTO", "VIA_BNI", "PRONTA_CONTATTO"].includes(s.stato.codice)) throw new ErroreSchede(409, `La scheda è «${s.stato.nome}».`);
  if (!s.personaId) throw new ErroreSchede(409, "Manca la persona a cui scrivere.");
  if (!s.difetto) throw new ErroreSchede(409, "Manca il problema.");
  const lead = await db.lead.findUnique({ where: { id: s.leadId }, select: { email: true, unsubscribed: true, name: true } });
  if (lead?.unsubscribed) throw new ErroreSchede(403, "Si è disiscritto: non si scrive.");
  if (!lead?.email) throw new ErroreSchede(409, "Nessun indirizzo email sul sito.");
  const { testi } = await caricaConfig();
  const link = testi.linkCalendario.trim();
  if (!link) throw new ErroreSchede(409, "Manca il link al calendario (Impostazioni di Passi di oggi).");

  const caso = s.difettoRisolto
    ? await db.difettoRisolto.findUnique({ where: { id: s.difettoRisolto.id }, select: { difetto: true, risultato: true, casoStudio: { select: { aziendaNome: true, settore: true, titolo: true } } } })
    : null;
  const soluzione = s.soluzione ?? s.difettoRisolto?.soluzione ?? null;

  const run = await db.agentRun.create({ data: { leadId: s.leadId, agent: AGENTE_CONTATTO, status: "IN_CORSO", attempts: 1, startedAt: new Date(), input: { schedaId, prova: !!opz.prova } } });
  try {
    const { bozza, costo } = await scriviMessaggio({
      azienda: s.lead.name,
      titolare: s.titolareNome,
      difetto: s.difetto,
      soluzione,
      caso: caso ? { azienda: caso.casoStudio.aziendaNome ?? caso.casoStudio.titolo, settore: caso.casoStudio.settore, difetto: caso.difetto, risultato: caso.risultato } : null,
      link,
    });
    await aggiornaScheda(schedaId, "contatto", { bozza_messaggio: `Oggetto: ${bozza.oggetto}\n\n${bozza.testo}` }, AGENTE_CONTATTO);
    const esito = { scheda: schedaId, azienda: s.lead.name, titolare: s.titolareNome ?? null, email: lead.email, perche: s.difetto, caso: caso?.casoStudio.aziendaNome ?? null, soluzione };
    if (opz.prova) {
      await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), costCents: costo, error: "prova: bozza scritta, non mandata" } });
      return esito;
    }
    const invio = await mandaOutreach(lead.email, bozza.oggetto, bozza.testo, s.leadId, { inInviata: true });
    if (!invio.inviata) throw new ErroreSchede(502, "La mail non è partita (server di posta): si riprova al prossimo giro.");
    const quando = new Date();
    await db.interazione.create({
      data: { personaId: s.personaId, tipo: "RICHIESTA_CALL", piattaforma: "email", quando, testo: `${bozza.oggetto}\n\n${bozza.testo}`, registrataDa: "crm", chiave: chiaveInterazione(s.personaId, "RICHIESTA_CALL", null, quando) },
    });
    await db.activity.create({ data: { leadId: s.leadId, type: "EMAIL_OUTREACH", notes: `[Schede] Primo contatto a ${lead.email}: ${s.difetto}`, createdBy: "crm_auto" } });
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FATTO", finishedAt: new Date(), costCents: costo } });
    return esito;
  } catch (err) {
    const e = err instanceof Error ? err.message : String(err);
    await db.agentRun.update({ where: { id: run.id }, data: { status: "FALLITO", finishedAt: new Date(), error: e.slice(0, 500) } });
    throw err;
  }
}

// ─── 6. Risposte ────────────────────────────────────────────────────────────

/** Le risposte alle mail del primo contatto: le segna sul titolare e avvisa Alessio. Sola lettura della posta. */
export async function risposteSchede(oggi = new Date()): Promise<number> {
  const inviate = await db.interazione.findMany({
    where: { tipo: "RICHIESTA_CALL", piattaforma: "email", registrataDa: "crm", quando: { gte: new Date(oggi.getTime() - giorni(45)) }, persona: { fonte: "scheda" } },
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
          `${i.persona.nome} (${i.persona.aziendaNome ?? ""}) ha risposto alla mail del primo contatto:\n\n${testo.slice(0, 1500)}\n\nLa trovi nella tua posta, attaccata alla mail mandata dal CRM.`,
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

function riassunto(g: EsitoGiro): string {
  const base = process.env.NEXTAUTH_URL || "https://crm.karalisweb.it";
  const righe = g.contattate.map(
    (c, i) =>
      `${i + 1}. ${c.azienda} — ${c.titolare ?? "titolare"} (${c.email})\n   Perché: ${c.perche}\n   Caso simile: ${c.caso ?? "—"}\n   Soluzione proposta: ${c.soluzione ?? "—"}\n   Scheda: ${base}/schede/${c.scheda}`,
  );
  return `Il CRM ha scritto il primo messaggio a ${g.contattate.length} ${g.contattate.length === 1 ? "azienda" : "aziende"}. Le copie sono nella tua Posta inviata: le risposte arrivano lì e il CRM ti avvisa.\n\n${righe.join("\n\n")}`;
}

/** Un giro della catena. `prova`: fa tutto tranne mandare le mail (le bozze restano sulle schede). */
export async function giroSchede(oggi = new Date(), opz: { prova?: boolean; senzaRicerca?: boolean } = {}): Promise<EsitoGiro> {
  const g: EsitoGiro = { nuoveSchede: 0, analizzate: [], titolari: [], approvate: 0, contattate: [], risposte: 0, saltati: [], errori: [] };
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

  // 1. Ricercatore
  if (!opz.senzaRicerca) g.nuoveSchede = (await passo("ricercatore", undefined, () => ricercatore(oggi))) ?? 0;

  // 2. Analista
  const giaAnalizzate = await tentateDiRecente("analista_scheda", oggi);
  for (const id of await schedeIn("TROVATA", oggi, giaAnalizzate, LIMITI_CATENA.analisiPerGiro)) {
    const r = await passo("analista", id, () => analizzaScheda(id, "analista"));
    if (r) {
      g.analizzate.push({ scheda: id, azienda: r.azienda, esito: r.esito === "analizzata" ? `problema: ${r.difetto}` : "scartata: nessun problema risolvibile" });
      continue;
    }
    // Sito morto o senza testo: per questa tattica l'azienda non serve, si scarta con il motivo (non torna).
    const ultimo = g.errori.at(-1);
    if (ultimo?.scheda === id && (SITO_MORTO.test(ultimo.errore) || SITO_ILLEGGIBILE.test(ultimo.errore))) {
      const nota = SITO_MORTO.test(ultimo.errore) ? `Il sito non risponde: ${ultimo.errore}` : `Il sito non ha testo leggibile, neanche col browser.`;
      const ok = await passo("scarto sito", id, () => aggiungiPasso(id, "SCARTATA", { motivo: "FUORI_PROFILO", nota: nota.slice(0, 300), chi: "analista" }));
      if (ok) {
        g.errori.pop();
        g.analizzate.push({ scheda: id, azienda: (await leggiScheda(id, oggi)).lead.name, esito: `scartata: ${nota.slice(0, 120)}` });
      }
    }
  }

  // 3. Investigatore
  const giaIndagate = await tentateDiRecente(AGENTE_INDAGINE, oggi);
  for (const id of await schedeIn("ANALIZZATA", oggi, giaIndagate, LIMITI_CATENA.indaginiPerGiro)) {
    const r = await passo("investigatore", id, () => investigatore(id, oggi));
    if (r) g.titolari.push({ scheda: id, azienda: (await leggiScheda(id, oggi)).lead.name, esito: r });
  }

  // 4. Approvazione automatica
  for (const id of await schedeIn("TITOLARE_TROVATO", oggi, new Set(), 50)) {
    const ok = await passo("approvazione", id, () => decidiScheda(id, true, { chi: "regola", nota: "Approvata in automatico: problema abbinato a un caso studio e titolare confermato." }));
    if (ok) g.approvate++;
  }

  // 5. Primo contatto
  if (!opz.prova && process.env.SCHEDE_CONTATTO_SPENTO === "1") g.saltati.push("primo contatto spento (SCHEDE_CONTATTO_SPENTO=1)");
  else if (!opz.prova && !orarioDiInvio(oggi)) g.saltati.push("fuori orario: i messaggi partono nei feriali dalle 9 alle 18");
  else {
    let rimasti = opz.prova ? LIMITI_CATENA.messaggiAlGiorno : messaggiRimasti(await mandatiOggi(oggi));
    const giaContattate = await tentateDiRecente(AGENTE_CONTATTO, oggi);
    const pronte = [
      ...(await schedeIn("PRONTA_CONTATTO", oggi, giaContattate, 20)),
      ...(await schedeIn("IN_RISCALDAMENTO", oggi, giaContattate, 20)),
      ...(await schedeIn("VIA_BNI", oggi, giaContattate, 20)),
    ];
    for (const id of pronte) {
      if (rimasti <= 0) {
        g.saltati.push("raggiunti i messaggi di oggi");
        break;
      }
      const r = await passo("primo contatto", id, () => primoContatto(id, oggi, { prova: opz.prova }));
      if (r) {
        g.contattate.push(r);
        rimasti--;
      }
    }
  }

  // 6. Risposte
  g.risposte = (await passo("risposte", undefined, () => risposteSchede(oggi))) ?? 0;

  await db.agentRun.create({
    data: { agent: "giro_schede", status: g.errori.length ? "FALLITO" : "FATTO", attempts: 1, startedAt: oggi, finishedAt: new Date(), error: g.errori.length ? JSON.stringify(g.errori).slice(0, 500) : null, input: { prova: !!opz.prova, contattate: g.contattate.length, nuove: g.nuoveSchede } },
  });
  if (g.contattate.length && !opz.prova) {
    await sendInternalEmail(`Schede: il CRM ha scritto a ${g.contattate.length} ${g.contattate.length === 1 ? "azienda" : "aziende"}`, riassunto(g)).catch(() => false);
  }
  return g;
}

export { AGENTE_CONTATTO, AGENTE_INDAGINE, AGENTE_RISPOSTE };
