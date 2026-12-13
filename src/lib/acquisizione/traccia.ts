/**
 * Sviluppo LinkedIn (v3.157, schermate approvate da Alessio il 9/12): ogni persona con le sue risposte ai commenti e
 * le tre tappe con la data — collegamento (chiesto, accettato), newsletter (invitato, iscritto), call (proposta,
 * fissata, fatta). Funzione pura: lo stato viene SOLO da statoPersona() (stato.ts), le date dalle interazioni.
 * Ordine delle tappe e dei gruppi "tocca a te": prima il collegamento, poi la newsletter, per ultima la call.
 */
import { conIlLink, personalizza, profiloSu, testoRichiestaCall, type BozzaPerCoda, type LimitiAcquisizione, type PersonaDelFlusso, type TestiAcquisizione } from "./coda";
import { QUANTI_AL_RIENTRO, situazioneAssenze, type SituazioneAssenze } from "./assenze";
import { statoPersona, type Codice } from "./stato";

export interface Fase {
  codice: Codice;
  nome: string;
  /** Qui tocca ad Alessio fare la mossa (con il titolo del gruppo nella vista «Tocca a te»). */
  tuoTurno?: string;
}

/** Le fasi in fila, nell'ordine dello schema: collegamento → newsletter → call. */
export const FASI: Fase[] = [
  { codice: "DA_COMMENTARE", nome: "Da commentare" },
  { codice: "PRONTO_COLLEGAMENTO", nome: "Chiedi il collegamento", tuoTurno: "1. Chiedi il collegamento · ha risposto almeno 2 volte" },
  { codice: "COLLEGAMENTO_IN_ATTESA", nome: "Collegamento chiesto" },
  { codice: "COLLEGATO", nome: "Collegati" },
  { codice: "PRONTO_INVITO", nome: "Invita alla newsletter", tuoTurno: "2. Invita alla newsletter · collegati da almeno 5 giorni" },
  { codice: "ATTESA_RISPOSTA", nome: "Invitati" },
  { codice: "PRONTO_CALL", nome: "Proponi la call", tuoTurno: "3. Proponi la call · si è iscritto o ti ha risposto" },
  { codice: "CALL_RICHIESTA", nome: "Call proposte" },
  { codice: "DA_RISCRIVERE", nome: "Riscrivi", tuoTurno: "4. Riscrivi · dopo 5 giorni non ha prenotato la call" },
  { codice: "CALL_FISSATA", nome: "Call fissate" },
  { codice: "PRONTO_VENDITA", nome: "Call fatte" },
];

export interface PersonaTracciata {
  id: string;
  nome: string;
  ruolo: string | null;
  azienda: string | null;
  profilo: string | null;
  stato: { codice: Codice; nome: string; invitoDal: Date | null };
  commenti: number;
  risposte: number;
  ultimaRisposta: Date | null;
  collegamento: { gia: boolean; chiesto: Date | null; accettato: Date | null };
  newsletter: { invitato: Date | null; iscritto: Date | null; risposta: Date | null };
  call: { proposta: Date | null; riscritto: Date | null; fissata: Date | null; fatta: Date | null; esito: string | null };
  /** Il testo da copiare per il passo di oggi (invito o proposta di call), se tocca a lui. */
  testo: string | null;
  testoMancante: boolean;
  bozzaId: string | null;
}

export interface Traccia {
  persone: PersonaTracciata[];
  conteggi: Partial<Record<Codice, number>>;
  usciti: number;
  /** v3.162: se Alessio è via, sta per andare o è appena rientrato. */
  assenza: SituazioneAssenze;
  /** Al rientro: gli id da cui ripartire, i più vicini alla call prima. Vuota negli altri giorni. */
  ripartiDa: string[];
}

/** Al rientro si riparte da chi è più vicino alla call. */
const ORDINE_RIENTRO: Codice[] = ["PRONTO_CALL", "DA_RISCRIVERE", "PRONTO_INVITO", "PRONTO_COLLEGAMENTO"];

export function tracciaLinkedin(
  persone: PersonaDelFlusso[],
  bozze: BozzaPerCoda[],
  config: { testi: TestiAcquisizione; limiti: LimitiAcquisizione },
  oggi: Date,
): Traccia {
  const { testi } = config;
  const messaggi = new Map<string, BozzaPerCoda>();
  for (const b of bozze) {
    if (!b.tipo || b.tipo === "COMMENTO") continue;
    const k = `${b.tipo}:${b.personaId}`;
    const gia = messaggi.get(k);
    if (!gia || gia.createdAt < b.createdAt) messaggi.set(k, b);
  }
  const fuori: Codice[] = ["USCITO", "CLIENTE"];
  const out: PersonaTracciata[] = [];
  const conteggi: Partial<Record<Codice, number>> = {};
  let usciti = 0;
  for (const p of persone) {
    const s = statoPersona(p, p.interazioni, oggi, config.limiti.assenze);
    if (fuori.includes(s.codice)) {
      usciti++;
      continue;
    }
    conteggi[s.codice] = (conteggi[s.codice] ?? 0) + 1;
    const ordinate = [...p.interazioni].sort((a, b) => a.quando.getTime() - b.quando.getTime());
    const prima = (t: string) => ordinate.find((i) => i.tipo === t)?.quando ?? null;
    const ultima = (t: string) => [...ordinate].reverse().find((i) => i.tipo === t) ?? null;
    let testo: string | null = null;
    let testoMancante = false;
    let bozzaId: string | null = null;
    if (s.codice === "PRONTO_CALL") {
      const m = messaggi.get(`CALL:${p.id}`);
      testo = (m ? personalizza(conIlLink(m.testo, testi.linkCalendario), p) : personalizza(testoRichiestaCall(testi), p)) || null;
      testoMancante = !m && (!testi.richiestaCall.trim() || !testi.linkCalendario.trim());
      bozzaId = m?.id ?? null;
    } else if (s.codice === "DA_RISCRIVERE") {
      testo = personalizza(conIlLink(testi.sollecitoCall, testi.linkCalendario), p);
      testoMancante = testi.sollecitoCall.includes("{link}") && !testi.linkCalendario.trim();
    } else if (s.codice === "PRONTO_INVITO") {
      const m = messaggi.get(`INVITO:${p.id}`);
      testo = (m ? personalizza(m.testo, p) : (s.percorso === "linkedin" || !s.percorso ? testi.invitoNewsletter : testi.invitoBlog).trim()) || null;
      testoMancante = !testo;
      bozzaId = m?.id ?? null;
    }
    const fatta = ultima("CALL_FATTA");
    out.push({
      id: p.id,
      nome: p.nome,
      ruolo: p.ruolo,
      azienda: p.aziendaNome,
      profilo: profiloSu(p, s.percorso),
      stato: { codice: s.codice, nome: s.nome, invitoDal: s.invitoDal ?? null },
      commenti: s.commenti,
      risposte: s.risposte,
      ultimaRisposta: ultima("RISPOSTA_A_COMMENTO")?.quando ?? null,
      collegamento: { gia: p.gradoLinkedin === 1 && !prima("COLLEGAMENTO_ACCETTATO"), chiesto: prima("COLLEGAMENTO_CHIESTO"), accettato: prima("COLLEGAMENTO_ACCETTATO") },
      newsletter: { invitato: prima("INVITO_MANDATO"), iscritto: prima("ISCRIZIONE"), risposta: prima("RISPOSTA_INVITO") },
      call: { proposta: ultima("RICHIESTA_CALL")?.quando ?? null, riscritto: ultima("SOLLECITO_CALL")?.quando ?? null, fissata: ultima("CALL_PRENOTATA")?.quando ?? null, fatta: fatta?.quando ?? null, esito: fatta?.esito ?? null },
      testo,
      testoMancante,
      bozzaId,
    });
  }
  // Nello stesso gruppo prima chi ha risposto di più, poi chi ha risposto più di recente.
  out.sort((a, b) => b.risposte - a.risposte || (b.ultimaRisposta?.getTime() ?? 0) - (a.ultimaRisposta?.getTime() ?? 0) || a.nome.localeCompare(b.nome));
  const assenza = situazioneAssenze(config.limiti.assenze, oggi);
  const ripartiDa = assenza.rientro
    ? ORDINE_RIENTRO.flatMap((c) => out.filter((p) => p.stato.codice === c)).slice(0, QUANTI_AL_RIENTRO).map((p) => p.id)
    : [];
  return { persone: out, conteggi, usciti, assenza, ripartiDa };
}
