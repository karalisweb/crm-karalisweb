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
const APPROVATA_PRIMA = [p("TROVATA", 20), p("ANALIZZATA", 19), p("TITOLARE_DUE_FONTI", 18)];
const APPROVATA = [p("TROVATA", 20), p("ANALIZZATA", 19), p("TITOLARE_DUE_FONTI", 18), p("APPROVATA", 17)];

describe("Stato della scheda — prima dell'approvazione", () => {
  it("appena nata: trovata", () => expect(statoScheda([p("TROVATA")], [], [], OGGI).codice).toBe("TROVATA"));
  it("con il difetto: analizzata", () => expect(statoScheda([p("TROVATA"), p("ANALIZZATA")], [], [], OGGI).codice).toBe("ANALIZZATA"));
  it("una fonte sola: titolare da verificare", () =>
    expect(statoScheda([p("TROVATA"), p("ANALIZZATA"), p("TITOLARE_UNA_FONTE")], [], [], OGGI).codice).toBe("DA_VERIFICARE"));
  it("due fonti: titolare trovato", () =>
    expect(statoScheda([p("TROVATA"), p("ANALIZZATA"), p("TITOLARE_DUE_FONTI")], [], [], OGGI).codice).toBe("TITOLARE_TROVATO"));
  it("da verificare e confermato da Alessio: titolare trovato", () =>
    expect(statoScheda([p("TROVATA"), p("ANALIZZATA"), p("TITOLARE_UNA_FONTE"), p("TITOLARE_CONFERMATO")], [], [], OGGI).codice).toBe("TITOLARE_TROVATO"));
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
  it("titolare fermo da 200 giorni: via BNI", () => expect(statoScheda(APPROVATA, FERMO, [], OGGI).codice).toBe("VIA_BNI"));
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
  it("28 giorni dalla prima mossa di Alessio senza segni: chiusa per silenzio", () => {
    const s = statoScheda(APPROVATA, ATTIVO, [i("MI_PIACE", 28), i("COMMENTO", 10)], OGGI);
    expect(s.codice).toBe("CHIUSA");
    expect(s.motivo).toBe("SILENZIO");
  });
  it("27 giorni: ancora in riscaldamento", () => expect(statoScheda(APPROVATA, ATTIVO, [i("MI_PIACE", 27)], OGGI).codice).toBe("IN_RISCALDAMENTO"));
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
  it("analizzata: ammessa con difetto, caso abbinato con risultato e osservazione con fonte", () => expect(passoAmmesso("ANALIZZATA", "TROVATA", BASE)).toBeNull());
  it("analizzata senza caso studio abbinato: no", () => expect(passoAmmesso("ANALIZZATA", "TROVATA", { ...BASE, difettoRisolto: null })).toMatch(/non è abbinato/));
  it("analizzata senza risultato documentato: no", () =>
    expect(passoAmmesso("ANALIZZATA", "TROVATA", { ...BASE, difettoRisolto: { voce: "modo_contatto", risultato: " " } })).toMatch(/risultato documentato/));
  it("analizzata senza osservazione sulla stessa voce: no", () =>
    expect(passoAmmesso("ANALIZZATA", "TROVATA", { ...BASE, osservazioni: [{ voce: "social", esito: "difetto", fonteUrl: "https://x.it", lettoIl: OGGI }] })).toMatch(/Nessuna osservazione/));
  it("analizzata due volte o fuori ordine: no", () => expect(passoAmmesso("ANALIZZATA", "ANALIZZATA", BASE)).toMatch(/si fa da/));
  it("due fonti con la stessa pagina scritta diversa contano una", () => {
    const s = { ...BASE, titolareFonti: [{ url: "https://www.esempio.it/chi-siamo/", lettoIl: OGGI }, { url: "http://esempio.it/chi-siamo?x=1", lettoIl: OGGI }] };
    expect(passoAmmesso("TITOLARE_DUE_FONTI", "ANALIZZATA", s)).toMatch(/due fonti/);
    expect(passoAmmesso("TITOLARE_UNA_FONTE", "ANALIZZATA", s)).toBeNull();
  });
  it("titolare senza nome: no", () => expect(passoAmmesso("TITOLARE_UNA_FONTE", "ANALIZZATA", { ...BASE, titolareNome: null })).toMatch(/nome/));
  it("approvata solo da titolare trovato e con la persona nel CRM", () => {
    expect(passoAmmesso("APPROVATA", "TITOLARE_TROVATO", BASE)).toBeNull();
    expect(passoAmmesso("APPROVATA", "DA_VERIFICARE", BASE)).toMatch(/si fa da/);
    expect(passoAmmesso("APPROVATA", "TITOLARE_TROVATO", { ...BASE, personaId: null })).toMatch(/persona/);
  });
  it("scarto: serve il motivo, e solo prima dell'approvazione", () => {
    expect(passoAmmesso("SCARTATA", "ANALIZZATA", BASE, "ALESSIO")).toBeNull();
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
    expect(passoAmmesso("ANALIZZATA", "TROVATA", s)).toBeNull();
  });
});
