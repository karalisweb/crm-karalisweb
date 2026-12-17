import { describe, expect, it } from "vitest";
import { ASSENZE_INIZIALI, normalizzaAssenze, scadenza, situazioneAssenze } from "../assenze";
import { LIMITI_DEFAULT, TESTI_DEFAULT, type PersonaDelFlusso } from "../coda";
import { statoPersona } from "../stato";
import { tracciaLinkedin } from "../traccia";
import { statoScheda } from "@/lib/schede/stato";

const d = (s: string) => new Date(s);
const PAUSA = [{ dal: "2026-12-21", al: "2027-01-10" }];
const DUE = ASSENZE_INIZIALI;
const LINKEDIN = { linkedinUrl: "https://www.linkedin.com/in/x", facebookUrl: null, instagramUrl: null, socialPrincipale: "linkedin", gradoLinkedin: 2 };

describe("Assenze (v3.162)", () => {
  it("i giorni di assenza non contano: 28 giorni dal 1° dicembre, con la pausa in mezzo, finiscono 21 giorni dopo", () => {
    expect(scadenza(d("2026-12-01T09:00:00Z"), 28, [])).toEqual(d("2026-12-29T09:00:00Z"));
    expect(scadenza(d("2026-12-01T09:00:00Z"), 28, PAUSA)).toEqual(d("2027-01-19T09:00:00Z"));
  });
  it("se la scadenza spostata cade nella seconda assenza, si sposta ancora di 12 giorni", () =>
    expect(scadenza(d("2026-12-01T09:00:00Z"), 28, DUE)).toEqual(d("2027-01-31T09:00:00Z")));
  it("un'assenza dopo la scadenza o prima dell'inizio non cambia niente", () => {
    expect(scadenza(d("2026-11-20T09:00:00Z"), 28, PAUSA)).toEqual(d("2026-12-18T09:00:00Z"));
    expect(scadenza(d("2027-01-11T09:00:00Z"), 2, PAUSA)).toEqual(d("2027-01-13T09:00:00Z"));
  });
  it("chi dà un segno durante l'assenza: i 28 giorni partono dal rientro", () =>
    expect(scadenza(d("2026-12-25T12:00:00Z"), 28, PAUSA)).toEqual(d("2027-02-07T23:00:00Z")));

  it("la persona non esce mentre Alessio è via, esce dopo", () => {
    const i = [{ tipo: "COMMENTO", quando: d("2026-12-01T09:00:00Z") }];
    expect(statoPersona(LINKEDIN, i, d("2026-12-30T09:00:00Z"), []).motivo).toBe("SILENZIO");
    expect(statoPersona(LINKEDIN, i, d("2026-12-30T09:00:00Z"), PAUSA).codice).toBe("DA_COMMENTARE");
    expect(statoPersona(LINKEDIN, i, d("2027-01-19T09:00:00Z"), PAUSA).motivo).toBe("SILENZIO");
  });
  it("anche il titolare di una scheda azienda", () => {
    const passi = [{ tipo: "APPROVATA", quando: d("2026-12-01T08:00:00Z") }];
    const social = [{ social: "instagram", url: "https://instagram.com/x", ultimoPost: d("2026-12-01T08:00:00Z") }];
    // v3.170: si aspetta una settimana; se cade mentre è via, il messaggio si prepara dopo il rientro.
    const i = [{ tipo: "COMMENTO", quando: d("2026-12-18T09:00:00Z") }];
    expect(statoScheda(passi, social, i, d("2026-12-26T09:00:00Z"), []).codice).toBe("SOCIAL_FERMI");
    const s = statoScheda(passi, social, i, d("2026-12-26T09:00:00Z"), PAUSA);
    expect(s.codice).toBe("IN_RISCALDAMENTO");
    expect(s.siScriveIl).toEqual(d("2027-01-15T09:00:00Z"));
  });

  it("situazione: prima, durante, al rientro, dopo una settimana", () => {
    expect(situazioneAssenze(PAUSA, d("2026-12-13T09:00:00Z"))).toMatchObject({ adesso: null, prossima: PAUSA[0], rientro: false });
    expect(situazioneAssenze(PAUSA, d("2026-12-20T23:30:00Z")).adesso).toEqual(PAUSA[0]); // 00:30 del 21 a Roma
    expect(situazioneAssenze(PAUSA, d("2027-01-10T22:30:00Z")).adesso).toEqual(PAUSA[0]); // 23:30 del 10
    expect(situazioneAssenze(PAUSA, d("2027-01-11T06:00:00Z"))).toMatchObject({ adesso: null, rientro: true });
    expect(situazioneAssenze(PAUSA, d("2027-01-18T06:00:00Z")).rientro).toBe(false);
  });

  it("dal DB: assente = le iniziali, vuoto = nessuna, periodi sbagliati via, sovrapposti uniti", () => {
    expect(normalizzaAssenze(undefined)).toEqual(ASSENZE_INIZIALI);
    expect(normalizzaAssenze([])).toEqual([]);
    expect(normalizzaAssenze([{ dal: "2027-02-30", al: "2027-03-01" }, { dal: "2027-05-10", al: "2027-05-01" }, { dal: "", al: "" }, 3])).toEqual([]);
    expect(normalizzaAssenze([{ dal: "2027-03-05", al: "2027-03-12" }, { dal: "2027-03-01", al: "2027-03-06" }])).toEqual([{ dal: "2027-03-01", al: "2027-03-12" }]);
  });

  it("al rientro la lista corta: al massimo 10, prima chi è pronto per la call; negli altri giorni niente", () => {
    const pronto = (n: number, call: boolean): PersonaDelFlusso => ({
      id: `${call ? "call" : "coll"}${n}`, nome: `P ${n}`, ruolo: null, aziendaNome: null, leadId: null, ...LINKEDIN, gradoLinkedin: call ? 1 : 2, // v3.164: la call solo a chi è collegato
      interazioni: [
        { tipo: "RISPOSTA_A_COMMENTO", quando: d("2026-12-10T09:00:00Z") },
        { tipo: "RISPOSTA_A_COMMENTO", quando: d("2026-12-11T09:00:00Z") },
        ...(call ? [{ tipo: "ISCRIZIONE", quando: d("2026-12-12T09:00:00Z") }] : []),
      ],
    });
    const persone = [...Array.from({ length: 6 }, (_, n) => pronto(n, false)), ...Array.from({ length: 7 }, (_, n) => pronto(n, true))];
    const config = { testi: TESTI_DEFAULT, limiti: { ...LIMITI_DEFAULT, assenze: PAUSA } };
    const t = tracciaLinkedin(persone, [], config, d("2027-01-11T08:00:00Z"));
    expect(t.ripartiDa).toHaveLength(10);
    expect(t.ripartiDa.slice(0, 7).every((x) => x.startsWith("call"))).toBe(true);
    expect(tracciaLinkedin(persone, [], config, d("2026-12-14T08:00:00Z")).ripartiDa).toEqual([]);
  });
});
