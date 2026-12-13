import { describe, expect, it } from "vitest";
import { componiReport, type DatiReport } from "@/lib/daily-report";

const base: DatiReport = {
  giorno: "martedì 3 novembre",
  oggi: { incontri: [{ nome: "Sergio Piras", ora: "10:20" }], call: [], vendita: [], messaggiDaMandare: 2, membriDaContattare: 5, daPreparare: 0, daRegistrare: 0, aziendeDaDecidere: 0 },
  ieri: { approvateDaTe: 3, fatti121: 1, presentazioniChieste: 0, presentazioniOttenute: 0, passiFuoriBni: 12, callFissate: 0 },
  soldi: { trattativeAperte: 2, valoreAperte: 8000, clientiMese: 1, valoreMese: 4000 },
  daSistemare: { presentazioniFerme: 0, segnalazioni: 0 },
  cassettaTotale: 40,
  url: "https://crm.example",
};

describe("report del mattino (v3.98: solo ieri)", () => {
  it("dice solo com'è andata ieri e i soldi, niente cose da fare", () => {
    const r = componiReport(base);
    expect(r.oggetto).toBe("📅 Com'è andata ieri");
    expect(r.testo).toContain("IERI");
    expect(r.testo).not.toContain("OGGI");
    expect(r.testo).not.toContain("121 alle 10:20 con Sergio Piras");
    expect(r.testo).not.toContain("DA SISTEMARE");
    expect(r.testo).not.toContain("40"); // il totale della Cassetta non c'è
    expect(r.testo).toContain("121 fatti: 1");
    expect(r.testo).toContain("Fuori BNI: 12 passi fatti sui social");
    expect(r.testo).toContain("Hai approvato in Cassetta: 3 cose");
    expect(r.testo).not.toContain("Il CRM da solo");
    expect(r.testo).toContain("8.000 € in ballo");
  });

  it("ha il pulsante per aprire Oggi", () => {
    expect(componiReport(base).html).toContain("apri Oggi");
  });
});

describe("report del mattino — fuori BNI (v3.139)", () => {
  it("mostra il contatore della settimana quando c'è", () => {
    const r = componiReport({ ...base, fuoriBni: { richiesteCall: 3, obiettivo: 10, risposte: 5, callFissate: 1, callFatte: 0, uscitiPerSilenzio: 2 } });
    expect(r.testo).toContain("FUORI BNI, QUESTA SETTIMANA");
    expect(r.testo).toContain("Richieste di call: 3/10");
    expect(r.testo).toContain("2 persone uscite per 4 settimane di silenzio");
  });
  it("i messaggi alle aziende hanno la loro riga, solo se ce ne sono (v3.160.1)", () => {
    const f = { richiesteCall: 2, obiettivo: 10, risposte: 0, callFissate: 0, callFatte: 0, uscitiPerSilenzio: 0 };
    const con = componiReport({ ...base, fuoriBni: { ...f, messaggiAziende: 2 } }).testo;
    expect(con).toContain("Richieste di call: 2/10");
    expect(con).toContain("Primi messaggi ad aziende: 2");
    expect(componiReport({ ...base, fuoriBni: { ...f, messaggiAziende: 0 } }).testo).not.toContain("ad aziende");
  });
  it("di lunedì i numeri sono della settimana scorsa (v3.163)", () => {
    const f = { richiesteCall: 2, obiettivo: 10, risposte: 0, callFissate: 0, callFatte: 0, uscitiPerSilenzio: 0 };
    expect(componiReport({ ...base, fuoriBni: f, settimanaFinita: true }).testo).toContain("LA SETTIMANA SCORSA");
  });
  it("senza contatore il blocco non c'è", () => {
    expect(componiReport(base).testo).not.toContain("FUORI BNI");
  });
});

describe("report del mattino — giri non partiti (v3.163)", () => {
  it("in cima, solo se qualcosa non è partito", () => {
    const t = componiReport({ ...base, giriSaltati: ["Commenti LinkedIn: il giro della mattina non risulta fatto"] }).testo;
    expect(t.indexOf("IERI NON È PARTITO")).toBeGreaterThan(0);
    expect(t.indexOf("IERI NON È PARTITO")).toBeLessThan(t.indexOf("121 fatti"));
    expect(componiReport({ ...base, giriSaltati: [] }).testo).not.toContain("NON È PARTITO");
  });
});

describe("report del mattino — solo righe che dicono qualcosa (v3.140)", () => {
  it("presentazioni, call e decisioni a zero non compaiono; 121 e fuori BNI sempre", () => {
    const r = componiReport({ ...base, ieri: { approvateDaTe: 0, fatti121: 0, presentazioniChieste: 0, presentazioniOttenute: 0, passiFuoriBni: 0, callFissate: 0 } });
    expect(r.testo).toContain("121 fatti: 0");
    expect(r.testo).toContain("Fuori BNI: 0 passi fatti sui social");
    expect(r.testo).not.toContain("Presentazioni");
    expect(r.testo).not.toContain("Cassetta");
    expect(r.testo).not.toContain("Call fissate");
  });
});
