/**
 * Acquisizione fuori BNI (v3.138, brief di Alessio 2026-11-26) — la regola degli stati di una persona.
 *
 * Lo stato NON si scrive mai a mano: si calcola dalle interazioni. Questa è l'unica copia della regola: la usano la coda
 * "Passi di oggi", il contatore, il connettore degli agenti. Funzione pura (niente DB): si prova con i test.
 *
 * Percorso LinkedIn (schema di Alessio del 9/12): si commenta finché risponde 2 volte → collegamento senza nota →
 *                      accettato → invito alla newsletter "Mad Chef" 5 giorni dopo (v3.157; prima 4) → si iscrive o risponde all'invito → call.
 *                      Chi è già collegato (1° grado) salta il collegamento: dopo le 2 risposte, subito l'invito.
 * Percorso FB / IG:    2 commenti di Alessio → invito al blog o a Substack
 * Poi, su FB / IG:     2 risposte ai commenti, oppure risposta all'invito (l'iscrizione conta) → richiesta di call
 * v3.164: su LinkedIn la call si propone SOLO a chi è collegato. Chi si iscrive (o risponde) senza esserlo va prima in
 *                      «Chiedi il collegamento»; appena accetta passa alla call, senza altro invito.
 * Finché non risponde si continua a commentare (lavagna: "Non risponde: continui a commentare").
 * Richiesta di call senza prenotazione per 5 giorni → Alessio gli riscrive, una volta sola (v3.161).
 * v3.164: se risponde in chat alla richiesta (RISPOSTA_CALL) tocca ad Alessio, subito o dal giorno che ha chiesto lui.
 * Mentre Alessio è via (assenze.ts) l'orologio del silenzio sta fermo.
 * 4 settimane senza nessun segno suo → esce (silenzio), ma mai prima di 14 giorni dall'ultimo messaggio per la call. Vedi PROGETTO-ACQUISIZIONE-FUORI-BNI.md, cap. 4.
 */

import { scadenza, type Assenza } from "./assenze";

export const TIPI = [
  "SEGUITO", // Alessio ha messo "segui"
  "COMMENTO", // Alessio ha commentato un suo post
  "RISPOSTA_A_COMMENTO", // lui ha risposto a un commento di Alessio
  "COLLEGAMENTO_CHIESTO",
  "COLLEGAMENTO_ACCETTATO",
  "INVITO_MANDATO", // newsletter (LinkedIn) o blog/Substack (FB/IG)
  "ISCRIZIONE", // si è iscritto alla newsletter o al blog
  "RISPOSTA_INVITO", // ha risposto al messaggio d'invito
  "RICHIESTA_CALL", // Alessio gli ha mandato il link al calendario
  "SOLLECITO_CALL", // v3.161: non aveva prenotato e Alessio gli ha riscritto (una volta sola)
  "RISPOSTA_CALL", // v3.164: ha risposto in chat alla richiesta di call (testo = cosa ha scritto, esito = «AAAA-MM-GG» se si risentono più avanti)
  "CALL_PRENOTATA", // trovata nel calendario
  "CALL_FATTA", // esito: BISOGNO | NESSUN_BISOGNO
  "RIFIUTO", // ha rifiutato la call
  "USCITA", // uscita segnata a mano, esito = motivo
  "CLIENTE", // ha firmato
  // v3.143, schede azienda: il riscaldamento dei titolari usa anche il "mi piace" (non cambia statoPersona).
  "MI_PIACE", // Alessio ha messo "mi piace" a un suo post
  "MI_PIACE_RICEVUTO", // il titolare ha messo "mi piace" a un post o commento di Alessio (lo segna Alessio)
  // v3.146, schede azienda: il titolare ha risposto alla mail del primo contatto (la legge il CRM nella posta).
  "RISPOSTA_MAIL",
] as const;
export type Tipo = (typeof TIPI)[number];

export type Piattaforma = "linkedin" | "facebook" | "instagram";

export const MOTIVI_USCITA = ["SILENZIO", "RIFIUTO", "NESSUN_BISOGNO", "NON_FIRMA", "ALTRO"] as const;
export type MotivoUscita = (typeof MOTIVI_USCITA)[number];

export const NOMI_MOTIVO: Record<MotivoUscita, string> = {
  SILENZIO: "4 settimane di silenzio",
  RIFIUTO: "ha rifiutato la call",
  NESSUN_BISOGNO: "nessun bisogno: si cerca una collaborazione",
  NON_FIRMA: "non firma: resta nei canali Karalisweb",
  ALTRO: "altro motivo",
};

/** Gli stati, nell'ordine del brief. ATTESA_RISPOSTA è il 4 dopo l'invito: si continua a commentare. */
export const STATI = [
  { codice: "DA_COMMENTARE", numero: 1, nome: "Da commentare" },
  { codice: "PRONTO_COLLEGAMENTO", numero: 2, nome: "Pronto per il collegamento" },
  { codice: "COLLEGAMENTO_IN_ATTESA", numero: 3, nome: "Collegamento in attesa" },
  // v3.154: su LinkedIn l'invito alla newsletter parte 5 giorni dopo (v3.157) che ha accettato il collegamento.
  { codice: "COLLEGATO", numero: 3, nome: "Collegato: l'invito fra qualche giorno" },
  { codice: "PRONTO_INVITO", numero: 4, nome: "Pronto per l'invito" },
  { codice: "ATTESA_RISPOSTA", numero: 4, nome: "Invito mandato: si aspetta una risposta" },
  { codice: "PRONTO_CALL", numero: 5, nome: "Pronto per la richiesta di call" },
  { codice: "CALL_RICHIESTA", numero: 6, nome: "Call richiesta" },
  // v3.161: 5 giorni dopo la richiesta senza prenotazione tocca ad Alessio riscrivergli, una volta sola.
  { codice: "DA_RISCRIVERE", numero: 6, nome: "Da riscrivere per la call" },
  { codice: "CALL_FISSATA", numero: 7, nome: "Call fissata" },
  { codice: "PRONTO_VENDITA", numero: 8, nome: "Pronto per la call di vendita" },
  { codice: "USCITO", numero: 9, nome: "Uscito" },
  { codice: "CLIENTE", numero: 9, nome: "Cliente" },
] as const;
export type Codice = (typeof STATI)[number]["codice"];

export const GIORNI_SILENZIO = 28;
export const COMMENTI_PRIMA_DEL_PASSO = 2;
/** Su LinkedIn il collegamento si chiede dopo 2 sue risposte ai commenti (schema di Alessio, 9/12; prima era 1). */
export const RISPOSTE_PER_IL_COLLEGAMENTO = 2;
/** Su LinkedIn l'invito alla newsletter si manda 5 giorni dopo il collegamento accettato. */
export const GIORNI_PRIMA_DELL_INVITO = 5; // Alessio, 9/12: "dopo 5 giorni che ha accettato" (prima 4)
/** Facebook e Instagram: 2 risposte ai commenti bastano per la call. */
export const RISPOSTE_PER_LA_CALL = 2;

/** Giorni dopo la richiesta di call senza prenotazione: poi gli si riscrive, una volta. */
export const GIORNI_PRIMA_DI_RISCRIVERE = 5;
/** Dopo una richiesta di call (o dopo avergli riscritto) ha almeno questi giorni per rispondere, prima di uscire per silenzio. */
export const GIORNI_PER_RISPONDERE_ALLA_CALL = 14;

/** I segni di vita suoi: fanno ripartire le 4 settimane. */
const SEGNI_SUOI: Tipo[] = ["RISPOSTA_A_COMMENTO", "COLLEGAMENTO_ACCETTATO", "ISCRIZIONE", "RISPOSTA_INVITO", "RISPOSTA_CALL", "CALL_PRENOTATA"];

export interface PersonaPerStato {
  /** "scheda" = titolare (o pagina) di una scheda azienda: segue le regole della scheda (v3.152). */
  fonte?: string | null;
  linkedinUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  socialPrincipale: string | null;
  gradoLinkedin: number | null;
}

export interface InterazionePerStato {
  tipo: string;
  quando: Date;
  esito?: string | null;
}

export interface StatoCalcolato {
  codice: Codice;
  numero: number;
  nome: string;
  percorso: Piattaforma | null;
  /** Solo per USCITO. */
  motivo: MotivoUscita | null;
  commenti: number;
  risposte: number;
  collegato: boolean;
  /** Si propongono ancora commenti ai suoi post (non ha ancora risposto abbastanza). */
  daCommentare: boolean;
  /** Ultimo segno suo, o il primo commento di Alessio se non ha mai risposto: da qui contano le 4 settimane. */
  silenzioDal: Date | null;
  /** Il giorno in cui esce per silenzio, se non dà nessun segno: 4 settimane, o 14 giorni dall'ultimo messaggio per la call. */
  esceIl: Date | null;
  /** Solo per COLLEGATO: il giorno da cui si può mandare l'invito alla newsletter. */
  invitoDal?: Date | null;
  /** Ha chiesto di risentirsi più avanti: il giorno da cui tocca ad Alessio riscrivere. */
  risentireDal?: Date | null;
}

const PIATTAFORME: Piattaforma[] = ["linkedin", "facebook", "instagram"];

/** Il social dove si lavora: quello principale se è noto e c'è il profilo, altrimenti LinkedIn, Instagram, Facebook. */
export function percorsoDi(p: PersonaPerStato): Piattaforma | null {
  const profilo: Record<Piattaforma, string | null> = { linkedin: p.linkedinUrl, facebook: p.facebookUrl, instagram: p.instagramUrl };
  const scelto = PIATTAFORME.find((x) => x === p.socialPrincipale);
  if (scelto && profilo[scelto]) return scelto;
  if (p.linkedinUrl) return "linkedin";
  if (p.instagramUrl) return "instagram";
  if (p.facebookUrl) return "facebook";
  return scelto ?? null;
}

/** L'esito di una RISPOSTA_CALL: le 8 del mattino del giorno da cui risentirsi, o null se non c'è un giorno valido. */
export function giornoDaRisentire(esito: string | null | undefined): Date | null {
  if (!esito || !/^\d{4}-\d{2}-\d{2}$/.test(esito)) return null;
  const d = new Date(`${esito}T07:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== esito ? null : d;
}

const motivoValido = (m: string | null | undefined): MotivoUscita =>
  (MOTIVI_USCITA as readonly string[]).includes(m ?? "") ? (m as MotivoUscita) : "ALTRO";

export function statoPersona(persona: PersonaPerStato, interazioni: InterazionePerStato[], oggi: Date, assenze: Assenza[] = []): StatoCalcolato {
  const ordinate = [...interazioni].sort((a, b) => a.quando.getTime() - b.quando.getTime());
  const conta = (t: Tipo) => ordinate.filter((i) => i.tipo === t).length;
  const ultima = (t: Tipo) => [...ordinate].reverse().find((i) => i.tipo === t) ?? null;
  const ha = (t: Tipo) => conta(t) > 0;

  const percorso = percorsoDi(persona);
  const commenti = conta("COMMENTO");
  const risposte = conta("RISPOSTA_A_COMMENTO");
  const collegato = persona.gradoLinkedin === 1 || ha("COLLEGAMENTO_ACCETTATO");
  const rispostoAllInvito = ha("RISPOSTA_INVITO") || ha("ISCRIZIONE");

  const segni = ordinate.filter((i) => SEGNI_SUOI.includes(i.tipo as Tipo));
  const primoCommento = ordinate.find((i) => i.tipo === "COMMENTO") ?? null;
  const silenzioDal = segni.length ? segni[segni.length - 1].quando : primoCommento?.quando ?? null;

  // Chi ha appena ricevuto la richiesta di call non esce prima di aver avuto il tempo di rispondere (v3.161).
  const ultimoMessaggioCall = [ultima("RICHIESTA_CALL"), ultima("SOLLECITO_CALL")].reduce((m, i) => Math.max(m, i?.quando.getTime() ?? 0), 0);
  // «Risentiamoci a gennaio»: fino a quel giorno si aspetta, e da lì ha di nuovo il tempo di rispondere.
  const rispostaCall = ultima("RISPOSTA_CALL");
  const risentireDal = rispostaCall ? giornoDaRisentire(rispostaCall.esito) : null;
  const esceIl = silenzioDal
    ? new Date(
        Math.max(
          risentireDal ? scadenza(risentireDal, GIORNI_PER_RISPONDERE_ALLA_CALL, assenze).getTime() : 0,
          scadenza(silenzioDal, GIORNI_SILENZIO, assenze).getTime(),
          ultimoMessaggioCall ? scadenza(new Date(ultimoMessaggioCall), GIORNI_PER_RISPONDERE_ALLA_CALL, assenze).getTime() : 0,
        ),
      )
    : null;

  const base = { percorso, commenti, risposte, collegato, silenzioDal, esceIl };
  const fai = (codice: Codice, extra: { motivo?: MotivoUscita | null; daCommentare?: boolean; invitoDal?: Date | null; risentireDal?: Date | null } = {}): StatoCalcolato => {
    const s = STATI.find((x) => x.codice === codice)!;
    return { ...base, codice, numero: s.numero, nome: s.nome, motivo: extra.motivo ?? null, daCommentare: extra.daCommentare ?? false, invitoDal: extra.invitoDal ?? null, risentireDal: extra.risentireDal ?? null };
  };

  // 1. Le fini, in ordine di peso: cliente, uscita a mano, rifiuto, call senza bisogno.
  if (ha("CLIENTE")) return fai("CLIENTE");
  const uscita = ultima("USCITA");
  if (uscita) return fai("USCITO", { motivo: motivoValido(uscita.esito) });
  if (ha("RIFIUTO")) return fai("USCITO", { motivo: "RIFIUTO" });
  const call = ultima("CALL_FATTA");
  if (call) return call.esito === "NESSUN_BISOGNO" ? fai("USCITO", { motivo: "NESSUN_BISOGNO" }) : fai("PRONTO_VENDITA");
  if (ha("CALL_PRENOTATA")) return fai("CALL_FISSATA");

  // 2. Prima della call: 4 settimane senza un segno suo → fuori.
  if (esceIl && oggi.getTime() >= esceIl.getTime()) return fai("USCITO", { motivo: "SILENZIO" });

  const richiesta = ultima("RICHIESTA_CALL");
  if (richiesta) {
    // v3.164: ha risposto in chat dopo l'ultimo messaggio di Alessio → tocca a lui, subito o dal giorno chiesto.
    if (rispostaCall && rispostaCall.quando.getTime() >= ultimoMessaggioCall) {
      return risentireDal && oggi.getTime() < risentireDal.getTime() ? fai("CALL_RICHIESTA", { risentireDal }) : fai("DA_RISCRIVERE");
    }
    // I titolari delle schede azienda no: lì è un primo messaggio, non una relazione da riprendere.
    const tardi = oggi.getTime() - richiesta.quando.getTime() >= GIORNI_PRIMA_DI_RISCRIVERE * 86_400_000;
    return fai(tardi && !ha("SOLLECITO_CALL") && persona.fonte !== "scheda" ? "DA_RISCRIVERE" : "CALL_RICHIESTA");
  }

  // v3.152: il titolare di una scheda azienda segue la regola della scheda: basta un suo segno (anche un mi piace) per
  // mandargli il messaggio; niente collegamento né invito alla newsletter. Prima si commenta e basta.
  if (persona.fonte === "scheda") {
    const unSegno = ordinate.some((i) => [...SEGNI_SUOI, "MI_PIACE_RICEVUTO"].includes(i.tipo as Tipo));
    return unSegno ? fai("PRONTO_CALL") : fai("DA_COMMENTARE", { daCommentare: true });
  }

  // 3. Il riscaldamento: si commenta sempre, finché non arriva la call.
  const commenta = { daCommentare: true };

  if (rispostoAllInvito) {
    // v3.164: chi è iscritto ma non è collegato non può ricevere la proposta di call: prima il collegamento.
    if (percorso === "linkedin" && !collegato) return fai(ha("COLLEGAMENTO_CHIESTO") ? "COLLEGAMENTO_IN_ATTESA" : "PRONTO_COLLEGAMENTO", commenta);
    return fai("PRONTO_CALL");
  }

  // v3.154, LinkedIn con lo schema di Alessio (9/12): commenti finché risponde 2 volte → collegamento → 4 giorni →
  // invito alla newsletter → si iscrive o risponde → call. Chi è già avanti (collegamento chiesto o accettato con le
  // regole di prima) non torna indietro.
  if (percorso === "linkedin") {
    if (ha("INVITO_MANDATO")) return fai("ATTESA_RISPOSTA", commenta);
    if (collegato) {
      const accettato = ultima("COLLEGAMENTO_ACCETTATO");
      if (!accettato && risposte < RISPOSTE_PER_IL_COLLEGAMENTO) return fai("DA_COMMENTARE", commenta); // già collegato di suo
      const invitoDal = accettato ? new Date(accettato.quando.getTime() + GIORNI_PRIMA_DELL_INVITO * 86_400_000) : null;
      if (invitoDal && oggi.getTime() < invitoDal.getTime()) return fai("COLLEGATO", { ...commenta, invitoDal });
      return fai("PRONTO_INVITO", commenta);
    }
    if (ha("COLLEGAMENTO_CHIESTO")) return fai("COLLEGAMENTO_IN_ATTESA", commenta);
    return fai(risposte >= RISPOSTE_PER_IL_COLLEGAMENTO ? "PRONTO_COLLEGAMENTO" : "DA_COMMENTARE", commenta);
  }

  // Facebook e Instagram: come prima.
  if (risposte >= RISPOSTE_PER_LA_CALL) return fai("PRONTO_CALL");
  if (commenti < COMMENTI_PRIMA_DEL_PASSO) return fai("DA_COMMENTARE", commenta);
  if (!ha("INVITO_MANDATO")) return fai("PRONTO_INVITO", commenta);
  return fai("ATTESA_RISPOSTA", commenta);
}

/** Chiave contro i doppioni: stessa persona, stesso tipo, stesso post (o stesso giorno se non c'è un post). */
export function chiaveInterazione(personaId: string, tipo: Tipo, postUrl: string | null, quando: Date): string {
  const dove = postUrl ? normalizzaUrl(postUrl) : quando.toISOString().slice(0, 10);
  return `${personaId}:${tipo}:${dove}`;
}

/** Un link social senza parametri, senza "/" finale e senza "www.": per riconoscere la stessa persona o lo stesso post. */
export function normalizzaUrl(url: string): string {
  // Solo il dominio in minuscolo: i codici dei post Instagram distinguono maiuscole e minuscole.
  const pulito = url.trim().replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/^https?:\/\//i, "").replace(/^(www\.|m\.|it\.)/i, "");
  const barra = pulito.indexOf("/");
  return barra < 0 ? pulito.toLowerCase() : pulito.slice(0, barra).toLowerCase() + pulito.slice(barra);
}
