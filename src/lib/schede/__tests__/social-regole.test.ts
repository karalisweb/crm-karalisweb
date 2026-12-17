import { describe, expect, it } from "vitest";
import { chiaveProfilo, daScaldareOggi, diChiE, eDelSocial, problemiDi, ultimoPostDi, unisciSocial, vale, type VoceSocial } from "../social-regole";
import { componiMessaggio, messaggioSocialValido, MAX_INSTAGRAM, pezziMancanti } from "../catena-regole";

const fb: VoceSocial = { social: "facebook", url: "https://www.facebook.com/corecostruzioni", di: "azienda", controllato: true, ultimo_post: null };
const ig: VoceSocial = { social: "instagram", url: "https://instagram.com/core/", di: "azienda", controllato: true, ultimo_post: null };
const igSbagliata: VoceSocial = { ...ig, sbagliato: true };
const igAssente: VoceSocial = { social: "instagram", url: "", di: "azienda", assente: true };

describe("unisciSocial (v3.166)", () => {
  it("la pagina sbagliata resta scritta ma non vale", () => {
    const r = unisciSocial([fb, ig], [igSbagliata], { daAlessio: true });
    expect(r).toHaveLength(2);
    expect(r.filter(vale)).toEqual([fb]);
  });
  it("un agente non rimette la pagina sbagliata, neanche scritta diversa, né una dove Alessio ha detto che non c'è", () => {
    expect(unisciSocial([igSbagliata], [{ ...ig, url: "http://www.instagram.com/core?hl=it" }], { daAlessio: false })).toEqual([igSbagliata]);
    expect(unisciSocial([igAssente], [ig], { daAlessio: false })).toEqual([igAssente]);
    expect(unisciSocial([igSbagliata], [ig], { daAlessio: false, sostituisci: true })).toEqual([igSbagliata]);
  });
  it("un agente aggiunge una pagina diversa da quella sbagliata", () => {
    const altra = { ...ig, url: "https://instagram.com/corevera" };
    expect(unisciSocial([igSbagliata], [altra], { daAlessio: false }).filter(vale)).toEqual([altra]);
  });
  it("Alessio incolla la pagina giusta: «non ce l'ha» sparisce; «era giusta» la rimette", () => {
    expect(unisciSocial([fb, igAssente], [ig], { daAlessio: true })).toEqual([fb, ig]);
    expect(unisciSocial([igSbagliata], [ig], { daAlessio: true })).toEqual([ig]);
  });
  it("«non ce l'ha» si annulla", () => expect(unisciSocial([fb, igAssente], [{ ...igAssente, assente: false }], { daAlessio: true })).toEqual([fb]));
  it("«non ce l'ha» due volte resta uno, e non tocca gli altri social", () => expect(unisciSocial([fb, igAssente], [igAssente], { daAlessio: true })).toEqual([fb, igAssente]));
});

describe("indirizzi", () => {
  it("chiave", () => {
    expect(chiaveProfilo("https://it.linkedin.com/in/mario/")).toBe(chiaveProfilo("https://www.linkedin.com/in/mario?x=1"));
    expect(chiaveProfilo("https://fb.com/a")).toBe("fb.com/a");
  });
  it("il link è di quel social", () => {
    expect(eDelSocial("facebook", "https://www.instagram.com/core")).toBe(false);
    expect(eDelSocial("linkedin", "https://it.linkedin.com/in/mario")).toBe(true);
    expect(eDelSocial("instagram", "https://finta.it/instagram.com/x")).toBe(false);
  });
  it("di chi è", () => {
    expect(diChiE("https://it.linkedin.com/in/mario")).toBe("titolare");
    expect(diChiE("https://linkedin.com/company/core")).toBe("azienda");
  });
});

describe("problemiDi", () => {
  const base = { difetto: null, soluzione: null, osservazioni: [] };
  it("social fermi: un problema con cosa succede e come si risolve", () => {
    const [p, ...altri] = problemiDi({ ...base, social: [fb, ig] });
    expect(altri).toHaveLength(0);
    expect(p.fatto).toBe("Facebook e Instagram: nessun post da più di 3 mesi.");
    expect(p.succede && p.soluzione).toBeTruthy();
  });
  it("la pagina sbagliata e quella da guardare non sono un problema; se un social pubblica non sono fermi", () => {
    expect(problemiDi({ ...base, social: [igSbagliata, { ...fb, controllato: false }] })).toEqual([]);
    expect(problemiDi({ ...base, social: [ig, { ...fb, ultimo_post: "2026-12-10" }] })).toEqual([]);
  });
  it("non ce l'ha, e il difetto del sito con la voce e la prova", () => {
    const r = problemiDi({ social: [igAssente], difetto: "Nessun cantiere raccontato.", soluzione: "Tre cantieri in home.", osservazioni: [{ voce: "prove_visibili", esito: "difetto", fonteUrl: "https://x.it/lavori" }] });
    expect(r.map((p) => p.fatto)).toEqual(["Nessun cantiere raccontato.", "Instagram: l'azienda non c'è."]);
    expect(r[0].succede).toMatch(/fidarsi sulla parola/);
    expect(r[0].prova).toBe("https://x.it/lavori");
  });
});

describe("messaggioSocialValido (v3.166)", () => {
  const buono = "Ciao,\n\n1. uno\n2. due\n3. tre\n\nAlessio";
  it("va bene", () => expect(messaggioSocialValido(buono, "instagram")).toBeNull());
  it("su Instagram massimo 1000 caratteri, su LinkedIn no", () => {
    const lungo = buono + "a".repeat(MAX_INSTAGRAM);
    expect(messaggioSocialValido(lungo, "instagram")).toMatch(/troppo lungo per Instagram/);
    expect(messaggioSocialValido(lungo, "linkedin")).toBeNull();
  });
  it("non sgonfia il problema", () => expect(messaggioSocialValido(`I social sono fermi, ma è una situazione comune e capita a molti.\n${buono}`)).toMatch(/minimizza/));
});

describe("il messaggio a pezzi (v3.166)", () => {
  const p = { saluto: "Ciao Mario, sono Alessio.", scena: "Una perdita in cucina.", problema_sito: "", soluzione: "Voi le foto, noi i testi.", idee: ["1. Uno", "Due", "3) Tre"], proposta: "Alessio Loi — Karalisweb. Ci sentiamo?" };
  it("in fila, con le idee numerate una volta sola e la firma", () => {
    expect(componiMessaggio(p)).toBe("Ciao Mario, sono Alessio.\n\nUna perdita in cucina.\n\nVoi le foto, noi i testi.\n\n3 post con cui ripartire:\n1. Uno\n2. Due\n3. Tre\n\nCi sentiamo?\n\nAlessio");
    expect(messaggioSocialValido(componiMessaggio(p), "instagram")).toBeNull();
  });
  it("problema e soluzione non si saltano", () => {
    expect(pezziMancanti(p, false)).toBeNull();
    expect(pezziMancanti(p, true)).toBe("manca il problema del sito");
    expect(pezziMancanti({ ...p, soluzione: " " }, false)).toBe("manca come si risolve");
    expect(pezziMancanti({ ...p, idee: ["uno"] }, false)).toMatch(/devono essere 3/);
  });
});

describe("v3.170: la data vera dell'ultimo post", () => {
  const OGGI = new Date("2026-12-17T10:00:00Z");
  const base = { difetto: null, soluzione: null, osservazioni: [] };
  // Wap Style: Alessio ha premuto «Pubblica» l'8/12, ma l'ultimo post è del 10 ottobre.
  const wap: VoceSocial = { ...fb, ultimo_post: "2026-12-08T11:00:00.000Z", post_letti_il: "2026-12-14T09:00:00.000Z", post_ultimo: "2026-10-10T09:00:00.000Z" };
  it("vince quella letta dal CRM, non il giorno del clic", () => {
    expect(ultimoPostDi(wap)).toEqual({ ultimo: new Date("2026-10-10T09:00:00.000Z"), guardato: true, letto: true });
    expect(ultimoPostDi({ ...fb, controllato: false }).guardato).toBe(false);
  });
  it("una lettura fallita non vale come «guardata»; se prima era riuscita resta la data di prima", () => {
    expect(ultimoPostDi({ ...fb, controllato: false, post_letti_il: "2026-12-17T08:00:00Z", post_errore: "x" }).guardato).toBe(false);
    expect(ultimoPostDi({ ...wap, post_errore: "x" }).letto).toBe(true);
  });
  it("il problema dice la data vera, mai «più di 3 mesi» per un post di 2 mesi fa", () => {
    const [p] = problemiDi({ ...base, social: [wap, ig] }, OGGI);
    expect(p.fatto).toBe("Facebook: l'ultimo post è del 10 ottobre.");
    expect(problemiDi({ ...base, social: [{ ...wap, post_ultimo: "2024-03-11T09:00:00Z" }] }, OGGI)[0].fatto).toBe("Facebook: l'ultimo post è dell'11 marzo 2024.");
  });
  it("se pubblica, o se non si sa, non si dice che è fermo", () => {
    expect(problemiDi({ ...base, social: [{ ...wap, post_ultimo: "2026-12-04T09:00:00Z" }, ig] }, OGGI)).toEqual([]);
    expect(problemiDi({ ...base, social: [wap, { ...ig, controllato: false }] }, OGGI)).toEqual([]);
    expect(problemiDi({ ...base, social: [{ ...fb, controllato: false, post_letti_il: "2026-12-17T08:00:00Z", post_ultimo: null }] }, OGGI)).toEqual([]);
  });
  it("in lista solo con un commento pronto, o una pagina che il CRM non riesce a leggere", () => {
    const pronta = { stato: "DA_PUBBLICARE", createdAt: new Date("2026-12-10") };
    expect(daScaldareOggi([wap], [pronta], OGGI)).toBe(true);
    expect(daScaldareOggi([wap], [{ ...pronta, stato: "PUBBLICATA" }], OGGI)).toBe(false);
    expect(daScaldareOggi([wap], [{ ...pronta, createdAt: new Date("2026-10-10") }], OGGI)).toBe(false);
    expect(daScaldareOggi([{ ...fb, controllato: false }], [], OGGI)).toBe(false);
    expect(daScaldareOggi([{ ...fb, controllato: false, post_letti_il: "2026-12-17T08:00:00Z", post_errore: "x" }], [], OGGI)).toBe(true);
  });
});

it("v3.170: il messaggio a chi pubblica non ha le 3 idee di post", () => {
  const p = { saluto: "Ciao Matteo, sono Alessio.", scena: "Un cliente apre il sito.", problema_sito: "Non capisce cosa fate.", soluzione: "Si scrive chiaro.", idee: [], proposta: "Ci sentiamo venti minuti?" };
  expect(pezziMancanti(p, true, false)).toBeNull();
  expect(pezziMancanti(p, true)).toMatch(/idee/);
  expect(componiMessaggio(p)).not.toContain("3 post");
  expect(messaggioSocialValido(componiMessaggio(p), "instagram", false)).toBeNull();
});

it("v3.170: neanche in privato si scrive che mancano le foto", () => {
  const p = { saluto: "Ciao.", scena: "Un cliente apre il sito.", problema_sito: "Nella sezione allestimenti mancano foto reali.", soluzione: "Voi mandate le foto, noi i testi.", idee: ["a", "b", "c"], proposta: "Ci sentiamo?" };
  expect(messaggioSocialValido(componiMessaggio(p), "instagram")).toMatch(/foto/);
  expect(messaggioSocialValido(componiMessaggio({ ...p, problema_sito: "" }), "instagram")).toBeNull();
});
