/**
 * Catena di agenti sulla scheda azienda (v3.143) — la parte che parla con il DB. Le regole stanno in stato.ts (pure).
 * Le stesse funzioni le usano la pagina /schede, il connettore e (dalla Fase 2) gli agenti sul server.
 *
 * Vincoli della specifica fatti rispettare qui: ogni osservazione e ogni dato con fonte e data (vincolo 3); niente
 * doppioni (P.IVA, poi place_id/sito/nome come il cercatore); lo stato non si scrive, si aggiungono passi (vincolo 5).
 */
import type { Prisma } from "@prisma/client";
import { lettureInCorso } from "./post-server";
import { db } from "@/lib/db";
import type { Assenza } from "@/lib/acquisizione/assenze";
import { caricaAssenze } from "@/lib/acquisizione/server";
import { salvaAzienda } from "@/lib/ricerca/cercatore";
import {
  chiavePasso,
  ESITI,
  MOTIVI_SCARTO,
  normalizzaPartitaIva,
  passoAmmesso,
  STATI_SCHEDA,
  statoScheda,
  VOCI,
  type CodiceScheda,
  type SocialTitolare,
  type StatoScheda,
} from "./stato";
import { listaDelMattino, NOMI_VOCE_LISTA } from "./lista";
import { emailValida } from "./mail-regole";
import { chiaveProfilo, daScaldareOggi, eDelSocial, NOMI_SOCIAL, ultimoPostDi, unisciSocial, vale, vociSocial, type VoceSocial } from "./social-regole";

export class ErroreSchede extends Error {
  constructor(public status: number, messaggio: string) {
    super(messaggio);
  }
}

const pulisci = (s: unknown): string | null => (typeof s === "string" && s.trim() ? s.trim() : null);

/** Una data dal testo (AAAA-MM-GG o ISO). Nel futuro non si può aver letto niente. */
function data(v: unknown, campo: string): Date {
  const t = pulisci(v);
  if (!t) throw new ErroreSchede(400, `Manca la data «${campo}» (quando è stato letto).`);
  // Solo il giorno: l'inizio della giornata italiana (con mezzogiorno "oggi" di mattina sarebbe nel futuro).
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(t) ? `${t}T00:00:00+01:00` : t);
  if (Number.isNaN(d.getTime())) throw new ErroreSchede(400, `Data non valida in «${campo}»: ${t}`);
  if (d.getTime() > Date.now() + 60_000) throw new ErroreSchede(400, `«${campo}» è nel futuro: ${t}`);
  return d;
}

/** Un indirizzo di pagina: la fonte. Senza fonte un dato non entra (vincolo 3). */
function fonte(v: unknown, campo: string): string {
  const t = pulisci(v);
  if (!t || !/^https?:\/\/\S+\.\S+/i.test(t)) throw new ErroreSchede(400, `Manca la fonte «${campo}»: serve l'indirizzo della pagina (https://…).`);
  return t;
}

const intero = (v: unknown): number | null => {
  if (v == null || v === "") return null;
  const n = Math.round(Number(String(v).replace(/[^\d.-]/g, "")));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

// ─── Caricare e calcolare ───────────────────────────────────────────────────

const SELEZIONE = {
  id: true,
  leadId: true,
  casoStudioId: true,
  profilo: true,
  partitaIva: true,
  fatturato: true,
  dipendenti: true,
  dimensioneFonte: true,
  dimensioneLettaIl: true,
  difetto: true,
  soluzione: true,
  difettoRisoltoId: true,
  concorrente: true,
  titolareNome: true,
  titolareRuolo: true,
  titolareFonti: true,
  titolareSocial: true,
  personaId: true,
  bozzaMessaggio: true,
  messaggioSocial: true,
  createdAt: true,
  updatedAt: true,
  lead: { select: { id: true, name: true, website: true, email: true, address: true, category: true, phone: true, googleMapsUrl: true, googleRating: true, googleReviewsCount: true, placeId: true } },
  casoStudio: { select: { id: true, titolo: true, settore: true } },
  difettoRisolto: { select: { id: true, voce: true, difetto: true, risultato: true, soluzione: true, fonte: true, casoStudio: { select: { titolo: true } } } },
  persona: {
    select: {
      id: true,
      nome: true,
      linkedinUrl: true,
      instagramUrl: true,
      facebookUrl: true,
      interazioni: { select: { tipo: true, quando: true, esito: true, postUrl: true, testo: true, registrataDa: true }, orderBy: { quando: "asc" as const } },
      // v3.158: i commenti scritti dal CRM sui post letti (da copiare), più recenti prima.
      bozze: {
        where: { tipo: "COMMENTO" },
        select: { id: true, piattaforma: true, postUrl: true, estratto: true, testo: true, stato: true, createdAt: true, decisaAt: true },
        orderBy: { createdAt: "desc" as const },
        take: 30,
      },
    },
  },
  osservazioni: { orderBy: { lettoIl: "asc" as const } },
  passi: { orderBy: { quando: "asc" as const } },
} satisfies Prisma.SchedaAziendaSelect;

export type SchedaCaricata = Prisma.SchedaAziendaGetPayload<{ select: typeof SELEZIONE }>;

/**
 * I social del titolare come li vuole la regola (data dell'ultimo post o null). v3.166: le pagine che Alessio ha
 * segnato sbagliate e i social dove ha detto che l'azienda non c'è restano fuori.
 */
export function socialDi(v: unknown): SocialTitolare[] {
  return vociSocial(v)
    .filter(vale)
    .map((x) => {
      const p = ultimoPostDi(x);
      return {
        social: String(x.social ?? ""),
        url: String(x.url ?? ""),
        ultimoPost: p.ultimo,
        di: x.di === "azienda" ? ("azienda" as const) : ("titolare" as const),
        controllato: p.guardato,
      };
    });
}

export function fontiDi(v: unknown): { url: string; cosa: string | null; lettoIl: Date | null }[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x) => ({ url: String(x.url ?? ""), cosa: pulisci(x.cosa), lettoIl: pulisci(x.letto_il) ? new Date(String(x.letto_il)) : null }));
}

export function calcola(s: SchedaCaricata, oggi: Date, assenze: Assenza[]): StatoScheda {
  return statoScheda(s.passi, socialDi(s.titolareSocial), s.persona?.interazioni ?? [], oggi, assenze, !!pulisci(s.lead.email));
}

/** Lo stato di adesso, con le assenze di Alessio lette dalla configurazione. */
const statoAdesso = async (s: SchedaCaricata, oggi = new Date()) => calcola(s, oggi, await caricaAssenze());

async function carica(id: string): Promise<SchedaCaricata> {
  const s = await db.schedaAzienda.findUnique({ where: { id }, select: SELEZIONE });
  if (!s) throw new ErroreSchede(404, `Scheda ${id} non trovata.`);
  return s;
}

export async function leggiScheda(id: string, oggi = new Date()) {
  const s = await carica(id);
  return { ...s, stato: await statoAdesso(s, oggi), letture: lettureInCorso(id) };
}

/** Tutte le schede con lo stato calcolato, raggruppate nell'ordine degli stati, con i conteggi. */
export async function schedePerStato(oggi = new Date()) {
  const tutte = await db.schedaAzienda.findMany({ select: SELEZIONE, orderBy: { updatedAt: "desc" } });
  const assenze = await caricaAssenze();
  const conStato = tutte.map((s) => ({ s, stato: calcola(s, oggi, assenze) }));
  const gruppi = STATI_SCHEDA.map((st) => ({ codice: st.codice as CodiceScheda, nome: st.nome, schede: conStato.filter((x) => x.stato.codice === st.codice) }));
  const motivi: Record<string, number> = {};
  for (const x of conStato) if (x.stato.motivo) motivi[x.stato.motivo] = (motivi[x.stato.motivo] ?? 0) + 1;
  return { totale: tutte.length, gruppi, motivi };
}

// ─── Creare (con il controllo dei doppioni) ─────────────────────────────────

export interface NuovaScheda {
  nome: string;
  sito?: string | null;
  indirizzo?: string | null;
  settore?: string | null;
  telefono?: string | null;
  partitaIva?: string | null;
  mapsUrl?: string | null;
  placeId?: string | null;
  voto?: number | null;
  recensioni?: number | null;
  casoStudioId?: string | null;
  profilo?: Record<string, unknown> | null;
  chi?: string;
}

/**
 * Crea la scheda, o restituisce quella che c'è già (vincolo 6): prima la P.IVA tra le schede, poi l'azienda come la
 * cerca il cercatore (place_id, dominio del sito, pagina social, nome + città). Franchising e concorrenti del caso
 * studio nascono già scartati "fuori profilo", con la nota: così non vengono riproposti.
 */
export async function creaScheda(n: NuovaScheda): Promise<{ id: string; nuova: boolean; stato: StatoScheda }> {
  const nome = pulisci(n.nome);
  if (!nome) throw new ErroreSchede(400, "Serve il nome (ragione sociale) dell'azienda.");
  const piva = pulisci(n.partitaIva) ? normalizzaPartitaIva(n.partitaIva) : null;
  if (pulisci(n.partitaIva) && !piva) throw new ErroreSchede(400, `Partita IVA non valida: ${n.partitaIva} (servono 11 cifre).`);

  if (piva) {
    const gia = await db.schedaAzienda.findFirst({ where: { partitaIva: piva }, select: { id: true } });
    if (gia) return { id: gia.id, nuova: false, stato: await statoAdesso(await carica(gia.id)) };
  }
  if (n.casoStudioId && !(await db.casoStudio.findUnique({ where: { id: n.casoStudioId }, select: { id: true } }))) {
    throw new ErroreSchede(404, `Caso studio ${n.casoStudioId} non trovato.`);
  }

  const az = await salvaAzienda(
    {
      nome,
      sito: pulisci(n.sito),
      indirizzo: pulisci(n.indirizzo),
      categoria: pulisci(n.settore),
      telefono: pulisci(n.telefono),
      placeId: pulisci(n.placeId),
      mapsUrl: pulisci(n.mapsUrl),
      rating: n.voto ?? null,
      recensioni: n.recensioni ?? null,
    },
    null,
    "google",
    "scheda",
  );
  if (!az.leadId) throw new ErroreSchede(400, "L'azienda non si può salvare (nome vuoto).");

  const gia = await db.schedaAzienda.findUnique({ where: { leadId: az.leadId }, select: { id: true } });
  if (gia) return { id: gia.id, nuova: false, stato: await statoAdesso(await carica(gia.id)) };

  const chi = n.chi ?? "alessio";
  const lead = await db.lead.findUnique({ where: { id: az.leadId }, select: { pipelineStage: true, notes: true } });
  const scheda = await db.schedaAzienda.create({
    data: {
      leadId: az.leadId,
      casoStudioId: n.casoStudioId ?? null,
      profilo: (n.profilo ?? {}) as Prisma.InputJsonValue,
      partitaIva: piva,
    },
    select: { id: true },
  });
  await db.schedaPasso.create({ data: { schedaId: scheda.id, tipo: "TROVATA", chi, chiave: chiavePasso(scheda.id, "TROVATA") } });
  if (lead?.pipelineStage === "NON_TARGET") {
    await db.schedaPasso.create({
      data: { schedaId: scheda.id, tipo: "SCARTATA", motivo: "FUORI_PROFILO", nota: lead.notes?.slice(0, 500) ?? "Fuori target nel CRM", chi: "regola", chiave: chiavePasso(scheda.id, "SCARTATA") },
    });
  }
  return { id: scheda.id, nuova: true, stato: await statoAdesso(await carica(scheda.id)) };
}

// ─── Aggiornare una sezione ─────────────────────────────────────────────────

/** Un profilo social (del titolare o dell'azienda) con l'ultimo post e la data in cui è stato guardato. */
function socialValido(x: Record<string, unknown> | undefined, i: number, daAlessio: boolean): VoceSocial {
  const sc = pulisci(x?.social);
  if (!sc || !["linkedin", "instagram", "facebook"].includes(sc)) throw new ErroreSchede(400, `social[${i}].social: linkedin, instagram o facebook.`);
  const letto_il = data(x?.letto_il, `social[${i}].letto_il`).toISOString();
  // v3.166: i due no li dice solo Alessio, guardando la pagina.
  if (daAlessio && typeof x?.assente === "boolean") return { social: sc, url: "", di: "azienda", assente: x.assente, letto_il };
  const url = fonte(x?.url, `social[${i}].url`);
  if (daAlessio && !eDelSocial(sc, url)) throw new ErroreSchede(400, `Questo non è un link di ${NOMI_SOCIAL[sc]}: ${url}`);
  if (daAlessio && x?.sbagliato === true) return { social: sc, url, di: x?.di === "azienda" ? "azienda" : "titolare", ultimo_post: null, controllato: false, sbagliato: true, letto_il };
  return {
    social: sc,
    url,
    di: x?.di === "azienda" ? "azienda" : "titolare",
    ultimo_post: pulisci(x?.ultimo_post) ? data(x?.ultimo_post, `social[${i}].ultimo_post`).toISOString() : null,
    controllato: x?.controllato === true || !!pulisci(x?.ultimo_post),
    letto_il,
    // v3.170: «era giusta» di Alessio: il CRM non rimette in dubbio di chi è la pagina.
    ...(daAlessio && x?.sbagliato === false && { giusta: true }),
  };
}

/**
 * v3.166: cambiate le pagine, cambiano anche i profili della persona da scaldare (solo se è nata dalla scheda): via
 * quelli sbagliati, dentro quelli giusti; i commenti pronti sui post di una pagina sbagliata si scartano.
 */
export async function allineaPersona(personaId: string, voci: VoceSocial[]): Promise<void> {
  const p = await db.persona.findUnique({ where: { id: personaId }, select: { fonte: true, ruolo: true, linkedinUrl: true, instagramUrl: true, facebookUrl: true } });
  if (!p || p.fonte !== "scheda") return;
  const sbagliate = voci.filter((v) => v.sbagliato === true);
  const soloAzienda = !!p.ruolo?.startsWith("titolare non trovato");
  const dati: { linkedinUrl?: string | null; instagramUrl?: string | null; facebookUrl?: string | null } = {};
  for (const [social, campo] of [["linkedin", "linkedinUrl"], ["instagram", "instagramUrl"], ["facebook", "facebookUrl"]] as const) {
    const ora = p[campo];
    const eSbagliato = !!ora && sbagliate.some((v) => chiaveProfilo(v.url) === chiaveProfilo(ora));
    if (ora && !eSbagliato) continue;
    const giusto = social === "linkedin" && soloAzienda ? null : voci.find((v) => v.social === social && vale(v) && (soloAzienda || v.di !== "azienda"))?.url.replace(/[?#].*$/, "").replace(/\/+$/, "") ?? null;
    if (giusto === ora) continue;
    // Il profilo LinkedIn è unico fra le persone: se è già di un'altra non si tocca.
    if (social === "linkedin" && giusto && (await db.persona.findFirst({ where: { id: { not: personaId }, linkedinUrl: { in: [giusto, `${giusto}/`] } }, select: { id: true } }))) continue;
    dati[campo] = giusto;
  }
  if (Object.keys(dati).length) await db.persona.update({ where: { id: personaId }, data: dati });
}

export const SEZIONI = ["azienda", "dimensione", "analisi", "osservazione", "titolare", "social", "contatto"] as const;
export type Sezione = (typeof SEZIONI)[number];

/** Dopo quali stati una sezione non si tocca più (si scarta e se ne fa un'altra, o si esce dalle interazioni). */
const CHIUSI: CodiceScheda[] = ["SCARTATA", "CHIUSA"];

/**
 * Aggiorna una sezione della scheda. Ogni dato porta la sua fonte e la data di lettura: senza, viene rifiutato.
 * Nessuna sezione cambia lo stato: per quello si aggiunge un passo (aggiungiPasso).
 */
export async function aggiornaScheda(id: string, sezione: string, d: Record<string, unknown>, chi = "alessio"): Promise<{ ok: true; stato: StatoScheda }> {
  const s = await carica(id);
  const stato = await statoAdesso(s);
  if (CHIUSI.includes(stato.codice)) throw new ErroreSchede(409, `La scheda è «${stato.nome}»: non si modifica più.`);

  switch (sezione as Sezione) {
    case "azienda": {
      const piva = pulisci(d.partita_iva);
      const norm = piva ? normalizzaPartitaIva(piva) : null;
      if (piva && !norm) throw new ErroreSchede(400, `Partita IVA non valida: ${piva}`);
      if (norm) {
        const altra = await db.schedaAzienda.findFirst({ where: { partitaIva: norm, id: { not: id } }, select: { id: true } });
        if (altra) throw new ErroreSchede(409, `Doppione: la P.IVA ${norm} è già nella scheda ${altra.id}. Scarta questa con DOPPIONE.`);
      }
      const casoStudioId = pulisci(d.caso_studio_id);
      // v3.167: l'indirizzo della mail, trovato o corretto a mano.
      const email = pulisci(d.email)?.toLowerCase() ?? null;
      if (email && !emailValida(email)) throw new ErroreSchede(400, `Indirizzo email non valido: ${email}`);
      if (email) await db.lead.update({ where: { id: s.leadId }, data: { email } });
      if (casoStudioId && !(await db.casoStudio.findUnique({ where: { id: casoStudioId }, select: { id: true } }))) throw new ErroreSchede(404, "Caso studio non trovato.");
      await db.schedaAzienda.update({
        where: { id },
        data: {
          ...(piva !== null && { partitaIva: norm }),
          ...(casoStudioId && { casoStudioId }),
          ...(d.profilo && typeof d.profilo === "object" ? { profilo: { ...((s.profilo ?? {}) as Record<string, unknown>), ...(d.profilo as Record<string, unknown>) } as Prisma.InputJsonValue } : {}),
        },
      });
      break;
    }
    case "dimensione": {
      const fatturato = intero(d.fatturato);
      const dipendenti = intero(d.dipendenti);
      if (fatturato == null && dipendenti == null) throw new ErroreSchede(400, "Serve il fatturato (euro) o il numero di dipendenti.");
      await db.schedaAzienda.update({
        where: { id },
        data: { fatturato, dipendenti, dimensioneFonte: fonte(d.fonte, "fonte"), dimensioneLettaIl: data(d.letto_il, "letto_il") },
      });
      break;
    }
    case "osservazione": {
      const voce = pulisci(d.voce);
      const esito = pulisci(d.esito);
      if (!voce || !(VOCI as readonly string[]).includes(voce)) throw new ErroreSchede(400, `Voce sconosciuta: ${voce}. Voci: ${VOCI.join(", ")}.`);
      if (!esito || !(ESITI as readonly string[]).includes(esito)) throw new ErroreSchede(400, `Esito: ${ESITI.join(", ")}.`);
      await db.schedaOsservazione.create({
        data: { schedaId: id, voce, esito, dettaglio: pulisci(d.dettaglio), fonteUrl: fonte(d.fonte, "fonte"), lettoIl: data(d.letto_il, "letto_il"), agente: chi },
      });
      break;
    }
    case "analisi": {
      const difettoRisoltoId = pulisci(d.difetto_risolto_id);
      if (difettoRisoltoId) {
        const dr = await db.difettoRisolto.findUnique({ where: { id: difettoRisoltoId }, select: { attivo: true } });
        if (!dr?.attivo) throw new ErroreSchede(404, "Difetto risolto non trovato (o non più attivo).");
      }
      let concorrente: Prisma.InputJsonValue | undefined;
      if (d.concorrente && typeof d.concorrente === "object") {
        const c = d.concorrente as Record<string, unknown>;
        const nomeC = pulisci(c.nome);
        if (!nomeC) throw new ErroreSchede(400, "Il concorrente vuole il nome.");
        concorrente = { nome: nomeC, voto: c.voto ?? null, recensioni: intero(c.recensioni), fonte: fonte(c.fonte, "concorrente.fonte"), letto_il: data(c.letto_il, "concorrente.letto_il").toISOString() };
      }
      await db.schedaAzienda.update({
        where: { id },
        data: { ...(pulisci(d.difetto) && { difetto: pulisci(d.difetto) }), ...(pulisci(d.soluzione) && { soluzione: pulisci(d.soluzione) }), ...(difettoRisoltoId && { difettoRisoltoId }), ...(concorrente && { concorrente }) },
      });
      break;
    }
    case "titolare": {
      if (stato.codice !== "TROVATA" && stato.codice !== "ANALIZZATA" && stato.codice !== "DA_VERIFICARE" && stato.codice !== "TITOLARE_TROVATO") {
        throw new ErroreSchede(409, "Dopo l'approvazione il titolare è una persona del CRM: si cambia da lì.");
      }
      const fonti = Array.isArray(d.fonti)
        ? (d.fonti as Record<string, unknown>[]).map((f, i) => ({ url: fonte(f?.url, `fonti[${i}].url`), cosa: pulisci(f?.cosa), letto_il: data(f?.letto_il, `fonti[${i}].letto_il`).toISOString() }))
        : undefined;
      const social = Array.isArray(d.social)
        ? (d.social as Record<string, unknown>[]).map((x, i) => {
            return socialValido(x, i, chi === "alessio");
          })
        : undefined;
      await db.schedaAzienda.update({
        where: { id },
        data: {
          ...(pulisci(d.nome) && { titolareNome: pulisci(d.nome) }),
          ...(pulisci(d.ruolo) && { titolareRuolo: pulisci(d.ruolo) }),
          ...(fonti && { titolareFonti: fonti }),
          ...(social && { titolareSocial: unisciSocial(vociSocial(s.titolareSocial), social, { daAlessio: chi === "alessio", sostituisci: true }) as Prisma.InputJsonValue }),
        },
      });
      break;
    }
    case "social": {
      // v3.149: i profili social (del titolare e dell'azienda) si aggiornano anche dopo l'approvazione: il giro dei
      // commenti segna l'ultimo post (o che non ce ne sono) e la scheda va in riscaldamento o «via BNI» da sola.
      if (!Array.isArray(d.social) || !d.social.length) throw new ErroreSchede(400, "Serve «social»: [{social, url, di, ultimo_post, controllato, letto_il}].");
      const daAlessio = chi === "alessio";
      const nuovi = (d.social as Record<string, unknown>[]).map((x, i) => socialValido(x, i, daAlessio));
      const voci = unisciSocial(vociSocial(s.titolareSocial), nuovi, { daAlessio });
      await db.schedaAzienda.update({ where: { id }, data: { titolareSocial: voci as Prisma.InputJsonValue } });
      if (s.personaId) {
        await allineaPersona(s.personaId, voci);
        const tolti = nuovi.filter((n) => n.sbagliato === true).map((n) => n.social);
        if (tolti.length) await db.bozzaCommento.updateMany({ where: { personaId: s.personaId, tipo: "COMMENTO", stato: "DA_PUBBLICARE", piattaforma: { in: tolti } }, data: { stato: "SCARTATA", decisaAt: new Date() } });
      }
      // Il messaggio di «Social fermi» parla di quelle pagine: se una era sbagliata, non c'è, o adesso pubblicano, va
      // riscritto. Quello già mandato non si tocca.
      if (s.bozzaMessaggio && s.messaggioSocial && ["SOCIAL_FERMI", "DA_SCRIVERE", "VIA_BNI"].includes(stato.codice)) {
        const dopo = await statoAdesso(await carica(id));
        if (dopo.codice !== stato.codice || nuovi.some((n) => n.sbagliato === true || n.assente === true)) {
          await db.schedaAzienda.update({ where: { id }, data: { bozzaMessaggio: null, messaggioSocial: null } });
        }
      }
      break;
    }
    case "contatto": {
      const testo = pulisci(d.bozza_messaggio);
      if (!testo) throw new ErroreSchede(400, "Manca la bozza del messaggio.");
      // Vincolo 7: nessuna offerta gratuita in cambio della call.
      if (/gratu|gratis|regal|omaggi|senza impegno|analisi (gratuita|del vostro|del tuo)/i.test(testo)) {
        throw new ErroreSchede(400, "Il messaggio offre qualcosa di gratuito (analisi, consulenza, regalo): la specifica lo vieta. Nomina il problema già risolto per un'azienda simile.");
      }
      await db.schedaAzienda.update({ where: { id }, data: { bozzaMessaggio: testo, messaggioSocial: pulisci(d.social) } });
      break;
    }
    default:
      throw new ErroreSchede(400, `Sezione sconosciuta: ${sezione}. Sezioni: ${SEZIONI.join(", ")}.`);
  }
  return { ok: true, stato: await statoAdesso(await carica(id)) };
}

// ─── I passi e le decisioni ─────────────────────────────────────────────────

/** Aggiunge un passo, solo se le regole lo ammettono (stato.ts → passoAmmesso). */
export async function aggiungiPasso(id: string, tipo: string, opz: { motivo?: string | null; nota?: string | null; chi?: string } = {}): Promise<StatoScheda> {
  const s = await carica(id);
  const stato = await statoAdesso(s);
  const no = passoAmmesso(tipo, stato.codice, {
    difetto: s.difetto,
    difettoRisolto: s.difettoRisolto ? { voce: s.difettoRisolto.voce, risultato: s.difettoRisolto.risultato } : null,
    osservazioni: s.osservazioni.map((o) => ({ voce: o.voce, esito: o.esito, fonteUrl: o.fonteUrl, lettoIl: o.lettoIl })),
    titolareNome: s.titolareNome,
    titolareFonti: fontiDi(s.titolareFonti),
    personaId: s.personaId,
  }, opz.motivo);
  if (no) throw new ErroreSchede(409, no);
  await db.schedaPasso.create({
    data: { schedaId: id, tipo, motivo: opz.motivo ?? null, nota: pulisci(opz.nota), chi: opz.chi ?? "alessio", chiave: chiavePasso(id, tipo) },
  });
  return await statoAdesso(await carica(id));
}

/**
 * Il titolare diventa una persona del CRM (all'approvazione). Prima si cerca: i doppioni si riconoscono dal profilo
 * LinkedIn (come «cerca»). Fonte "scheda": conteggi separati e fuori da "Passi di oggi".
 */
async function personaDelTitolare(s: SchedaCaricata): Promise<string> {
  if (s.personaId) return s.personaId;
  const social = socialDi(s.titolareSocial);
  // v3.151: senza titolare (passo SOLO_AZIENDA) la "persona" da scaldare è la pagina dell'azienda (Facebook, Instagram).
  const soloAzienda = !s.titolareNome && s.passi.some((x) => x.tipo === "SOLO_AZIENDA");
  const url = (k: string) => social.find((x) => x.social === k && (soloAzienda || x.di !== "azienda"))?.url?.replace(/[?#].*$/, "").replace(/\/+$/, "") ?? null;
  const linkedinUrl = soloAzienda ? null : url("linkedin");
  if (linkedinUrl) {
    const gia = await db.persona.findFirst({
      where: { OR: [linkedinUrl, `${linkedinUrl}/`].map((u) => ({ linkedinUrl: { equals: u, mode: "insensitive" as const } })) },
      select: { id: true, leadId: true },
    });
    if (gia) {
      if (!gia.leadId) await db.persona.update({ where: { id: gia.id }, data: { leadId: s.leadId } });
      return gia.id;
    }
  }
  const principale = [...social].sort((a, b) => (b.ultimoPost?.getTime() ?? 0) - (a.ultimoPost?.getTime() ?? 0))[0]?.social ?? null;
  const p = await db.persona.create({
    data: {
      nome: s.titolareNome ?? (social.length ? `Pagina di ${s.lead.name}` : s.lead.name).slice(0, 200),
      ruolo: s.titolareNome ? s.titolareRuolo : social.length ? "titolare non trovato: si scalda la pagina dell'azienda" : "titolare non trovato: si scrive una mail all'azienda",
      aziendaNome: s.lead.name,
      leadId: s.leadId,
      linkedinUrl,
      instagramUrl: url("instagram"),
      facebookUrl: url("facebook"),
      socialPrincipale: principale,
      fonte: "scheda",
      note: soloAzienda ? `Pagina dell'azienda dalla scheda ${s.id} (titolare non trovato)` : `Titolare dalla scheda azienda ${s.id}`,
    },
    select: { id: true },
  });
  return p.id;
}

/** La decisione di Alessio: sì (il titolare diventa persona, la scheda si scalda o va via BNI) o no con il motivo. */
export async function decidiScheda(id: string, si: boolean, opz: { motivo?: string | null; nota?: string | null; chi?: string } = {}): Promise<StatoScheda> {
  const chi = opz.chi ?? "alessio";
  if (!si) {
    const motivo = pulisci(opz.motivo) ?? "ALESSIO";
    if (!(MOTIVI_SCARTO as readonly string[]).includes(motivo)) throw new ErroreSchede(400, `Motivo: ${MOTIVI_SCARTO.join(", ")}.`);
    if (motivo === "ALESSIO" && !pulisci(opz.nota)) throw new ErroreSchede(400, "Scrivi due parole sul perché la scarti: i motivi si contano.");
    return aggiungiPasso(id, "SCARTATA", { motivo, nota: opz.nota, chi });
  }
  const s = await carica(id);
  const stato = await statoAdesso(s);
  if (stato.codice !== "ANALIZZATA") throw new ErroreSchede(409, `Si dice sì a una scheda con il titolare e il problema trovati; questa è «${stato.nome}».`);
  const personaId = await personaDelTitolare(s);
  await db.schedaAzienda.update({ where: { id }, data: { personaId } });
  return aggiungiPasso(id, "APPROVATA", { nota: opz.nota, chi });
}

/** I titolari approvati da scaldare (stato «In riscaldamento»): entrano nei giri dei commenti (profili_da_controllare). */
export async function titolariDaScaldare(oggi = new Date()) {
  const righe = await db.schedaAzienda.findMany({ where: { personaId: { not: null } }, select: { id: true }, orderBy: { updatedAt: "desc" } });
  const out: (SchedaCaricata & { stato: StatoScheda })[] = [];
  for (const r of righe) {
    const s = await leggiScheda(r.id, oggi);
    if (s.stato.codice === "IN_RISCALDAMENTO" && s.persona) out.push(s);
  }
  return out;
}

// ─── I casi studio: cosa hanno risolto ──────────────────────────────────────

export async function salvaDifettoRisolto(d: { id?: string | null; casoStudioId: string; voce: string; difetto: string; risultato: string; soluzione?: string | null; fonte?: string | null; attivo?: boolean }) {
  if (!(VOCI as readonly string[]).includes(d.voce)) throw new ErroreSchede(400, `Voce sconosciuta: ${d.voce}.`);
  const difetto = pulisci(d.difetto);
  const risultato = pulisci(d.risultato);
  if (!difetto) throw new ErroreSchede(400, "Scrivi il difetto risolto (una frase specifica).");
  if (!risultato) throw new ErroreSchede(400, "Serve il risultato documentato, con il numero: senza, il difetto non vale.");
  const campi = { casoStudioId: d.casoStudioId, voce: d.voce, difetto, risultato, soluzione: pulisci(d.soluzione), fonte: pulisci(d.fonte), attivo: d.attivo ?? true };
  if (d.id) return db.difettoRisolto.update({ where: { id: d.id }, data: campi });
  return db.difettoRisolto.create({ data: campi });
}

export async function elencoDifettiRisolti() {
  return db.casoStudio.findMany({
    where: { stato: "ATTIVO" },
    select: { id: true, titolo: true, settore: true, difettiRisolti: { orderBy: { createdAt: "asc" } } },
    orderBy: { titolo: "asc" },
  });
}

// ─── La lista del mattino ───────────────────────────────────────────────────

/** Le voci di Alessio di oggi sulle schede (lista.ts), con quello che serve per farle senza aprire altro. */
export async function listaDelMattinoSchede(oggi = new Date(), massimo?: number) {
  const tutte = await db.schedaAzienda.findMany({ select: SELEZIONE });
  const assenze = await caricaAssenze();
  const conStato = new Map(tutte.map((s) => [s.id, { s, stato: calcola(s, oggi, assenze) }]));
  const lista = listaDelMattino(
    [...conStato.values()].map(({ s, stato }) => ({ id: s.id, stato: stato.codice, haBozza: !!s.bozzaMessaggio && (stato.codice !== "DA_SCRIVERE" || s.messaggioSocial === "email"), daScaldare: daScaldareOggi(vociSocial(s.titolareSocial), s.persona?.bozze ?? [], oggi), da: s.passi.at(-1)?.quando ?? s.createdAt })),
    massimo,
  );
  return {
    ...lista,
    voci: lista.voci.map((v) => {
      const { s, stato } = conStato.get(v.schedaId)!;
      const social = socialDi(s.titolareSocial);
      return {
        ...v,
        nome: NOMI_VOCE_LISTA[v.tipo],
        azienda: s.lead.name,
        sito: s.lead.website,
        stato: stato.nome,
        titolare: s.titolareNome ?? (s.passi.some((x) => x.tipo === "SOLO_AZIENDA") ? (stato.codice === "DA_SCRIVERE" ? s.lead.email : "pagina dell'azienda") : null),
        social: social.map((x) => ({ social: x.social, url: x.url, ultimo_post: x.ultimoPost?.toISOString().slice(0, 10) ?? null })),
        fonti_titolare: fontiDi(s.titolareFonti).map((f) => f.url),
        difetto: s.difetto,
        caso_studio: s.difettoRisolto ? `${s.difettoRisolto.casoStudio.titolo}: ${s.difettoRisolto.risultato}` : null,
        bozza_messaggio: v.tipo === "MESSAGGIO" || v.tipo === "MAIL" ? s.bozzaMessaggio : null,
        persona_id: s.personaId,
      };
    }),
  };
}
