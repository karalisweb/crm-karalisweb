import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} })); // qui si prova solo la parte pura
vi.mock("../server", () => ({}));

import { fattiDellaPersona } from "../specchio";

const OGGI = new Date("2026-12-15T20:30:00Z");
const fatti = (p: Record<string, unknown>) => fattiDellaPersona(p, [], new Map(), new Map(), "mario", OGGI);

describe("Copia dall'artifact: le risposte in chat (v3.165)", () => {
  it("risposta all'invito e alla proposta, con le parole e il giorno da cui risentirsi", () => {
    const f = fatti({ passi: { proposta: "2026-11-26", rispostaInvito: "2026-11-20", rispostaCall: "2026-11-26" }, rispostaCallTesto: "Dopo dicembre", risentire: "2027-01-11" });
    expect(f.map((x) => x.tipo)).toEqual(["RISPOSTA_INVITO", "RICHIESTA_CALL", "RISPOSTA_CALL"]);
    const r = f[2];
    expect(r.testo).toBe("Dopo dicembre");
    expect(r.esito).toBe("2027-01-11");
    // stesso giorno della proposta: viene dopo, così tocca ad Alessio
    expect(r.quando!.getTime()).toBeGreaterThan(f[1].quando!.getTime());
  });

  it("un giorno non valido si ignora; il no diventa un rifiuto", () => {
    expect(fatti({ passi: { rispostaCall: "2026-12-01" }, risentire: "gennaio" })[0].esito).toBeNull();
    expect(fatti({ passi: { rifiuto: "2026-12-03" }, rispostaCallTesto: "No grazie" })).toMatchObject([{ tipo: "RIFIUTO", testo: "No grazie" }]);
  });
});
