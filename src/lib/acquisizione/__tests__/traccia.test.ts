import { describe, expect, it } from "vitest";
import { LIMITI_DEFAULT, type PersonaDelFlusso } from "../coda";
import { FASI, giornoDellaCall, tracciaLinkedin } from "../traccia";

const OGGI = new Date("2026-12-09T09:00:00Z");
const giorniFa = (n: number) => new Date(OGGI.getTime() - n * 86_400_000);
const i = (tipo: string, giorni: number, esito: string | null = null) => ({ tipo, quando: giorniFa(giorni), esito });
let n = 0;
const persona = (interazioni: ReturnType<typeof i>[], extra: Partial<PersonaDelFlusso> = {}): PersonaDelFlusso => ({
  id: `p${++n}`, nome: `Mario Rossi ${n}`, ruolo: null, aziendaNome: "Rossi srl", leadId: null,
  linkedinUrl: `https://www.linkedin.com/in/mario-${n}`, facebookUrl: null, instagramUrl: null, socialPrincipale: "linkedin", gradoLinkedin: 2,
  interazioni, ...extra,
});
const CONFIG = { testi: { invitoNewsletter: "Ti va Mad Chef?", invitoBlog: "", richiestaCall: "Ci sentiamo {nome}? {link}", sollecitoCall: "Ciao {nome}, riprovo: {link}", linkCalendario: "https://cal.example" }, limiti: LIMITI_DEFAULT };

describe("Sviluppo LinkedIn: le tre tappe con la data (v3.157)", () => {
  it("le fasi sono in fila: collegamento, newsletter, call", () => {
    const k = FASI.map((f) => f.codice);
    expect(k.indexOf("PRONTO_COLLEGAMENTO")).toBeLessThan(k.indexOf("PRONTO_INVITO"));
    expect(k.indexOf("PRONTO_INVITO")).toBeLessThan(k.indexOf("PRONTO_CALL"));
    expect(FASI.filter((f) => f.tuoTurno).map((f) => f.codice)).toEqual(["PRONTO_COLLEGAMENTO", "PRONTO_INVITO", "PRONTO_CALL", "DA_RISCRIVERE"]);
  });

  it("date di collegamento, newsletter e call; risposte contate", () => {
    const p = persona([i("COMMENTO", 30), i("RISPOSTA_A_COMMENTO", 29), i("COMMENTO", 25), i("RISPOSTA_A_COMMENTO", 24), i("COLLEGAMENTO_CHIESTO", 20), i("COLLEGAMENTO_ACCETTATO", 18), i("INVITO_MANDATO", 12), i("ISCRIZIONE", 3)]);
    const t = tracciaLinkedin([p], [], CONFIG, OGGI).persone[0];
    expect(t.stato.codice).toBe("PRONTO_CALL");
    expect(t.risposte).toBe(2);
    expect(t.collegamento).toEqual({ gia: false, chiesto: giorniFa(20), accettato: giorniFa(18) });
    expect(t.newsletter.invitato).toEqual(giorniFa(12));
    expect(t.newsletter.iscritto).toEqual(giorniFa(3));
    expect(t.testo).toBe("Ci sentiamo Mario? https://cal.example");
  });

  it("call proposta da 5 giorni e non prenotata: tocca a te riscrivere, poi si aspetta (v3.161)", () => {
    const prima = [i("COMMENTO", 30), i("RISPOSTA_A_COMMENTO", 29), i("COLLEGAMENTO_ACCETTATO", 18), i("INVITO_MANDATO", 12), i("ISCRIZIONE", 10), i("RICHIESTA_CALL", 5)];
    const t = tracciaLinkedin([persona(prima)], [], CONFIG, OGGI).persone[0];
    expect(t.stato.codice).toBe("DA_RISCRIVERE");
    expect(t.testo).toBe("Ciao Mario, riprovo: https://cal.example");
    const dopo = tracciaLinkedin([persona([...prima, i("SOLLECITO_CALL", 0)])], [], CONFIG, OGGI).persone[0];
    expect(dopo.stato.codice).toBe("CALL_RICHIESTA");
    expect(dopo.call.riscritto).toEqual(OGGI);
    expect(dopo.testo).toBeNull();
  });

  it("collegato da 2 giorni: invito fra 3 giorni, niente testo ancora", () => {
    const p = persona([i("COMMENTO", 30), i("RISPOSTA_A_COMMENTO", 29), i("COMMENTO", 25), i("RISPOSTA_A_COMMENTO", 24), i("COLLEGAMENTO_CHIESTO", 6), i("COLLEGAMENTO_ACCETTATO", 2)]);
    const t = tracciaLinkedin([p], [], CONFIG, OGGI).persone[0];
    expect(t.stato.codice).toBe("COLLEGATO");
    expect(t.stato.invitoDal).toEqual(new Date(giorniFa(2).getTime() + 5 * 86_400_000));
    expect(t.testo).toBeNull();
  });

  it("chi è uscito non c'è ma si conta; prima chi ha risposto di più", () => {
    const uscito = persona([i("COMMENTO", 60)]);
    const una = persona([i("COMMENTO", 3), i("RISPOSTA_A_COMMENTO", 2)]);
    const tre = persona([i("COMMENTO", 9), i("RISPOSTA_A_COMMENTO", 8), i("COMMENTO", 6), i("RISPOSTA_A_COMMENTO", 5), i("COMMENTO", 3), i("RISPOSTA_A_COMMENTO", 2)]);
    const t = tracciaLinkedin([uscito, una, tre], [], CONFIG, OGGI);
    expect(t.usciti).toBe(1);
    expect(t.persone.map((x) => x.risposte)).toEqual([3, 1]);
    expect(t.conteggi.PRONTO_COLLEGAMENTO).toBe(1);
    expect(t.conteggi.DA_COMMENTARE).toBe(1);
  });

  it("v3.164: chi ha risposto in chat ha le sue parole e un messaggio che riprende il discorso", () => {
    const p = persona([i("COMMENTO", 30), i("COLLEGAMENTO_ACCETTATO", 18), i("INVITO_MANDATO", 12), i("ISCRIZIONE", 10), i("RICHIESTA_CALL", 8)]);
    p.interazioni.push({ ...i("RISPOSTA_CALL", 7), testo: "Sentiamoci" });
    const t = tracciaLinkedin([p], [], CONFIG, OGGI).persone[0];
    expect(t.stato.codice).toBe("DA_RISCRIVERE");
    expect(t.haDetto).toEqual({ testo: "Sentiamoci", quando: giorniFa(7), dal: null });
    expect(t.testo).toContain("Ciao Mario, riprendo il filo");
    expect(t.testo).toContain("https://cal.example");
  });

  it("il giorno della call, non quello della prenotazione", () => {
    expect(giornoDellaCall("Call (call1) il 2026-12-18")).toBe("18 dicembre");
    expect(giornoDellaCall("Call il venerdì 18 dicembre alle ore 10:30")).toBe("venerdì 18 dicembre alle ore 10:30");
    expect(giornoDellaCall(null)).toBeNull();
  });

  it("ogni fase dice cosa fa Alessio e chi controlla", () => {
    for (const f of FASI) expect(f.tu.length > 5 && f.controlla.length > 5).toBe(true);
  });
});
