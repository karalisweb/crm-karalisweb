/**
 * Regole pure della coda dei lavori di browser (niente DB): quali lavori si prendono e in che ordine.
 */

/** I lavori BNI passano davanti: i 121 vengono prima di tutto. */
export const BROWSER_BNI = ["cartografo_bni", "rete_membro", "linkedin_membri"];

/**
 * I lavori che agiscono a nome di Alessio (commento, collegamento/segui, messaggio). v3.134: l'agente
 * sul server lavora anche di notte, ma di notte prende solo i lavori che leggono: un commento alle 3
 * sembra un robot.
 */
export const AZIONI_BROWSER = ["scalda", "collega", "contatta_persona"];

/**
 * v3.137 (brief di Alessio, 2026-11-26: "commenti, follow, collegamenti e messaggi li clicca solo Alessio"): il CRM non
 * agisce più sui social a nome suo. Questi lavori non si accodano e, se ce n'è ancora qualcuno in coda, non si danno
 * all'agente. Un interruttore solo: vedi PROGETTO-ACQUISIZIONE-FUORI-BNI.md.
 */
export const AZIONI_SOCIAL_SPENTE = true;

/** Quali agenti di browser si possono prendere: solo quelli che leggono (i lavori che agiscono sono spenti). */
export function agentiPrendibili(tutti: readonly string[], soloLettura: boolean): { bni: string[]; altri: string[] } {
  const leggeSolo = soloLettura || AZIONI_SOCIAL_SPENTE;
  const ok = tutti.filter((k) => !leggeSolo || !AZIONI_BROWSER.includes(k));
  return { bni: ok.filter((k) => BROWSER_BNI.includes(k)), altri: ok.filter((k) => !BROWSER_BNI.includes(k)) };
}
