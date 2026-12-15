import { describe, expect, it } from "vitest";
import { dominioDi, partiteIvaNelleFonti, pivaValida, ricercheRegistro, ruoloDalleFonti, scegliPagine, socialAziendaDaLink, soloDelDominio, titolareDaFonti, titolareGiaEscluso, titolarePossibileDi } from "../catena-regole";
import { vale } from "../social-regole";

describe("v3.168 ricerca allargata", () => {
  it("partita IVA: vale solo con la cifra di controllo giusta", () => {
    expect(pivaValida("00488410010")).toBe(true);
    expect(pivaValida("00488410011")).toBe(false);
    expect(pivaValida("00000000000")).toBe(false);
    expect(pivaValida("1234")).toBe(false);
  });

  it("le partite IVA scritte nel sito, nell'ordine, senza numeri a caso", () => {
    const testi = [
      "Cedim Srl - Via Roma 1 - P.IVA 00488410010 - Tel 070828277",
      "C.F. e P.IVA: IT00488410010 · Realizzato da Agenzia Web P.Iva 02345678901 · ordine n. 12345678901",
      "Partita IVA n° 00488410011",
    ];
    expect(partiteIvaNelleFonti(testi)).toEqual(["00488410010"]);
    expect(partiteIvaNelleFonti(["VAT number: IT00488410010"])).toEqual(["00488410010"]);
  });

  it("dal fuori sito vale solo un indirizzo del dominio dell'azienda", () => {
    expect(dominioDi("https://www.Cedimsrl.com/chi-siamo")).toBe("cedimsrl.com");
    expect(dominioDi("")).toBeNull();
    expect(soloDelDominio(["info@cedimsrl.com", "mario@gmail.com", "web@agenzia.it"], "https://cedimsrl.com")).toEqual(["info@cedimsrl.com"]);
    expect(soloDelDominio(["info@cedimsrl.com"], null)).toEqual([]);
  });

  it("le pagine da leggere: prima chi sono e contatti, poi privacy e note legali", () => {
    const link = [
      { href: "/privacy-policy", testo: "Privacy" },
      { href: "/contatti", testo: "Contatti" },
      { href: "https://www.cedimsrl.com/chi-siamo/", testo: "Chi siamo" },
      { href: "/contatti#form", testo: "Scrivici" },
      { href: "https://altro.it/contatti", testo: "Contatti" },
      { href: "mailto:info@cedimsrl.com", testo: "info" },
      { href: "/note-legali", testo: "Note legali" },
      { href: "/cookie", testo: "Cookie" },
      { href: "/", testo: "Home" },
    ];
    expect(scegliPagine(link, "https://cedimsrl.com/")).toEqual([
      "https://cedimsrl.com/contatti",
      "https://www.cedimsrl.com/chi-siamo/",
      "https://cedimsrl.com/privacy-policy",
      "https://cedimsrl.com/note-legali",
    ]);
  });

  it("le ricerche nei registri: per partita IVA se c'è", () => {
    expect(ricercheRegistro("Cedim", "00488410010")[0]).toBe('"00488410010"');
    expect(ricercheRegistro("Cedim", null)).toHaveLength(1);
    expect(ricercheRegistro("Cedim", null)[0]).toContain("site:ufficiocamerale.it OR site:reportaziende.it");
  });
});

describe("v3.168 indirizzi social interi", () => {
  it("Facebook: le pagine nuove /p/ e profile.php restano intere", () => {
    expect(socialAziendaDaLink(["https://www.facebook.com/p/Edilsud-Appalti-100063551234567/"])).toEqual([{ social: "facebook", url: "https://www.facebook.com/p/Edilsud-Appalti-100063551234567" }]);
    expect(socialAziendaDaLink(["https://www.facebook.com/profile.php?id=100083393076512"])).toEqual([{ social: "facebook", url: "https://www.facebook.com/profile.php?id=100083393076512" }]);
    expect(socialAziendaDaLink(["https://www.facebook.com/p"])).toEqual([]);
    expect(socialAziendaDaLink(["https://www.facebook.com/RinaldiCostruzioniSrl"])).toEqual([{ social: "facebook", url: "https://www.facebook.com/RinaldiCostruzioniSrl" }]);
  });
  it("Instagram: le pagine di Instagram non sono profili", () => {
    expect(socialAziendaDaLink(["https://www.instagram.com/popular/", "https://www.instagram.com/explore/tags/x"])).toEqual([]);
    expect(socialAziendaDaLink(["https://www.instagram.com/popular", "https://www.instagram.com/geocoss_costruzioni_alghero/"])).toEqual([{ social: "instagram", url: "https://www.instagram.com/geocoss_costruzioni_alghero" }]);
    expect(socialAziendaDaLink(["https://www.instagram.com/popularshop"])).toEqual([{ social: "instagram", url: "https://www.instagram.com/popularshop" }]);
  });
});

describe("v3.168 le pagine monche già salvate non contano", () => {
  it("vale", () => {
    expect(vale({ social: "instagram", di: "azienda", url: "https://www.instagram.com/popular" })).toBe(false);
    expect(vale({ social: "facebook", di: "azienda", url: "https://www.facebook.com/p" })).toBe(false);
    expect(vale({ social: "facebook", di: "azienda", url: "https://www.facebook.com/100083393076512" })).toBe(true);
    expect(vale({ social: "linkedin", di: "titolare", url: "https://it.linkedin.com/in/marco-cannas-b6271044" })).toBe(true);
  });
});

describe("v3.169 il ruolo letto nelle fonti", () => {
  const AZ = "Sys Informatica s.n.c.";
  const f = (url: string, titolo: string, testo = "", delSito = false) => ({ url, titolo, testo, delSito });
  const sito = f("https://www.sysinformatica.org/contatti.php", "Sito", "Management Marco Cannas Manager · Sales Adriana Leandri Responsabile Commerciale Sys Informatica", true);
  const registro = f("https://www.ufficiocamerale.it/5038/sys", "dati della società - sys - informatica di marco cannas & c. s.n.c.");
  const linkedin = f("https://it.linkedin.com/in/marco-cannas-b62", "Marco Cannas - Proprietario, Sys Informatica sas", "Località: Cagliari");

  it("la ragione sociale di una snc o sas dice chi è socio", () => {
    expect(ruoloDalleFonti("Marco Cannas", [registro], AZ)).toBe("Socio");
    expect(ruoloDalleFonti("Marco Cannas", [f("https://x.it", "Sys Informatica Di Cannas Marco E C. Sas")], AZ)).toBe("Socio");
    expect(ruoloDalleFonti("Adriana Leandri", [registro, sito], AZ)).toBeNull();
    expect(ruoloDalleFonti("Marco Cannas", [f("https://x.it", "Altra Ditta di Marco Cannas & C. snc")], AZ)).toBeNull();
  });
  it("il ruolo nel titolo del profilo LinkedIn, non se è un ex", () => {
    expect(ruoloDalleFonti("Marco Cannas", [linkedin], AZ)).toBe("Proprietario");
    expect(ruoloDalleFonti("Marco Cannas", [f("https://it.linkedin.com/in/x", "Marco Cannas - Responsabile di Agenzia", "Sys Informatica")], AZ)).toBeNull();
    expect(ruoloDalleFonti("Marco Cannas", [f("https://it.linkedin.com/in/x", "Marco Cannas - Ex titolare Sys Informatica")], AZ)).toBeNull();
  });
  it("l'AI scrive «Manager»: vale il registro; il responsabile commerciale resta fuori", () => {
    const t = titolareDaFonti([{ nome: "Marco Cannas", ruolo: "Manager" }, { nome: "Adriana Leandri", ruolo: "Responsabile Commerciale" }], [sito, registro, linkedin], AZ);
    expect(t).toMatchObject({ nome: "Marco Cannas", ruolo: "Socio", linkedin: "https://it.linkedin.com/in/marco-cannas-b62" });
    expect(t!.fonti.length).toBeGreaterThanOrEqual(2);
    expect(titolareDaFonti([{ nome: "Adriana Leandri", ruolo: "Responsabile Commerciale" }], [sito, registro], AZ)).toBeNull();
  });
});

describe("v3.169 chi decide con una fonte sola", () => {
  const t = { nome: "Marco Ruggeri", ruolo: "Fondatore", linkedin: "https://it.linkedin.com/in/x", fonti: [{ url: "https://it.linkedin.com/in/x", cosa: "profilo LinkedIn", letto_il: "2026-12-15T06:00:00.000Z" }] };
  it("si legge dal profilo, e sparisce quando Alessio risponde", () => {
    expect(titolarePossibileDi({ da: "ricercatore", titolare_possibile: t })).toEqual(t);
    expect(titolarePossibileDi({ titolare_possibile: null })).toBeNull();
    expect(titolarePossibileDi({ titolare_possibile: { ...t, fonti: [] } })).toBeNull();
    expect(titolarePossibileDi(null)).toBeNull();
  });
  it("«Non è lui» vale per sempre", () => {
    expect(titolareGiaEscluso("MARCO RUGGERI", { titolare_no: ["Marco Ruggeri"] })).toBe(true);
    expect(titolareGiaEscluso("Luca Ruggeri", { titolare_no: ["Marco Ruggeri"] })).toBe(false);
    expect(titolareGiaEscluso("Marco Ruggeri", {})).toBe(false);
  });
});
