import { describe, expect, it } from "vitest";
import { giriSaltati, leggiGiriCommenti, type SegniDiIeri } from "../giri-regole";

const ok = { ieri: true, tuttiInErrore: false, prima: true };
const base = (extra: Partial<SegniDiIeri> = {}): SegniDiIeri => ({
  ieri: "2026-12-11", // venerdì
  server: { schede: ok, esploratore: ok, calendario: ok, vendita: ok },
  copia: { ieri: true, giri: [{ giorno: "2026-12-11", mattina: true, pomeriggio: true }] },
  ...extra,
});
const fermo = { ieri: false, tuttiInErrore: false, prima: true };

describe("Giri saltati (v3.163)", () => {
  it("tutto a posto: nessuna riga", () => expect(giriSaltati(base())).toEqual([]));
  it("sabato 12/12: il giro della mattina non è partito", () => {
    const r = giriSaltati(base({ ieri: "2026-12-12", server: { schede: fermo, esploratore: fermo, calendario: ok, vendita: fermo }, copia: { ieri: true, giri: [{ giorno: "2026-12-12", mattina: false, pomeriggio: true }] } }));
    expect(r).toHaveLength(1); // di sabato i lavori feriali del server non contano
    expect(r[0]).toContain("il giro della mattina non risulta fatto");
  });
  it("copia non arrivata: una riga sola, che dice di accendere il Mac", () => {
    const r = giriSaltati(base({ copia: { ieri: false, giri: [] } }));
    expect(r).toHaveLength(1);
    expect(r[0]).toContain("accendi il Mac");
  });
  it("copia arrivata senza i giri, o con i giri di un altro giorno: nessun allarme inventato", () => {
    expect(giriSaltati(base({ copia: { ieri: true, giri: [] } }))).toEqual([]);
    expect(giriSaltati(base({ copia: { ieri: true, giri: [{ giorno: "2026-12-10", mattina: false, pomeriggio: false }] } }))).toEqual([]);
  });
  it("server: fermo in un giorno feriale o sempre in errore; mai visto prima = non si sa", () => {
    const s = base().server;
    expect(giriSaltati(base({ server: { ...s, schede: fermo } }))[0]).toContain("non è mai partito");
    expect(giriSaltati(base({ server: { ...s, calendario: { ieri: true, tuttiInErrore: true, prima: true } } }))[0]).toContain("errore a ogni giro");
    expect(giriSaltati(base({ server: { ...s, schede: { ieri: false, tuttiInErrore: false, prima: false } } }))).toEqual([]);
  });
  it("dal corpo della copia entrano solo righe complete", () => {
    expect(leggiGiriCommenti(undefined)).toEqual([]);
    expect(leggiGiriCommenti([{ giorno: "12/12", mattina: true, pomeriggio: true }, { giorno: "2026-12-12", mattina: "sì", pomeriggio: true }, null])).toEqual([]);
    expect(leggiGiriCommenti([{ giorno: "2026-12-12", mattina: false, pomeriggio: true, altro: 1 }])).toEqual([{ giorno: "2026-12-12", mattina: false, pomeriggio: true }]);
  });
});
