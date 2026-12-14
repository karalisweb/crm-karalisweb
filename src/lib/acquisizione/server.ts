/**
 * Acquisizione fuori BNI (v3.139) — la parte che parla con il DB. Le regole stanno in stato.ts e coda.ts (pure).
 * Le stesse funzioni le useranno il connettore degli agenti (Fase 3) e l'import del prototipo (Fase 5).
 */

import type { Prisma } from "@prisma/client";
import { tracciaLinkedin, type Traccia } from "./traccia";
import { db } from "@/lib/db";
import { settimanaDi } from "@/lib/agents/bni-regole";
import { creaTrattativa } from "@/lib/vendita/trattative";
import type { CalendarAppointment } from "@/lib/google-calendar";
import type { Assenza } from "./assenze";
import { chiaveInterazione, giornoDaRisentire, MOTIVI_USCITA, statoPersona, TIPI, type Tipo } from "./stato";
import {
  calcolaCoda,
  chiHaPrenotato,
  contaSettimana,
  FONTI_DEL_FLUSSO,
  normalizzaConfig,
  soloPassiDelCrm,
  type ContatoreSettimana,
  type Coda,
  type LimitiAcquisizione,
  type PersonaDelFlusso,
  type TestiAcquisizione,
} from "./coda";

export class ErroreAcquisizione extends Error {
  constructor(public status: number, messaggio: string) {
    super(messaggio);
  }
}

// ─── Configurazione ─────────────────────────────────────────────────────────

export async function caricaConfig(): Promise<{ testi: TestiAcquisizione; limiti: LimitiAcquisizione }> {
  const r = await db.acquisizioneConfig.findUnique({ where: { id: "default" } });
  return normalizzaConfig(r?.testi, r?.limiti);
}

/** Le assenze di Alessio, per chi calcola uno stato (v3.162). */
export async function caricaAssenze(): Promise<Assenza[]> {
  return (await caricaConfig()).limiti.assenze;
}

export async function salvaConfig(input: { testi?: unknown; limiti?: unknown }) {
  const attuale = await caricaConfig();
  const nuova = normalizzaConfig(input.testi ?? attuale.testi, input.limiti ?? attuale.limiti);
  const data = { testi: nuova.testi as unknown as Prisma.InputJsonValue, limiti: nuova.limiti as unknown as Prisma.InputJsonValue };
  await db.acquisizioneConfig.upsert({ where: { id: "default" }, create: { id: "default", ...data }, update: data });
  return nuova;
}

// ─── Le persone del flusso ──────────────────────────────────────────────────

const WHERE_FLUSSO: Prisma.PersonaWhereInput = {
  bniMembroId: null,
  // v3.150 (Alessio: "non c'è bisogno di separarli"): i titolari delle schede a cui ha detto sì stanno nella stessa
  // lista delle altre persone da commentare.
  fonte: { not: "bni" },
  OR: [{ fonte: { in: [...FONTI_DEL_FLUSSO, "scheda"] } }, { interazioni: { some: {} } }],
};

export async function caricaFlusso(): Promise<PersonaDelFlusso[]> {
  const persone = await db.persona.findMany({
    where: WHERE_FLUSSO,
    select: {
      id: true,
      nome: true,
      ruolo: true,
      aziendaNome: true,
      leadId: true,
      fonte: true,
      linkedinUrl: true,
      facebookUrl: true,
      instagramUrl: true,
      socialPrincipale: true,
      gradoLinkedin: true,
      interazioni: { select: { tipo: true, quando: true, esito: true, registrataDa: true, testo: true }, orderBy: { quando: "asc" } },
    },
  });
  return persone;
}

export interface OggiAcquisizione {
  coda: Coda;
  settimana: ContatoreSettimana;
  testi: TestiAcquisizione;
  limiti: LimitiAcquisizione;
  persone: number;
}

/** `settimanaDel` = un giorno della settimana da contare, se non è quella di adesso (la mail del lunedì). */
export async function oggiAcquisizione(adesso = new Date(), settimanaDel = adesso): Promise<OggiAcquisizione> {
  const [persone, config] = await Promise.all([caricaFlusso(), caricaConfig()]);
  const bozze = await db.bozzaCommento.findMany({
    where: { stato: "DA_PUBBLICARE", personaId: { in: persone.map((p) => p.id) } },
    select: { id: true, personaId: true, tipo: true, postUrl: true, estratto: true, testo: true, createdAt: true },
  });
  const coda = soloPassiDelCrm(calcolaCoda(persone, bozze, config, adesso));
  const silenzi = persone
    .map((p) => statoPersona(p, p.interazioni, adesso, config.limiti.assenze))
    .filter((s) => s.codice === "USCITO" && s.motivo === "SILENZIO")
    .map((s) => s.esceIl);
  const settimana = contaSettimana(persone.flatMap((p) => p.interazioni.map((i) => ({ ...i, fonte: p.fonte }))), settimanaDi(settimanaDel), config.limiti.obiettivoSettimana, silenzi);
  return { coda, settimana, testi: config.testi, limiti: config.limiti, persone: persone.length };
}

export interface LinkedinDiOggi {
  traccia: Traccia;
  settimana: ContatoreSettimana;
  testi: TestiAcquisizione;
  limiti: LimitiAcquisizione;
  /** L'ultima copia della sera dalla pagina Commenti LinkedIn (o null se non è mai arrivata). */
  copiaDel: Date | null;
}

/** v3.157: la pagina Sviluppo LinkedIn. I titolari delle schede azienda stanno in «Aziende», non qui. */
export async function linkedinDiOggi(adesso = new Date()): Promise<LinkedinDiOggi> {
  const [tutte, config] = await Promise.all([caricaFlusso(), caricaConfig()]);
  const persone = tutte.filter((p) => p.fonte !== "scheda");
  const [bozze, copia] = await Promise.all([
    db.bozzaCommento.findMany({
      where: { stato: "DA_PUBBLICARE", tipo: { in: ["CALL", "INVITO"] }, personaId: { in: persone.map((p) => p.id) } },
      select: { id: true, personaId: true, tipo: true, postUrl: true, estratto: true, testo: true, createdAt: true },
    }),
    db.interazione.findFirst({ where: { registrataDa: "artifact" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
  ]);
  const silenzi = persone
    .map((p) => statoPersona(p, p.interazioni, adesso, config.limiti.assenze))
    .filter((s) => s.codice === "USCITO" && s.motivo === "SILENZIO")
    .map((s) => s.esceIl);
  const settimana = contaSettimana(persone.flatMap((p) => p.interazioni.map((i) => ({ ...i, fonte: p.fonte }))), settimanaDi(adesso), config.limiti.obiettivoSettimana, silenzi);
  return { traccia: tracciaLinkedin(persone, bozze, config, adesso), settimana, testi: config.testi, limiti: config.limiti, copiaDel: copia?.createdAt ?? null };
}

/** Solo il contatore (per il rapporto del mattino). */
export async function contatoreSettimana(adesso = new Date(), settimanaDel = adesso): Promise<ContatoreSettimana> {
  const o = await oggiAcquisizione(adesso, settimanaDel);
  return o.settimana;
}

// ─── Registrare un fatto ────────────────────────────────────────────────────

export interface NuovaInterazione {
  personaId: string;
  tipo: string;
  piattaforma?: string | null;
  postUrl?: string | null;
  testo?: string | null;
  esito?: string | null;
  quando?: Date;
  /** "artifact" = la copia della sera dall'artifact «Commenti LinkedIn» (v3.142). */
  registrataDa?: "alessio" | "agente" | "calendario" | "import" | "crm" | "artifact";
  /** Il commento pubblicato partendo da una bozza: la bozza passa a PUBBLICATA. */
  bozzaId?: string | null;
}

const ESITI_CALL = ["BISOGNO", "NESSUN_BISOGNO"];

/** Quale fatto consuma quale bozza: il commento la bozza del post, la richiesta di call e l'invito i loro messaggi. */
const BOZZA_DEL_FATTO: Partial<Record<Tipo, string>> = { COMMENTO: "COMMENTO", RICHIESTA_CALL: "CALL", INVITO_MANDATO: "INVITO" };

/**
 * Registra un'interazione. Se c'è già (stessa chiave: persona + tipo + post, o + giorno) non la duplica.
 * Effetti: la bozza usata diventa PUBBLICATA; una call conoscitiva con un bisogno apre la Trattativa.
 */
export async function registraInterazione(n: NuovaInterazione, userId?: string): Promise<{ id: string; nuova: boolean; trattativaId: string | null }> {
  if (!(TIPI as readonly string[]).includes(n.tipo)) throw new ErroreAcquisizione(400, `Tipo sconosciuto: ${n.tipo}`);
  const tipo = n.tipo as Tipo;
  if (tipo === "CALL_FATTA" && !ESITI_CALL.includes(n.esito ?? "")) throw new ErroreAcquisizione(400, "Com'è andata la call? Serve BISOGNO o NESSUN_BISOGNO");
  if (tipo === "USCITA" && !(MOTIVI_USCITA as readonly string[]).includes(n.esito ?? "")) throw new ErroreAcquisizione(400, "Serve il motivo dell'uscita");

  if (tipo === "RISPOSTA_CALL" && n.esito && !giornoDaRisentire(n.esito)) throw new ErroreAcquisizione(400, "Il giorno da cui risentirvi non è valido");

  const persona = await db.persona.findUnique({
    where: { id: n.personaId },
    select: { id: true, nome: true, aziendaNome: true, leadId: true, socialPrincipale: true, linkedinUrl: true, instagramUrl: true, facebookUrl: true },
  });
  if (!persona) throw new ErroreAcquisizione(404, "Persona non trovata");

  const bozza = n.bozzaId ? await db.bozzaCommento.findUnique({ where: { id: n.bozzaId } }) : null;
  if (n.bozzaId && (!bozza || bozza.personaId !== persona.id)) throw new ErroreAcquisizione(404, "Bozza non trovata");

  const quando = n.quando ?? new Date();
  // Una bozza di messaggio non ha un post: il suo "messaggio:…" non diventa il post dell'interazione.
  const bozzaGiusta = bozza && BOZZA_DEL_FATTO[tipo] === bozza.tipo ? bozza : null;
  const postUrl = n.postUrl ?? (bozzaGiusta?.tipo === "COMMENTO" ? bozzaGiusta.postUrl : null);
  const piattaforma = n.piattaforma ?? bozza?.piattaforma ?? persona.socialPrincipale ?? (persona.linkedinUrl ? "linkedin" : persona.instagramUrl ? "instagram" : persona.facebookUrl ? "facebook" : null);
  const chiave = chiaveInterazione(persona.id, tipo, postUrl, quando);

  const esistente = await db.interazione.findUnique({ where: { chiave }, select: { id: true } });
  const riga =
    esistente ??
    (await db.interazione.create({
      data: {
        personaId: persona.id,
        tipo,
        piattaforma,
        quando,
        postUrl,
        testo: n.testo?.trim() || bozzaGiusta?.testo || null,
        esito: n.esito ?? null,
        registrataDa: n.registrataDa ?? "alessio",
        chiave,
      },
      select: { id: true },
    }));

  if (bozzaGiusta && bozzaGiusta.stato === "DA_PUBBLICARE") {
    await db.bozzaCommento.update({ where: { id: bozzaGiusta.id }, data: { stato: "PUBBLICATA", decisaAt: new Date() } });
  }

  let trattativaId: string | null = null;
  if (!esistente && tipo === "CALL_FATTA" && n.esito === "BISOGNO") {
    const t = await creaTrattativa(
      {
        nome: persona.aziendaNome || persona.nome,
        origine: "fuori_bni",
        leadId: persona.leadId ?? undefined,
        referente: persona.nome,
        nota: `Call conoscitiva fatta (fuori BNI): ha un bisogno.${n.testo?.trim() ? ` ${n.testo.trim()}` : ""} Prossimo passo: la call di vendita.`,
      },
      userId,
    );
    trattativaId = t.id;
  }

  return { id: riga.id, nuova: !esistente, trattativaId };
}

export async function scartaBozza(bozzaId: string): Promise<void> {
  const b = await db.bozzaCommento.findUnique({ where: { id: bozzaId }, select: { stato: true } });
  if (!b) throw new ErroreAcquisizione(404, "Bozza non trovata");
  if (b.stato === "DA_PUBBLICARE") await db.bozzaCommento.update({ where: { id: bozzaId }, data: { stato: "SCARTATA", decisaAt: new Date() } });
}

// ─── Le bozze dell'agente ───────────────────────────────────────────────────

export const TIPI_BOZZA = ["COMMENTO", "CALL", "INVITO"] as const;

export interface NuovaBozza {
  personaId: string;
  tipo?: string;
  /** Il post da commentare (obbligatorio per un commento). */
  postUrl?: string | null;
  piattaforma?: string | null;
  estratto?: string | null;
  testo: string;
  quando?: Date;
}

/**
 * L'agente lascia una bozza: il commento a un post, o il messaggio per la richiesta di call o l'invito.
 * Lo stesso post per la stessa persona non si ripropone (nuova = false, con lo stato che ha).
 * Un messaggio nuovo dello stesso tipo prende il posto di quello non ancora usato.
 */
export async function proponiBozza(n: NuovaBozza): Promise<{ id: string; nuova: boolean; stato: string }> {
  const tipo = (n.tipo ?? "COMMENTO").toUpperCase();
  if (!(TIPI_BOZZA as readonly string[]).includes(tipo)) throw new ErroreAcquisizione(400, `Tipo di bozza sconosciuto: ${n.tipo} (COMMENTO, CALL o INVITO)`);
  const testo = n.testo?.trim();
  if (!testo) throw new ErroreAcquisizione(400, "Serve il testo della bozza");
  const persona = await db.persona.findUnique({ where: { id: n.personaId }, select: { id: true, socialPrincipale: true, linkedinUrl: true } });
  if (!persona) throw new ErroreAcquisizione(404, "Persona non trovata");
  const quando = n.quando ?? new Date();
  const piattaforma = n.piattaforma ?? persona.socialPrincipale ?? "linkedin";

  if (tipo === "COMMENTO") {
    const postUrl = n.postUrl?.trim();
    if (!postUrl) throw new ErroreAcquisizione(400, "Per un commento serve il link del post");
    const gia = await db.bozzaCommento.findFirst({ where: { personaId: persona.id, postUrl }, select: { id: true, stato: true } });
    if (gia) return { id: gia.id, nuova: false, stato: gia.stato };
    // Già commentato (registrato senza bozza): non si ripropone.
    const commentato = await db.interazione.findFirst({ where: { personaId: persona.id, tipo: "COMMENTO", postUrl }, select: { id: true } });
    if (commentato) return { id: commentato.id, nuova: false, stato: "PUBBLICATA" };
    const b = await db.bozzaCommento.create({
      data: { personaId: persona.id, tipo, piattaforma, postUrl, estratto: n.estratto?.trim() || null, testo, createdAt: quando },
      select: { id: true, stato: true },
    });
    return { id: b.id, nuova: true, stato: b.stato };
  }

  await db.bozzaCommento.updateMany({ where: { personaId: persona.id, tipo, stato: "DA_PUBBLICARE" }, data: { stato: "SCARTATA", decisaAt: new Date() } });
  const b = await db.bozzaCommento.upsert({
    where: { personaId_postUrl: { personaId: persona.id, postUrl: `messaggio:${tipo}:${quando.toISOString().slice(0, 10)}` } },
    create: { personaId: persona.id, tipo, piattaforma, postUrl: `messaggio:${tipo}:${quando.toISOString().slice(0, 10)}`, testo, createdAt: quando },
    update: { testo, stato: "DA_PUBBLICARE", decisaAt: null },
    select: { id: true, stato: true },
  });
  return { id: b.id, nuova: true, stato: b.stato };
}

// ─── Le istruzioni degli agenti esterni ─────────────────────────────────────

export type IstruzioniAgente = Record<string, string>;

export async function caricaIstruzioni(): Promise<Record<string, IstruzioniAgente>> {
  const r = await db.acquisizioneConfig.findUnique({ where: { id: "default" }, select: { istruzioni: true } });
  const v = r?.istruzioni;
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, IstruzioniAgente>) : {};
}

/** Cambia uno o più campi delle istruzioni di un agente (gli altri restano). */
export async function salvaIstruzioni(agente: string, campi: IstruzioniAgente): Promise<IstruzioniAgente> {
  const tutte = await caricaIstruzioni();
  const nuove = { ...(tutte[agente] ?? {}), ...campi };
  const istruzioni = { ...tutte, [agente]: nuove } as unknown as Prisma.InputJsonValue;
  await db.acquisizioneConfig.upsert({ where: { id: "default" }, create: { id: "default", istruzioni }, update: { istruzioni } });
  return nuove;
}

// ─── Aggiungere una persona a mano ──────────────────────────────────────────

export interface NuovaPersona {
  nome: string;
  ruolo?: string | null;
  aziendaNome?: string | null;
  linkedinUrl?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  socialPrincipale?: string | null;
  gradoLinkedin?: number | null;
  fonte?: string;
  /** Solo per una persona nuova (chi c'è già tiene le sue note). */
  note?: string | null;
}

const pulisci = (s: string | null | undefined) => (s?.trim() ? s.trim() : null);
const SOCIAL = ["linkedin", "facebook", "instagram"];

/** Una persona nuova nel flusso. Se il profilo LinkedIn c'è già, si riusa quella persona (e la si porta nel flusso). */
export async function aggiungiPersona(n: NuovaPersona): Promise<{ id: string; nuova: boolean }> {
  const nome = pulisci(n.nome);
  if (!nome) throw new ErroreAcquisizione(400, "Serve il nome");
  const linkedinUrl = pulisci(n.linkedinUrl)?.replace(/[?#].*$/, "").replace(/\/+$/, "") ?? null;
  const facebookUrl = pulisci(n.facebookUrl);
  const instagramUrl = pulisci(n.instagramUrl);
  if (!linkedinUrl && !facebookUrl && !instagramUrl) throw new ErroreAcquisizione(400, "Serve almeno un profilo social");
  const socialPrincipale = SOCIAL.includes(n.socialPrincipale ?? "") ? n.socialPrincipale! : linkedinUrl ? "linkedin" : instagramUrl ? "instagram" : "facebook";
  const grado = n.gradoLinkedin === 1 || n.gradoLinkedin === 2 || n.gradoLinkedin === 3 ? n.gradoLinkedin : null;
  const fonte = (FONTI_DEL_FLUSSO as readonly string[]).includes(n.fonte ?? "") ? n.fonte! : "altro";

  if (linkedinUrl) {
    const gia = await db.persona.findFirst({ where: { OR: [linkedinUrl, `${linkedinUrl}/`].map((u) => ({ linkedinUrl: { equals: u, mode: "insensitive" as const } })) }, select: { id: true, bniMembroId: true, fonte: true } });
    if (gia) {
      if (gia.bniMembroId || gia.fonte === "bni") throw new ErroreAcquisizione(409, "È un membro BNI: lo segui dalle pagine BNI");
      await db.persona.update({
        where: { id: gia.id },
        data: {
          fonte: (FONTI_DEL_FLUSSO as readonly string[]).includes(gia.fonte) ? undefined : fonte,
          facebookUrl: facebookUrl ?? undefined,
          instagramUrl: instagramUrl ?? undefined,
          socialPrincipale,
          gradoLinkedin: grado ?? undefined,
        },
      });
      return { id: gia.id, nuova: false };
    }
  }

  const p = await db.persona.create({
    data: { nome, ruolo: pulisci(n.ruolo), aziendaNome: pulisci(n.aziendaNome), linkedinUrl, facebookUrl, instagramUrl, socialPrincipale, gradoLinkedin: grado, fonte, note: pulisci(n.note) },
    select: { id: true },
  });
  return { id: p.id, nuova: true };
}

// ─── Le call prenotate dal calendario ───────────────────────────────────────

/**
 * Per ogni prenotazione nel calendario cerca chi aveva la call richiesta e registra CALL_PRENOTATA (D4).
 * Una prenotazione si registra una volta sola (la chiave contiene l'id dell'evento).
 */
export async function callDalCalendario(appuntamenti: CalendarAppointment[], adesso = new Date()): Promise<{ registrate: string[] }> {
  if (!appuntamenti.length) return { registrate: [] };
  // v3.149: anche i titolari delle schede azienda a cui Alessio ha mandato il messaggio (punto 6 della catena).
  const titolari = await db.persona.findMany({
    where: { fonte: "scheda", interazioni: { some: { tipo: "RICHIESTA_CALL" } } },
    select: { id: true, nome: true, ruolo: true, aziendaNome: true, leadId: true, fonte: true, linkedinUrl: true, facebookUrl: true, instagramUrl: true, socialPrincipale: true, gradoLinkedin: true, interazioni: { select: { tipo: true, quando: true, esito: true }, orderBy: { quando: "asc" } } },
  });
  const persone = [...(await caricaFlusso()), ...titolari];
  const assenze = await caricaAssenze();
  const candidati = persone.filter((p) => ["CALL_RICHIESTA", "DA_RISCRIVERE"].includes(statoPersona(p, p.interazioni, adesso, assenze).codice)).map((p) => ({ id: p.id, nome: p.nome }));
  const registrate: string[] = [];
  for (const a of appuntamenti) {
    const id = chiHaPrenotato(a, candidati);
    if (!id) continue;
    const r = await registraInterazione({
      personaId: id,
      tipo: "CALL_PRENOTATA",
      piattaforma: "calendario",
      postUrl: `gcal:${a.eventId}`,
      testo: `Call il ${a.startTime.toLocaleString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`,
      quando: a.createdAt,
      registrataDa: "calendario",
    });
    if (r.nuova) registrate.push(candidati.find((c) => c.id === id)!.nome);
  }
  return { registrate };
}
