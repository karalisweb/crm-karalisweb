/**
 * Le assenze di Alessio (v3.162, "Sì, preparalo" del 13/12): mentre è via l'orologio del silenzio sta fermo, così chi ha
 * scaldato non esce solo perché lui non c'era. Si scrivono in Sviluppo LinkedIn → Testi e limiti (giorni compresi).
 * Funzioni pure: le usano statoPersona (stato.ts), statoScheda (schede/stato.ts), la pagina e il report.
 */
import { mezzanotteRoma } from "@/lib/agents/bni-regole";

/** Giorni «AAAA-MM-GG», tutti e due compresi. */
export interface Assenza {
  dal: string;
  al: string;
}

/** Le due assenze note quando è nata la funzione: valgono finché Alessio non salva le sue. */
export const ASSENZE_INIZIALI: Assenza[] = [
  { dal: "2026-12-21", al: "2027-01-10" },
  { dal: "2027-01-14", al: "2027-01-25" },
];

/** Per quanti giorni dopo il rientro si mostra la lista corta. */
export const GIORNI_RIENTRO = 7;
/** Quante persone nella lista corta del rientro. */
export const QUANTI_AL_RIENTRO = 10;
/** Durante un'assenza il CRM non apre schede azienda nuove se ce ne sono già tante che aspettano un sì o un no. */
export const SCHEDE_IN_ATTESA_DURANTE_ASSENZA = 30;

const GIORNO = 86_400_000;
const giornoValido = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

/** Dal JSON del DB (o dalla pagina): solo i periodi validi, in ordine, uniti se si toccano. Assente = le iniziali. */
export function normalizzaAssenze(v: unknown): Assenza[] {
  if (!Array.isArray(v)) return ASSENZE_INIZIALI;
  const buone = v
    .filter((x): x is Assenza => !!x && typeof x === "object" && giornoValido((x as Assenza).dal) && giornoValido((x as Assenza).al))
    .filter((x) => x.dal <= x.al)
    .map((x) => ({ dal: x.dal, al: x.al }))
    .sort((a, b) => a.dal.localeCompare(b.dal));
  const out: Assenza[] = [];
  for (const a of buone) {
    const prima = out.at(-1);
    if (prima && a.dal <= prima.al) prima.al = a.al > prima.al ? a.al : prima.al;
    else out.push(a);
  }
  return out;
}

const periodo = (a: Assenza) => ({
  inizio: mezzanotteRoma(new Date(`${a.dal}T12:00:00Z`)).getTime(),
  fine: mezzanotteRoma(new Date(`${a.al}T12:00:00Z`), 1).getTime(),
});

/** `giorni` dopo `da`, senza contare i giorni in cui Alessio è via. */
export function scadenza(da: Date, giorni: number, assenze: Assenza[]): Date {
  const inizio = da.getTime();
  let fine = inizio + giorni * GIORNO;
  for (const a of assenze.map(periodo)) {
    if (a.inizio < fine && a.fine > inizio) fine += a.fine - Math.max(a.inizio, inizio);
  }
  return new Date(fine);
}

export interface SituazioneAssenze {
  /** È via adesso. */
  adesso: Assenza | null;
  /** La prossima, se comincia entro 14 giorni. */
  prossima: Assenza | null;
  /** È rientrato da meno di una settimana: si mostra la lista corta. */
  rientro: boolean;
}

export function situazioneAssenze(assenze: Assenza[], oggi: Date): SituazioneAssenze {
  const t = oggi.getTime();
  const p = assenze.map((a) => ({ a, ...periodo(a) }));
  const adesso = p.find((x) => x.inizio <= t && t < x.fine)?.a ?? null;
  return {
    adesso,
    prossima: adesso ? null : p.find((x) => x.inizio > t && x.inizio - t <= 14 * GIORNO)?.a ?? null,
    rientro: !adesso && p.some((x) => x.fine <= t && t - x.fine < GIORNI_RIENTRO * GIORNO),
  };
}

/** «21 dicembre» */
export const giornoInParole = (g: string) => new Date(`${g}T12:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "long", timeZone: "Europe/Rome" });
