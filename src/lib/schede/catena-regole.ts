/**
 * La catena automatica delle schede (v3.146, Alessio 2026-12-08: "fai tutto, non coinvolgermi nelle decisioni, devi
 * contattarla in autonomia") — le regole pure: titolare da due fonti, scelta dell'indirizzo email, quando si può
 * scrivere, quanti messaggi al giorno, cosa non può esserci nel messaggio. Niente DB: si provano con i test.
 */
import { nelNomeAzienda, norma, parlaDi, type Fonte } from "@/lib/agents/chi-decide-regole";

/** Quante schede nuove a settimana, quante analisi/indagini a giro, quanti primi messaggi al giorno. */
export const LIMITI_CATENA = {
  schedeASettimana: 60,
  analisiPerGiro: 6,
  indaginiPerGiro: 6,
  messaggiAlGiorno: 5,
  /** Ore (Roma) in cui partono i messaggi, nei giorni feriali. */
  oraInizio: 9,
  oraFine: 18,
  /** Dopo un tentativo fallito (sito illeggibile, titolare non trovato) la scheda si riprova dopo questi giorni. */
  giorniPrimaDiRiprovare: 30,
} as const;

const RUOLI = /titolar|amministrator|fondator|founder|\bceo\b|\bsoci[oa]\b|proprietari|owner|president|legale rappresentante|direttore generale/i;

/** Ora e giorno della settimana a Roma (il server gira in UTC). */
export function oraDiRoma(d: Date): { ora: number; giorno: number; data: string } {
  const f = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", hourCycle: "h23", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const giorni: Record<string, number> = { dom: 0, lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6 };
  return { ora: Number(p.hour), giorno: giorni[String(p.weekday).toLowerCase().slice(0, 3)] ?? 0, data: `${p.year}-${p.month}-${p.day}` };
}

/** Si può mandare un primo messaggio adesso? Feriali, dalle 9 alle 18 di Roma. */
export function orarioDiInvio(d: Date): boolean {
  const { ora, giorno } = oraDiRoma(d);
  return giorno >= 1 && giorno <= 5 && ora >= LIMITI_CATENA.oraInizio && ora < LIMITI_CATENA.oraFine;
}

/** Quanti messaggi si possono ancora mandare oggi. */
export function messaggiRimasti(mandatiOggi: number): number {
  return Math.max(0, LIMITI_CATENA.messaggiAlGiorno - mandatiOggi);
}

export interface TitolareTrovato {
  nome: string;
  ruolo: string;
  /** Le pagine (distinte) che lo nominano per questa azienda. */
  fonti: { url: string; cosa: string }[];
  /** Una fonte sola, ma è il sito dell'azienda che lo dice con il ruolo: vale come confermato. */
  dalSito: boolean;
  linkedin: string | null;
}

/** Le pagine che nominano la persona (nome e cognome) parlando di quest'azienda. Stesso indirizzo = una fonte. */
export function fontiDellaPersona(nome: string, fonti: Fonte[], azienda: string): Fonte[] {
  const t = norma(nome).split(" ").filter(Boolean);
  if (t.length < 2) return [];
  const [primo, ultimo] = [t[0], t[t.length - 1]];
  const viste = new Set<string>();
  const out: Fonte[] = [];
  for (const f of fonti) {
    const testo = ` ${norma(`${f.titolo} ${f.testo}`)} `;
    if (!testo.includes(` ${primo} `) || !testo.includes(` ${ultimo} `)) continue;
    if (!f.delSito && !parlaDi(`${f.titolo} ${f.testo}`, azienda)) continue;
    const chiave = f.url.replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/^https?:\/\/(www\.)?/, "").toLowerCase();
    if (viste.has(chiave)) continue;
    viste.add(chiave);
    out.push(f);
  }
  return out;
}

/**
 * Il titolare secondo le regole: il primo candidato con un ruolo che decide, nominato in almeno una fonte su questa
 * azienda. Due pagine diverse → trovato; una sola dal sito con il ruolo, o il nome nel nome dell'azienda → confermato
 * dal sito; una sola altrove → da verificare (resta lì).
 */
export function titolareDaFonti(candidati: { nome: string; ruolo: string }[], fonti: Fonte[], azienda: string): TitolareTrovato | null {
  for (const c of candidati) {
    const nome = c.nome.trim();
    if (nome.split(/\s+/).length < 2) continue;
    const dalNome = nelNomeAzienda(nome, azienda);
    if (!dalNome && !RUOLI.test(c.ruolo)) continue;
    const sue = fontiDellaPersona(nome, fonti, azienda);
    if (!sue.length && !dalNome) continue;
    const sito = sue.find((f) => f.delSito && RUOLI.test(f.testo));
    const linkedin = sue.find((f) => /linkedin\.com\/in\//i.test(f.url))?.url.split("?")[0] ?? null;
    return {
      nome,
      ruolo: dalNome && !RUOLI.test(c.ruolo) ? "Titolare" : c.ruolo.trim(),
      fonti: sue.map((f) => ({ url: f.url, cosa: f.delSito ? "sito dell'azienda" : /linkedin/i.test(f.url) ? "profilo LinkedIn" : f.titolo.slice(0, 80) || "risultato di Google" })),
      dalSito: !!sito || dalNome,
      linkedin,
    };
  }
  return null;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const EMAIL_INUTILE = /pec\.|legalmail|arubapec|postacert|noreply|no-reply|donotreply|example\.|sentry|wixpress|wix\.com|\.(png|jpe?g|gif|webp|svg)$|privacy@|gdpr@|dpo@|amministrazione@|fatture@|fatturazione@|webmaster@/i;

/** Gli indirizzi email nei testi e nei mailto delle pagine del sito. */
export function emailNelleFonti(testi: string[]): string[] {
  const tutte = testi.flatMap((t) => t.match(EMAIL) ?? []).map((e) => e.toLowerCase().replace(/^mailto:/, ""));
  return [...new Set(tutte)].filter((e) => !EMAIL_INUTILE.test(e));
}

/**
 * L'indirizzo a cui scrivere: prima quello del titolare (nome o cognome nell'indirizzo) sul dominio dell'azienda,
 * poi uno qualsiasi sul dominio dell'azienda (info@, commerciale@…), poi uno su un dominio comune (gmail…) che
 * compare sul sito. Mai un indirizzo di un altro dominio aziendale (il sito di chi l'ha fatto, un fornitore).
 */
export function sceltaEmail(indirizzi: string[], sito: string | null, titolare: string | null): string | null {
  const dominio = sito ? sito.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase() : null;
  const delDominio = indirizzi.filter((e) => dominio && e.endsWith(`@${dominio}`));
  const parti = titolare ? norma(titolare).split(" ").filter((p) => p.length >= 3) : [];
  const suo = delDominio.find((e) => parti.some((p) => e.split("@")[0].includes(p)));
  if (suo) return suo;
  const preferiti = ["info@", "commerciale@", "contatti@", "ufficio@", "segreteria@"];
  const generico = preferiti.map((p) => delDominio.find((e) => e.startsWith(p))).find(Boolean);
  if (generico) return generico;
  if (delDominio.length) return delDominio[0];
  return indirizzi.find((e) => /@(gmail|libero|hotmail|outlook|yahoo|tiscali|virgilio|alice|icloud)\./.test(e)) ?? null;
}

/** Vincolo 7 della specifica: niente di gratuito in cambio della call. */
export const PAROLE_VIETATE = /gratu|gratis|regal|omaggi|senza impegno|analisi (gratuita|del vostro|del tuo)/i;

/** Il primo messaggio va bene? Restituisce il motivo se no. */
export function messaggioValido(testo: string, link: string): string | null {
  if (PAROLE_VIETATE.test(testo)) return "offre qualcosa di gratuito";
  if (link && !testo.includes(link)) return "manca il link al calendario";
  if (testo.length > 1500) return "troppo lungo";
  if (/\{[a-z_]+\}|\[[A-Z ]+\]/.test(testo)) return "ci sono segnaposto non sostituiti";
  if (/documento strategico|brand check|metodo strategico/i.test(testo)) return "usa parole interne di Karalisweb";
  return null;
}

/** "Mario Rossi" → "Mario" (per il saluto). */
export const nomeDiBattesimo = (nome: string) => nome.trim().split(/\s+/)[0];
