import { describe, it, expect } from "vitest";
import {
  fontiDistinte,
  normalizzaPartitaIva,
  passoAmmesso,
  statoScheda,
  type InterazioneTitolare,
  type PassoScheda,
  type SchedaPerRegole,
  type SocialTitolare,
} from "../stato";

const OGGI = new Date("2026-12-08T10:00:00Z");
const giorniFa = (n: number) => new Date(OGGI.getTime() - n * 86_400_000);
const p = (tipo: string, giorni = 1, motivo: string | null = null): PassoScheda => ({ tipo, quando: giorniFa(giorni), motivo });
const i = (tipo: string, giorni: number, esito: string | null = null): InterazioneTitolare => ({ tipo, quando: giorniFa(giorni), esito });

const ATTIVO: SocialTitolare[] = [{ social: "linkedin", url: "https://linkedin.com/in/mario", ultimoPost: giorniFa(10) }];
const FERMO: SocialTitolare[] = [{ social: "instagram", url: "https://instagram.com/mario", ultimoPost: giorniFa(200) }];
const APPROVATA_PRIMA = [p("TROVATA", 20), p("TITOLARE_DUE_FONTI", 19), p("ANALIZZATA", 18)];
const APPROVATA = [...APPROVATA_PRIMA, p("APPROVATA", 17)];

describe("Stato della scheda — prima dell'approvazione", () => {
  it("appena nata: trovata", () => expect(statoScheda([p("TROVATA")], [], [], OGGI).codice).toBe("TROVATA"));
  it("una fonte sola: titolare da verificare", () => expect(statoScheda([p("TROVATA"), p("TITOLARE_UNA_FONTE")], [], [], OGGI).codice).toBe("DA_VERIFICARE"));
  it("due fonti: titolare trovato", () => expect(statoScheda([p("TROVATA"), p("TITOLARE_DUE_FONTI")], [], [], OGGI).codice).toBe("TITOLARE_TROVATO"));
  it("da verificare e confermato da Alessio: titolare trovato", () =>
    expect(statoScheda([p("TROVATA"), p("TITOLARE_UNA_FONTE"), p("TITOLARE_CONFERMATO")], [], [], OGGI).codice).toBe("TITOLARE_TROVATO"));
  it("titolare non trovato ma l'azienda è sui social: si va avanti con la pagina", () => {
    expect(statoScheda([p("TROVATA"), p("SOLO_AZIENDA")], [], [], OGGI).codice).toBe("TITOLARE_TROVATO");
    expect(statoScheda([p("TROVATA"), p("SOLO_AZIENDA"), p("ANALIZZATA")], [], [], OGGI).codice).toBe("ANALIZZATA");
    expect(passoAmmesso("SOLO_AZIENDA", "TROVATA", BASE)).toBeNull();
    expect(passoAmmesso("SOLO_AZIENDA", "ANALIZZATA", BASE)).toMatch(/si fa da/);
  });
  it("titolare e poi il problema: problema trovato (si decide)", () =>
    expect(statoScheda([p("TROVATA"), p("TITOLARE_DUE_FONTI"), p("ANALIZZATA")], [], [], OGGI).codice).toBe("ANALIZZATA"));
  it("analizzata col vecchio ordine ma senza titolare: resta trovata finché il titolare non si trova", () => {
    expect(statoScheda([p("TROVATA"), p("ANALIZZATA")], [], [], OGGI).codice).toBe("TROVATA");
    expect(statoScheda([p("TROVATA"), p("ANALIZZATA"), p("TITOLARE_DUE_FONTI")], [], [], OGGI).codice).toBe("ANALIZZATA");
  });
  it("un profilo di cui non si sa l'ultimo post si scalda (lo legge il giro dei commenti)", () => {
    const sconosciuto: SocialTitolare[] = [{ social: "linkedin", url: "https://linkedin.com/in/mario", ultimoPost: null }];
    expect(statoScheda([...APPROVATA_PRIMA, p("APPROVATA", 1)], sconosciuto, [], OGGI).codice).toBe("IN_RISCALDAMENTO");
    expect(statoScheda([...APPROVATA_PRIMA, p("APPROVATA", 1)], [], [], OGGI).codice).toBe("VIA_BNI");
  });
  it("lo scarto vince e tiene il motivo", () => {
    const s = statoScheda([p("TROVATA"), p("SCARTATA", 1, "NESSUN_DIFETTO")], [], [], OGGI);
    expect(s.codice).toBe("SCARTATA");
    expect(s.motivo).toBe("NESSUN_DIFETTO");
  });
  it("un motivo sconosciuto diventa «scartata da Alessio»", () =>
    expect(statoScheda([p("TROVATA"), p("SCARTATA", 1, "boh")], [], [], OGGI).motivo).toBe("ALESSIO"));
});

describe("Stato della scheda — dopo l'approvazione", () => {
  it("titolare attivo: in riscaldamento", () => {
    const s = statoScheda(APPROVATA, ATTIVO, [], OGGI);
    expect(s.codice).toBe("IN_RISCALDAMENTO");
    expect(s.titolareAttivo).toBe(true);
  });
  it("titolare fermo da 200 giorni con Instagram: social fermi (v3.160)", () => expect(statoScheda(APPROVATA, FERMO, [], OGGI).codice).toBe("SOCIAL_FERMI"));
  it("fermo con il profilo LinkedIn del titolare: social fermi; solo pagina LinkedIn o Facebook: via BNI", () => {
    const li: SocialTitolare[] = [{ social: "linkedin", url: "https://it.linkedin.com/in/mario", ultimoPost: null, controllato: true }];
    expect(statoScheda(APPROVATA, li, [], OGGI).codice).toBe("SOCIAL_FERMI");
    const pagine: SocialTitolare[] = [
      { social: "linkedin", url: "https://linkedin.com/company/mario", di: "azienda", ultimoPost: null, controllato: true },
      { social: "facebook", url: "https://facebook.com/mario", di: "azienda", ultimoPost: giorniFa(300) },
    ];
    expect(statoScheda(APPROVATA, pagine, [], OGGI).codice).toBe("VIA_BNI");
  });
  it("social fermi e messaggio mandato: messaggio mandato", () => expect(statoScheda(APPROVATA, FERMO, [i("RICHIESTA_CALL", 1)], OGGI).codice).toBe("CONTATTATA"));
  it("profilo ancora da guardare: si scalda (prima si guarda)", () =>
    expect(statoScheda(APPROVATA, [{ social: "instagram", url: "https://instagram.com/x", ultimoPost: null }], [], OGGI).codice).toBe("IN_RISCALDAMENTO"));
  it("nessun social: via BNI", () => expect(statoScheda(APPROVATA, [], [], OGGI).codice).toBe("VIA_BNI"));
  it("Alessio ha commentato, nessun segno: in riscaldamento, con la data da cui conta il silenzio", () => {
    const s = statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 5), i("MI_PIACE", 2)], OGGI);
    expect(s.codice).toBe("IN_RISCALDAMENTO");
    expect(s.silenzioDal).toEqual(giorniFa(5));
  });
  it("basta un segno del titolare (anche un mi piace): pronta per il contatto", () => {
    expect(statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 5), i("MI_PIACE_RICEVUTO", 3)], OGGI).codice).toBe("PRONTA_CONTATTO");
    expect(statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 5), i("COLLEGAMENTO_ACCETTATO", 3)], OGGI).codice).toBe("PRONTA_CONTATTO");
  });
  it("v3.170: 7 giorni dal primo commento senza un segno → gli si scrive, dove si può", () => {
    const fb: SocialTitolare[] = [{ social: "facebook", url: "https://facebook.com/galm", di: "azienda", ultimoPost: giorniFa(3) }];
    const ig: SocialTitolare[] = [{ social: "instagram", url: "https://instagram.com/dico", di: "azienda", ultimoPost: giorniFa(3) }];
    const li: SocialTitolare[] = [{ social: "linkedin", url: "https://it.linkedin.com/in/matteo", ultimoPost: null, controllato: true }];
    expect(statoScheda(APPROVATA, fb, [i("COMMENTO", 7)], OGGI, [], true).codice).toBe("DA_SCRIVERE");
    expect(statoScheda(APPROVATA, ig, [i("COMMENTO", 7)], OGGI, [], false).codice).toBe("SOCIAL_FERMI");
    expect(statoScheda(APPROVATA, [...fb, ...li], [i("COMMENTO", 7)], OGGI, [], true).codice).toBe("SOCIAL_FERMI");
    expect(statoScheda(APPROVATA, fb, [i("COMMENTO", 7)], OGGI, [], false).codice).toBe("VIA_BNI");
  });
  it("6 giorni: si aspetta ancora, e si sa da quando si scrive", () => {
    const s = statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 6)], OGGI, [], true);
    expect(s.codice).toBe("IN_RISCALDAMENTO");
    expect(s.siScriveIl).toEqual(giorniFa(-1));
  });
  it("v3.170: l'ultimo post di 2 mesi fa non è da scaldare: si scrive subito", () =>
    expect(statoScheda(APPROVATA, [{ social: "facebook", url: "https://facebook.com/wap", di: "azienda", ultimoPost: giorniFa(60) }], [], OGGI, [], true).codice).toBe("DA_SCRIVERE"));
  it("un segno dopo l'attesa riporta avanti la scheda", () =>
    expect(statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 12), i("RISPOSTA_A_COMMENTO", 1)], OGGI, [], true).codice).toBe("PRONTA_CONTATTO"));
  it("un segno dopo 30 giorni salva la scheda (il silenzio conta solo senza segni)", () =>
    expect(statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 40), i("RISPOSTA_A_COMMENTO", 5)], OGGI).codice).toBe("PRONTA_CONTATTO"));
  it("messaggio mandato: contattata", () =>
    expect(statoScheda(APPROVATA, ATTIVO, [i("COMMENTO", 10), i("RISPOSTA_A_COMMENTO", 5), i("RICHIESTA_CALL", 1)], OGGI).codice).toBe("CONTATTATA"));
  it("call nel calendario: call fissata", () =>
    expect(statoScheda(APPROVATA, ATTIVO, [i("RICHIESTA_CALL", 3), i("CALL_PRENOTATA", 1)], OGGI).codice).toBe("CALL_FISSATA"));
  it("rifiuto: chiusa con il motivo", () => {
    const s = statoScheda(APPROVATA, ATTIVO, [i("RICHIESTA_CALL", 3), i("RIFIUTO", 1)], OGGI);
    expect(s.codice).toBe("CHIUSA");
    expect(s.motivo).toBe("RIFIUTO");
  });
  it("uscita a mano: chiusa", () => expect(statoScheda(APPROVATA, ATTIVO, [i("USCITA", 1, "ALTRO")], OGGI).motivo).toBe("USCITA"));
  it("dopo l'approvazione uno scarto non conta (si esce dalle interazioni)", () =>
    expect(statoScheda([...APPROVATA, p("SCARTATA", 1, "ALESSIO")], ATTIVO, [], OGGI).codice).toBe("IN_RISCALDAMENTO"));
});

const BASE: SchedaPerRegole = {
  difetto: "Dal telefono il numero non si clicca: chi cerca un preventivo deve copiarlo a mano.",
  difettoRisolto: { voce: "modo_contatto", risultato: "Da 2 a 9 richieste di preventivo al mese in 3 mesi" },
  osservazioni: [{ voce: "modo_contatto", esito: "difetto", fonteUrl: "https://esempio.it", lettoIl: OGGI }],
  titolareNome: "Mario Rossi",
  titolareFonti: [{ url: "https://esempio.it/chi-siamo", lettoIl: OGGI }, { url: "https://registroimprese.it/x", lettoIl: OGGI }],
  personaId: "p1",
};

describe("Regole dei passi", () => {
  it("titolare prima del problema: dalla scheda trovata", () => {
    expect(passoAmmesso("TITOLARE_DUE_FONTI", "TROVATA", BASE)).toBeNull();
    expect(passoAmmesso("TITOLARE_UNA_FONTE", "TROVATA", BASE)).toBeNull();
    expect(passoAmmesso("ANALIZZATA", "TROVATA", BASE)).toMatch(/si fa da/);
  });
  it("problema: ammesso dopo il titolare, con il problema e un'osservazione con fonte", () => expect(passoAmmesso("ANALIZZATA", "TITOLARE_TROVATO", BASE)).toBeNull());
  it("il problema non scarta più: senza caso studio abbinato va bene lo stesso", () =>
    expect(passoAmmesso("ANALIZZATA", "TITOLARE_TROVATO", { ...BASE, difettoRisolto: null })).toBeNull());
  it("problema senza osservazione con fonte: no", () =>
    expect(passoAmmesso("ANALIZZATA", "TITOLARE_TROVATO", { ...BASE, difettoRisolto: null, osservazioni: [] })).toMatch(/Nessuna osservazione/));
  it("problema abbinato a un caso, ma l'osservazione è su un'altra voce: no", () =>
    expect(passoAmmesso("ANALIZZATA", "TITOLARE_TROVATO", { ...BASE, osservazioni: [{ voce: "social", esito: "difetto", fonteUrl: "https://x.it", lettoIl: OGGI }] })).toMatch(/Nessuna osservazione/));
  it("problema senza frase: no", () => expect(passoAmmesso("ANALIZZATA", "TITOLARE_TROVATO", { ...BASE, difetto: " " })).toMatch(/Manca il problema/));
  it("due fonti con la stessa pagina scritta diversa contano una", () => {
    const s = { ...BASE, titolareFonti: [{ url: "https://www.esempio.it/chi-siamo/", lettoIl: OGGI }, { url: "http://esempio.it/chi-siamo?x=1", lettoIl: OGGI }] };
    expect(passoAmmesso("TITOLARE_DUE_FONTI", "TROVATA", s)).toMatch(/due fonti/);
    expect(passoAmmesso("TITOLARE_UNA_FONTE", "TROVATA", s)).toBeNull();
  });
  it("titolare senza nome: no", () => expect(passoAmmesso("TITOLARE_UNA_FONTE", "TROVATA", { ...BASE, titolareNome: null })).toMatch(/nome/));
  it("il sì solo con titolare e problema trovati, e con la persona nel CRM", () => {
    expect(passoAmmesso("APPROVATA", "ANALIZZATA", BASE)).toBeNull();
    expect(passoAmmesso("APPROVATA", "TITOLARE_TROVATO", BASE)).toMatch(/si fa da/);
    expect(passoAmmesso("APPROVATA", "ANALIZZATA", { ...BASE, personaId: null })).toMatch(/persona/);
  });
  it("scarto: serve il motivo, e solo prima del sì", () => {
    expect(passoAmmesso("SCARTATA", "ANALIZZATA", BASE, "ALESSIO")).toBeNull();
    expect(passoAmmesso("SCARTATA", "TITOLARE_TROVATO", BASE, "SENZA_SOCIAL")).toBeNull();
    expect(passoAmmesso("SCARTATA", "ANALIZZATA", BASE, null)).toMatch(/motivo/);
    expect(passoAmmesso("SCARTATA", "IN_RISCALDAMENTO", BASE, "ALESSIO")).toMatch(/non si scarta/);
  });
  it("TROVATA non si aggiunge a mano", () => expect(passoAmmesso("TROVATA", "TROVATA", BASE)).toMatch(/nasce/));
});

describe("Utilità", () => {
  it("fonti distinte", () => expect(fontiDistinte([{ url: "https://a.it/x" }, { url: "https://www.a.it/x/" }, { url: "https://b.it" }])).toBe(2));
  it("partita IVA", () => {
    expect(normalizzaPartitaIva("IT 01234567890")).toBe("01234567890");
    expect(normalizzaPartitaIva("123")).toBeNull();
  });
});

describe("Voce «prove visibili» (aggiunta l'8/12)", () => {
  it("un difetto sulle prove si abbina come le altre voci", () => {
    const s: SchedaPerRegole = {
      ...BASE,
      difettoRisolto: { voce: "prove_visibili", risultato: "Sito con le opere online" },
      osservazioni: [{ voce: "prove_visibili", esito: "difetto", fonteUrl: "https://esempio.it", lettoIl: OGGI }],
    };
    expect(passoAmmesso("ANALIZZATA", "TITOLARE_TROVATO", s)).toBeNull();
  });
});
