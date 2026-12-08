import { describe, expect, it } from "vitest";
import { emailNelleFonti, fontiDellaPersona, messaggiRimasti, messaggioValido, orarioDiInvio, sceltaEmail, titolareDaFonti } from "../catena-regole";

const f = (url: string, testo: string, delSito = false, titolo = "") => ({ url, titolo, testo, delSito });
const AZ = "Acqualine Piscine Srl";

describe("orarioDiInvio", () => {
  it("feriali dalle 9 alle 18 di Roma", () => {
    expect(orarioDiInvio(new Date("2026-12-09T09:30:00Z"))).toBe(true); // mer 10:30 a Roma
    expect(orarioDiInvio(new Date("2026-12-09T07:30:00Z"))).toBe(false); // 8:30 a Roma
    expect(orarioDiInvio(new Date("2026-12-09T17:30:00Z"))).toBe(false); // 18:30 a Roma
    expect(orarioDiInvio(new Date("2026-12-12T10:00:00Z"))).toBe(false); // sabato
  });
  it("al massimo 5 al giorno", () => {
    expect(messaggiRimasti(0)).toBe(5);
    expect(messaggiRimasti(7)).toBe(0);
  });
});

describe("fontiDellaPersona e titolareDaFonti", () => {
  const fonti = [
    f("https://acqualine.it/chi-siamo", "Mario Rossi, titolare, fonda Acqualine nel 1990", true),
    f("https://it.linkedin.com/in/mariorossi", "Titolare presso Acqualine Piscine", false, "Mario Rossi - Acqualine Piscine | LinkedIn"),
    f("https://it.linkedin.com/in/mariorossi?trk=x", "doppione", false, "Mario Rossi - Acqualine | LinkedIn"),
    f("https://altro.it/", "Mario Rossi idraulico a Milano", false, "Rossi idraulica"),
  ];
  it("conta le pagine distinte su quest'azienda", () => {
    expect(fontiDellaPersona("Mario Rossi", fonti, AZ).map((x) => x.url)).toEqual(["https://acqualine.it/chi-siamo", "https://it.linkedin.com/in/mariorossi"]);
  });
  it("due fonti: trovato, con il profilo LinkedIn", () => {
    const t = titolareDaFonti([{ nome: "Mario Rossi", ruolo: "Titolare" }], fonti, AZ);
    expect(t?.fonti).toHaveLength(2);
    expect(t?.linkedin).toBe("https://it.linkedin.com/in/mariorossi");
    expect(t?.dalSito).toBe(true);
  });
  it("niente ruolo che decide: niente titolare", () => {
    expect(titolareDaFonti([{ nome: "Mario Rossi", ruolo: "Tecnico" }], fonti, AZ)).toBeNull();
  });
  it("una fonte fuori dal sito: non confermato", () => {
    const t = titolareDaFonti([{ nome: "Mario Rossi", ruolo: "Titolare" }], [fonti[1]], AZ);
    expect(t?.fonti).toHaveLength(1);
    expect(t?.dalSito).toBe(false);
  });
  it("il nome nel nome dell'azienda vale come titolare", () => {
    const t = titolareDaFonti([{ nome: "Gianluca Atzori", ruolo: "" }], [f("https://sardadesign.it/", "Benvenuti", true)], "SardaDesign di Gianluca Atzori");
    expect(t?.ruolo).toBe("Titolare");
    expect(t?.dalSito).toBe(true);
  });
});

describe("email", () => {
  it("trova gli indirizzi utili e scarta pec, noreply, immagini", () => {
    expect(emailNelleFonti(["Scrivi a INFO@acqualine.it o pec: acqualine@pec.it", "logo@2x.png noreply@acqualine.it"])).toEqual(["info@acqualine.it"]);
  });
  it("prima quello del titolare sul dominio, poi info@, mai un altro dominio aziendale", () => {
    const tutte = ["info@acqualine.it", "mario.rossi@acqualine.it", "web@agenziaweb.it"];
    expect(sceltaEmail(tutte, "https://www.acqualine.it", "Mario Rossi")).toBe("mario.rossi@acqualine.it");
    expect(sceltaEmail(tutte, "https://acqualine.it", null)).toBe("info@acqualine.it");
    expect(sceltaEmail(["web@agenziaweb.it"], "https://acqualine.it", null)).toBeNull();
    expect(sceltaEmail(["acqualine@gmail.com"], "https://acqualine.it", null)).toBe("acqualine@gmail.com");
  });
});

describe("messaggioValido", () => {
  const link = "https://calendar.app.google/x";
  it("rifiuta il gratuito, il link mancante e i segnaposto", () => {
    expect(messaggioValido(`Le offro un'analisi gratuita ${link}`, link)).toMatch(/gratuito/);
    expect(messaggioValido("Ci sentiamo?", link)).toMatch(/link/);
    expect(messaggioValido(`Buongiorno {nome} ${link}`, link)).toMatch(/segnaposto/);
    expect(messaggioValido(`Buongiorno Mario, ne parliamo? ${link}`, link)).toBeNull();
  });
});
