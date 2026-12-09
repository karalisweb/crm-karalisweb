import { describe, expect, it } from "vitest";
import { contaFasi, daSegnare, dividiRichieste, faseReferenza, messaggioReferenza, referenzeAperte, type Fatto121, type Referenza, type Richiesta } from "../sviluppo";

const OGGI = new Date("2026-12-09T10:00:00Z");
const ore = (n: number) => new Date(OGGI.getTime() - n * 3600_000);
const ric = (id: string, mandata: Date | null, followup: Date | null = null): Richiesta => ({ voceId: id, membroId: id, nome: id, chi: "", telefono: null, messaggio: "", followup: "", mandataIl: mandata, followupAt: followup });
const ref = (id: string, x: Partial<Referenza> = {}): Referenza => ({ id, nome: id, azienda: null, telefono: null, membro: "Mario", ricevutaIl: ore(100), contattataIl: null, callIl: null, clienteIl: null, ...x });

describe("dividiRichieste", () => {
  it("da mandare, in attesa (meno di 72 ore), senza risposta (dal follow-up se c'è)", () => {
    const r = dividiRichieste([ric("a", null), ric("b", ore(10)), ric("c", ore(80)), ric("d", ore(100), ore(5))], OGGI);
    expect(r.daMandare.map((x) => x.voceId)).toEqual(["a"]);
    expect(r.inAttesa.map((x) => x.voceId)).toEqual(["b", "d"]);
    expect(r.senzaRisposta.map((x) => x.voceId)).toEqual(["c"]);
  });
});

describe("daSegnare", () => {
  const f = (id: string, giorni: number, chiuso = false): Fatto121 => ({ oneToOneId: id, membroId: id, nome: id, chi: "", data: ore(giorni * 24), referenze: 0, chiuso });
  it("solo i 121 con le referenze ancora da segnare, dal più recente", () => {
    expect(daSegnare([f("vecchio", 10), f("chiuso", 1, true), f("nuovo", 2)]).map((x) => x.oneToOneId)).toEqual(["nuovo", "vecchio"]);
  });
});

describe("referenze", () => {
  it("la fase viene dall'ultima tappa segnata", () => {
    expect(faseReferenza(ref("a"))).toBe("DA_CONTATTARE");
    expect(faseReferenza(ref("a", { contattataIl: OGGI }))).toBe("CONTATTATA");
    expect(faseReferenza(ref("a", { callIl: OGGI }))).toBe("CALL");
    expect(faseReferenza(ref("a", { contattataIl: OGGI, callIl: OGGI, clienteIl: OGGI }))).toBe("CLIENTE");
  });
  it("aperte: senza i clienti, dalla prima ricevuta", () => {
    expect(referenzeAperte([ref("b", { ricevutaIl: ore(5) }), ref("c", { clienteIl: OGGI }), ref("a", { ricevutaIl: ore(50) })]).map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("il messaggio dice chi l'ha passata e usa il nome", () => {
    const m = messaggioReferenza("Giulia Melis", "Alessandro Cocchi");
    expect(m).toContain("Ciao Giulia,");
    expect(m).toContain("Alessandro Cocchi, del BNI");
  });
});

describe("contaFasi", () => {
  it("in pausa le richieste pronte non contano; da gennaio sì", () => {
    const r = { daMandare: [ric("a", null)], senzaRisposta: [ric("b", ore(100))], inAttesa: [] };
    expect(contaFasi({ richieste: r, fissati: 0, fatti: 0, segnare: 0, referenze: [] }, OGGI)[0]).toMatchObject({ numero: null, tuo: false });
    expect(contaFasi({ richieste: r, fissati: 0, fatti: 0, segnare: 0, referenze: [] }, new Date("2027-01-08T10:00:00Z"))[0]).toMatchObject({ numero: 2, tuo: true });
  });
  it("in pausa: «Chiedi il 121» senza numero; oro dove tocca a te", () => {
    const f = contaFasi({ richieste: { daMandare: [], senzaRisposta: [], inAttesa: [ric("x", ore(1))] }, fissati: 4, fatti: 50, segnare: 50, referenze: [ref("a"), ref("b", { callIl: OGGI })] }, OGGI);
    const per = Object.fromEntries(f.map((x) => [x.codice, x]));
    expect(per.CHIEDI.numero).toBeNull();
    expect(per.CHIESTI.numero).toBe(1);
    expect(per.FISSATI).toMatchObject({ numero: 4, tuo: true });
    expect(per.CONTATTARE).toMatchObject({ numero: 1, tuo: true });
    expect(per.CALL.numero).toBe(1);
    expect(per.CLIENTI).toMatchObject({ numero: 0, tuo: false });
  });
});
