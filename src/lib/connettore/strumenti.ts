/**
 * v3.141 — Le operazioni del connettore (PROGETTO-ACQUISIZIONE-FUORI-BNI.md, cap. 5).
 *
 * Ogni operazione usa le stesse funzioni della pagina "Passi di oggi" (src/lib/acquisizione/server.ts): una regola
 * sola, nessuna scrittura a mano. Gli agenti leggono i social e scrivono qui; cliccare sui social resta di Alessio.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  aggiungiPersona,
  caricaFlusso,
  caricaIstruzioni,
  contatoreSettimana,
  ErroreAcquisizione,
  oggiAcquisizione,
  proponiBozza,
  registraInterazione,
  salvaIstruzioni,
} from "@/lib/acquisizione/server";
import { MOTIVI_USCITA, NOMI_MOTIVO, statoPersona, TIPI } from "@/lib/acquisizione/stato";
import {
  aggiornaScheda,
  aggiungiPasso,
  creaScheda,
  decidiScheda,
  elencoDifettiRisolti,
  ErroreSchede,
  fontiDi,
  leggiScheda,
  listaDelMattinoSchede,
  schedePerStato,
  titolariDaScaldare,
  SEZIONI,
  socialDi,
} from "@/lib/schede/server";
import { ESITI, MOTIVI_SCARTO, NOMI_MOTIVO_SCHEDA, NOMI_VOCE, VOCI } from "@/lib/schede/stato";

/** Un errore di chi chiede: si dice così com'è (non è un guasto del CRM). */
export class Detto extends Error {}

/** Quanti profili al giorno si danno da leggere (cap. 7: "max 20 profili al giorno, mai liste intere"). */
export const PROFILI_AL_GIORNO = 20;

/** Quanto testo delle istruzioni sta in una risposta: le lezioni sono lunghe (176 mila caratteri all'import). */
export const PEZZO_ISTRUZIONI = 60_000;

/** Le ultime lezioni (le più recenti stanno in fondo), tagliate a righe intere. */
export function ultimeRighe(testo: string, max = PEZZO_ISTRUZIONI): { testo: string; tolti: number } {
  if (testo.length <= max) return { testo, tolti: 0 };
  const coda = testo.slice(testo.length - max);
  const a = coda.indexOf("\n");
  const pulita = a >= 0 ? coda.slice(a + 1) : coda;
  return { testo: pulita, tolti: testo.length - pulita.length };
}

/** Le interazioni che un agente può registrare: quello che legge sui social. Call fatta e cliente restano di Alessio. */
const TIPI_DELL_AGENTE = TIPI.filter((t) => t !== "CALL_FATTA" && t !== "CLIENTE" && t !== "USCITA");

const testo = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const obbligatorio = (arg: Record<string, unknown>, k: string) => {
  const v = testo(arg[k]);
  if (!v) throw new Detto(`Manca «${k}».`);
  return v;
};
const quandoDa = (v: unknown): Date | undefined => {
  const t = testo(v);
  if (!t) return undefined;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(t) ? `${t}T12:00:00+01:00` : t);
  if (Number.isNaN(d.getTime())) throw new Detto(`Data non valida: ${t} (usa AAAA-MM-GG o ISO).`);
  return d > new Date() ? new Date() : d;
};

const proprieta = (p: Record<string, { type: string; description: string; enum?: readonly string[] }>, richieste: string[] = []) => ({
  type: "object",
  properties: p,
  required: richieste,
  additionalProperties: false,
});
const S = (description: string) => ({ type: "string", description });

const STRUMENTI = [
  {
    name: "inizio_giro",
    title: "Inizio giro",
    description: "Da chiamare per prima. L'agente si presenta: il CRM apre il giro e risponde con le istruzioni dell'agente (procedura, stile, lezioni) e i numeri di oggi.",
    inputSchema: proprieta({ agente: S("Il nome dell'agente, es. «commenti» (lettura LinkedIn e bozze dei commenti) o «ricerca»") }, ["agente"]),
  },
  {
    name: "leggi_istruzioni",
    title: "Leggi le istruzioni",
    description: `Un campo delle istruzioni di un agente, a pezzi da ${PEZZO_ISTRUZIONI.toLocaleString("it-IT")} caratteri (parte 1 = l'inizio). Serve per le lezioni più vecchie, che inizio_giro non manda tutte.`,
    inputSchema: proprieta({ agente: S("Il nome dell'agente"), campo: S("procedura, stile o lezioni"), parte: { type: "number", description: "Quale pezzo, da 1" } }, ["agente", "campo"]),
  },
  {
    name: "fine_giro",
    title: "Fine giro",
    description: "Chiude il giro: cosa si è fatto (es. «18 profili letti, 3 risposte, 6 bozze») ed eventuali errori, completi.",
    inputSchema: proprieta({ giro_id: S("L'id avuto da inizio_giro"), riassunto: S("Cosa si è fatto, in poche righe"), errori: S("Gli errori, completi (vuoto se nessuno)") }, ["giro_id", "riassunto"]),
  },
  {
    name: "profili_da_controllare",
    title: "Profili da controllare",
    description: `Le persone da leggere oggi sui social, scelte dal CRM (prima chi è più vicino alla call), al massimo ${PROFILI_AL_GIORNO}. Per ognuna: profilo, stato, cosa aspettarsi e i post già visti (da non riproporre).`,
    inputSchema: proprieta({}),
  },
  {
    name: "cerca",
    title: "Cerca una persona",
    description: "Cerca nel CRM per nome, azienda o profilo LinkedIn (anche solo lo slug). Da usare sempre prima di aggiungere una persona.",
    inputSchema: proprieta({ testo: S("Nome, azienda o link/slug del profilo") }, ["testo"]),
  },
  {
    name: "leggi_persona",
    title: "Leggi una persona",
    description: "Tutto su una persona: dati, stato calcolato, interazioni in ordine e bozze aperte.",
    inputSchema: proprieta({ persona_id: S("L'id della persona") }, ["persona_id"]),
  },
  {
    name: "aggiungi_persona",
    title: "Aggiungi una persona",
    description: "Aggiunge una persona al flusso (chi decide in una PMI, trovata dall'agente). Se il profilo LinkedIn c'è già, riusa quella. I membri BNI sono rifiutati.",
    inputSchema: proprieta(
      {
        nome: S("Nome e cognome"),
        ruolo: S("Ruolo · azienda, come sul profilo"),
        azienda: S("Nome dell'azienda"),
        linkedin: S("Link del profilo LinkedIn"),
        instagram: S("Link del profilo Instagram"),
        facebook: S("Link del profilo Facebook"),
        social_principale: { type: "string", description: "Dove pubblica di più", enum: ["linkedin", "instagram", "facebook"] },
        collegato: { type: "boolean", description: "Già collegato ad Alessio su LinkedIn (1° grado)" },
        note: S("Perché è in target: settore, zona, dimensione, attività sui social"),
      },
      ["nome"],
    ),
  },
  {
    name: "registra_interazione",
    title: "Registra un'interazione",
    description:
      "Registra quello che si è visto sui social: RISPOSTA_A_COMMENTO (con post_url e il testo della risposta), COLLEGAMENTO_ACCETTATO, ISCRIZIONE (newsletter), RISPOSTA_INVITO; oppure, se si vede che Alessio l'ha fatto, COMMENTO, COLLEGAMENTO_CHIESTO, INVITO_MANDATO, SEGUITO. Non si duplica: la stessa cosa registrata due volte conta una.",
    inputSchema: proprieta(
      {
        persona_id: S("L'id della persona"),
        tipo: { type: "string", description: "Cosa è successo", enum: TIPI_DELL_AGENTE },
        post_url: S("Il post (per commenti e risposte)"),
        testo: S("Il testo (es. la risposta che ha scritto)"),
        quando: S("Quando (AAAA-MM-GG o ISO); se manca, adesso"),
        piattaforma: { type: "string", description: "Dove", enum: ["linkedin", "instagram", "facebook"] },
      },
      ["persona_id", "tipo"],
    ),
  },
  {
    name: "esci",
    title: "Fai uscire una persona",
    description: "Toglie una persona dal flusso, con il motivo (es. non è chi decide, azienda fuori target). La storia resta.",
    inputSchema: proprieta(
      { persona_id: S("L'id della persona"), motivo: { type: "string", description: "Il motivo", enum: MOTIVI_USCITA }, nota: S("Due parole sul perché") },
      ["persona_id", "motivo"],
    ),
  },
  {
    name: "proponi_commento",
    title: "Proponi un commento",
    description: "Lascia la bozza di un commento a un post nuovo della persona: la pubblica Alessio dalla pagina «Passi di oggi». Lo stesso post non si ripropone.",
    inputSchema: proprieta(
      { persona_id: S("L'id della persona"), post_url: S("Il link del post"), estratto: S("Di cosa parla il post, 1-2 frasi"), testo: S("Il commento, nello stile di Alessio") },
      ["persona_id", "post_url", "testo"],
    ),
  },
  {
    name: "proponi_messaggio",
    title: "Proponi un messaggio",
    description: "Lascia un messaggio scritto per quella persona: la richiesta di call (CALL, con il link al calendario) o l'invito (INVITO). Prende il posto del testo fisso nella coda di Alessio.",
    inputSchema: proprieta({ persona_id: S("L'id della persona"), tipo: { type: "string", description: "Quale messaggio", enum: ["CALL", "INVITO"] }, testo: S("Il messaggio") }, ["persona_id", "tipo", "testo"]),
  },
  {
    name: "coda_di_oggi",
    title: "Coda di oggi",
    description: "I passi di Alessio di oggi (richieste di call, inviti, collegamenti, commenti, segui), chi aspetta una risposta e quante persone ci sono per stato.",
    inputSchema: proprieta({}),
  },
  {
    name: "conteggi_settimana",
    title: "Conteggi della settimana",
    description: "Richieste di call fatte su obiettivo, risposte, call fissate e fatte, usciti per silenzio.",
    inputSchema: proprieta({}),
  },
  {
    name: "aggiungi_lezione",
    title: "Aggiungi una lezione",
    description: "Aggiunge una riga alle lezioni dell'agente (cosa si è imparato dalle correzioni di Alessio): la leggerà al prossimo inizio_giro.",
    inputSchema: proprieta({ agente: S("Il nome dell'agente, es. «commenti»"), lezione: S("La lezione, una riga") }, ["agente", "lezione"]),
  },
  // ─── v3.143: la scheda azienda (catena di agenti, PROGETTO-CATENA-SCHEDE-AZIENDA.md) ───
  {
    name: "crea_scheda",
    title: "Crea una scheda azienda",
    description: "Crea la scheda di un'azienda (stato «Trovata»). Niente doppioni: se c'è già (P.IVA, scheda Maps, sito, nome + città) risponde con quella. Franchising e concorrenti del cliente nascono scartati «fuori profilo».",
    inputSchema: proprieta(
      {
        nome: S("Ragione sociale"),
        sito: S("Sito"),
        partita_iva: S("Partita IVA (11 cifre)"),
        indirizzo: S("Indirizzo, con la città"),
        settore: S("Settore"),
        telefono: S("Telefono"),
        maps_url: S("Scheda Google Maps"),
        place_id: S("Place ID di Google"),
        voto: { type: "number", description: "Voto medio su Google" },
        recensioni: { type: "number", description: "Numero di recensioni su Google" },
        caso_studio_id: S("Il caso studio di riferimento (id)"),
      },
      ["nome"],
    ),
  },
  {
    name: "leggi_scheda",
    title: "Leggi una scheda azienda",
    description: "Tutta la scheda: azienda, dimensione, osservazioni con fonte e data, difetto e caso abbinato, titolare con le fonti, passi, interazioni del titolare e lo stato calcolato.",
    inputSchema: proprieta({ scheda_id: S("L'id della scheda") }, ["scheda_id"]),
  },
  {
    name: "aggiorna_scheda",
    title: "Aggiorna una sezione della scheda",
    description: `Aggiorna una sezione: ${SEZIONI.join(", ")}. Ogni dato vuole la fonte (indirizzo della pagina) e la data di lettura, sennò viene rifiutato; un dato che manca si lascia vuoto, mai dedotto. Campi in «dati»: azienda {partita_iva, caso_studio_id, profilo}; dimensione {fatturato, dipendenti, fonte, letto_il}; osservazione {voce: ${VOCI.join("|")}, esito: ${ESITI.join("|")}, dettaglio, fonte, letto_il}; analisi {difetto, soluzione, difetto_risolto_id, concorrente {nome, voto, recensioni, fonte, letto_il}}; titolare {nome, ruolo, fonti [{url, cosa, letto_il}], social [{social, url, di: titolare|azienda, ultimo_post, controllato, letto_il}]} (il nome mai dall'email o dal nome dell'azienda); social {social [{social, url, di, ultimo_post, controllato, letto_il}]} (anche dopo l'approvazione: l'ultimo post guardato nel giro dei commenti; si unisce per indirizzo); contatto {bozza_messaggio, social}. Lo stato non cambia: per quello c'è passo_scheda.`,
    inputSchema: {
      type: "object",
      properties: { scheda_id: S("L'id della scheda"), sezione: { type: "string", description: "La sezione", enum: SEZIONI }, dati: { type: "object", description: "I campi della sezione (vedi descrizione)" } },
      required: ["scheda_id", "sezione", "dati"],
      additionalProperties: false,
    },
  },
  {
    name: "passo_scheda",
    title: "Fai avanzare una scheda",
    description: "Aggiunge un passo, se le regole lo ammettono: ANALIZZATA (serve un difetto abbinato a un difetto risolto con risultato e un'osservazione con fonte sulla stessa voce), TITOLARE_UNA_FONTE, TITOLARE_DUE_FONTI (due pagine diverse e concordi), SCARTATA (con motivo). Approvare è di Alessio (decidi_scheda).",
    inputSchema: proprieta(
      {
        scheda_id: S("L'id della scheda"),
        passo: { type: "string", description: "Il passo", enum: ["ANALIZZATA", "TITOLARE_UNA_FONTE", "TITOLARE_DUE_FONTI", "SCARTATA"] },
        motivo: { type: "string", description: "Per SCARTATA", enum: MOTIVI_SCARTO },
        nota: S("Due parole sul perché"),
        agente: S("Chi lo fa (nome dell'agente)"),
      },
      ["scheda_id", "passo"],
    ),
  },
  {
    name: "schede_per_stato",
    title: "Schede per stato",
    description: "Quante schede ci sono in ogni stato e quali (id, azienda), più i motivi di scarto contati. Con «stato» solo quello.",
    inputSchema: proprieta({ stato: S("Un codice di stato, es. TROVATA, ANALIZZATA, DA_VERIFICARE, TITOLARE_TROVATO, IN_RISCALDAMENTO, VIA_BNI, PRONTA_CONTATTO") }),
  },
  {
    name: "decidi_scheda",
    title: "Approva o scarta una scheda (Alessio)",
    description: "Solo quando lo dice Alessio. Sì: il titolare diventa una persona del CRM e la scheda va in riscaldamento (o via BNI se non è attivo sui social). Da verificare: «conferma_titolare» dopo che Alessio ha guardato il profilo. No: serve il motivo.",
    inputSchema: proprieta(
      {
        scheda_id: S("L'id della scheda"),
        decisione: { type: "string", description: "si, no o conferma_titolare", enum: ["si", "no", "conferma_titolare"] },
        motivo: { type: "string", description: "Per «no»", enum: MOTIVI_SCARTO },
        nota: S("Il perché, con le parole di Alessio"),
      },
      ["scheda_id", "decisione"],
    ),
  },
  {
    name: "lista_del_mattino",
    title: "Lista del mattino (schede)",
    description: "Il lavoro di Alessio di oggi sulle schede, in ordine (messaggi, titolari da scaldare, schede da approvare, titolari da verificare), dentro il tetto di minuti; dice quante voci sono rimandate.",
    inputSchema: proprieta({}),
  },
  {
    name: "difetti_risolti",
    title: "Difetti risolti dai casi studio",
    description: "Per ogni caso studio attivo: i difetti che ha risolto, con la voce della lista di controllo, la soluzione (cosa cambiare nel sito) e il risultato documentato. Un difetto vale solo se è qui.",
    inputSchema: proprieta({}),
  },
] as const;

export function elencoStrumenti() {
  return STRUMENTI.map((s) => ({ ...s, annotations: { readOnlyHint: ["profili_da_controllare", "cerca", "leggi_persona", "coda_di_oggi", "conteggi_settimana", "leggi_scheda", "schede_per_stato", "lista_del_mattino", "difetti_risolti"].includes(s.name) } }));
}

const ggmm = (d: Date) => d.toISOString().slice(0, 10);

async function personaOErrore(id: unknown) {
  const personaId = testo(id);
  if (!personaId) throw new Detto("Manca «persona_id».");
  const p = await db.persona.findUnique({
    where: { id: personaId },
    select: {
      id: true,
      nome: true,
      ruolo: true,
      aziendaNome: true,
      linkedinUrl: true,
      facebookUrl: true,
      instagramUrl: true,
      socialPrincipale: true,
      gradoLinkedin: true,
      fonte: true,
      note: true,
      bniMembroId: true,
      interazioni: { select: { tipo: true, quando: true, esito: true, postUrl: true, testo: true, registrataDa: true }, orderBy: { quando: "asc" } },
      bozze: { where: { stato: "DA_PUBBLICARE" }, select: { id: true, tipo: true, postUrl: true, testo: true, createdAt: true } },
    },
  });
  if (!p) throw new Detto(`Persona ${personaId} non trovata: usa «cerca».`);
  return p;
}

/** Esegue un'operazione per chi è entrato con il connettore. */
export async function esegui(ctx: { userId: string }, nome: string, arg: Record<string, unknown>): Promise<unknown> {
  try {
    return await eseguiDentro(ctx, nome, arg);
  } catch (e) {
    if (e instanceof ErroreAcquisizione || e instanceof ErroreSchede) throw new Detto(e.message);
    throw e;
  }
}

async function eseguiDentro(ctx: { userId: string }, nome: string, arg: Record<string, unknown>): Promise<unknown> {
  const adesso = new Date();
  switch (nome) {
    case "inizio_giro": {
      const agente = obbligatorio(arg, "agente").toLowerCase();
      const run = await db.agentRun.create({
        data: { agent: `esterno:${agente}`, status: "IN_CORSO", attempts: 1, startedAt: adesso, input: { via: "connettore" } },
        select: { id: true },
      });
      const istruzioni = (await caricaIstruzioni())[agente] ?? null;
      const o = await oggiAcquisizione(adesso);
      // Le lezioni intere non stanno in una risposta: arrivano le più recenti, le altre con leggi_istruzioni.
      let daMandare: Record<string, string> | string = `Nessuna istruzione salvata per «${agente}»: lavora con le regole del connettore e chiedi ad Alessio.`;
      if (istruzioni) {
        const lezioni = ultimeRighe(istruzioni.lezioni ?? "");
        daMandare = { ...istruzioni, lezioni: lezioni.testo };
        if (lezioni.tolti) daMandare.lezioni_piu_vecchie = `Ci sono altri ${lezioni.tolti.toLocaleString("it-IT")} caratteri di lezioni più vecchie: leggi_istruzioni con campo «lezioni», parte 1, 2…`;
      }
      return {
        giro_id: run.id,
        oggi: ggmm(adesso),
        istruzioni: daMandare,
        numeri: { persone_nel_flusso: o.persone, per_stato: o.coda.perStato, passi_di_alessio_oggi: o.coda.passi.length, settimana: o.settimana },
        prossimo: "profili_da_controllare, poi registra_interazione / proponi_commento, infine fine_giro.",
      };
    }

    case "leggi_istruzioni": {
      const agente = obbligatorio(arg, "agente").toLowerCase();
      const campo = obbligatorio(arg, "campo");
      const tutto = (await caricaIstruzioni())[agente]?.[campo];
      if (typeof tutto !== "string") throw new Detto(`Nessun campo «${campo}» per «${agente}».`);
      const parti = Math.max(1, Math.ceil(tutto.length / PEZZO_ISTRUZIONI));
      const parte = Math.min(parti, Math.max(1, Math.floor(Number(arg.parte) || 1)));
      return { agente, campo, parte, parti, testo: tutto.slice((parte - 1) * PEZZO_ISTRUZIONI, parte * PEZZO_ISTRUZIONI) };
    }

    case "fine_giro": {
      const id = obbligatorio(arg, "giro_id");
      const run = await db.agentRun.findUnique({ where: { id }, select: { id: true, agent: true, input: true } });
      if (!run || !run.agent.startsWith("esterno:")) throw new Detto("Giro non trovato: serve l'id avuto da inizio_giro.");
      const errori = testo(arg.errori);
      const input = { ...((run.input as Record<string, unknown>) ?? {}), riassunto: testo(arg.riassunto) } as Prisma.InputJsonValue;
      await db.agentRun.update({ where: { id }, data: { status: errori ? "FALLITO" : "FATTO", finishedAt: adesso, error: errori, input } });
      return { ok: true, giro_id: id };
    }

    case "profili_da_controllare": {
      const persone = await caricaFlusso();
      const vivi = persone
        .map((p) => ({ p, stato: statoPersona(p, p.interazioni, adesso) }))
        // Chi non ha niente da far leggere (tocca ad Alessio, o la call è in calendario) non prende un posto dei 20.
        .filter((x) => !["USCITO", "CLIENTE", "PRONTO_CALL", "CALL_FISSATA", "PRONTO_VENDITA"].includes(x.stato.codice))
        .sort((a, b) => b.stato.numero - a.stato.numero || b.stato.risposte - a.stato.risposte || b.stato.commenti - a.stato.commenti || a.p.nome.localeCompare(b.p.nome));
      // v3.148: prima i titolari delle schede approvate da scaldare (tattica schede, punto 5), poi le persone del flusso.
      const daScheda = (await titolariDaScaldare(adesso)).slice(0, PROFILI_AL_GIORNO);
      const scelti = vivi.filter((x) => !daScheda.some((s) => s.personaId === x.p.id)).slice(0, PROFILI_AL_GIORNO - daScheda.length);
      const ids = [...daScheda.map((s) => s.personaId!), ...scelti.map((x) => x.p.id)];
      const da = new Date(adesso.getTime() - 45 * 86_400_000);
      const [visti, bozze] = await Promise.all([
        db.interazione.findMany({ where: { personaId: { in: ids }, postUrl: { not: null }, quando: { gte: da } }, select: { personaId: true, postUrl: true } }),
        db.bozzaCommento.findMany({ where: { personaId: { in: ids }, tipo: "COMMENTO", createdAt: { gte: da } }, select: { personaId: true, postUrl: true } }),
      ]);
      const postVisti = new Map<string, Set<string>>();
      for (const v of [...visti, ...bozze]) if (v.postUrl) postVisti.set(v.personaId, (postVisti.get(v.personaId) ?? new Set()).add(v.postUrl));
      const aspetta: Record<string, string> = {
        DA_COMMENTARE: "post nuovi da commentare; eventuali risposte ai commenti di Alessio",
        PRONTO_COLLEGAMENTO: "post nuovi; risposte ai commenti",
        COLLEGAMENTO_IN_ATTESA: "se ha accettato il collegamento; risposte ai commenti",
        PRONTO_INVITO: "post nuovi; risposte ai commenti",
        ATTESA_RISPOSTA: "se si è iscritto alla newsletter o ha risposto all'invito; risposte ai commenti",
        CALL_RICHIESTA: "se ha risposto alla richiesta di call",
      };
      const ultimo = (p: (typeof persone)[number], t: string) => [...p.interazioni].reverse().find((i) => i.tipo === t)?.quando ?? null;
      return {
        oggi: ggmm(adesso),
        limite: PROFILI_AL_GIORNO,
        nel_flusso_attivi: vivi.length,
        profili: [
          ...daScheda.map((s) => ({
            persona_id: s.persona!.id,
            scheda_id: s.id,
            pagine_azienda: socialDi(s.titolareSocial).filter((x) => x.di === "azienda").map((x) => ({ social: x.social, url: x.url, ultimo_post: x.ultimoPost ? ggmm(x.ultimoPost) : null, controllato: x.controllato })),
            nome: s.persona!.nome,
            azienda: s.lead.name,
            ruolo: s.titolareRuolo,
            linkedin: s.persona!.linkedinUrl,
            instagram: s.persona!.instagramUrl,
            facebook: s.persona!.facebookUrl,
            stato: "Scheda azienda: da scaldare",
            commenti: s.persona!.interazioni.filter((i) => i.tipo === "COMMENTO").length,
            risposte: s.persona!.interazioni.filter((i) => i.tipo === "RISPOSTA_A_COMMENTO").length,
            ultimo_commento: null,
            cosa_guardare:
              "Titolare di una scheda azienda: guarda i SUOI post e quelli delle pagine della sua azienda. Post nuovi → bozze di commento (in forma di domanda, con proponi_commento). Segni suoi → registra_interazione (RISPOSTA_A_COMMENTO, COLLEGAMENTO_ACCETTATO, MI_PIACE_RICEVUTO). Poi segna l'ultimo post di ogni profilo guardato con aggiorna_scheda (sezione social, scheda_id qui sopra): {social:[{social, url, di: titolare|azienda, ultimo_post: AAAA-MM-GG oppure vuoto, controllato: true, letto_il: oggi}]}. Se nessun profilo ha post negli ultimi 90 giorni la scheda va da sola «via BNI». Il problema notato sul suo sito, da NON citare nei commenti: " + (s.difetto ?? ""),
            post_gia_visti: [...(postVisti.get(s.persona!.id) ?? [])],
          })),
          ...scelti.map(({ p, stato }) => ({
          persona_id: p.id,
          nome: p.nome,
          azienda: p.aziendaNome,
          ruolo: p.ruolo,
          linkedin: p.linkedinUrl,
          instagram: p.instagramUrl,
          facebook: p.facebookUrl,
          stato: stato.nome,
          commenti: stato.commenti,
          risposte: stato.risposte,
          ultimo_commento: ultimo(p, "COMMENTO") ? ggmm(ultimo(p, "COMMENTO")!) : null,
          cosa_guardare: aspetta[stato.codice] ?? "",
          post_gia_visti: [...(postVisti.get(p.id) ?? [])],
        })),
        ],
      };
    }

    case "cerca": {
      const q = obbligatorio(arg, "testo");
      const slug = /\/in\/([^/?#]+)/i.exec(q)?.[1] ?? null;
      const parole = q.replace(/https?:\/\/\S+/g, " ").trim();
      const or: Prisma.PersonaWhereInput[] = [];
      if (slug) or.push({ linkedinUrl: { contains: `/in/${decodeURIComponent(slug)}`, mode: "insensitive" } });
      if (parole) {
        or.push({ nome: { contains: parole, mode: "insensitive" } }, { aziendaNome: { contains: parole, mode: "insensitive" } }, { linkedinUrl: { contains: parole, mode: "insensitive" } });
        or.push({ instagramUrl: { contains: parole, mode: "insensitive" } }, { facebookUrl: { contains: parole, mode: "insensitive" } });
      }
      const trovate = await db.persona.findMany({
        where: { OR: or },
        take: 20,
        select: {
          id: true,
          nome: true,
          ruolo: true,
          aziendaNome: true,
          linkedinUrl: true,
          instagramUrl: true,
          facebookUrl: true,
          socialPrincipale: true,
          gradoLinkedin: true,
          fonte: true,
          bniMembroId: true,
          interazioni: { select: { tipo: true, quando: true, esito: true } },
        },
      });
      return {
        trovate: trovate.map((p) => ({
          persona_id: p.id,
          nome: p.nome,
          azienda: p.aziendaNome,
          ruolo: p.ruolo,
          linkedin: p.linkedinUrl,
          instagram: p.instagramUrl,
          fonte: p.fonte,
          bni: !!p.bniMembroId || p.fonte === "bni",
          stato: p.interazioni.length ? statoPersona(p, p.interazioni, adesso).nome : "nessuna interazione",
        })),
      };
    }

    case "leggi_persona": {
      const p = await personaOErrore(arg.persona_id);
      const stato = statoPersona(p, p.interazioni, adesso);
      return {
        persona_id: p.id,
        nome: p.nome,
        ruolo: p.ruolo,
        azienda: p.aziendaNome,
        linkedin: p.linkedinUrl,
        instagram: p.instagramUrl,
        facebook: p.facebookUrl,
        fonte: p.fonte,
        note: p.note,
        stato: { codice: stato.codice, nome: stato.nome, commenti: stato.commenti, risposte: stato.risposte, collegato: stato.collegato, motivo: stato.motivo ? NOMI_MOTIVO[stato.motivo] : null },
        interazioni: p.interazioni.map((i) => ({ tipo: i.tipo, quando: i.quando.toISOString(), post: i.postUrl, testo: i.testo, esito: i.esito, da: i.registrataDa })),
        bozze_aperte: p.bozze.map((b) => ({ bozza_id: b.id, tipo: b.tipo, post: b.tipo === "COMMENTO" ? b.postUrl : null, testo: b.testo, del: ggmm(b.createdAt) })),
      };
    }

    case "aggiungi_persona": {
      const linkedin = testo(arg.linkedin);
      const r = await aggiungiPersona({
        nome: obbligatorio(arg, "nome"),
        ruolo: testo(arg.ruolo),
        aziendaNome: testo(arg.azienda),
        linkedinUrl: linkedin,
        instagramUrl: testo(arg.instagram),
        facebookUrl: testo(arg.facebook),
        socialPrincipale: testo(arg.social_principale),
        gradoLinkedin: arg.collegato === true ? 1 : null,
        fonte: "ricerca",
        note: testo(arg.note),
      });
      return { persona_id: r.id, nuova: r.nuova, nota: r.nuova ? "Aggiunta: entra nella coda di Alessio (prima «segui», poi i commenti)." : "C'era già: riusata." };
    }

    case "registra_interazione": {
      const tipo = obbligatorio(arg, "tipo").toUpperCase();
      if (!(TIPI_DELL_AGENTE as readonly string[]).includes(tipo)) throw new Detto(`Tipo non ammesso per un agente: ${tipo}. Ammessi: ${TIPI_DELL_AGENTE.join(", ")}.`);
      const p = await personaOErrore(arg.persona_id);
      const r = await registraInterazione(
        { personaId: p.id, tipo, postUrl: testo(arg.post_url), testo: testo(arg.testo), quando: quandoDa(arg.quando), piattaforma: testo(arg.piattaforma), registrataDa: "agente" },
        ctx.userId,
      );
      const dopo = await personaOErrore(p.id);
      return { ok: true, nuova: r.nuova, stato_ora: statoPersona(dopo, dopo.interazioni, adesso).nome };
    }

    case "esci": {
      const p = await personaOErrore(arg.persona_id);
      const motivo = obbligatorio(arg, "motivo").toUpperCase();
      const r = await registraInterazione({ personaId: p.id, tipo: "USCITA", esito: motivo, testo: testo(arg.nota), registrataDa: "agente" }, ctx.userId);
      return { ok: true, nuova: r.nuova };
    }

    case "proponi_commento": {
      const p = await personaOErrore(arg.persona_id);
      const r = await proponiBozza({ personaId: p.id, tipo: "COMMENTO", postUrl: obbligatorio(arg, "post_url"), estratto: testo(arg.estratto), testo: obbligatorio(arg, "testo") });
      return { bozza_id: r.id, nuova: r.nuova, nota: r.nuova ? "Bozza salvata: la vede Alessio in «Passi di oggi»." : `Post già visto (${r.stato}): non si ripropone.` };
    }

    case "proponi_messaggio": {
      const p = await personaOErrore(arg.persona_id);
      const tipo = obbligatorio(arg, "tipo").toUpperCase();
      if (tipo !== "CALL" && tipo !== "INVITO") throw new Detto("Il tipo è CALL o INVITO.");
      const r = await proponiBozza({ personaId: p.id, tipo, testo: obbligatorio(arg, "testo") });
      return { bozza_id: r.id, nuova: r.nuova };
    }

    case "coda_di_oggi": {
      const o = await oggiAcquisizione(adesso);
      return {
        oggi: ggmm(adesso),
        minuti: { oggi: o.coda.minutiOggi, massimo: o.limiti.minutiAlGiorno },
        conteggi: o.coda.conteggi,
        passi: o.coda.passi.map((p) => ({ tipo: p.tipo, persona_id: p.personaId, nome: p.nome, azienda: p.azienda, link: p.link, stato: p.stato.nome, testo: p.testo, bozza: !!p.bozzaId })),
        aspettano_una_risposta: o.coda.inAttesa.map((a) => ({ persona_id: a.personaId, nome: a.nome, azienda: a.azienda, stato: a.stato.nome })),
        per_stato: o.coda.perStato,
      };
    }

    case "conteggi_settimana":
      return contatoreSettimana(adesso);

    case "aggiungi_lezione": {
      const agente = obbligatorio(arg, "agente").toLowerCase();
      const lezione = obbligatorio(arg, "lezione").replace(/\s+/g, " ");
      const attuali = (await caricaIstruzioni())[agente] ?? {};
      const riga = `- ${adesso.toLocaleDateString("it-IT", { day: "numeric", month: "numeric", timeZone: "Europe/Rome" })}: ${lezione}`;
      await salvaIstruzioni(agente, { lezioni: [attuali.lezioni?.trim(), riga].filter(Boolean).join("\n") });
      return { ok: true, riga };
    }

    case "crea_scheda": {
      const num = (v: unknown) => (v == null || v === "" ? null : Number(v));
      const r = await creaScheda({
        nome: obbligatorio(arg, "nome"),
        sito: testo(arg.sito),
        partitaIva: testo(arg.partita_iva),
        indirizzo: testo(arg.indirizzo),
        settore: testo(arg.settore),
        telefono: testo(arg.telefono),
        mapsUrl: testo(arg.maps_url),
        placeId: testo(arg.place_id),
        voto: num(arg.voto),
        recensioni: num(arg.recensioni),
        casoStudioId: testo(arg.caso_studio_id),
        chi: "agente",
      });
      return { scheda_id: r.id, nuova: r.nuova, stato: r.stato.nome, motivo: r.stato.motivo ? NOMI_MOTIVO_SCHEDA[r.stato.motivo] : null };
    }

    case "leggi_scheda": {
      const s = await leggiScheda(obbligatorio(arg, "scheda_id"), adesso);
      return {
        scheda_id: s.id,
        stato: { codice: s.stato.codice, nome: s.stato.nome, motivo: s.stato.motivo ? NOMI_MOTIVO_SCHEDA[s.stato.motivo] : null, nota: s.stato.nota, titolare_attivo: s.stato.titolareAttivo },
        azienda: { nome: s.lead.name, sito: s.lead.website, indirizzo: s.lead.address, settore: s.lead.category, telefono: s.lead.phone, maps: s.lead.googleMapsUrl, voto: s.lead.googleRating, recensioni: s.lead.googleReviewsCount, partita_iva: s.partitaIva ?? "mancante" },
        origine: { caso_studio: s.casoStudio?.titolo ?? null, profilo: s.profilo, creata: ggmm(s.createdAt) },
        dimensione: s.fatturato != null || s.dipendenti != null
          ? { fatturato: s.fatturato, dipendenti: s.dipendenti, fonte: s.dimensioneFonte, letto_il: s.dimensioneLettaIl ? ggmm(s.dimensioneLettaIl) : null }
          : "mancante",
        osservazioni: s.osservazioni.map((o) => ({ voce: NOMI_VOCE[o.voce as keyof typeof NOMI_VOCE] ?? o.voce, esito: o.esito, dettaglio: o.dettaglio, fonte: o.fonteUrl, letto_il: ggmm(o.lettoIl), da: o.agente })),
        analisi: { difetto: s.difetto, soluzione: s.soluzione, caso_abbinato: s.difettoRisolto ? { caso: s.difettoRisolto.casoStudio.titolo, difetto: s.difettoRisolto.difetto, soluzione: s.difettoRisolto.soluzione, risultato: s.difettoRisolto.risultato } : null, concorrente: s.concorrente },
        titolare: { nome: s.titolareNome ?? "mancante", ruolo: s.titolareRuolo, fonti: fontiDi(s.titolareFonti).map((f) => ({ url: f.url, cosa: f.cosa })), social: socialDi(s.titolareSocial).map((x) => ({ social: x.social, url: x.url, di: x.di, ultimo_post: x.ultimoPost ? ggmm(x.ultimoPost) : null, controllato: x.controllato })), persona_id: s.personaId },
        contatto: { bozza: s.bozzaMessaggio, social: s.messaggioSocial },
        passi: s.passi.map((p) => ({ passo: p.tipo, quando: ggmm(p.quando), chi: p.chi, motivo: p.motivo, nota: p.nota })),
        interazioni_titolare: (s.persona?.interazioni ?? []).map((i) => ({ tipo: i.tipo, quando: ggmm(i.quando), post: i.postUrl, da: i.registrataDa })),
      };
    }

    case "aggiorna_scheda": {
      const dati = arg.dati && typeof arg.dati === "object" ? (arg.dati as Record<string, unknown>) : null;
      if (!dati) throw new Detto("Manca «dati».");
      const r = await aggiornaScheda(obbligatorio(arg, "scheda_id"), obbligatorio(arg, "sezione"), dati, "agente");
      return { ok: true, stato: r.stato.nome };
    }

    case "passo_scheda": {
      const passo = obbligatorio(arg, "passo").toUpperCase();
      if (!["ANALIZZATA", "TITOLARE_UNA_FONTE", "TITOLARE_DUE_FONTI", "SCARTATA"].includes(passo)) throw new Detto("Questo passo non è di un agente.");
      const st = await aggiungiPasso(obbligatorio(arg, "scheda_id"), passo, { motivo: testo(arg.motivo)?.toUpperCase() ?? null, nota: testo(arg.nota), chi: `agente:${testo(arg.agente) ?? "connettore"}` });
      return { ok: true, stato: st.nome };
    }

    case "schede_per_stato": {
      const r = await schedePerStato(adesso);
      const solo = testo(arg.stato)?.toUpperCase();
      return {
        totale: r.totale,
        per_stato: Object.fromEntries(r.gruppi.map((g) => [g.codice, g.schede.length])),
        motivi_di_scarto: Object.fromEntries(Object.entries(r.motivi).map(([m, n]) => [NOMI_MOTIVO_SCHEDA[m as keyof typeof NOMI_MOTIVO_SCHEDA] ?? m, n])),
        schede: r.gruppi
          .filter((g) => !solo || g.codice === solo)
          .flatMap((g) => g.schede.slice(0, 50).map(({ s }) => ({ scheda_id: s.id, azienda: s.lead.name, stato: g.nome, titolare: s.titolareNome }))),
      };
    }

    case "decidi_scheda": {
      const id = obbligatorio(arg, "scheda_id");
      const decisione = obbligatorio(arg, "decisione").toLowerCase();
      const st =
        decisione === "conferma_titolare"
          ? await aggiungiPasso(id, "TITOLARE_CONFERMATO", { nota: testo(arg.nota), chi: "alessio" })
          : await decidiScheda(id, decisione === "si", { motivo: testo(arg.motivo)?.toUpperCase() ?? null, nota: testo(arg.nota), chi: "alessio" });
      return { ok: true, stato: st.nome };
    }

    case "lista_del_mattino":
      return listaDelMattinoSchede(adesso);

    case "difetti_risolti": {
      const casi = await elencoDifettiRisolti();
      return casi.map((c) => ({
        caso_studio_id: c.id,
        caso: c.titolo,
        settore: c.settore,
        difetti: c.difettiRisolti.filter((d) => d.attivo).map((d) => ({ difetto_risolto_id: d.id, voce: d.voce, difetto: d.difetto, soluzione: d.soluzione, risultato: d.risultato, fonte: d.fonte })),
      }));
    }

    default:
      throw new Detto(`Lo strumento «${nome}» non c'è.`);
  }
}
