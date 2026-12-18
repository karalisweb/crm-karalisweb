import { describe, expect, it } from "vitest";
import { accorciaCitazioni, citazioneLunga, componiMail, difettiMailDi, difettiMisurati, difettoDaiTestiNo, dividiMail, emailValida, linkMail, mailDaRifare, mailNonValida, nega, NEGA_LAVORI, scegliDifetti, unisciMail, type DatiMisurati, type DifettoMail, type PezziMail } from "../mail-regole";
import { emailNelleFonti, nomePerSaluto } from "../catena-regole";
import { COSA_SUCCEDE } from "../social-regole";
import { statoScheda, stradaSenzaPost, type SocialTitolare } from "../stato";
import { problemiDi } from "../social-regole";

const OGGI = new Date("2026-12-14T10:00:00Z");
const pagina = (testa: string, corpo: string) => `<html><head>${testa}</head><body>${corpo}${" testo".repeat(100)}</body></html>`;
const BUONO: DatiMisurati = { url: "https://x.it/", html: pagina('<meta name="viewport" content="width=device-width">', "© 2018-2026 X"), httpsFunziona: true, recensioni: 40, voto: 4.8, mapsUrl: "https://maps/x" };

describe("la strada di chi non si può scaldare (v3.167)", () => {
  const li: SocialTitolare = { social: "linkedin", url: "https://linkedin.com/in/mario", di: "titolare", ultimoPost: null, controllato: true };
  const ig: SocialTitolare = { social: "instagram", url: "https://instagram.com/x", di: "azienda", ultimoPost: null, controllato: true };
  it("LinkedIn di chi decide → lì; se no mail; senza mail Instagram; senza niente via BNI", () => {
    expect(stradaSenzaPost([li, ig], true)).toBe("SOCIAL_FERMI");
    expect(stradaSenzaPost([ig], true)).toBe("DA_SCRIVERE");
    expect(stradaSenzaPost([], true)).toBe("DA_SCRIVERE");
    expect(stradaSenzaPost([ig], false)).toBe("SOCIAL_FERMI");
    expect(stradaSenzaPost([], false)).toBe("VIA_BNI");
  });
  it("chi pubblica o è ancora da guardare si scalda, anche con la mail; mandata la mail: contattata", () => {
    const passi = ["TROVATA", "SOLO_AZIENDA", "ANALIZZATA", "APPROVATA"].map((tipo) => ({ tipo, quando: OGGI }));
    expect(statoScheda(passi, [{ ...ig, controllato: false }], [], OGGI, [], true).codice).toBe("IN_RISCALDAMENTO");
    expect(statoScheda(passi, [], [], OGGI, [], true).codice).toBe("DA_SCRIVERE");
    expect(statoScheda(passi, [], [{ tipo: "RICHIESTA_CALL", quando: OGGI }], OGGI, [], true).codice).toBe("CONTATTATA");
  });
});

describe("difettiMisurati", () => {
  it("un sito a posto non ha difetti", () => expect(difettiMisurati(BUONO, OGGI)).toEqual([]));
  it("lucchetto, telefono, recensioni, anno vecchio", () => {
    const r = difettiMisurati({ ...BUONO, url: "http://x.it/", httpsFunziona: false, html: pagina("", "&copy; Copyright 2019 X"), recensioni: 4 }, OGGI);
    expect(r.map((d) => d.voce)).toEqual(["modo_contatto", "sito_telefono", "recensioni", "ultimo_aggiornamento"]);
    expect(r[2].fatto).toBe("Su Google avete 4 recensioni.");
    expect(r[3].fatto).toContain("2019");
  });
  it("nel dubbio niente: https non provato, recensioni non note, © dell'anno scorso, © dentro uno script", () => {
    expect(difettiMisurati({ ...BUONO, url: "http://x.it/", httpsFunziona: null, recensioni: null }, OGGI)).toEqual([]);
    expect(difettiMisurati({ ...BUONO, html: BUONO.html.replace("2018-2026", "2025") }, OGGI)).toEqual([]);
    expect(difettiMisurati({ ...BUONO, html: BUONO.html.replace("© 2018-2026 X", "<script>/* © 2015 jQuery */</script>") }, OGGI)).toEqual([]);
  });
});

describe("testi finti, titolo e difetti letti dall'AI", () => {
  it("il lorem ipsum rimasto online, con la pagina e le parole", () => {
    const [d] = difettiMisurati({ ...BUONO, pagine: [{ url: "https://x.it/", testo: "Benvenuti" }, { url: "https://x.it/le-referenze.html", testo: "Lavori. Lorem ipsum dolor sit amet consectetur adipiscing elit." }] }, OGGI);
    expect(d.fatto).toBe("Nella pagina «le referenze» è rimasto il testo finto di chi ha montato il sito: «Lorem ipsum dolor sit amet…».");
    expect(d.prova).toBe("https://x.it/le-referenze.html");
  });
  it("titolo generico sì, titolo vero no", () => {
    expect(difettiMisurati({ ...BUONO, html: BUONO.html.replace("<head>", "<head><title> Home </title>") }, OGGI)[0].fatto).toContain("«Home»");
    expect(difettiMisurati({ ...BUONO, html: BUONO.html.replace("<head>", "<head><title>Home Rossi Infissi Cagliari</title>") }, OGGI)).toEqual([]);
  });
  it("i due errori visti su Co.Re. non passano più", () => {
    expect(difettoDaiTestiNo({ voce: "ultimo_aggiornamento", frase: "Il copyright indica l'anno 2026, non aggiornato.", citazione: "© 2026 Co.Re.", mancanza: false }, OGGI)).toMatch(/non è vecchia/);
    expect(difettoDaiTestiNo({ voce: "modo_contatto", frase: "Non fornite un modulo di contatto nelle pagine dei servizi.", citazione: "Chiamaci", mancanza: false }, OGGI)).toMatch(/moduli/);
    expect(difettoDaiTestiNo({ voce: "ultimo_aggiornamento", frase: "L'ultima notizia è del 2019.", citazione: "12 marzo 2019", mancanza: false }, OGGI, ["Cantiere del 2019", "© 2026 X"])).toBeNull();
    expect(difettoDaiTestiNo({ voce: "ultimo_aggiornamento", frase: "Un cantiere del 2019.", citazione: "12 marzo 2019", mancanza: false }, OGGI, ["Cantiere finito nel 2026"])).toMatch(/recente/);
  });
  it("una negazione va provata come mancanza; dentro le citazioni non conta", () => {
    expect(nega("Non fornite un prezzo")).toBe(true);
    expect(nega("In home vi definite «un team che non si ferma mai»")).toBe(false);
  });
});

describe("scegliDifetti", () => {
  const d = (voce: DifettoMail["voce"], fatto: string): DifettoMail => ({ voce, fatto, soluzione: "s", prova: "p" });
  it("prima voci diverse tra loro e da quella già nota, al massimo 3", () =>
    expect(scegliDifetti([d("prove_visibili", "a"), d("modo_contatto", "b"), d("modo_contatto", "c"), d("recensioni", "d")], "prove_visibili").map((x) => x.fatto)).toEqual(["b", "d", "a"]));
  it("lo stesso testo citato due volte è un difetto solo", () => {
    const noto = "Nelle referenze c'è scritto solo «Testo statico da inserire......».";
    expect(scegliDifetti([d("prove_visibili", "In home è rimasto «Testo statico da inserire…»."), d("recensioni", "b")], "chiarezza_offerta", noto).map((x) => x.fatto)).toEqual(["b"]);
    expect(scegliDifetti([d("chiarezza_offerta", "Dite «il nostro team esperto»."), d("modo_contatto", "Solo «il nostro team esperto e cordiale».")], null)).toHaveLength(1);
  });
  it("dal profilo della scheda, anche se è vuoto o di altra forma", () => {
    expect(difettiMailDi({ da: "ricercatore" })).toEqual([]);
    expect(difettiMailDi(null)).toEqual([]);
    expect(difettiMailDi({ difetti_mail: [d("recensioni", "x"), null] })).toHaveLength(1);
  });
  it("nella scheda vengono dopo il difetto principale, senza ripeterlo", () =>
    expect(problemiDi({ social: [], difetto: "a", soluzione: "s", osservazioni: [], altri: [d("recensioni", "a"), d("recensioni", "b")] }).map((p) => p.fatto)).toEqual(["a", "b"]));
});

it("i testi pronti parlano a loro con il voi", () => {
  const social = [{ social: "facebook", url: "https://facebook.com/x", di: "azienda", controllato: true }, { social: "instagram", assente: true }];
  const testi = [...Object.values(COSA_SUCCEDE), ...problemiDi({ social, difetto: null, soluzione: null, osservazioni: [] }).flatMap((p) => [p.succede, p.soluzione ?? ""])];
  for (const t of testi) expect(mailDaRifare(t)).toBe(false);
});

describe("la mail", () => {
  const uno = { titolo: "1. Nessun cantiere", problema: "Non c'è.", soluzione: "Come si risolve: tre cantieri in home." };
  const p: PezziMail = { oggetto: "Oggetto: I vostri cantieri", apertura: "Sono Alessio.", difetti: [uno, uno, uno], proposta: "Ci sentiamo?" };
  it("in fila, con numeri, soluzioni e firma", () => {
    const m = dividiMail(componiMail(p, "Mario"));
    expect(m.oggetto).toBe("I vostri cantieri");
    expect(m.testo).toMatch(/^Buongiorno Mario,\n\nSono Alessio\.\n\n1\. Nessun cantiere\nNon c'è\.\nCome si risolve: Tre cantieri in home\.\n\n2\./);
    expect(m.testo).toMatch(/Alessio Loi\nKaralisweb\n\nSe non vi interessa/);
  });
  it("tanti difetti quanti provati, niente link né regali", () => {
    expect(mailNonValida(p, 3)).toBeNull();
    expect(mailNonValida(p, 2)).toMatch(/devono essere 2/);
    expect(mailNonValida({ ...p, proposta: "Vi faccio un'analisi gratuita" }, 3)).toMatch(/gratuito/);
    expect(mailNonValida({ ...p, apertura: "Guardate www.x.it" }, 3)).toMatch(/link/);
    expect(mailNonValida({ ...p, difetti: [uno, uno, { ...uno, soluzione: "" }] }, 3)).toMatch(/soluzione/);
  });
  it("gli errori visti nelle prime 5 mail vere non passano più", () => {
    expect(mailNonValida({ ...p, difetti: [uno, uno, { ...uno, soluzione: "Si ripubblica dai lavori che fanno già: loro mandano le foto." }] }, 3)).toMatch(/terza persona/);
    expect(nomePerSaluto("I.E. Medda")).toBeNull();
    expect(nomePerSaluto("Mario Rossi")).toBe("Mario");
    expect(nomePerSaluto(null)).toBeNull();
    expect(emailNelleFonti(["Scrivi a comin.acquisti@gmail.comP.IVA 0123 o info@x.itTel 070"])).toEqual(["comin.acquisti@gmail.com", "info@x.it"]);
    expect(emailValida("a@gmail.comp")).toBe(false);
    expect(mailDaRifare("Oggetto: X\n\nBuongiorno I.E.,\n\nSono Alessio.")).toBe(true);
    expect(mailDaRifare(componiMail(p, "Mario"))).toBe(false);
  });
  it("oggetto e testo si dividono e si riuniscono uguali; una bozza senza oggetto resta testo", () => {
    const b = componiMail(p, null);
    expect(unisciMail(dividiMail(b))).toBe(b);
    expect(dividiMail("Ciao")).toEqual({ oggetto: "", testo: "Ciao" });
  });
  it("il link per la posta e gli indirizzi", () => {
    expect(linkMail("info@x.it", { oggetto: "A & B", testo: "uno\ndue" })).toBe("mailto:info@x.it?subject=A%20%26%20B&body=uno%0D%0Adue");
    expect(emailValida("info@x.it")).toBe(true);
    expect(emailValida("info@x")).toBe(false);
  });
});

it("v3.170: non si scrive che mancano le foto, se il fatto non lo dice (Cedim)", () => {
  const p = { oggetto: "Il sito di Cedim", apertura: "Sono Alessio Loi.", difetti: [{ titolo: "Cantieri in elenco", problema: "Legge i luoghi, ma non trova foto né dettagli.", soluzione: "Una pagina per cantiere." }], proposta: "Ci sentiamo venti minuti?" };
  expect(mailNonValida(p, 1, ["I cantieri sono un elenco di luoghi."])).toMatch(/foto/);
  expect(mailNonValida({ ...p, difetti: [{ ...p.difetti[0], problema: "Legge i luoghi e basta: non sa cosa avete fatto." }] }, 1, ["I cantieri sono un elenco di luoghi."])).toBeNull();
});

describe("v3.171: le mail del 17/12 ricontrollate sui siti", () => {
  const mail = (problema: string, titolo = "Il difetto"): PezziMail => ({ oggetto: "Il sito", apertura: "Sono Alessio Loi.", difetti: [{ titolo, problema, soluzione: "Aggiungete i nomi." }], proposta: "Ci sentiamo venti minuti?" });
  const fatto = "Nella pagina delle ristrutturazioni non c'è una sezione con le testimonianze dei clienti.";
  it("non si scrive che mancano i cantieri se il fatto non lo dice (CO.M.IN.)", () => {
    expect(mailNonValida(mail("Parlate di muratura, ma non c'è nessun cantiere raccolto o documentato."), 1, [fatto])).toMatch(/cantieri/);
    expect(mailNonValida(mail("Cerca il parere di chi vi ha già scelto e non lo trova."), 1, [fatto])).toBeNull();
    expect(mailNonValida(mail("Non vede i cantieri fatti."), 1, ["Manca una pagina con i lavori eseguiti."])).toBeNull();
    expect(mailNonValida(mail("Apre la pagina e non trova lavori recenti."), 1, ["Facebook: l'ultimo post è del 31 dicembre 2023."])).toBeNull();
  });
  it("non si ricopia la frase fissa, che non c'entra col fatto (Deltasegnaletica, SELAS, SAM)", () => {
    const spunto = COSA_SUCCEDE.chiarezza_offerta;
    const copiata = mail("Legge «Selas Srl» e «SE.LA.S.». Chi arriva sul sito non capisce subito se fate il lavoro che cerca, e chiama chi glielo dice chiaro.");
    expect(mailNonValida(copiata, 1, ["Due nomi diversi."], [spunto])).toMatch(/ricopia/);
    expect(mailNonValida(mail("Legge «Selas Srl» e poi «SE.LA.S.». Si chiede se è la stessa ditta, e chiama quella che conosce."), 1, ["Due nomi diversi."], [spunto])).toBeNull();
  });
  it("la frase fissa sulle prove non dice più che i lavori mancano", () => {
    expect(NEGA_LAVORI.test(COSA_SUCCEDE.prove_visibili)).toBe(false);
  });
});

describe("citazioni lunghe (v3.171.1, Cedim)", () => {
  const ELENCO = "Nella home citate diversi luoghi come «All Quartucciu Via Nievo Capannone Macchiareddu Assemini 2 Largo Carlo Felice Ca Via Mameli Ca Capannone Assemini Condominio Cagliari Impianti sportivi Assemini Provincia Medio-Campidano Scuole Guspini», ma i cantieri non sono raccontati.";
  it("riconosce la citazione lunga, non quella corta", () => {
    expect(citazioneLunga(ELENCO)).toBe(true);
    expect(citazioneLunga("Legge solo la frase «Siamo professionisti con esperienza nella progettazione e nella costruzione»")).toBe(false);
  });
  it("accorcia a 12 parole con i puntini e lascia le corte", () => {
    const a = accorciaCitazioni(ELENCO);
    expect(a).toContain("«All Quartucciu Via Nievo Capannone Macchiareddu Assemini 2 Largo Carlo Felice Ca…»");
    expect(citazioneLunga(a)).toBe(false);
    expect(accorciaCitazioni("c'è scritto «Lavora con noi»")).toBe("c'è scritto «Lavora con noi»");
  });
  it("la mail con l'elenco intero non passa e una bozza così si riscrive", () => {
    const p = { oggetto: "Il sito di Cedim", apertura: "Sono Alessio Loi.", difetti: [{ titolo: "Cantieri", problema: `Una famiglia legge ${ELENCO.slice(ELENCO.indexOf("«"))} e chiude la pagina.`, soluzione: "Raccontate i cantieri." }], proposta: "Ci sentiamo venti minuti?" };
    expect(mailNonValida(p, 1)).toMatch(/troppo lunga: tra «» al massimo 12/);
    expect(mailDaRifare(componiMail(p, null))).toBe(true);
  });
});
