import { describe, expect, it } from "vitest";
import {
  citazioneNelTesto,
  osservazioniDaControlli,
  scegliAbbinamento,
  sitoCompromesso,
  soluzioneDi,
  verificaControllo,
  vicinanzaSettore,
  type Controllo,
  type DifettoDaControllare,
  type PaginaLetta,
  haRecapiti,
  negaRecapiti,
} from "../analista-regole";

const pagine: PaginaLetta[] = [
  { url: "https://esempio.it/", testo: "Benvenuti! Realizziamo piscine interrate con il sistema ISOBLOCK, qualità e professionalità dal 1990." },
  { url: "https://esempio.it/chi-siamo/", testo: "Il nostro staff è a vostra disposizione. Team qualificato." },
];

const zeta: DifettoDaControllare = {
  id: "d-zeta",
  casoStudioId: "c-zeta",
  voce: "chiarezza_offerta",
  difetto: "Non mostra nessuna persona, solo «staff».",
  risultato: "Il sito mostra le persone.",
  soluzione: "Nome e ruolo delle persone nella pagina Chi siamo.",
  settore: "piscine",
  termini: ["costruzione piscine", "piscine interrate"],
  azienda: "Zeta Piscine",
};
const epsilon: DifettoDaControllare = { ...zeta, id: "d-eps", casoStudioId: "c-eps", settore: "software house", termini: ["sviluppo software"], azienda: "Epsilon Software" };
const ad: DifettoDaControllare = { ...zeta, id: "d-ad", casoStudioId: "c-ad", voce: "prove_visibili", settore: "Finiture e ristrutturazioni", termini: ["ristrutturazioni alta gamma"], azienda: "AD Solution" };

const sì = (id: string, o: Partial<Controllo> = {}): Controllo => ({
  difettoRisoltoId: id,
  presente: "sì",
  frase: "La pagina Chi siamo parla solo dello «staff»",
  citazione: "Il nostro staff è a vostra disposizione",
  pagina: "https://esempio.it/chi-siamo/",
  mancanza: false,
  ...o,
});

describe("citazioneNelTesto", () => {
  it("ritrova la frase a meno di maiuscole, accenti e punteggiatura", () => {
    expect(citazioneNelTesto("il nostro STAFF e' a vostra disposizione", pagine[1].testo)).toBe(true);
  });
  it("rifiuta le frasi inventate o troppo corte", () => {
    expect(citazioneNelTesto("le nostre persone vi aspettano", pagine[1].testo)).toBe(false);
    expect(citazioneNelTesto("Team", pagine[1].testo)).toBe(false);
  });
  it("accetta pezzi separati da puntini", () => {
    expect(citazioneNelTesto("Il nostro staff … Team qualificato", pagine[1].testo)).toBe(true);
  });
});

describe("verificaControllo", () => {
  it("«nessun nome» non vale se il sito nomina il titolare (fuori dal nome dell'azienda)", () => {
    const orbana = [{ url: "https://orbana.it/", testo: "Ceramiche Orbana. Chiedi consiglio allo staff del negozio. Dal 2004 Massimo e gli altri portano avanti l'attività. I fratelli Orbana ti accolgono." }];
    const c = { difettoRisoltoId: "d", presente: "sì" as const, frase: "In home si dice «chiedi consiglio allo staff» senza indicare i nomi delle persone.", citazione: "", pagina: "https://orbana.it/", mancanza: true };
    expect(verificaControllo(c, orbana)).toEqual({ ok: true, pagina: "https://orbana.it/" });
    expect(verificaControllo(c, orbana, { titolare: "Massimo Orbana", azienda: "Ceramiche Orbana Srl" })).toEqual({ ok: false, motivo: "dice che mancano i nomi, ma nel sito c'è «Massimo»" });
    const soloAzienda = [{ url: "https://orbana.it/", testo: "Ceramiche Orbana. Chiedi consiglio allo staff del negozio, siamo qui per voi tutti i giorni." }];
    expect(verificaControllo(c, soloAzienda, { titolare: "Massimo Orbana", azienda: "Ceramiche Orbana Srl" }).ok).toBe(true);
  });
  it("vale se la citazione sta nella pagina indicata", () => {
    expect(verificaControllo(sì("d-zeta"), pagine)).toEqual({ ok: true, pagina: "https://esempio.it/chi-siamo/" });
  });
  it("corregge la pagina se la citazione sta in un'altra pagina letta", () => {
    expect(verificaControllo(sì("d-zeta", { pagina: "https://esempio.it/" }), pagine)).toEqual({ ok: true, pagina: "https://esempio.it/chi-siamo/" });
  });
  it("senza citazione valgono le parole tra «» della frase, se sono nel sito", () => {
    const f = (frase: string) => sì("d-zeta", { citazione: "", frase, pagina: "https://esempio.it/" });
    expect(verificaControllo(f("Dicono «il nostro staff è a vostra disposizione» e nessun nome"), pagine)).toEqual({ ok: true, pagina: "https://esempio.it/chi-siamo/" });
    expect(verificaControllo(f("Dicono «siamo i migliori in assoluto»"), pagine).ok).toBe(false);
    expect(verificaControllo(f("Nessun nome nel sito"), pagine).ok).toBe(false);
  });
  it("una frase che dice che qualcosa manca si controlla come una mancanza, anche con la citazione", () => {
    const c = sì("d-zeta", { frase: "Non compare nessun nome, solo «partner ideale»", citazione: "Il nostro staff è a vostra disposizione" });
    expect(verificaControllo(c, pagine).ok).toBe(false);
    expect(verificaControllo({ ...c, frase: "Non compare nessun nome, solo «il nostro staff è a vostra disposizione»" }, pagine).ok).toBe(true);
  });
  it("non vale se la citazione non c'è nel sito", () => {
    expect(verificaControllo(sì("d-zeta", { citazione: "Siamo i migliori della Sardegna" }), pagine).ok).toBe(false);
  });
  it("una mancanza vale solo se riporta tra «» cosa c'è scritto, su una pagina letta per intero", () => {
    const m = (o: Partial<Controllo>) => sì("d-ad", { citazione: "", mancanza: true, ...o });
    expect(verificaControllo(m({ frase: "Chi siamo dice solo «il nostro staff è a vostra disposizione», nessun nome" }), pagine).ok).toBe(true);
    expect(verificaControllo(m({ frase: "Non c'è nessun nome" }), pagine).ok).toBe(false);
    expect(verificaControllo(m({ frase: "Dice solo «staff»" }), pagine).ok).toBe(false);
    expect(verificaControllo(m({ frase: "Dice «le nostre persone vi aspettano qui»" }), pagine).ok).toBe(false);
    expect(verificaControllo(m({ pagina: "https://esempio.it/lavori/", frase: "«il nostro staff è a vostra disposizione»" }), pagine).ok).toBe(false);
    expect(verificaControllo(m({ frase: "«il nostro staff è a vostra disposizione», senza foto" }), pagine).ok).toBe(false);
    const tagliate = pagine.map((p) => ({ ...p, troncata: true }));
    expect(verificaControllo(m({ frase: "«il nostro staff è a vostra disposizione»" }), tagliate).ok).toBe(false);
    expect(verificaControllo(sì("d-ad", { citazione: "", mancanza: false }), pagine).ok).toBe(false);
  });
  it("'no' e 'non si può dire' non sono difetti", () => {
    expect(verificaControllo(sì("d-zeta", { presente: "no" }), pagine).ok).toBe(false);
    expect(verificaControllo(sì("d-zeta", { presente: "non si può dire" }), pagine).ok).toBe(false);
  });
});

describe("sitoCompromesso", () => {
  it("riconosce le pagine di casinò in un sito che non c'entra", () => {
    expect(sitoCompromesso([...pagine, { url: "https://esempio.it/it/casino-mobile/888.html", testo: "Bonus di benvenuto e requisiti di puntata" }])).toBe("https://esempio.it/it/casino-mobile/888.html");
    expect(sitoCompromesso(pagine)).toBeNull();
  });
});

describe("vicinanzaSettore", () => {
  it("piscine con piscine sì, con software no", () => {
    const az = { categoria: "Ditta specializzata in piscine", nome: "Piscine Luna" };
    expect(vicinanzaSettore(az, zeta)).toBeGreaterThan(0);
    expect(vicinanzaSettore(az, epsilon)).toBe(0);
  });
  it("ristrutturazione con ristrutturazioni", () => {
    expect(vicinanzaSettore({ categoria: "Servizi di ristrutturazione", nome: "WM EDIL" }, ad)).toBeGreaterThan(0);
  });
  it("le parole generiche (ditta, installazione) non contano", () => {
    expect(vicinanzaSettore({ categoria: "Installazione segnaletica", nome: "X" }, { settore: null, termini: ["installazione piscine"] })).toBe(0);
  });
});

describe("scegliAbbinamento", () => {
  const az = { categoria: "Ditta specializzata in piscine", nome: "Esempio Piscine" };
  it("tra due difetti validi vince il caso dello stesso settore", () => {
    const a = scegliAbbinamento([sì("d-eps"), sì("d-zeta")], [epsilon, zeta], pagine, az);
    expect(a?.difetto.id).toBe("d-zeta");
  });
  it("senza caso dello stesso settore va bene anche un altro caso", () => {
    expect(scegliAbbinamento([sì("d-eps")], [epsilon, zeta], pagine, az)?.difetto.id).toBe("d-eps");
  });
  it("un difetto risolto senza risultato non si abbina", () => {
    expect(scegliAbbinamento([sì("d-zeta")], [{ ...zeta, risultato: " " }], pagine, az)).toBeNull();
  });
  it("niente difetti verificati: nessun abbinamento", () => {
    expect(scegliAbbinamento([sì("d-zeta", { citazione: "inventata di sana pianta" })], [zeta], pagine, az)).toBeNull();
    expect(scegliAbbinamento([], [zeta], pagine, az)).toBeNull();
  });
});

describe("osservazioniDaControlli", () => {
  it("scrive i difetti verificati e gli ok citati, salta il resto", () => {
    const o = osservazioniDaControlli(
      [
        sì("d-zeta"),
        sì("d-eps", { presente: "no", citazione: "Realizziamo piscine interrate con il sistema ISOBLOCK" }),
        sì("d-ad", { presente: "non si può dire" }),
      ],
      [zeta, epsilon, ad],
      pagine,
    );
    expect(o).toHaveLength(2);
    expect(o[0]).toMatchObject({ voce: "chiarezza_offerta", esito: "difetto", fonteUrl: "https://esempio.it/chi-siamo/" });
    expect(o[0].dettaglio).toContain("Zeta Piscine");
    expect(o[1]).toMatchObject({ esito: "ok", fonteUrl: "https://esempio.it/" });
  });
});

describe("soluzioneDi", () => {
  it("quella su misura vince, sennò quella del caso studio", () => {
    expect(soluzioneDi({ difetto: zeta, controllo: sì("d-zeta", { soluzione: "Nella pagina Chi siamo, i nomi di chi segue i cantieri" }) })).toBe("Nella pagina Chi siamo, i nomi di chi segue i cantieri");
    expect(soluzioneDi({ difetto: zeta, controllo: sì("d-zeta", { soluzione: " " }) })).toBe("Nome e ruolo delle persone nella pagina Chi siamo.");
    expect(soluzioneDi({ difetto: { ...zeta, soluzione: null }, controllo: sì("d-zeta") })).toBeNull();
  });
});

describe("v3.170: recapiti che ci sono", () => {
  const frase = "Nella pagina dei contatti non inserite alcun recapito telefonico o indirizzo email, ma indicate solo l'indirizzo fisico «Via Olbia, 3»";
  it("riconosce la frase e i recapiti", () => {
    expect(negaRecapiti(frase)).toBe(true);
    expect(negaRecapiti("Il sito non si adatta al telefono: la pagina si apre rimpicciolita.")).toBe(false);
    expect(negaRecapiti("Nella home non compare nessuna persona, ma solo «ricontattato il prima possibile».")).toBe(false);
    for (const t of ["Geom. Rossi 347/4212512", "tel 070 721593", "info@selassrl.it", "+39 071913595"]) expect(haRecapiti(t)).toBe(true);
    expect(haRecapiti("P. IVA 00243290921, dal 1987 in Sardegna")).toBe(false);
  });
  it("SELAS: il telefono c'è, il difetto non vale", () => {
    const c = { difettoRisoltoId: "", presente: "sì" as const, frase, citazione: "", pagina: "https://selassrl.it/contacts.html", mancanza: true };
    const testo = "Contatti Via Olbia, 3 Quartu Sant'Elena";
    expect(verificaControllo(c, [{ url: c.pagina, testo: `${testo} 347/4212512` }]).ok).toBe(false);
    expect(verificaControllo(c, [{ url: c.pagina, testo, recapiti: true }]).ok).toBe(false);
  });
});
