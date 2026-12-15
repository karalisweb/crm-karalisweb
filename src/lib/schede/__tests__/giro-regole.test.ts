import { describe, expect, it } from "vitest";
import { pocheAllaVolta, tentativoVale } from "../catena-regole";

const oggi = new Date("2026-12-15T10:00:00Z");
const fa = (ore: number) => new Date(oggi.getTime() - ore * 3_600_000);

describe("tentativoVale (v3.169.1: un lavoro rimasto a metà non blocca l'azienda)", () => {
  it("fatto: non si rifà", () => {
    expect(tentativoVale({ status: "FATTO", startedAt: fa(200) }, oggi)).toBe(true);
    expect(tentativoVale({ status: "FATTO", startedAt: fa(1) }, oggi, true)).toBe(false);
  });
  it("fallito: si riprova dopo 6 ore", () => {
    expect(tentativoVale({ status: "FALLITO", startedAt: fa(5) }, oggi)).toBe(true);
    expect(tentativoVale({ status: "FALLITO", startedAt: fa(7) }, oggi)).toBe(false);
  });
  it("a metà: si riprova dopo un'ora", () => {
    expect(tentativoVale({ status: "IN_CORSO", startedAt: fa(0.5) }, oggi)).toBe(true);
    expect(tentativoVale({ status: "IN_CORSO", startedAt: fa(1.5) }, oggi)).toBe(false);
    expect(tentativoVale({ status: "IN_CORSO", startedAt: null }, oggi)).toBe(false);
  });
});

describe("pocheAllaVolta", () => {
  it("fa tutto, mai più di 3 insieme", async () => {
    let insieme = 0;
    let massimo = 0;
    const fatti: number[] = [];
    await pocheAllaVolta([1, 2, 3, 4, 5, 6, 7], 3, async (x) => {
      massimo = Math.max(massimo, ++insieme);
      await new Promise((r) => setTimeout(r, 5));
      insieme--;
      fatti.push(x);
    });
    expect(massimo).toBe(3);
    expect(fatti.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("un errore non ferma gli altri", async () => {
    const fatti: number[] = [];
    await expect(pocheAllaVolta([1, 2, 3, 4], 2, async (x) => { if (x === 1) throw new Error("no"); fatti.push(x); })).rejects.toThrow("no");
    expect(fatti).toEqual([2, 3, 4]);
  });
  it("lista vuota", async () => { await expect(pocheAllaVolta([], 3, async () => {})).resolves.toBeUndefined(); });
});
