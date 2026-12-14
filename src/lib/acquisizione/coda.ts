/**
 * Acquisizione fuori BNI (v3.139, Fase 2) — la coda "Passi di oggi" e il contatore della settimana.
 *
 * Funzioni pure (niente DB): ricevono le persone con le loro interazioni, le bozze dei commenti e la configurazione,
 * e dicono cosa deve cliccare Alessio oggi. Lo stato di ogni persona viene SOLO da statoPersona() (stato.ts).
 *
 * Ordine (PROGETTO-ACQUISIZIONE-FUORI-BNI.md, cap. 8): prima chi è più vicino alla call.
 *   1. Richieste di call (almeno `richiesteCallMinime` al giorno quando ci sono, anche oltre il tempo)
 *   2. Inviti (newsletter su LinkedIn, blog/Substack su Facebook e Instagram)
 *   3. Richieste di collegamento (senza nota)
 *   4. Commenti (con la bozza dell'agente, se c'è)
 *   5. Persone nuove da seguire
 * La coda si ferma al tempo massimo del giorno (`minutiAlGiorno`): il resto passa a domani, con il conteggio.
 * Fanno eccezione le richieste di call minime e i commenti con la bozza dell'agente: quelli entrano sempre.
 */

import { ASSENZE_INIZIALI, normalizzaAssenze, type Assenza } from "./assenze";
import { COMMENTI_PRIMA_DEL_PASSO, percorsoDi, statoPersona, type InterazionePerStato, type Piattaforma, type StatoCalcolato, type Tipo } from "./stato";

// ─── Configurazione (Impostazioni → testi e limiti) ─────────────────────────

export interface TestiAcquisizione {
  /** Invito alla newsletter "Mad Chef" (LinkedIn). Mai personalizzato. */
  invitoNewsletter: string;
  /** Invito al blog o a Substack (Facebook / Instagram). Vuoto finché non c'è l'iscrizione (D2). */
  invitoBlog: string;
  /**
   * Richiesta di call: `{link}` (o `{calendario}`) diventa il link al calendario (se manca, il link si aggiunge in fondo);
   * `{nome}` e `{azienda}` diventano quelli della persona.
   */
  richiestaCall: string;
  /** v3.161: il messaggio a chi non ha prenotato. Stessi segnaposto della richiesta di call. */
  sollecitoCall: string;
  linkCalendario: string;
}

export interface LimitiAcquisizione {
  /** Tempo massimo di Alessio al giorno, in minuti. */
  minutiAlGiorno: number;
  /** Richieste di call da proporre comunque, anche oltre il tempo, quando ci sono persone pronte. */
  richiesteCallMinime: number;
  /** Obiettivo della settimana: richieste di call. */
  obiettivoSettimana: number;
  /** Giorni tra un commento e l'altro alla stessa persona quando non c'è una bozza su un post nuovo. */
  giorniTraCommenti: number;
  /** Minuti stimati per ogni passo. */
  minuti: Record<TipoPasso, number>;
  /** v3.162: quando Alessio è via; in quei giorni nessuno esce per silenzio. */
  assenze: Assenza[];
}

/** Chiede un giorno prima di dare il link: vale anche quando il calendario è pieno. */
export const SOLLECITO_CALL_DEFAULT =
  "Ciao {nome}, ti avevo proposto una chiacchierata per conoscerci meglio. So che il tempo è sempre poco, quindi nessuna fretta: se ti fa piacere, dimmi tu un giorno e un'ora comodi e mi organizzo io. Se preferisci, trovi i miei orari qui: {link}";

/** v3.164: a chi ha già risposto in chat non si scrive «ti avevo proposto…»: si riprende il discorso. */
export const RIPRESA_CALL =
  "Ciao {nome}, riprendo il filo della nostra chiacchierata: quando ti è comodo sentirci? Dimmi tu un giorno e un'ora e mi organizzo io. Se preferisci, trovi i miei orari qui: {link}";

export const TESTI_DEFAULT: TestiAcquisizione = { invitoNewsletter: "", invitoBlog: "", richiestaCall: "", sollecitoCall: SOLLECITO_CALL_DEFAULT, linkCalendario: "" };

export const LIMITI_DEFAULT: LimitiAcquisizione = {
  minutiAlGiorno: 30,
  richiesteCallMinime: 2,
  obiettivoSettimana: 10,
  giorniTraCommenti: 2,
  minuti: { CALL: 3, INVITO: 2, COLLEGAMENTO: 1, COMMENTO: 2, SEGUI: 1 },
  assenze: ASSENZE_INIZIALI,
};

const testo = (v: unknown, d: string) => (typeof v === "string" ? v : d);
const intero = (v: unknown, d: number, min: number, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const oggetto = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Quello che sta nel DB (JSON libero) diventa una configurazione sicura: ogni campo mancante o sbagliato prende il default. */
export function normalizzaConfig(testiDb: unknown, limitiDb: unknown): { testi: TestiAcquisizione; limiti: LimitiAcquisizione } {
  const t = oggetto(testiDb);
  const l = oggetto(limitiDb);
  const m = oggetto(l.minuti);
  const D = LIMITI_DEFAULT;
  return {
    testi: {
      invitoNewsletter: testo(t.invitoNewsletter, ""),
      invitoBlog: testo(t.invitoBlog, ""),
      richiestaCall: testo(t.richiestaCall, ""),
      sollecitoCall: testo(t.sollecitoCall, "").trim() ? testo(t.sollecitoCall, "") : SOLLECITO_CALL_DEFAULT,
      linkCalendario: testo(t.linkCalendario, ""),
    },
    limiti: {
      minutiAlGiorno: intero(l.minutiAlGiorno, D.minutiAlGiorno, 5, 240),
      richiesteCallMinime: intero(l.richiesteCallMinime, D.richiesteCallMinime, 0, 20),
      obiettivoSettimana: intero(l.obiettivoSettimana, D.obiettivoSettimana, 1, 100),
      giorniTraCommenti: intero(l.giorniTraCommenti, D.giorniTraCommenti, 0, 30),
      minuti: {
        CALL: intero(m.CALL, D.minuti.CALL, 0, 30),
        INVITO: intero(m.INVITO, D.minuti.INVITO, 0, 30),
        COLLEGAMENTO: intero(m.COLLEGAMENTO, D.minuti.COLLEGAMENTO, 0, 30),
        COMMENTO: intero(m.COMMENTO, D.minuti.COMMENTO, 0, 30),
        SEGUI: intero(m.SEGUI, D.minuti.SEGUI, 0, 30),
      },
      assenze: normalizzaAssenze(l.assenze),
    },
  };
}

/** Il testo della richiesta di call con il link al calendario. */
export function testoRichiestaCall(t: TestiAcquisizione): string {
  const base = t.richiestaCall.trim();
  const link = t.linkCalendario.trim();
  if (!base) return link;
  const segnaposto = ["{link}", "{calendario}"].find((s) => base.includes(s));
  if (segnaposto) return ["{link}", "{calendario}"].reduce((t, s) => t.split(s).join(link), base);
  return link ? `${base}\n${link}` : base;
}

/** Nei messaggi scritti dall'agente `{link}` / `{calendario}` diventano il link al calendario (se c'è). */
export function conIlLink(testo: string, link: string): string {
  const l = link.trim();
  return l ? ["{link}", "{calendario}"].reduce((t, s) => t.split(s).join(l), testo) : testo;
}

/** `{nome}` (solo il nome) e `{azienda}` nel testo diventano quelli della persona. */
export function personalizza(testo: string, p: { nome: string; aziendaNome: string | null }): string {
  const nome = p.nome.trim().split(/\s+/)[0] ?? "";
  return testo.split("{nome}").join(nome).split("{azienda}").join(p.aziendaNome?.trim() || "la tua azienda");
}

// ─── Chi è nel flusso ───────────────────────────────────────────────────────

/**
 * Le fonti delle persone di questo flusso. Le persone del Motore 121 (linkedin, rete_membro, sito) e i membri BNI
 * restano fuori dalla coda (D3: "la coda Passi di oggi solo per questo flusso; BNI tiene le sue pagine"),
 * a meno che Alessio non abbia già registrato qualcosa con loro qui.
 */
export const FONTI_DEL_FLUSSO = ["ricerca", "upvizory", "prototipo", "altro"] as const;

export function nelFlusso(p: { fonte: string; bniMembroId: string | null }, interazioni: number): boolean {
  if (p.fonte === "bni" || p.bniMembroId) return false;
  return interazioni > 0 || (FONTI_DEL_FLUSSO as readonly string[]).includes(p.fonte);
}

// ─── La coda ────────────────────────────────────────────────────────────────

export const TIPI_PASSO = ["CALL", "INVITO", "COLLEGAMENTO", "COMMENTO", "SEGUI"] as const;
export type TipoPasso = (typeof TIPI_PASSO)[number];

/** Cosa registra il tasto "Fatto" di ogni passo. */
export const TIPO_DEL_FATTO: Record<TipoPasso, Tipo> = {
  CALL: "RICHIESTA_CALL",
  INVITO: "INVITO_MANDATO",
  COLLEGAMENTO: "COLLEGAMENTO_CHIESTO",
  COMMENTO: "COMMENTO",
  SEGUI: "SEGUITO",
};

export const NOMI_PASSO: Record<TipoPasso, { titolo: string; spiega: string }> = {
  CALL: { titolo: "Richieste di call", spiega: "Ha risposto: mandagli il messaggio con il link al calendario." },
  INVITO: { titolo: "Inviti", spiega: "LinkedIn: invito alla newsletter. Facebook e Instagram: invito al blog." },
  COLLEGAMENTO: { titolo: "Richieste di collegamento", spiega: "Su LinkedIn, senza nota: ha già visto 2 tuoi commenti." },
  COMMENTO: { titolo: "Commenti da pubblicare", spiega: "Un commento a un suo post. Se c'è la bozza, copiala e sistemala." },
  SEGUI: { titolo: "Persone nuove da seguire", spiega: "Metti «segui» sul profilo dove pubblica." },
};

export interface PersonaDelFlusso {
  id: string;
  nome: string;
  /** "scheda" = titolare di una scheda azienda (segue la regola della scheda). */
  fonte?: string | null;
  ruolo: string | null;
  aziendaNome: string | null;
  leadId: string | null;
  linkedinUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  socialPrincipale: string | null;
  gradoLinkedin: number | null;
  interazioni: (InterazionePerStato & { tipo: string; registrataDa?: string | null; testo?: string | null })[];
}

export interface BozzaPerCoda {
  id: string;
  personaId: string;
  /** COMMENTO (su un post) | CALL | INVITO (messaggio scritto dall'agente per questa persona). */
  tipo?: string;
  postUrl: string;
  estratto: string | null;
  testo: string;
  createdAt: Date;
}

export interface Passo {
  /** Unico nella coda: tipo + persona (+ bozza). */
  chiave: string;
  tipo: TipoPasso;
  personaId: string;
  nome: string;
  ruolo: string | null;
  azienda: string | null;
  leadId: string | null;
  piattaforma: Piattaforma | null;
  /** Dove cliccare: il post (commento con bozza) o il profilo. */
  link: string | null;
  /** Il testo da copiare, se c'è. */
  testo: string | null;
  /** Manca il testo fisso: va scritto in Impostazioni. */
  testoMancante: boolean;
  bozzaId: string | null;
  postUrl: string | null;
  estratto: string | null;
  stato: StatoCalcolato;
  minuti: number;
}

export interface PersonaInAttesa {
  personaId: string;
  nome: string;
  azienda: string | null;
  piattaforma: Piattaforma | null;
  link: string | null;
  stato: StatoCalcolato;
}

export interface Coda {
  passi: Passo[];
  /** Per tipo: quanti passi ci sono in tutto e quanti sono rimandati a domani per il tempo. */
  conteggi: Record<TipoPasso, { totale: number; oggi: number; rimandati: number }>;
  minutiOggi: number;
  /** Chi aspetta una risposta da lui (collegamento, invito, call richiesta) o è a una call. */
  inAttesa: PersonaInAttesa[];
  /** Persone del flusso per stato (anche gli usciti). */
  perStato: Record<string, number>;
}

export function profiloSu(p: PersonaDelFlusso, piattaforma: Piattaforma | null): string | null {
  if (piattaforma === "linkedin") return p.linkedinUrl;
  if (piattaforma === "facebook") return p.facebookUrl;
  if (piattaforma === "instagram") return p.instagramUrl;
  return p.linkedinUrl ?? p.instagramUrl ?? p.facebookUrl;
}

/** Più vicino alla call = viene prima: stato più avanti, più risposte, più commenti, poi il nome (ordine stabile). */
function piuVicino(a: Passo, b: Passo): number {
  return b.stato.numero - a.stato.numero || b.stato.risposte - a.stato.risposte || b.stato.commenti - a.stato.commenti || a.nome.localeCompare(b.nome);
}

const GIORNO = 86_400_000;
const STATI_IN_ATTESA = ["COLLEGAMENTO_IN_ATTESA", "COLLEGATO", "ATTESA_RISPOSTA", "CALL_RICHIESTA", "DA_RISCRIVERE", "CALL_FISSATA", "PRONTO_VENDITA"];

export function calcolaCoda(
  persone: PersonaDelFlusso[],
  bozze: BozzaPerCoda[],
  config: { testi: TestiAcquisizione; limiti: LimitiAcquisizione },
  oggi: Date,
): Coda {
  const { testi, limiti } = config;
  const candidati: Passo[] = [];
  const inAttesa: PersonaInAttesa[] = [];
  const perStato: Record<string, number> = {};
  const bozzePer = new Map<string, BozzaPerCoda[]>();
  const messaggi = new Map<string, BozzaPerCoda>(); // `${tipo}:${personaId}` → il messaggio più recente
  for (const b of bozze) {
    const tipo = b.tipo ?? "COMMENTO";
    if (tipo === "COMMENTO") bozzePer.set(b.personaId, [...(bozzePer.get(b.personaId) ?? []), b]);
    else {
      const k = `${tipo}:${b.personaId}`;
      const gia = messaggi.get(k);
      if (!gia || gia.createdAt < b.createdAt) messaggi.set(k, b);
    }
  }

  for (const p of persone) {
    const stato = statoPersona(p, p.interazioni, oggi, limiti.assenze);
    perStato[stato.codice] = (perStato[stato.codice] ?? 0) + 1;
    if (stato.codice === "USCITO" || stato.codice === "CLIENTE") continue;
    const piattaforma = stato.percorso ?? percorsoDi(p);
    const profilo = profiloSu(p, piattaforma);
    const base = { personaId: p.id, nome: p.nome, ruolo: p.ruolo, azienda: p.aziendaNome, leadId: p.leadId, piattaforma, stato };
    const passo = (tipo: TipoPasso, extra: Partial<Passo> = {}): Passo => ({
      ...base,
      chiave: `${tipo}:${p.id}`,
      tipo,
      link: profilo,
      testo: null,
      testoMancante: false,
      bozzaId: null,
      postUrl: null,
      estratto: null,
      minuti: limiti.minuti[tipo],
      ...extra,
    });

    if (STATI_IN_ATTESA.includes(stato.codice)) inAttesa.push({ personaId: p.id, nome: p.nome, azienda: p.aziendaNome, piattaforma, link: profilo, stato });

    if (stato.codice === "PRONTO_CALL") {
      // Il messaggio scritto dall'agente per lui, se c'è; altrimenti il testo fisso.
      const m = messaggi.get(`CALL:${p.id}`);
      const t = m ? personalizza(conIlLink(m.testo, testi.linkCalendario), p) : personalizza(testoRichiestaCall(testi), p);
      candidati.push(passo("CALL", { testo: t || null, testoMancante: !m && (!testi.richiestaCall.trim() || !testi.linkCalendario.trim()), bozzaId: m?.id ?? null }));
    }
    if (stato.codice === "PRONTO_INVITO") {
      const m = messaggi.get(`INVITO:${p.id}`);
      const t = m ? personalizza(m.testo, p) : (piattaforma === "linkedin" ? testi.invitoNewsletter : testi.invitoBlog).trim();
      candidati.push(passo("INVITO", { testo: t || null, testoMancante: !t, bozzaId: m?.id ?? null }));
    }
    if (stato.codice === "PRONTO_COLLEGAMENTO") candidati.push(passo("COLLEGAMENTO", { link: p.linkedinUrl }));

    if (!stato.daCommentare) continue;
    const seguito = p.interazioni.some((i) => i.tipo === "SEGUITO");
    if (!seguito && stato.commenti === 0) {
      candidati.push(passo("SEGUI"));
      continue;
    }
    // Un commento al giorno per persona: la bozza più vecchia, se c'è; senza bozza, solo dopo `giorniTraCommenti`.
    const commentiOggi = p.interazioni.some((i) => i.tipo === "COMMENTO" && oggi.getTime() - i.quando.getTime() < GIORNO);
    if (commentiOggi) continue;
    const bozza = (bozzePer.get(p.id) ?? []).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];
    if (bozza) {
      candidati.push(passo("COMMENTO", { chiave: `COMMENTO:${p.id}:${bozza.id}`, link: bozza.postUrl, testo: bozza.testo, bozzaId: bozza.id, postUrl: bozza.postUrl, estratto: bozza.estratto }));
      continue;
    }
    const ultimo = [...p.interazioni].filter((i) => i.tipo === "COMMENTO").sort((a, b) => b.quando.getTime() - a.quando.getTime())[0];
    if (!ultimo || oggi.getTime() - ultimo.quando.getTime() >= limiti.giorniTraCommenti * GIORNO) candidati.push(passo("COMMENTO"));
  }

  // Il tempo: le richieste di call minime e i commenti con bozza entrano comunque, poi tutto in ordine finché c'è tempo.
  const conteggi = Object.fromEntries(TIPI_PASSO.map((t) => [t, { totale: 0, oggi: 0, rimandati: 0 }])) as Coda["conteggi"];
  const passi: Passo[] = [];
  let minutiOggi = 0;
  for (const tipo of TIPI_PASSO) {
    const delTipo = candidati.filter((c) => c.tipo === tipo).sort(piuVicino);
    conteggi[tipo].totale = delTipo.length;
    delTipo.forEach((c, i) => {
      // I commenti con la bozza dell'agente entrano sempre: sono il lavoro del mattino e del pomeriggio (2/12).
      const obbligata = (tipo === "CALL" && i < limiti.richiesteCallMinime) || (tipo === "COMMENTO" && !!c.bozzaId);
      if (obbligata || minutiOggi + c.minuti <= limiti.minutiAlGiorno) {
        passi.push(c);
        minutiOggi += c.minuti;
        conteggi[tipo].oggi++;
      } else conteggi[tipo].rimandati++;
    });
  }

  inAttesa.sort((a, b) => b.stato.numero - a.stato.numero || a.nome.localeCompare(b.nome));
  return { passi, conteggi, minutiOggi, inAttesa, perStato };
}

/**
 * Dal 3/12 (Alessio) commenti, collegamenti, inviti e "segui" si lavorano nell'artifact «Commenti LinkedIn»: il CRM ne
 * riceve solo la copia della sera. In "Passi di oggi" restano le richieste di call, così niente si vede in due posti.
 */
export const PASSI_NELL_ARTIFACT: readonly TipoPasso[] = ["INVITO", "COLLEGAMENTO", "COMMENTO", "SEGUI"];

export function soloPassiDelCrm(c: Coda): Coda {
  const passi = c.passi.filter((p) => !PASSI_NELL_ARTIFACT.includes(p.tipo));
  const conteggi = { ...c.conteggi };
  for (const t of PASSI_NELL_ARTIFACT) conteggi[t] = { totale: 0, oggi: 0, rimandati: 0 };
  return { ...c, passi, conteggi, minutiOggi: passi.reduce((n, p) => n + p.minuti, 0) };
}

// ─── Il contatore della settimana ───────────────────────────────────────────

export interface ContatoreSettimana {
  /** Solo a persone della relazione (v3.160.1): i primi messaggi alle aziende delle schede stanno in `messaggiAziende`. */
  richiesteCall: number;
  obiettivo: number;
  risposte: number;
  callFissate: number;
  callFatte: number;
  /** Persone uscite questa settimana per silenzio (calcolate, non scritte). */
  uscitiPerSilenzio: number;
  /** Messaggi mandati da Alessio ai titolari e alle pagine delle schede azienda (quelli partiti dal CRM non contano). */
  messaggiAziende?: number;
}

/** I fatti della settimana (lunedì 00:00 → lunedì dopo, ora di Roma). Le risposte: ai commenti, all'invito, iscrizioni. */
export function contaSettimana(
  interazioni: { tipo: string; quando: Date; fonte?: string | null; registrataDa?: string | null }[],
  settimana: { inizio: Date; fine: Date },
  obiettivo: number,
  usciteIl: (Date | null)[] = [],
): ContatoreSettimana {
  const dentro = (d: Date) => d >= settimana.inizio && d < settimana.fine;
  const n = (tipi: string[]) => interazioni.filter((i) => tipi.includes(i.tipo) && dentro(i.quando)).length;
  // Una richiesta partita in automatico dal CRM non l'ha fatta Alessio (la mail a Imedia dell'8/12).
  const chieste = interazioni.filter((i) => i.tipo === "RICHIESTA_CALL" && i.registrataDa !== "crm" && dentro(i.quando));
  const uscitiPerSilenzio = usciteIl.filter((d) => d && dentro(d)).length;
  return {
    richiesteCall: chieste.filter((i) => i.fonte !== "scheda").length,
    obiettivo,
    risposte: n(["RISPOSTA_A_COMMENTO", "RISPOSTA_INVITO", "ISCRIZIONE"]),
    callFissate: n(["CALL_PRENOTATA"]),
    callFatte: n(["CALL_FATTA"]),
    uscitiPerSilenzio,
    messaggiAziende: chieste.filter((i) => i.fonte === "scheda").length,
  };
}

// Riesportato per chi costruisce le schede (quanti commenti servono prima del passo).
export { COMMENTI_PRIMA_DEL_PASSO };

// ─── Le call prenotate dal calendario (D4: niente agente, lo fa il CRM) ─────

const parole = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((x) => x.length > 1);

/**
 * Chi tra le persone con la call richiesta ha prenotato questo evento: tutte le parole del suo nome (almeno 2) devono
 * stare nel nome di chi ha prenotato o nel titolo dell'evento. Se combaciano più persone non si sceglie: nessuna.
 */
export function chiHaPrenotato(
  evento: { attendeeName: string | null; summary: string; attendeeEmail: string | null },
  candidati: { id: string; nome: string }[],
): string | null {
  const dove = new Set([...parole(evento.attendeeName ?? ""), ...parole(evento.summary), ...parole((evento.attendeeEmail ?? "").split("@")[0])]);
  const trovati = candidati.filter((c) => {
    const p = parole(c.nome);
    return p.length >= 2 && p.every((x) => dove.has(x));
  });
  return trovati.length === 1 ? trovati[0].id : null;
}
