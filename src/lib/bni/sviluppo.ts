/**
 * v3.159 Sviluppo BNI (schermate approvate da Alessio il 9/12): le regole pure della pagina. I 4 passi del diagramma:
 * 1. chiedi il 121 (le richieste su WhatsApp), 2. fai il 121, 3. segna le referenze, 4. contatta la referenza
 * (poi call e vendita). Niente DB: i dati li carica sviluppo-server.ts.
 */

/** Dopo 72 ore senza risposta (alla richiesta o al follow-up) si manda il follow-up (regola v3.105). */
export const ORE_SENZA_RISPOSTA = 72;
/** Fino a questa data i nuovi 121 sono in pausa (Alessio, 2/12: "niente nuovi 121 fino a gennaio"). */
export const RIPRESA_121 = new Date("2027-01-01T00:00:00+01:00");

export interface Richiesta {
  voceId: string;
  membroId: string;
  nome: string;
  chi: string;
  telefono: string | null;
  messaggio: string;
  followup: string;
  /** Quando Alessio l'ha mandata (null = da mandare). */
  mandataIl: Date | null;
  followupAt: Date | null;
}

export interface Richieste {
  daMandare: Richiesta[];
  /** Mandata da più di 72 ore (o dal follow-up) senza risposta: tocca al follow-up. */
  senzaRisposta: Richiesta[];
  inAttesa: Richiesta[];
}

export function dividiRichieste(r: Richiesta[], oggi = new Date()): Richieste {
  const limite = oggi.getTime() - ORE_SENZA_RISPOSTA * 3600_000;
  const ultimo = (x: Richiesta) => (x.followupAt ?? x.mandataIl)!.getTime();
  return {
    daMandare: r.filter((x) => !x.mandataIl),
    inAttesa: r.filter((x) => x.mandataIl && ultimo(x) > limite).sort((a, b) => b.mandataIl!.getTime() - a.mandataIl!.getTime()),
    senzaRisposta: r.filter((x) => x.mandataIl && ultimo(x) <= limite).sort((a, b) => a.mandataIl!.getTime() - b.mandataIl!.getTime()),
  };
}

export interface Fatto121 {
  oneToOneId: string;
  membroId: string;
  nome: string;
  chi: string;
  data: Date;
  /** Le referenze segnate per questo membro. */
  referenze: number;
  /** Alessio ha finito di segnarle (anche «Nessuna»). */
  chiuso: boolean;
}

/** Il passo 3: l'ultimo 121 di ogni membro con le referenze ancora da segnare, dal più recente. */
export function daSegnare(fatti: Fatto121[]): Fatto121[] {
  return fatti.filter((f) => !f.chiuso).sort((a, b) => b.data.getTime() - a.data.getTime());
}

export type FaseReferenza = "DA_CONTATTARE" | "CONTATTATA" | "CALL" | "CLIENTE";

export interface Referenza {
  id: string;
  nome: string;
  azienda: string | null;
  telefono: string | null;
  membro: string;
  ricevutaIl: Date | null;
  contattataIl: Date | null;
  callIl: Date | null;
  clienteIl: Date | null;
}

export function faseReferenza(r: Referenza): FaseReferenza {
  if (r.clienteIl) return "CLIENTE";
  if (r.callIl) return "CALL";
  if (r.contattataIl) return "CONTATTATA";
  return "DA_CONTATTARE";
}

/** Il passo 4: le referenze ancora aperte, dalla prima ricevuta (chi aspetta da più tempo prima). */
export function referenzeAperte(r: Referenza[]): Referenza[] {
  return r.filter((x) => faseReferenza(x) !== "CLIENTE").sort((a, b) => (a.ricevutaIl?.getTime() ?? 0) - (b.ricevutaIl?.getTime() ?? 0));
}

/** Il primo messaggio alla referenza: dice chi te l'ha passata (la forza di BNI) e chiede 20 minuti. */
export function messaggioReferenza(nome: string, membro: string): string {
  const primo = nome.trim().split(/\s+/)[0] || nome.trim();
  return `Ciao ${primo}, sono Alessio Loi di Karalisweb. Mi ha dato il tuo contatto ${membro}, del BNI: mi ha parlato bene di te e del tuo lavoro.\nTi va di sentirci 20 minuti, così ci conosciamo?`;
}

/** Al 121 chiedi chi conosce, in quest'ordine (Alessio, 31/10: ORDINE_PERSONE in presentazioni-regole.ts). */
export const COSA_CHIEDERE = [
  "chi lavora nel digitale come te (web, marketing, grafica, foto e video): colleghi con cui collaborare",
  "chi lavora con tante aziende: commercialisti, avvocati, consulenti",
  "aziende come quelle dei tuoi casi studio, chiedendo il nome di chi decide",
  "aziende di casa, turismo e benessere",
] as const;

export interface Fase {
  codice: string;
  nome: string;
  numero: number | null;
  /** Tocca ad Alessio (in oro). */
  tuo: boolean;
}

export function contaFasi(d: { richieste: Richieste; fissati: number; fatti: number; segnare: number; referenze: Referenza[] }, oggi = new Date()): Fase[] {
  const fasi = d.referenze.map(faseReferenza);
  const chiedi = d.richieste.daMandare.length + d.richieste.senzaRisposta.length;
  return [
    // In pausa (fino a gennaio) le richieste restano da parte: niente numero e niente oro.
    { codice: "CHIEDI", nome: "Chiedi il 121", numero: oggi < RIPRESA_121 ? null : chiedi, tuo: oggi >= RIPRESA_121 && chiedi > 0 },
    { codice: "CHIESTI", nome: "121 chiesti", numero: d.richieste.inAttesa.length, tuo: false },
    { codice: "FISSATI", nome: "121 fissati", numero: d.fissati, tuo: d.fissati > 0 },
    { codice: "FATTI", nome: "121 fatti", numero: d.fatti, tuo: false },
    { codice: "SEGNARE", nome: "Segna le referenze", numero: d.segnare, tuo: d.segnare > 0 },
    { codice: "REFERENZE", nome: "Referenze", numero: d.referenze.length, tuo: false },
    { codice: "CONTATTARE", nome: "Da contattare", numero: fasi.filter((f) => f === "DA_CONTATTARE").length, tuo: fasi.includes("DA_CONTATTARE") },
    { codice: "CALL", nome: "Call", numero: fasi.filter((f) => f === "CALL").length, tuo: false },
    { codice: "CLIENTI", nome: "Clienti", numero: fasi.filter((f) => f === "CLIENTE").length, tuo: false },
  ];
}
