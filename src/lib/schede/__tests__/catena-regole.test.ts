import { describe, expect, it } from "vitest";
import { emailNelleFonti, fontiDellaPersona, indirizzoNelleFonti, soloZona, messaggioValido, profiloDaRisultati, sceltaEmail, socialAziendaDaLink, titolareDaFonti } from "../catena-regole";

const f = (url: string, testo: string, delSito = false, titolo = "") => ({ url, titolo, testo, delSito });
const AZ = "Acqualine Piscine Srl";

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
  it("una fonte dal registro delle imprese con il ruolo: confermato", () => {
    const t = titolareDaFonti([{ nome: "Mario Rossi", ruolo: "Amministratore unico" }], [f("https://www.ufficiocamerale.it/123/acqualine", "Amministratore unico: Mario Rossi", false, "ACQUALINE PISCINE SRL")], AZ);
    expect(t?.dalSito).toBe(true);
    expect(t?.fonti[0].cosa).toBe("registro delle imprese");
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

describe("socialAziendaDaLink", () => {
  it("una pagina per social, niente condivisioni né post singoli", () => {
    expect(
      socialAziendaDaLink([
        "https://www.facebook.com/sharer/sharer.php?u=x",
        "https://www.facebook.com/AcqualinePiscine/",
        "https://www.instagram.com/p/ABC123/",
        "https://www.instagram.com/acqualine.piscine/?hl=it",
        "https://it.linkedin.com/in/mariorossi",
        "https://www.linkedin.com/company/acqualine/about/",
      ]),
    ).toEqual([
      { social: "facebook", url: "https://www.facebook.com/AcqualinePiscine" },
      { social: "instagram", url: "https://www.instagram.com/acqualine.piscine" },
      { social: "linkedin", url: "https://www.linkedin.com/company/acqualine" },
    ]);
  });
});


describe("profiloDaRisultati (v3.156: i tre social dell'azienda)", () => {
  const r = (url: string, titolo = "") => ({ url, titolo });
  it("trova la pagina Facebook con il nome dell'azienda nel titolo", () => {
    expect(profiloDaRisultati("facebook", [r("https://www.facebook.com/groups/edilizia"), r("https://www.facebook.com/wapstylemultiservice", "Wap Style Multiservice | Sestu")], "Wap Style")).toBe("https://www.facebook.com/wapstylemultiservice");
  });
  it("niente post singoli né profili con un altro nome", () => {
    expect(profiloDaRisultati("instagram", [r("https://www.instagram.com/p/ABC123/", "Wap Style"), r("https://www.instagram.com/altraditta", "Altra Ditta")], "Wap Style")).toBeNull();
  });
  it("la forma societaria non conta, il nome sì", () => {
    expect(profiloDaRisultati("linkedin", [r("https://it.linkedin.com/company/di-co-edilizia", "Di.Co. Edilizia Srl | LinkedIn")], "Di.Co. Edilizia Srl")).toBe("https://it.linkedin.com/company/di-co-edilizia");
  });
  it("un nome troppo corto non si cerca (troppi omonimi)", () => {
    expect(profiloDaRisultati("facebook", [r("https://www.facebook.com/abc", "ABC")], "ABC srl")).toBeNull();
  });
});

describe("v3.170: Deltasegnaletica", () => {
  it("mail in .it e sito in .com con lo stesso nome: è la loro; un altro nome no", () => {
    expect(sceltaEmail(["info@deltasegnaletica.it"], "https://deltasegnaletica.com", null)).toBe("info@deltasegnaletica.it");
    expect(sceltaEmail(["info@studioweb.it"], "https://deltasegnaletica.com", null)).toBeNull();
    expect(sceltaEmail(["info@dicoedilizia.com"], "https://dicoediliziasrl.com", null)).toBe("info@dicoedilizia.com");
    expect(sceltaEmail(["info@deltasegnaletica.com", "x@deltasegnaletica.it"], "https://deltasegnaletica.com", null)).toBe("info@deltasegnaletica.com");
  });
  it("l'indirizzo si legge dal sito", () => {
    expect(indirizzoNelleFonti(["Home", "inoltrate. Delta Segnaletica s.r.l. Via Marconi 69 60015 Falconara Marittima (AN) - Telefono +39 071913595"])).toBe("Via Marconi 69, 60015 Falconara Marittima (AN)");
    expect(indirizzoNelleFonti(["sede Via Guglielmo Marconi 69, 60015 Falconara Marittima - AN. Inviando"])).toBe("Via Guglielmo Marconi 69, 60015 Falconara Marittima (AN)");
    expect(indirizzoNelleFonti(["Lavoriamo a Cagliari e provincia, tel 0709912345"])).toBeNull();
  });
  it("la zona cercata non è un indirizzo", () => {
    expect(soloZona({ source: "google_search", address: "Cagliari" })).toBe(true);
    expect(soloZona({ source: "google_search", address: "Via Marconi 69, 60015 Falconara Marittima (AN)" })).toBe(false);
    expect(soloZona({ source: "google_maps", address: "Cagliari" })).toBe(false);
  });
});
