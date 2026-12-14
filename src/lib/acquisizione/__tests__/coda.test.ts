import { describe, it, expect } from "vitest";
import { calcolaCoda, soloPassiDelCrm, chiHaPrenotato, contaSettimana, LIMITI_DEFAULT, nelFlusso, normalizzaConfig, personalizza, conIlLink, testoRichiestaCall, TESTI_DEFAULT, type BozzaPerCoda, type PersonaDelFlusso } from "../coda";

const OGGI = new Date("2026-12-02T09:00:00Z");
const giorniFa = (n: number) => new Date(OGGI.getTime() - n * 86_400_000);
const i = (tipo: string, giorni: number, esito: string | null = null) => ({ tipo, quando: giorniFa(giorni), esito });

let n = 0;
function persona(interazioni: ReturnType<typeof i>[] = [], extra: Partial<PersonaDelFlusso> = {}): PersonaDelFlusso {
  n++;
  return {
    id: `p${n}`,
    nome: `Persona ${n}`,
    ruolo: "Titolare",
    aziendaNome: `Azienda ${n}`,
    leadId: null,
    linkedinUrl: `https://www.linkedin.com/in/p${n}`,
    facebookUrl: null,
    instagramUrl: null,
    socialPrincipale: "linkedin",
    gradoLinkedin: 2,
    interazioni,
    ...extra,
  };
}

const TESTI = { invitoNewsletter: "Ti va di iscriverti a Mad Chef?", invitoBlog: "", richiestaCall: "Ci sentiamo? {link}", sollecitoCall: "Riprovo: {link}", linkCalendario: "https://cal.example/alessio" };
const CONFIG = { testi: TESTI, limiti: LIMITI_DEFAULT };

describe("Chi è nel flusso", () => {
  it("le persone trovate dalla ricerca, da Upvizory e dal prototipo sì", () => {
    expect(nelFlusso({ fonte: "ricerca", bniMembroId: null }, 0)).toBe(true);
    expect(nelFlusso({ fonte: "upvizory", bniMembroId: null }, 0)).toBe(true);
    expect(nelFlusso({ fonte: "prototipo", bniMembroId: null }, 0)).toBe(true);
  });
  it("le persone del Motore 121 no, finché Alessio non registra qualcosa con loro", () => {
    expect(nelFlusso({ fonte: "linkedin", bniMembroId: null }, 0)).toBe(false);
    expect(nelFlusso({ fonte: "rete_membro", bniMembroId: null }, 0)).toBe(false);
    expect(nelFlusso({ fonte: "linkedin", bniMembroId: null }, 1)).toBe(true);
  });
  it("i membri BNI mai: tengono le loro pagine (D3)", () => {
    expect(nelFlusso({ fonte: "bni", bniMembroId: null }, 5)).toBe(false);
    expect(nelFlusso({ fonte: "ricerca", bniMembroId: "m1" }, 5)).toBe(false);
  });
});

describe("La coda di oggi — un passo giusto per ogni stato", () => {
  it("appena trovato: da seguire, non da commentare", () => {
    const c = calcolaCoda([persona()], [], CONFIG, OGGI);
    expect(c.passi.map((p) => p.tipo)).toEqual(["SEGUI"]);
  });

  it("seguito: un commento al suo profilo", () => {
    const c = calcolaCoda([persona([i("SEGUITO", 1)])], [], CONFIG, OGGI);
    expect(c.passi.map((p) => p.tipo)).toEqual(["COMMENTO"]);
    expect(c.passi[0].bozzaId).toBeNull();
  });

  it("con la bozza dell'agente: il commento porta al post con il testo pronto", () => {
    const p = persona([i("SEGUITO", 3)]);
    const bozza: BozzaPerCoda = { id: "b1", personaId: p.id, postUrl: "https://www.linkedin.com/feed/update/1", estratto: "Il post", testo: "Bel lavoro!", createdAt: giorniFa(0) };
    const c = calcolaCoda([p], [bozza], CONFIG, OGGI);
    expect(c.passi[0]).toMatchObject({ tipo: "COMMENTO", bozzaId: "b1", link: bozza.postUrl, testo: "Bel lavoro!" });
  });

  it("già commentato oggi: niente secondo commento, neanche con una bozza", () => {
    const p = persona([i("SEGUITO", 3), i("COMMENTO", 0.2)]);
    const bozza: BozzaPerCoda = { id: "b1", personaId: p.id, postUrl: "https://x/1", estratto: null, testo: "Ok", createdAt: giorniFa(0) };
    expect(calcolaCoda([p], [bozza], CONFIG, OGGI).passi).toEqual([]);
  });

  it("senza bozza si aspettano 2 giorni tra un commento e l'altro", () => {
    expect(calcolaCoda([persona([i("SEGUITO", 5), i("COMMENTO", 1)])], [], CONFIG, OGGI).passi).toEqual([]);
    expect(calcolaCoda([persona([i("SEGUITO", 5), i("COMMENTO", 2)])], [], CONFIG, OGGI).passi.map((p) => p.tipo)).toEqual(["COMMENTO"]);
  });

  it("2 commenti senza risposta, LinkedIn: niente collegamento, si continua a commentare (regola del 27/11)", () => {
    const c = calcolaCoda([persona([i("SEGUITO", 9), i("COMMENTO", 6), i("COMMENTO", 3)])], [], CONFIG, OGGI);
    expect(c.passi.map((p) => p.tipo)).toEqual(["COMMENTO"]);
  });

  it("2 risposte ai commenti, LinkedIn, non collegato: collegamento (e il commento)", () => {
    const c = calcolaCoda([persona([i("SEGUITO", 12), i("COMMENTO", 10), i("RISPOSTA_A_COMMENTO", 9), i("COMMENTO", 6), i("RISPOSTA_A_COMMENTO", 5)])], [], CONFIG, OGGI);
    expect(c.passi.map((p) => p.tipo).sort()).toEqual(["COLLEGAMENTO", "COMMENTO"]);
  });

  it("collegato da 5 giorni: invito alla newsletter con il testo fisso", () => {
    const c = calcolaCoda([persona([i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 5)])], [], CONFIG, OGGI);
    const invito = c.passi.find((p) => p.tipo === "INVITO")!;
    expect(invito.testo).toBe(TESTI.invitoNewsletter);
    expect(invito.testoMancante).toBe(false);
  });

  it("Instagram senza testo del blog: l'invito c'è ma dice che manca il testo", () => {
    const p = persona([i("COMMENTO", 6), i("COMMENTO", 3)], { linkedinUrl: null, instagramUrl: "https://instagram.com/x", socialPrincipale: "instagram" });
    const invito = calcolaCoda([p], [], CONFIG, OGGI).passi.find((x) => x.tipo === "INVITO")!;
    expect(invito.testoMancante).toBe(true);
    expect(invito.link).toBe("https://instagram.com/x");
  });

  it("collegato da 1 giorno: niente invito, aspetta (tra quelli in attesa)", () => {
    const c = calcolaCoda([persona([i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 1)])], [], CONFIG, OGGI);
    expect(c.passi.some((p) => p.tipo === "INVITO")).toBe(false);
    expect(c.inAttesa.map((x) => x.stato.codice)).toEqual(["COLLEGATO"]);
  });

  it("risponde all'invito: richiesta di call con il link al calendario, e smette di proporre commenti", () => {
    const c = calcolaCoda([persona([i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 6), i("INVITO_MANDATO", 3), i("RISPOSTA_INVITO", 2)])], [], CONFIG, OGGI);
    expect(c.passi.map((p) => p.tipo)).toEqual(["CALL"]);
    expect(c.passi[0].testo).toBe("Ci sentiamo? https://cal.example/alessio");
  });

  it("chi ha la call richiesta o fissata sta tra quelli in attesa, non nella coda", () => {
    const richiesta = persona([i("RISPOSTA_INVITO", 3), i("RICHIESTA_CALL", 2)]);
    const fissata = persona([i("RISPOSTA_INVITO", 3), i("RICHIESTA_CALL", 2), i("CALL_PRENOTATA", 1)]);
    const c = calcolaCoda([richiesta, fissata], [], CONFIG, OGGI);
    expect(c.passi).toEqual([]);
    expect(c.inAttesa.map((x) => x.stato.codice)).toEqual(["CALL_FISSATA", "CALL_RICHIESTA"]);
  });

  it("usciti e clienti non compaiono, ma si contano per stato", () => {
    const silenzio = persona([i("COMMENTO", 40)]);
    const uscito = persona([i("USCITA", 1, "RIFIUTO")]);
    const c = calcolaCoda([silenzio, uscito], [], CONFIG, OGGI);
    expect(c.passi).toEqual([]);
    expect(c.perStato.USCITO).toBe(2);
  });
});

describe("La coda di oggi — ordine e tempo", () => {
  it("l'ordine è: call, inviti, collegamenti, commenti, segui", () => {
    const c = calcolaCoda(
      [
        persona(),
        persona([i("SEGUITO", 5)]),
        persona([i("COMMENTO", 10), i("RISPOSTA_A_COMMENTO", 9), i("COMMENTO", 6), i("RISPOSTA_A_COMMENTO", 5)]),
        persona([i("COMMENTO", 10), i("RISPOSTA_A_COMMENTO", 9), i("COMMENTO", 6), i("RISPOSTA_A_COMMENTO", 5)], { gradoLinkedin: 1 }),
        persona([i("ISCRIZIONE", 1)], { gradoLinkedin: 1 }),
      ],
      [],
      CONFIG,
      OGGI,
    );
    const ordine = c.passi.map((p) => p.tipo).filter((t, k, a) => a.indexOf(t) === k);
    expect(ordine).toEqual(["CALL", "INVITO", "COLLEGAMENTO", "COMMENTO", "SEGUI"]);
  });

  it("tra i commenti prima chi ha già risposto", () => {
    const lontano = persona([i("SEGUITO", 9), i("COMMENTO", 5)], { nome: "A" });
    const vicino = persona([i("SEGUITO", 9), i("COMMENTO", 5), i("RISPOSTA_A_COMMENTO", 4)], { nome: "B" });
    const c = calcolaCoda([lontano, vicino], [], CONFIG, OGGI);
    expect(c.passi.map((p) => p.nome)).toEqual(["B", "A"]);
  });

  it("si ferma al tempo massimo: il resto è rimandato, con il conteggio", () => {
    const tante = Array.from({ length: 40 }, () => persona());
    const c = calcolaCoda(tante, [], { testi: TESTI, limiti: { ...LIMITI_DEFAULT, minutiAlGiorno: 10 } }, OGGI);
    expect(c.minutiOggi).toBe(10);
    expect(c.conteggi.SEGUI).toEqual({ totale: 40, oggi: 10, rimandati: 30 });
  });

  it("le prime 2 richieste di call entrano anche oltre il tempo", () => {
    const pronte = Array.from({ length: 3 }, () => persona([i("RISPOSTA_INVITO", 1)], { gradoLinkedin: 1 }));
    const c = calcolaCoda(pronte, [], { testi: TESTI, limiti: { ...LIMITI_DEFAULT, minutiAlGiorno: 5 } }, OGGI);
    expect(c.conteggi.CALL).toEqual({ totale: 3, oggi: 2, rimandati: 1 });
  });

  it("i commenti con la bozza dell'agente entrano sempre, anche quando le call riempiono il tempo", () => {
    const call = Array.from({ length: 10 }, () => persona([i("RISPOSTA_INVITO", 1)], { gradoLinkedin: 1 }));
    const conBozza = persona([i("SEGUITO", 3), i("COMMENTO", 3)]);
    const senzaBozza = persona([i("SEGUITO", 5), i("COMMENTO", 3)]);
    const bozza: BozzaPerCoda = { id: "b9", personaId: conBozza.id, postUrl: "https://x/9", estratto: null, testo: "Ok", createdAt: giorniFa(0) };
    const c = calcolaCoda([...call, conBozza, senzaBozza], [bozza], CONFIG, OGGI);
    expect(c.conteggi.COMMENTO).toEqual({ totale: 2, oggi: 1, rimandati: 1 });
    expect(c.passi.find((p) => p.tipo === "COMMENTO")?.bozzaId).toBe("b9");
  });

  it("in Passi di oggi restano solo le richieste di call: il resto si lavora nell'artifact (3/12)", () => {
    const call = persona([i("RISPOSTA_INVITO", 1)], { gradoLinkedin: 1 });
    const conBozza = persona([i("SEGUITO", 3), i("COMMENTO", 3)]);
    const bozza: BozzaPerCoda = { id: "b9", personaId: conBozza.id, postUrl: "https://x/9", estratto: null, testo: "Ok", createdAt: giorniFa(0) };
    const c = soloPassiDelCrm(calcolaCoda([call, conBozza], [bozza], CONFIG, OGGI));
    expect(c.passi.map((p) => p.tipo)).toEqual(["CALL"]);
    expect(c.conteggi.COMMENTO).toEqual({ totale: 0, oggi: 0, rimandati: 0 });
    expect(c.minutiOggi).toBe(c.passi[0].minuti);
  });
});

describe("Il contatore della settimana", () => {
  const settimana = { inizio: new Date("2026-11-29T23:00:00Z"), fine: new Date("2026-12-06T23:00:00Z") };
  it("conta solo i fatti di questa settimana", () => {
    const c = contaSettimana(
      [
        { tipo: "RICHIESTA_CALL", quando: new Date("2026-12-01T10:00:00Z") },
        { tipo: "RICHIESTA_CALL", quando: new Date("2026-11-28T10:00:00Z") },
        { tipo: "ISCRIZIONE", quando: new Date("2026-12-01T10:00:00Z") },
        { tipo: "RISPOSTA_A_COMMENTO", quando: new Date("2026-12-02T08:00:00Z") },
        { tipo: "CALL_PRENOTATA", quando: new Date("2026-12-02T08:00:00Z") },
      ],
      settimana,
      10,
    );
    expect(c).toMatchObject({ richiesteCall: 1, obiettivo: 10, risposte: 2, callFissate: 1, callFatte: 0 });
  });
  it("le aziende delle schede stanno a parte e ciò che parte dal CRM non conta (v3.160.1)", () => {
    const quando = new Date("2026-12-01T10:00:00Z");
    const r = (fonte: string, registrataDa: string) => ({ tipo: "RICHIESTA_CALL", quando, fonte, registrataDa });
    const c = contaSettimana(
      [r("prototipo", "alessio"), r("prototipo", "artifact"), r("scheda", "alessio"), r("scheda", "alessio"), r("scheda", "crm")],
      settimana,
      10,
    );
    expect(c).toMatchObject({ richiesteCall: 2, messaggiAziende: 2 });
  });
  it("gli usciti per silenzio: chi è uscito questa settimana", () => {
    const c = contaSettimana([], settimana, 10, [new Date("2026-12-02T10:00:00Z"), new Date("2026-10-29T10:00:00Z")]);
    expect(c.uscitiPerSilenzio).toBe(1);
  });
});

describe("Configurazione", () => {
  it("senza riga nel DB valgono i default", () => {
    expect(normalizzaConfig(null, null)).toEqual({ testi: TESTI_DEFAULT, limiti: LIMITI_DEFAULT });
  });
  it("valori sbagliati tornano ai default o dentro i limiti", () => {
    const c = normalizzaConfig({ richiestaCall: 5 }, { minutiAlGiorno: "999", giorniTraCommenti: "x", minuti: { CALL: -3 } });
    expect(c.testi.richiestaCall).toBe("");
    expect(c.limiti.minutiAlGiorno).toBe(240);
    expect(c.limiti.giorniTraCommenti).toBe(2);
    expect(c.limiti.minuti.CALL).toBe(0);
  });
  it("il link al calendario si mette al posto di {link}, o in fondo", () => {
    expect(testoRichiestaCall({ ...TESTI_DEFAULT, richiestaCall: "Ciao", linkCalendario: "https://c" })).toBe("Ciao\nhttps://c");
    expect(testoRichiestaCall({ ...TESTI_DEFAULT, linkCalendario: "https://c" })).toBe("https://c");
  });
  it("{calendario} vale come {link}; {nome} e {azienda} sono quelli della persona (v3.141)", () => {
    expect(testoRichiestaCall({ ...TESTI_DEFAULT, richiestaCall: "Scegli qui: {calendario}", linkCalendario: "https://c" })).toBe("Scegli qui: https://c");
    expect(personalizza("Ciao {nome}, come va {azienda}?", { nome: "Mario Rossi", aziendaNome: "Rossi srl" })).toBe("Ciao Mario, come va Rossi srl?");
  });
});

describe("Messaggi scritti dall'agente (v3.141)", () => {
  const pronto = () => persona([i("COMMENTO", 9), i("COMMENTO", 7), i("COLLEGAMENTO_ACCETTATO", 6), i("INVITO_MANDATO", 4), i("ISCRIZIONE", 2)], { nome: "Mario Rossi", aziendaNome: "Rossi srl" });
  it("senza messaggio la richiesta di call usa il testo fisso, personalizzato", () => {
    const p = pronto();
    const c = calcolaCoda([p], [], { ...CONFIG, testi: { ...TESTI, richiestaCall: "Ciao {nome}! {link}" } }, OGGI);
    expect(c.passi[0].testo).toBe("Ciao Mario! https://cal.example/alessio");
    expect(c.passi[0].bozzaId).toBeNull();
  });
  it("con il messaggio dell'agente usa quello, e non diventa una bozza di commento", () => {
    const p = pronto();
    const msg: BozzaPerCoda = { id: "m1", personaId: p.id, tipo: "CALL", postUrl: "messaggio:CALL:2026-12-01", estratto: null, testo: "Ciao Mario, scritto per te", createdAt: giorniFa(1) };
    const c = calcolaCoda([p], [msg], CONFIG, OGGI);
    const call = c.passi.find((x) => x.tipo === "CALL")!;
    expect(call.testo).toBe("Ciao Mario, scritto per te");
    expect(call.bozzaId).toBe("m1");
    expect(c.passi.some((x) => x.tipo === "COMMENTO" && x.bozzaId === "m1")).toBe(false);
  });
});

describe("Call prenotate dal calendario", () => {
  const candidati = [{ id: "a", nome: "Mario Rossi" }, { id: "b", nome: "Giulia De Santis" }, { id: "c", nome: "Luca" }];
  const ev = (attendeeName: string | null, summary = "Call conoscitiva", attendeeEmail: string | null = null) => ({ attendeeName, summary, attendeeEmail });
  it("riconosce il nome di chi ha prenotato, senza badare a maiuscole e accenti", () => {
    expect(chiHaPrenotato(ev("MARIO ROSSI"), candidati)).toBe("a");
    expect(chiHaPrenotato(ev(null, "Call con Giulia de Sàntis"), candidati)).toBe("b");
    expect(chiHaPrenotato(ev(null, "Call", "mario.rossi@azienda.it"), candidati)).toBe("a");
  });
  it("un nome solo o un nome a metà non bastano", () => {
    expect(chiHaPrenotato(ev("Luca Bianchi"), candidati)).toBeNull();
    expect(chiHaPrenotato(ev("Mario Bianchi"), candidati)).toBeNull();
  });
  it("se combaciano due persone non sceglie", () => {
    expect(chiHaPrenotato(ev("Mario Rossi"), [...candidati, { id: "d", nome: "Rossi Mario" }])).toBeNull();
  });
});

describe("Messaggi dell'agente con i segnaposto", () => {
  it("{link} e {nome} diventano il calendario e il nome", () => {
    expect(personalizza(conIlLink("Ciao {nome}, ecco: {link}", "https://cal"), { nome: "Anna Rossi", aziendaNome: null })).toBe("Ciao Anna, ecco: https://cal");
    expect(conIlLink("prenota {calendario}", "")).toBe("prenota {calendario}");
  });
});

