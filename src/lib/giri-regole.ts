/**
 * I giri automatici saltati (v3.163, "Sì, avvisami" del 13/12): cosa scrivere nella mail delle 6 quando ieri qualcosa non
 * è partito. Funzioni pure; i dati li raccoglie giri.ts.
 */

/** I lavori del server che lasciano un segno a ogni giro. */
export const GIRI_SERVER = {
  schede: { nome: "Aziende (titolare e problema)", soloFeriali: true },
  esploratore: { nome: "Ricerca di aziende nuove", soloFeriali: true },
  calendario: { nome: "Calendario delle call prenotate", soloFeriali: false },
  vendita: { nome: "Preparazione delle call di vendita", soloFeriali: true },
} as const;
export type GiroServer = keyof typeof GIRI_SERVER;

/** Quello che la copia della sera ha visto nell'artifact «Commenti LinkedIn». */
export interface GiriCommenti {
  giorno: string;
  mattina: boolean;
  pomeriggio: boolean;
}

/** Dal corpo della copia: solo le righe complete. Se manca o è sbagliato non si dice niente (mai un allarme inventato). */
export function leggiGiriCommenti(v: unknown): GiriCommenti[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is GiriCommenti => !!x && typeof x === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String((x as GiriCommenti).giorno)) && typeof (x as GiriCommenti).mattina === "boolean" && typeof (x as GiriCommenti).pomeriggio === "boolean")
    .map((x) => ({ giorno: x.giorno, mattina: x.mattina, pomeriggio: x.pomeriggio }));
}

export interface SegniDiIeri {
  /** «AAAA-MM-GG» di ieri, ora di Roma. */
  ieri: string;
  /** Per ogni lavoro del server: se ieri ha girato, se i giri di ieri sono finiti tutti in errore, se aveva già girato prima. */
  server: Record<GiroServer, { ieri: boolean; tuttiInErrore: boolean; prima: boolean }>;
  /** La copia della sera: vale solo se è arrivata dopo le 16 (una copia in ritardo al mattino è quella del giorno prima). */
  copia: { ieri: boolean; giri: GiriCommenti[] };
}

/** Le righe della mail: cosa non è partito e cosa fare. Vuota = tutto a posto. */
export function giriSaltati(s: SegniDiIeri): string[] {
  const righe: string[] = [];
  if (!s.copia.ieri) {
    righe.push("La copia della sera da Commenti LinkedIn non è arrivata: accendi il Mac e apri l'app Claude. I numeri di LinkedIn possono essere incompleti e non so se i giri dei commenti sono partiti");
  } else {
    const g = s.copia.giri.find((x) => x.giorno === s.ieri);
    if (g) {
      const cosa = !g.mattina && !g.pomeriggio ? "i giri della mattina e del pomeriggio non risultano fatti" : !g.mattina ? "il giro della mattina non risulta fatto" : !g.pomeriggio ? "il giro del pomeriggio non risulta fatto" : null;
      if (cosa) righe.push(`Commenti LinkedIn: ${cosa}. Di solito vuol dire che il Mac era spento`);
    }
  }
  const giorno = new Date(`${s.ieri}T12:00:00Z`).getUTCDay();
  const feriale = giorno >= 1 && giorno <= 5;
  for (const k of Object.keys(GIRI_SERVER) as GiroServer[]) {
    const { nome, soloFeriali } = GIRI_SERVER[k];
    const x = s.server[k];
    if (soloFeriali && !feriale) continue;
    if (!x.ieri && x.prima) righe.push(`${nome}: ieri non è mai partito. È sul server: scrivilo a Claude`);
    else if (x.ieri && x.tuttiInErrore) righe.push(`${nome}: ieri ha dato errore a ogni giro. È sul server: scrivilo a Claude`);
  }
  return righe;
}
