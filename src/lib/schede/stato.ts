/**
 * Catena di agenti sulla scheda azienda (v3.143, specifica di Alessio del 2026-12-08) — la regola degli stati.
 *
 * Lo stato NON si scrive: si calcola dai passi della scheda (scheda_passi) e, dopo l'approvazione, dalle interazioni
 * del titolare (interazioni, le stesse delle persone). Questa è l'unica copia della regola: la usano la pagina delle
 * schede, il connettore e (Fase 5) la lista del mattino. Funzione pura (niente DB): si prova con i test.
 * Vedi PROGETTO-CATENA-SCHEDE-AZIENDA.md, cap. 4.
 */

/** La lista di controllo dell'Analista: sempre le stesse voci. */
export const VOCI = [
  "sito_telefono", // si legge bene da telefono?
  "chiarezza_offerta", // si capisce cosa vendono e a chi?
  "modo_contatto", // c'è un modo chiaro per contattarli?
  "ultimo_aggiornamento", // data dell'ultimo aggiornamento visibile
  "recensioni", // numero, voto, risposte del titolare, confronto col concorrente
  "social", // ultimo post per profilo aziendale
  "pubblicita", // annunci attivi (Libreria inserzioni Meta, Centro trasparenza Google)
  // Aggiunta da Alessio il 2026-12-08 (non è nella specifica): è il difetto che 3 casi studio su 4 hanno risolto.
  "prove_visibili", // opere, cantieri, casi raccontati, testimonianze: chi non li conosce li trova?
] as const;
export type Voce = (typeof VOCI)[number];

export const NOMI_VOCE: Record<Voce, string> = {
  sito_telefono: "Sito da telefono",
  chiarezza_offerta: "Cosa vendono e a chi",
  modo_contatto: "Modo per contattarli",
  ultimo_aggiornamento: "Ultimo aggiornamento del sito",
  recensioni: "Recensioni Google",
  social: "Social aziendali",
  pubblicita: "Pubblicità",
  prove_visibili: "Prove visibili (opere, casi, testimonianze)",
};

export const ESITI = ["ok", "difetto", "mancante"] as const;
export type Esito = (typeof ESITI)[number];

/** I fatti della scheda. Gli stati dopo l'approvazione non sono passi: vengono dalle interazioni del titolare. */
export const PASSI = [
  "TROVATA", // il Ricercatore (o Alessio) la inserisce dentro il profilo
  "ANALIZZATA", // l'Analista ha un difetto abbinato a un caso studio
  "TITOLARE_UNA_FONTE", // un nome, una fonte sola → da verificare
  "TITOLARE_DUE_FONTI", // due fonti concordi
  "TITOLARE_CONFERMATO", // Alessio l'ha verificato sul profilo
  "APPROVATA", // Alessio dice sì
  "SCARTATA", // con motivo, da chiunque prima dell'approvazione
] as const;
export type Passo = (typeof PASSI)[number];

export const MOTIVI_SCARTO = ["FUORI_PROFILO", "NESSUN_DIFETTO", "SENZA_TITOLARE", "DOPPIONE", "TITOLARE_SBAGLIATO", "ALESSIO"] as const;
export type MotivoScarto = (typeof MOTIVI_SCARTO)[number];

/** Le uscite dopo l'approvazione: vengono dal titolare, non dalla scheda. */
export const MOTIVI_CHIUSURA = ["SILENZIO", "RIFIUTO", "USCITA"] as const;
export type MotivoChiusura = (typeof MOTIVI_CHIUSURA)[number];

export const NOMI_MOTIVO_SCHEDA: Record<MotivoScarto | MotivoChiusura, string> = {
  FUORI_PROFILO: "fuori profilo",
  NESSUN_DIFETTO: "nessun difetto risolvibile",
  SENZA_TITOLARE: "chi decide non si trova",
  DOPPIONE: "doppione",
  TITOLARE_SBAGLIATO: "titolare sbagliato",
  ALESSIO: "scartata da Alessio",
  SILENZIO: "4 settimane di silenzio",
  RIFIUTO: "ha rifiutato la call",
  USCITA: "uscito dal flusso",
};

export const STATI_SCHEDA = [
  { codice: "TROVATA", nome: "Trovata" },
  { codice: "ANALIZZATA", nome: "Analizzata" },
  { codice: "DA_VERIFICARE", nome: "Titolare da verificare" },
  { codice: "TITOLARE_TROVATO", nome: "Titolare trovato" },
  { codice: "IN_RISCALDAMENTO", nome: "In riscaldamento" },
  { codice: "VIA_BNI", nome: "Via BNI" },
  { codice: "PRONTA_CONTATTO", nome: "Pronta per il contatto" },
  { codice: "CONTATTATA", nome: "Contattata" },
  { codice: "CALL_FISSATA", nome: "Call fissata" },
  { codice: "SCARTATA", nome: "Scartata" },
  { codice: "CHIUSA", nome: "Chiusa" },
] as const;
/** "Approvata" non è uno stato in cui si resta: con il sì la scheda passa subito a In riscaldamento o Via BNI. */
export type CodiceScheda = (typeof STATI_SCHEDA)[number]["codice"];

export const GIORNI_SILENZIO_SCHEDA = 28;
/** Assunzione da confermare con Alessio: "attivo su un social" = un post negli ultimi 90 giorni. */
export const GIORNI_SOCIAL_ATTIVO = 90;

/** Le interazioni di Alessio sui post del titolare: dalla prima contano le 4 settimane di silenzio. */
const MOSSE_DI_ALESSIO = ["COMMENTO", "MI_PIACE", "SEGUITO", "COLLEGAMENTO_CHIESTO"];
/** Un segno di ritorno del titolare: basta il primo (specifica; regola diversa da statoPersona, conflitto C3). */
export const SEGNI_DEL_TITOLARE = ["RISPOSTA_A_COMMENTO", "COLLEGAMENTO_ACCETTATO", "MI_PIACE_RICEVUTO", "RISPOSTA_INVITO", "ISCRIZIONE"];

export interface PassoScheda {
  tipo: string;
  quando: Date;
  motivo?: string | null;
  nota?: string | null;
}

export interface SocialTitolare {
  social: string;
  url: string;
  ultimoPost: Date | null;
  /** Di chi è il profilo: del titolare o la pagina dell'azienda (v3.149: si scalda anche commentando l'azienda). */
  di?: "titolare" | "azienda";
  /** Qualcuno (il giro dei commenti) ha guardato i post: ultimoPost null + controllato = nessun post. */
  controllato?: boolean;
}

export interface InterazioneTitolare {
  tipo: string;
  quando: Date;
  esito?: string | null;
}

export interface StatoScheda {
  codice: CodiceScheda;
  nome: string;
  /** Per SCARTATA e CHIUSA. */
  motivo: MotivoScarto | MotivoChiusura | null;
  nota: string | null;
  /** Il titolare ha pubblicato negli ultimi 90 giorni su almeno un social. */
  titolareAttivo: boolean;
  /** Da quando contano le 4 settimane (solo in riscaldamento). */
  silenzioDal: Date | null;
}

const fai = (codice: CodiceScheda, extra: Partial<Omit<StatoScheda, "codice" | "nome">> = {}): StatoScheda => ({
  codice,
  nome: STATI_SCHEDA.find((s) => s.codice === codice)!.nome,
  motivo: extra.motivo ?? null,
  nota: extra.nota ?? null,
  titolareAttivo: extra.titolareAttivo ?? false,
  silenzioDal: extra.silenzioDal ?? null,
});

/**
 * Il titolare si può scaldare: lui o la sua azienda hanno un post negli ultimi 90 giorni su almeno un social, oppure
 * c'è un profilo che nessuno ha ancora guardato (lo guarda il giro dei commenti e lo segna: se è fermo o vuoto, la
 * scheda va «via BNI»).
 */
export function titolareAttivo(social: SocialTitolare[], oggi: Date): boolean {
  return social.some((s) => {
    if (s.ultimoPost) return oggi.getTime() - s.ultimoPost.getTime() <= GIORNI_SOCIAL_ATTIVO * 86_400_000;
    return !!s.url && !s.controllato;
  });
}

const motivoScarto = (m: string | null | undefined): MotivoScarto =>
  (MOTIVI_SCARTO as readonly string[]).includes(m ?? "") ? (m as MotivoScarto) : "ALESSIO";

export function statoScheda(passi: PassoScheda[], social: SocialTitolare[], interazioni: InterazioneTitolare[], oggi: Date): StatoScheda {
  const ha = (t: Passo) => passi.some((p) => p.tipo === t);
  const attivo = titolareAttivo(social, oggi);

  // 1. Lo scarto vince su tutto quello che viene prima dell'approvazione (lo scarto dopo non è ammesso: si esce dalle interazioni).
  const scarto = passi.find((p) => p.tipo === "SCARTATA");
  if (scarto && !ha("APPROVATA")) return fai("SCARTATA", { motivo: motivoScarto(scarto.motivo), nota: scarto.nota ?? null, titolareAttivo: attivo });

  // 2. Prima dell'approvazione: il passo più avanti fatto.
  if (!ha("APPROVATA")) {
    if (ha("TITOLARE_DUE_FONTI") || ha("TITOLARE_CONFERMATO")) return fai("TITOLARE_TROVATO", { titolareAttivo: attivo });
    if (ha("TITOLARE_UNA_FONTE")) return fai("DA_VERIFICARE", { titolareAttivo: attivo });
    if (ha("ANALIZZATA")) return fai("ANALIZZATA", { titolareAttivo: attivo });
    return fai("TROVATA", { titolareAttivo: attivo });
  }

  // 3. Dopo l'approvazione: parlano le interazioni del titolare (stessa tabella delle persone).
  const ordinate = [...interazioni].sort((a, b) => a.quando.getTime() - b.quando.getTime());
  const c = (t: string) => ordinate.some((i) => i.tipo === t);
  const extra = { titolareAttivo: attivo };

  const uscita = [...ordinate].reverse().find((i) => i.tipo === "USCITA");
  if (uscita) return fai("CHIUSA", { ...extra, motivo: uscita.esito === "SILENZIO" ? "SILENZIO" : uscita.esito === "RIFIUTO" ? "RIFIUTO" : "USCITA" });
  if (c("RIFIUTO")) return fai("CHIUSA", { ...extra, motivo: "RIFIUTO" });
  if (c("CALL_PRENOTATA") || c("CALL_FATTA") || c("CLIENTE")) return fai("CALL_FISSATA", extra);
  if (c("RICHIESTA_CALL")) return fai("CONTATTATA", extra);
  if (ordinate.some((i) => SEGNI_DEL_TITOLARE.includes(i.tipo))) return fai("PRONTA_CONTATTO", extra);

  const prima = ordinate.find((i) => MOSSE_DI_ALESSIO.includes(i.tipo)) ?? null;
  if (prima) {
    if (oggi.getTime() - prima.quando.getTime() >= GIORNI_SILENZIO_SCHEDA * 86_400_000) return fai("CHIUSA", { ...extra, motivo: "SILENZIO" });
    return fai("IN_RISCALDAMENTO", { ...extra, silenzioDal: prima.quando });
  }
  // Approvata, niente ancora fatto: attivo → si scalda; non attivo da nessuna parte → si porta nei 121.
  return fai(attivo ? "IN_RISCALDAMENTO" : "VIA_BNI", extra);
}

// ─── Le regole dei passi: cosa si può aggiungere e quando ───────────────────

export interface SchedaPerRegole {
  difetto: string | null;
  difettoRisolto: { voce: string; risultato: string } | null;
  osservazioni: { voce: string; esito: string; fonteUrl: string | null; lettoIl: Date | null }[];
  titolareNome: string | null;
  titolareFonti: { url: string; lettoIl: Date | null }[];
  personaId: string | null;
}

/** Da quali stati si può fare un passo. SCARTATA: da tutti gli stati prima dell'approvazione. */
const DA: Record<Exclude<Passo, "SCARTATA">, CodiceScheda[]> = {
  TROVATA: [],
  ANALIZZATA: ["TROVATA"],
  TITOLARE_UNA_FONTE: ["ANALIZZATA"],
  TITOLARE_DUE_FONTI: ["ANALIZZATA", "DA_VERIFICARE"],
  TITOLARE_CONFERMATO: ["DA_VERIFICARE"],
  APPROVATA: ["TITOLARE_TROVATO"],
};
const PRIMA_DELL_APPROVAZIONE: CodiceScheda[] = ["TROVATA", "ANALIZZATA", "DA_VERIFICARE", "TITOLARE_TROVATO"];

/** Due fonti sono "concordi" se sono due pagine diverse (stesso indirizzo = una fonte). */
export function fontiDistinte(fonti: { url: string }[]): number {
  return new Set(fonti.map((f) => f.url.trim().replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/^https?:\/\/(www\.)?/i, "").toLowerCase()).filter(Boolean)).size;
}

/**
 * Il passo si può fare? Risponde con il motivo se no. Qui stanno i vincoli della specifica che si possono controllare:
 * un difetto vale solo se un caso studio l'ha risolto con un risultato documentato e se un'osservazione con fonte lo mostra;
 * il titolare vuole due fonti diverse; niente approvazione senza il titolare nel CRM.
 */
export function passoAmmesso(tipo: string, stato: CodiceScheda, s: SchedaPerRegole, motivo?: string | null): string | null {
  if (!(PASSI as readonly string[]).includes(tipo)) return `Passo sconosciuto: ${tipo}. Ammessi: ${PASSI.join(", ")}.`;
  if (tipo === "SCARTATA") {
    if (!PRIMA_DELL_APPROVAZIONE.includes(stato)) return `Dallo stato «${nomeStato(stato)}» non si scarta: dopo l'approvazione si esce dalle interazioni del titolare.`;
    if (!(MOTIVI_SCARTO as readonly string[]).includes(motivo ?? "")) return `Serve il motivo dello scarto: ${MOTIVI_SCARTO.join(", ")}.`;
    return null;
  }
  const da = DA[tipo as Exclude<Passo, "SCARTATA">];
  if (tipo === "TROVATA") return "TROVATA si scrive solo quando la scheda nasce.";
  if (!da.includes(stato)) return `«${tipo}» si fa da: ${da.map(nomeStato).join(", ")}. La scheda è «${nomeStato(stato)}».`;

  if (tipo === "ANALIZZATA") {
    if (!s.difetto?.trim()) return "Manca il difetto principale (una frase).";
    if (!s.difettoRisolto) return "Il difetto non è abbinato a un caso studio che l'ha risolto: senza, non vale (scarta con NESSUN_DIFETTO).";
    if (!s.difettoRisolto.risultato.trim()) return "Il caso studio abbinato non ha un risultato documentato.";
    const prova = s.osservazioni.find((o) => o.voce === s.difettoRisolto!.voce && o.esito === "difetto" && o.fonteUrl && o.lettoIl);
    if (!prova) return `Nessuna osservazione con fonte e data mostra il difetto sulla voce «${NOMI_VOCE[s.difettoRisolto.voce as Voce] ?? s.difettoRisolto.voce}».`;
  }
  if (tipo === "TITOLARE_UNA_FONTE" || tipo === "TITOLARE_DUE_FONTI") {
    if (!s.titolareNome?.trim()) return "Manca il nome del titolare.";
    const n = fontiDistinte(s.titolareFonti);
    if (n < 1) return "Il titolare non ha nessuna fonte (indirizzo della pagina).";
    if (tipo === "TITOLARE_DUE_FONTI" && n < 2) return "Servono due fonti diverse e concordi: con una sola è «da verificare» (TITOLARE_UNA_FONTE).";
  }
  if (tipo === "APPROVATA" && !s.personaId) return "Il titolare non è ancora una persona del CRM.";
  return null;
}

export function nomeStato(c: CodiceScheda): string {
  return STATI_SCHEDA.find((s) => s.codice === c)?.nome ?? c;
}

/** Chiave contro i doppioni dei passi: stessa scheda, stesso passo (uno solo di ogni tipo). */
export function chiavePasso(schedaId: string, tipo: string): string {
  return `${schedaId}:${tipo}`;
}

/** P.IVA italiana: 11 cifre, senza "IT" e spazi. null se non lo è. */
export function normalizzaPartitaIva(v: string | null | undefined): string | null {
  const s = (v ?? "").replace(/\s+/g, "").replace(/^IT/i, "");
  return /^\d{11}$/.test(s) ? s : null;
}
