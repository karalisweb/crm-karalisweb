import { describe, expect, it } from "vitest";
import { dominioDi, partiteIvaNelleFonti, pivaValida, ricercheRegistro, scegliPagine, socialAziendaDaLink, soloDelDominio } from "../catena-regole";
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
