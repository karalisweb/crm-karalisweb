import { describe, it, expect } from "vitest";
import { listaDelMattino, type SchedaPerLista } from "../lista";

const d = (n: number) => new Date(2026, 11, n);
const s = (id: string, stato: SchedaPerLista["stato"], giorno = 1, haBozza = true): SchedaPerLista => ({ id, stato, haBozza, da: d(giorno) });

describe("Lista del mattino delle schede", () => {
  it("ordine della specifica: messaggi, scaldare, approvare, verificare", () => {
    const l = listaDelMattino([s("v", "DA_VERIFICARE"), s("a", "ANALIZZATA"), s("r", "IN_RISCALDAMENTO"), s("m", "PRONTA_CONTATTO")]);
    expect(l.voci.map((v) => v.tipo)).toEqual(["MESSAGGIO", "SCALDARE", "APPROVARE", "VERIFICARE"]);
    expect(l.minuti).toBe(5);
  });
  it("oltre i 15 minuti rimanda le meno urgenti; i messaggi restano", () => {
    const tante = [...Array.from({ length: 6 }, (_, i) => s(`m${i}`, "PRONTA_CONTATTO", i + 1)), ...Array.from({ length: 6 }, (_, i) => s(`a${i}`, "ANALIZZATA", i + 1))];
    const l = listaDelMattino(tante);
    expect(l.voci.filter((v) => v.tipo === "MESSAGGIO")).toHaveLength(6);
    expect(l.minuti).toBe(15);
    expect(l.rimandate).toBe(3);
  });
  it("v3.170: da scaldare senza niente da commentare oggi non entra in lista", () => {
    expect(listaDelMattino([{ ...s("r", "IN_RISCALDAMENTO"), daScaldare: false }]).voci).toHaveLength(0);
    expect(listaDelMattino([{ ...s("r", "IN_RISCALDAMENTO"), daScaldare: true }]).voci).toHaveLength(1);
  });
  it("a parità di tipo, la più vecchia prima", () => expect(listaDelMattino([s("b", "ANALIZZATA", 5), s("a", "ANALIZZATA", 2)]).voci[0].schedaId).toBe("a"));
  it("messaggio senza bozza: non entra, si conta a parte", () => {
    const l = listaDelMattino([s("m", "PRONTA_CONTATTO", 1, false)]);
    expect(l.voci).toHaveLength(0);
    expect(l.senzaBozza).toBe(1);
  });
  it("le schede trovate, col titolare appena trovato o chiuse non sono lavoro di Alessio", () => expect(listaDelMattino([s("t", "TROVATA"), s("x", "TITOLARE_TROVATO"), s("c", "CHIUSA")]).voci).toHaveLength(0));
});
