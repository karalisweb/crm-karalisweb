import { describe, it, expect } from "vitest";
import { chiaveInterazione, normalizzaUrl, percorsoDi, statoPersona, type InterazionePerStato, type PersonaPerStato } from "../stato";

const OGGI = new Date("2026-11-26T10:00:00Z");
const giorniFa = (n: number) => new Date(OGGI.getTime() - n * 86_400_000);
const i = (tipo: string, giorni: number, esito: string | null = null): InterazionePerStato => ({ tipo, quando: giorniFa(giorni), esito });

const LINKEDIN: PersonaPerStato = { linkedinUrl: "https://www.linkedin.com/in/mario", facebookUrl: null, instagramUrl: null, socialPrincipale: "linkedin", gradoLinkedin: 2 };
const INSTAGRAM: PersonaPerStato = { linkedinUrl: null, facebookUrl: null, instagramUrl: "https://instagram.com/mario", socialPrincipale: "instagram", gradoLinkedin: null };

describe("Stato della persona — percorso LinkedIn", () => {
  it("appena trovato: da commentare", () => {
    const s = statoPersona(LINKEDIN, [], OGGI);
    expect(s.codice).toBe("DA_COMMENTARE");
    expect(s.numero).toBe(1);
    expect(s.daCommentare).toBe(true);
    expect(s.silenzioDal).toBeNull();
  });

  it("un commento solo: ancora da commentare", () => {
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 3)], OGGI).codice).toBe("DA_COMMENTARE");
  });

  it("2 commenti senza risposta, non collegato: si continua a commentare (regola del 27/11)", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 5), i("COMMENTO", 2)], OGGI);
    expect(s.codice).toBe("DA_COMMENTARE");
    expect(s.daCommentare).toBe(true);
  });

  it("schema del 9/12: una risposta sola non basta, si continua a commentare", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 5), i("RISPOSTA_A_COMMENTO", 4), i("COMMENTO", 2)], OGGI);
    expect(s.codice).toBe("DA_COMMENTARE");
    expect(s.daCommentare).toBe(true);
  });

  it("schema del 9/12: 2 risposte ai commenti, non collegato: pronto per il collegamento", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 9), i("RISPOSTA_A_COMMENTO", 8), i("COMMENTO", 5), i("RISPOSTA_A_COMMENTO", 4)], OGGI);
    expect(s.codice).toBe("PRONTO_COLLEGAMENTO");
    expect(s.numero).toBe(2);
  });

  it("chi è già collegato (grado 1) non compare MAI tra i pronti per il collegamento: dopo 2 risposte, subito l'invito", () => {
    const gia = { ...LINKEDIN, gradoLinkedin: 1 };
    expect(statoPersona(gia, [i("COMMENTO", 5), i("COMMENTO", 2)], OGGI).codice).toBe("DA_COMMENTARE");
    const s = statoPersona(gia, [i("COMMENTO", 9), i("RISPOSTA_A_COMMENTO", 8), i("COMMENTO", 5), i("RISPOSTA_A_COMMENTO", 4)], OGGI);
    expect(s.codice).toBe("PRONTO_INVITO");
    expect(s.collegato).toBe(true);
  });

  it("richiesta mandata: collegamento in attesa, e si continua a commentare", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 5), i("COMMENTO", 3), i("COLLEGAMENTO_CHIESTO", 2)], OGGI);
    expect(s.codice).toBe("COLLEGAMENTO_IN_ATTESA");
    expect(s.daCommentare).toBe(true);
  });

  it("collegamento accettato da poco: si aspettano 5 giorni prima dell'invito alla newsletter", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 5), i("COMMENTO", 3), i("COLLEGAMENTO_CHIESTO", 2), i("COLLEGAMENTO_ACCETTATO", 1)], OGGI);
    expect(s.codice).toBe("COLLEGATO");
    expect(s.invitoDal?.getTime()).toBe(giorniFa(1).getTime() + 5 * 86_400_000);
    expect(s.daCommentare).toBe(true);
  });

  it("5 giorni dopo il collegamento: pronto per l'invito alla newsletter (4 non bastano)", () => {
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_CHIESTO", 6), i("COLLEGAMENTO_ACCETTATO", 4)], OGGI).codice).toBe("COLLEGATO");
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_CHIESTO", 6), i("COLLEGAMENTO_ACCETTATO", 5)], OGGI);
    expect(s.codice).toBe("PRONTO_INVITO");
    expect(s.numero).toBe(4);
  });

  it("invito mandato e nessuna risposta: si aspetta e si continua a commentare", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 5), i("INVITO_MANDATO", 4)], OGGI);
    expect(s.codice).toBe("ATTESA_RISPOSTA");
    expect(s.daCommentare).toBe(true);
  });

  it("schema del 9/12: 2 risposte ai commenti su LinkedIn non portano alla call, portano al collegamento", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 9), i("RISPOSTA_A_COMMENTO", 8), i("COMMENTO", 5), i("RISPOSTA_A_COMMENTO", 4)], OGGI);
    expect(s.codice).toBe("PRONTO_COLLEGAMENTO");
  });

  it("risponde al messaggio d'invito: pronto per la richiesta di call", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 6), i("INVITO_MANDATO", 2), i("RISPOSTA_INVITO", 1)], OGGI);
    expect(s.codice).toBe("PRONTO_CALL");
    expect(s.numero).toBe(5);
    expect(s.daCommentare).toBe(false);
  });

  it("chi era già avanti con la regola di prima non torna indietro", () => {
    // collegamento chiesto o accettato con una risposta sola: resta dov'era
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 9), i("RISPOSTA_A_COMMENTO", 8), i("COMMENTO", 5), i("COLLEGAMENTO_CHIESTO", 3)], OGGI).codice).toBe("COLLEGAMENTO_IN_ATTESA");
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 20), i("RISPOSTA_A_COMMENTO", 19), i("COMMENTO", 15), i("COLLEGAMENTO_ACCETTATO", 10)], OGGI).codice).toBe("PRONTO_INVITO");
  });

  it("si iscrive alla newsletter: conta come risposta all'invito", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 5), i("INVITO_MANDATO", 4), i("ISCRIZIONE", 2)], OGGI);
    expect(s.codice).toBe("PRONTO_CALL");
  });

  it("dalla richiesta di call alla call di vendita", () => {
    const pronto = [i("COMMENTO", 20), i("RISPOSTA_A_COMMENTO", 19), i("COMMENTO", 15), i("RISPOSTA_A_COMMENTO", 14), i("COLLEGAMENTO_ACCETTATO", 13), i("INVITO_MANDATO", 12), i("ISCRIZIONE", 11)];
    expect(statoPersona(LINKEDIN, [...pronto, i("RICHIESTA_CALL", 4)], OGGI).codice).toBe("CALL_RICHIESTA");
    expect(statoPersona(LINKEDIN, [...pronto, i("RICHIESTA_CALL", 10)], OGGI).codice).toBe("DA_RISCRIVERE");
    expect(statoPersona(LINKEDIN, [...pronto, i("RICHIESTA_CALL", 10), i("SOLLECITO_CALL", 1)], OGGI).codice).toBe("CALL_RICHIESTA");
    expect(statoPersona(LINKEDIN, [...pronto, i("RICHIESTA_CALL", 10), i("CALL_PRENOTATA", 8)], OGGI).codice).toBe("CALL_FISSATA");
    const s = statoPersona(LINKEDIN, [...pronto, i("RICHIESTA_CALL", 10), i("CALL_PRENOTATA", 8), i("CALL_FATTA", 2, "BISOGNO")], OGGI);
    expect(s.codice).toBe("PRONTO_VENDITA");
    expect(s.numero).toBe(8);
  });
});

describe("v3.164: la call solo a chi è collegato, e le risposte in chat", () => {
  const iscritto = [i("COMMENTO", 9), i("RISPOSTA_A_COMMENTO", 8), i("ISCRIZIONE", 2)];
  const proposta = [i("COMMENTO", 20), i("COLLEGAMENTO_ACCETTATO", 15), i("INVITO_MANDATO", 12), i("ISCRIZIONE", 11), i("RICHIESTA_CALL", 10)];

  it("iscritto ma non collegato: prima il collegamento, poi subito la call", () => {
    expect(statoPersona(LINKEDIN, iscritto, OGGI).codice).toBe("PRONTO_COLLEGAMENTO");
    expect(statoPersona(LINKEDIN, [...iscritto, i("COLLEGAMENTO_CHIESTO", 1)], OGGI).codice).toBe("COLLEGAMENTO_IN_ATTESA");
    expect(statoPersona(LINKEDIN, [...iscritto, i("COLLEGAMENTO_CHIESTO", 1), i("COLLEGAMENTO_ACCETTATO", 0)], OGGI).codice).toBe("PRONTO_CALL");
    expect(statoPersona({ ...LINKEDIN, gradoLinkedin: 1 }, iscritto, OGGI).codice).toBe("PRONTO_CALL");
  });

  it("risponde alla proposta: tocca ad Alessio; dopo che ha riscritto si aspetta", () => {
    expect(statoPersona(LINKEDIN, [...proposta, i("RISPOSTA_CALL", 9)], OGGI).codice).toBe("DA_RISCRIVERE");
    expect(statoPersona(LINKEDIN, [...proposta, i("RISPOSTA_CALL", 9), i("SOLLECITO_CALL", 1)], OGGI).codice).toBe("CALL_RICHIESTA");
    expect(statoPersona(LINKEDIN, [...proposta, i("SOLLECITO_CALL", 3), i("RISPOSTA_CALL", 1)], OGGI).codice).toBe("DA_RISCRIVERE");
  });

  it("«risentiamoci più avanti»: si aspetta fino a quel giorno e non esce per silenzio prima", () => {
    const giorno = (n: number) => new Date(OGGI.getTime() + n * 86_400_000).toISOString().slice(0, 10);
    const s = statoPersona(LINKEDIN, [...proposta, i("RISPOSTA_CALL", 9, giorno(40))], OGGI);
    expect(s.codice).toBe("CALL_RICHIESTA");
    expect(s.esceIl!.getTime()).toBeGreaterThan(OGGI.getTime() + 50 * 86_400_000);
    expect(statoPersona(LINKEDIN, [...proposta, i("RISPOSTA_CALL", 9, giorno(-1))], OGGI).codice).toBe("DA_RISCRIVERE");
  });
});

describe("Stato della persona — Facebook e Instagram", () => {
  it("2 commenti: niente collegamento, subito l'invito al blog o a Substack", () => {
    const s = statoPersona(INSTAGRAM, [i("COMMENTO", 5), i("COMMENTO", 2)], OGGI);
    expect(s.percorso).toBe("instagram");
    expect(s.codice).toBe("PRONTO_INVITO");
  });

  it("dopo la risposta all'invito: pronto per la call", () => {
    expect(statoPersona(INSTAGRAM, [i("COMMENTO", 5), i("COMMENTO", 4), i("INVITO_MANDATO", 3), i("RISPOSTA_INVITO", 1)], OGGI).codice).toBe("PRONTO_CALL");
  });
});

describe("Uscite", () => {
  it("4 settimane dal primo commento senza nessun segno suo: esce per silenzio", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 30), i("COMMENTO", 20), i("COLLEGAMENTO_CHIESTO", 19)], OGGI);
    expect(s.codice).toBe("USCITO");
    expect(s.motivo).toBe("SILENZIO");
  });

  it("i commenti di Alessio non fermano l'orologio: contano solo i segni suoi", () => {
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 30), i("COMMENTO", 2)], OGGI).motivo).toBe("SILENZIO");
  });

  it("un segno suo fa ripartire le 4 settimane", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 40), i("COMMENTO", 35), i("COLLEGAMENTO_CHIESTO", 34), i("COLLEGAMENTO_ACCETTATO", 10)], OGGI);
    expect(s.codice).toBe("PRONTO_INVITO");
    expect(s.silenzioDal?.getTime()).toBe(giorniFa(10).getTime());
  });

  it("27 giorni: ancora dentro", () => {
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 27)], OGGI).codice).toBe("DA_COMMENTARE");
  });

  it("call richiesta e mai prenotata per 4 settimane: esce", () => {
    const s = statoPersona(LINKEDIN, [i("COMMENTO", 60), i("RISPOSTA_A_COMMENTO", 45), i("RISPOSTA_A_COMMENTO", 40), i("RICHIESTA_CALL", 39)], OGGI);
    expect(s.motivo).toBe("SILENZIO");
  });

  it("dopo un messaggio per la call ha 14 giorni per rispondere, anche se le 4 settimane sono passate (v3.161)", () => {
    const prima = [i("COMMENTO", 60), i("RISPOSTA_A_COMMENTO", 30)];
    expect(statoPersona(LINKEDIN, [...prima, i("RICHIESTA_CALL", 13)], OGGI).codice).toBe("DA_RISCRIVERE");
    expect(statoPersona(LINKEDIN, [...prima, i("RICHIESTA_CALL", 14)], OGGI).motivo).toBe("SILENZIO");
    expect(statoPersona(LINKEDIN, [...prima, i("RICHIESTA_CALL", 20), i("SOLLECITO_CALL", 13)], OGGI).codice).toBe("CALL_RICHIESTA");
    expect(statoPersona(LINKEDIN, [...prima, i("RICHIESTA_CALL", 20), i("SOLLECITO_CALL", 14)], OGGI).motivo).toBe("SILENZIO");
  });

  it("call fissata: niente uscita per silenzio", () => {
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 90), i("RISPOSTA_A_COMMENTO", 80), i("RISPOSTA_A_COMMENTO", 70), i("RICHIESTA_CALL", 69), i("CALL_PRENOTATA", 60)], OGGI).codice).toBe("CALL_FISSATA");
  });

  it("rifiuta la call", () => {
    expect(statoPersona(LINKEDIN, [i("RICHIESTA_CALL", 3), i("RIFIUTO", 1)], OGGI)).toMatchObject({ codice: "USCITO", motivo: "RIFIUTO" });
  });

  it("call conoscitiva senza un bisogno", () => {
    expect(statoPersona(LINKEDIN, [i("CALL_PRENOTATA", 5), i("CALL_FATTA", 1, "NESSUN_BISOGNO")], OGGI)).toMatchObject({ codice: "USCITO", motivo: "NESSUN_BISOGNO" });
  });

  it("uscita segnata a mano con il motivo; motivo sconosciuto = altro", () => {
    expect(statoPersona(LINKEDIN, [i("USCITA", 1, "NON_FIRMA")], OGGI).motivo).toBe("NON_FIRMA");
    expect(statoPersona(LINKEDIN, [i("USCITA", 1, "boh")], OGGI).motivo).toBe("ALTRO");
  });

  it("cliente vince su tutto", () => {
    expect(statoPersona(LINKEDIN, [i("USCITA", 5, "NON_FIRMA"), i("CLIENTE", 1)], OGGI).codice).toBe("CLIENTE");
  });

  it("l'ordine in cui arrivano le interazioni non conta", () => {
    const a = [i("COMMENTO", 5), i("COLLEGAMENTO_ACCETTATO", 1), i("COMMENTO", 3)];
    expect(statoPersona(LINKEDIN, a, OGGI).codice).toBe(statoPersona(LINKEDIN, [...a].reverse(), OGGI).codice);
  });
});

describe("Percorso, chiavi e link", () => {
  it("social principale senza profilo: si usa quello che c'è", () => {
    expect(percorsoDi({ ...INSTAGRAM, socialPrincipale: "linkedin" })).toBe("instagram");
    expect(percorsoDi({ linkedinUrl: null, facebookUrl: "https://facebook.com/m", instagramUrl: null, socialPrincipale: null, gradoLinkedin: null })).toBe("facebook");
  });

  it("stesso post scritto in modi diversi: stessa chiave", () => {
    const d = giorniFa(1);
    expect(chiaveInterazione("p1", "COMMENTO", "https://www.linkedin.com/feed/update/urn:li:activity:1/?utm=x", d))
      .toBe(chiaveInterazione("p1", "COMMENTO", "http://linkedin.com/feed/update/urn:li:activity:1", d));
  });

  it("senza post la chiave è per giorno", () => {
    expect(chiaveInterazione("p1", "INVITO_MANDATO", null, new Date("2026-11-26T08:00:00Z"))).toBe("p1:INVITO_MANDATO:2026-11-26");
  });

  it("i codici dei post Instagram tengono maiuscole e minuscole", () => {
    expect(normalizzaUrl("https://www.Instagram.com/p/CxAbC/")).toBe("instagram.com/p/CxAbC");
    expect(normalizzaUrl("https://instagram.com/p/CxAbC")).not.toBe(normalizzaUrl("https://instagram.com/p/cxabc"));
  });
});

describe("Titolare di una scheda azienda (v3.152): segue la regola della scheda", () => {
  const SCHEDA: PersonaPerStato = { ...LINKEDIN, fonte: "scheda" };
  it("prima del suo segno si commenta e basta: niente collegamento né invito", () => {
    expect(statoPersona(SCHEDA, [i("COMMENTO", 5), i("COMMENTO", 3), i("COMMENTO", 1)], OGGI).codice).toBe("DA_COMMENTARE");
  });
  it("basta un suo segno, anche un mi piace, per il messaggio", () => {
    expect(statoPersona(SCHEDA, [i("COMMENTO", 3), i("MI_PIACE_RICEVUTO", 1)], OGGI).codice).toBe("PRONTO_CALL");
    expect(statoPersona(SCHEDA, [i("COMMENTO", 3), i("RISPOSTA_A_COMMENTO", 1)], OGGI).codice).toBe("PRONTO_CALL");
  });
  it("messaggio mandato e call: come gli altri", () => {
    expect(statoPersona(SCHEDA, [i("COMMENTO", 3), i("MI_PIACE_RICEVUTO", 2), i("RICHIESTA_CALL", 1)], OGGI).codice).toBe("CALL_RICHIESTA");
    expect(statoPersona(SCHEDA, [i("RICHIESTA_CALL", 2), i("CALL_PRENOTATA", 1)], OGGI).codice).toBe("CALL_FISSATA");
  });
  it("alle aziende non si riscrive (v3.161)", () => {
    expect(statoPersona(SCHEDA, [i("RICHIESTA_CALL", 8)], OGGI).codice).toBe("CALL_RICHIESTA");
  });
  it("le altre persone restano con le loro regole (2 risposte per la call)", () => {
    expect(statoPersona(LINKEDIN, [i("COMMENTO", 3), i("RISPOSTA_A_COMMENTO", 1)], OGGI).codice).not.toBe("PRONTO_CALL");
  });
});
