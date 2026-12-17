/**
 * La lista del mattino delle schede azienda (v3.143, prima versione; il Regista vero arriva in Fase 5).
 * Funzione pura: dalle schede con lo stato calcolato alle voci di Alessio, nell'ordine della specifica, dentro un tetto
 * di minuti. Quello che non ci sta si rimanda (e si dice quante voci). I messaggi passano sempre prima delle schede nuove.
 */
import type { CodiceScheda } from "./stato";

export const MINUTI_AL_GIORNO = 15;

export const TIPI_VOCE = ["MESSAGGIO", "SOCIALE", "MAIL", "SCALDARE", "APPROVARE", "VERIFICARE"] as const;
export type TipoVoce = (typeof TIPI_VOCE)[number];

export const NOMI_VOCE_LISTA: Record<TipoVoce, string> = {
  MESSAGGIO: "Messaggi di primo contatto da mandare",
  SOCIALE: "Messaggi in privato da mandare (LinkedIn o Instagram)",
  MAIL: "Mail da mandare, con i difetti e come si risolvono",
  SCALDARE: "Commenti pronti da pubblicare",
  APPROVARE: "Schede nuove: sì o no",
  VERIFICARE: "Titolari da verificare su LinkedIn",
};

/** Minuti stimati per voce (da misurare in Fase 5). */
export const MINUTI_VOCE: Record<TipoVoce, number> = { MESSAGGIO: 2, SOCIALE: 2, MAIL: 2, SCALDARE: 1, APPROVARE: 1, VERIFICARE: 1 };

const DA_STATO: Partial<Record<CodiceScheda, TipoVoce>> = {
  PRONTA_CONTATTO: "MESSAGGIO",
  SOCIAL_FERMI: "SOCIALE",
  DA_SCRIVERE: "MAIL",
  IN_RISCALDAMENTO: "SCALDARE",
  ANALIZZATA: "APPROVARE",
  DA_VERIFICARE: "VERIFICARE",
};

export interface SchedaPerLista {
  id: string;
  stato: CodiceScheda;
  /** Per il messaggio: senza bozza non è ancora pronto da mandare. */
  haBozza: boolean;
  /** v3.170: per «Da scaldare»: c'è un commento pronto, o una pagina che il CRM non riesce a leggere. Se no non tocca a lui. */
  daScaldare?: boolean;
  /** Più vecchia prima, a parità di tipo. */
  da: Date;
}

export interface VoceLista {
  tipo: TipoVoce;
  schedaId: string;
  minuti: number;
}

export interface ListaDelMattino {
  voci: VoceLista[];
  minuti: number;
  massimo: number;
  rimandate: number;
  /** Prima dell'ordine: messaggi pronti senza bozza (il Primo contatto non ha ancora scritto). */
  senzaBozza: number;
}

export function listaDelMattino(schede: SchedaPerLista[], massimo = MINUTI_AL_GIORNO): ListaDelMattino {
  const tutte: (VoceLista & { da: Date })[] = [];
  let senzaBozza = 0;
  for (const s of schede) {
    const tipo = DA_STATO[s.stato];
    if (!tipo) continue;
    if ((tipo === "MESSAGGIO" || tipo === "SOCIALE" || tipo === "MAIL") && !s.haBozza) {
      senzaBozza++;
      continue;
    }
    if (tipo === "SCALDARE" && s.daScaldare === false) continue;
    tutte.push({ tipo, schedaId: s.id, minuti: MINUTI_VOCE[tipo], da: s.da });
  }
  tutte.sort((a, b) => TIPI_VOCE.indexOf(a.tipo) - TIPI_VOCE.indexOf(b.tipo) || a.da.getTime() - b.da.getTime());
  const voci: VoceLista[] = [];
  let minuti = 0;
  for (const v of tutte) {
    if (minuti + v.minuti > massimo) continue;
    minuti += v.minuti;
    voci.push({ tipo: v.tipo, schedaId: v.schedaId, minuti: v.minuti });
  }
  return { voci, minuti, massimo, rimandate: tutte.length - voci.length, senzaBozza };
}
