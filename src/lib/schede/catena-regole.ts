/**
 * La catena delle schede (v3.146, sui 6 punti dal v3.148) — le regole pure: titolare da due fonti, scelta
 * dell'indirizzo email, cosa non può esserci nel messaggio. Niente DB: si provano con i test.
 */
import { nelNomeAzienda, norma, parlaDi, type Fonte } from "@/lib/agents/chi-decide-regole";

/** Quante schede nuove a settimana, quante analisi e ricerche del titolare a giro. */
export const LIMITI_CATENA = {
  // v3.156 (Alessio, 9/12: "2 aziende al giorno sono troppo poche, almeno 10"): dal tetto di 60 a settimana a 70 al
  // giorno. Con la resa di oggi (circa 1 su 6 arriva a «Problema trovato») fanno circa 10 aziende al giorno da decidere.
  schedeAlGiorno: 70,
  analisiPerGiro: 10,
  /** v3.167.1: le scartate senza titolare o senza social che hanno una mail rientrano poche per volta. */
  ripresePerGiro: 3,
  /** v3.169: il titolare cercato sulle analizzate che aspettano il sì senza un nome. */
  titolariDopoPerGiro: 5,
  /** v3.169.1: le aziende di cui si cerca il titolare insieme (ognuna fa fino a 10 ricerche su Google). */
  ricercheInsieme: 3,
  indaginiPerGiro: 10,
  /** Dopo un tentativo fallito (sito illeggibile, titolare non trovato) la scheda si riprova dopo questi giorni. */
  giorniPrimaDiRiprovare: 30,
} as const;

/**
 * Un lavoro già tentato vale ancora (non si rifà)? Fatto: sì, sempre. Fallito: per 6 ore. A metà («IN_CORSO»): per
 * un'ora, poi vuol dire che il CRM si è riavviato mentre lavorava. Con `soloFallite` quelli fatti non contano.
 */
export function tentativoVale(r: { status: string; startedAt: Date | null }, oggi: Date, soloFallite = false): boolean {
  if (r.status === "FATTO") return !soloFallite;
  const ore = (oggi.getTime() - (r.startedAt?.getTime() ?? 0)) / 3_600_000;
  return ore < (r.status === "IN_CORSO" ? 1 : 6);
}

/** Fa un lavoro su ogni elemento, al massimo `quante` insieme. Un errore non ferma gli altri: esce alla fine. */
export async function pocheAllaVolta<T>(elementi: T[], quante: number, f: (x: T) => Promise<unknown>): Promise<void> {
  const coda = [...elementi];
  const errori: unknown[] = [];
  await Promise.all(
    Array.from({ length: Math.min(quante, coda.length) }, async () => {
      while (coda.length) {
        try {
          await f(coda.shift()!);
        } catch (e) {
          errori.push(e);
        }
      }
    }),
  );
  if (errori.length) throw errori[0];
}

/** Siti che riportano i dati della Camera di Commercio: con il ruolo valgono come il sito dell'azienda. */
export const REGISTRO = /ufficiocamerale\.it|reportaziende\.it|registroimprese\.it|companyreports\.it|informazione-aziende\.it|fatturatoitalia\.it|atoka\.io|aziende\.virgilio\.it|registroaziende\.it|italiaonline\.it\/aziende/i;

const RUOLI = /titolar|amministrator|fondator|founder|\bceo\b|\bsoci[oa]\b|proprietari|owner|president|legale rappresentante|direttore generale/i;

export interface TitolareTrovato {
  nome: string;
  ruolo: string;
  /** Le pagine (distinte) che lo nominano per questa azienda. */
  fonti: { url: string; cosa: string }[];
  /** Una fonte sola, ma è il sito dell'azienda (o un sito del registro delle imprese) che lo dice con il ruolo: vale come confermato. */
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
 * v3.169: il ruolo di chi decide letto nelle fonti che parlano dell'azienda, quando l'AI ne ha scritto uno generico:
 *  - la ragione sociale di una snc o sas («Sys Informatica di Marco Cannas & C. snc»): il nome è quello di un socio;
 *  - il titolo del profilo LinkedIn con accanto il ruolo («Marco Cannas - Proprietario, Sys Informatica»).
 * Niente di tutto questo: null (un manager o un responsabile non è chi decide).
 */
export function ruoloDalleFonti(nome: string, fonti: Fonte[], azienda: string): string | null {
  const t = norma(nome).split(" ").filter(Boolean);
  if (t.length < 2) return null;
  const nomi = [t.join(" "), [...t.slice(1), t[0]].join(" ")];
  for (const f of fonti) {
    const testo = `${f.titolo} ${f.testo}`;
    if (!parlaDi(testo, azienda)) continue;
    const n = ` ${norma(testo)} `;
    if (nomi.some((x) => new RegExp(` di ${x} (?:e |ed )?c ?(?:s ?n ?c|s ?a ?s)? `).test(n))) return "Socio";
    if (/linkedin\.com\/in\//i.test(f.url)) {
      const dopo = f.titolo.split(/\s[-–|]\s/);
      if (dopo.length > 1 && nomi.includes(norma(dopo[0])) && !/\bex\b/i.test(dopo[1])) {
        const r = dopo[1].match(RUOLI);
        if (r) return dopo[1].split(/,| presso | at | @ /i)[0].trim().slice(0, 60);
      }
    }
  }
  return null;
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
    // v3.169: l'AI a volte riporta il ruolo del sito ("Manager"): chi decide lo dicono le fonti, non la parola scelta.
    const ruolo = dalNome || RUOLI.test(c.ruolo) ? c.ruolo : ruoloDalleFonti(nome, fonti, azienda);
    if (!ruolo && !dalNome) continue;
    const sue = fontiDellaPersona(nome, fonti, azienda);
    if (!sue.length && !dalNome) continue;
    const sito = sue.find((f) => (f.delSito || REGISTRO.test(f.url)) && RUOLI.test(`${f.titolo} ${f.testo}`));
    const linkedin = sue.find((f) => /linkedin\.com\/in\//i.test(f.url))?.url.split("?")[0] ?? null;
    return {
      nome,
      ruolo: dalNome && !RUOLI.test(c.ruolo) ? "Titolare" : (ruolo ?? "").trim(),
      fonti: sue.map((f) => ({ url: f.url, cosa: f.delSito ? "sito dell'azienda" : /linkedin/i.test(f.url) ? "profilo LinkedIn" : REGISTRO.test(f.url) ? "registro delle imprese" : f.titolo.slice(0, 80) || "risultato di Google" })),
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
  // v3.167.2: nel testo del sito la parola dopo può restare attaccata («…@gmail.comP.IVA»): si taglia alla maiuscola.
  const staccati = testi.map((t) => t.replace(/(@[a-z0-9.-]+\.(?:com|it|eu|net|org|info|biz))(?=[A-Z])/g, "$1 "));
  const tutte = staccati.flatMap((t) => t.match(EMAIL) ?? []).map((e) => e.toLowerCase().replace(/^mailto:/, ""));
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
  // v3.170: sito in .com e mail in .it (o il contrario) con lo stesso nome: è la stessa azienda (Deltasegnaletica).
  if (!delDominio.length && dominio) {
    const radice = dominio.split(".").at(-2) ?? "";
    // Anche un nome dentro l'altro: dicoedilizia.com per il sito dicoediliziasrl.com.
    const stessa = (a: string) => a.length >= 5 && radice.length >= 5 && (a === radice || (Math.min(a.length, radice.length) >= 8 && (a.startsWith(radice) || radice.startsWith(a))));
    delDominio.push(...indirizzi.filter((e) => stessa(e.split("@")[1]?.split(".").slice(0, -1).join(".") ?? "")));
  }
  const suo = delDominio.find((e) => parti.some((p) => e.split("@")[0].includes(p)));
  if (suo) return suo;
  const preferiti = ["info@", "commerciale@", "contatti@", "ufficio@", "segreteria@"];
  const generico = preferiti.map((p) => delDominio.find((e) => e.startsWith(p))).find(Boolean);
  if (generico) return generico;
  if (delDominio.length) return delDominio[0];
  return indirizzi.find((e) => /@(gmail|libero|hotmail|outlook|yahoo|tiscali|virgilio|alice|icloud)\./.test(e)) ?? null;
}

const VIA = String.raw`\b(?:via|viale|v\.le|piazza|piazzale|p\.zza|corso|c\.so|strada|vico|largo|localit[àa]|loc\.|zona industriale|z\.i\.|s\.s\.)\s`;
const CITTA = String.raw`(\d{5})\s*[-–,]?\s*([A-ZÀ-Ý][A-Za-zÀ-ÿ'’. ]{2,40}?)\s*[,(–-]+\s*([A-Z]{2})\b`;

/**
 * v3.170: l'indirizzo scritto nelle pagine del sito («Via Marconi 69 60015 Falconara Marittima (AN)»). Serve alle aziende
 * trovate su Google, che non dà l'indirizzo. null se non c'è CAP, città e provincia: non si indovina.
 */
export function indirizzoNelleFonti(testi: string[]): string | null {
  for (const t of testi) {
    const m = t.match(new RegExp(CITTA));
    if (!m) continue;
    const citta = `${m[1]} ${m[2].trim()} (${m[3]})`;
    const prima = t.slice(Math.max(0, m.index! - 90), m.index!);
    const via = [...prima.matchAll(new RegExp(VIA, "gi"))].at(-1);
    const strada = via ? prima.slice(via.index!).replace(/[\s,–-]+$/, "").trim() : "";
    return strada && strada.length <= 70 ? `${strada}, ${citta}` : citta;
  }
  return null;
}

/** L'indirizzo salvato è la zona cercata («Cagliari») e non quello dell'azienda: manca il CAP. */
export const soloZona = (l: { source?: string | null; placeId?: string | null; address?: string | null }) => l.source === "google_search" && !l.placeId && !!l.address && !/\b\d{5}\b/.test(l.address);

/** Vincolo 7 della specifica: niente di gratuito in cambio della call. */
export const PAROLE_VIETATE = /gratu|gratis|regal|omaggi|senza impegno|analisi (gratuita|del vostro|del tuo)/i;

/** v3.170: «mancano le foto» non si può dire: il CRM legge solo i testi del sito. */
export const PARLA_DI_FOTO = /\b(non|senza|nessun[ao]?|né|manca(?:no)?)\b[^.]{0,40}\b(foto\w*|immagin\w+|volt[io]|video)\b/i;

/** Il primo messaggio va bene? Restituisce il motivo se no. */
export function messaggioValido(testo: string, link: string): string | null {
  if (PAROLE_VIETATE.test(testo)) return "offre qualcosa di gratuito";
  if (link && !testo.includes(link)) return "manca il link al calendario";
  if (testo.length > 1500) return "troppo lungo";
  if (/\{[a-z_]+\}|\[[A-Z ]+\]/.test(testo)) return "ci sono segnaposto non sostituiti";
  if (/documento strategico|brand check|metodo strategico/i.test(testo)) return "usa parole interne di Karalisweb";
  return null;
}

export const MAX_INSTAGRAM = 1000;
/** v3.166 (Alessio, 14/12: "vanno accentuati i problemi e resi vividi"): niente frasi che lo sgonfiano. */
const MINIMIZZA = /capita (a|anche a) (molt|tant|tutt)|situazione (molto )?comune|succede a (molt|tant|tutt)|nulla di grave|niente di grave|non (è|e') un problema/i;

/**
 * v3.160: il messaggio a chi ha i social fermi. Le regole di sempre (niente gratis, niente segnaposto) più: dentro le
 * 3 idee di post numerate, e nessun link (il calendario arriva quando risponde).
 */
export function messaggioSocialValido(testo: string, canale: "linkedin" | "instagram" = "linkedin", conIdee = true): string | null {
  const no = messaggioValido(testo, "");
  if (no) return no;
  // v3.166: in privato su Instagram non si possono mandare più di 1000 caratteri.
  if (canale === "instagram" && testo.length > MAX_INSTAGRAM) return `troppo lungo per Instagram: ${testo.length} caratteri, il massimo è ${MAX_INSTAGRAM}`;
  if (MINIMIZZA.test(testo)) return "minimizza il problema (capita a molti, situazione comune)";
  if (PARLA_DI_FOTO.test(testo)) return "dice che mancano foto, immagini o volti: dai testi del sito non si vede, toglilo";
  if (conIdee && ![1, 2, 3].every((n) => new RegExp(`^\\s*${n}[.)]\\s`, "m").test(testo))) return "mancano le 3 idee di post numerate";
  if (/https?:\/\/|www\./i.test(testo)) return "contiene un link";
  return null;
}

/** v3.166: il messaggio di «Social fermi» arriva a pezzi, così problema e soluzione non si possono saltare. */
export interface PezziMessaggio {
  saluto: string;
  scena: string;
  problema_sito: string;
  soluzione: string;
  idee: string[];
  proposta: string;
}

const senzaNumero = (t: string) => t.trim().replace(/^\d+\s*[.)]\s*/, "");

/** v3.170: `conIdee` falso = i suoi social non sono fermi: il messaggio parla solo del sito, senza idee di post. */
export function pezziMancanti(p: PezziMessaggio, conProblemaSito: boolean, conIdee = true): string | null {
  if (!p.saluto?.trim() || !p.proposta?.trim()) return "mancano il saluto o la proposta";
  if (!p.scena?.trim()) return "manca la scena del problema";
  if (conProblemaSito && !p.problema_sito?.trim()) return "manca il problema del sito";
  if (!p.soluzione?.trim()) return "manca come si risolve";
  if (conIdee && (p.idee ?? []).filter((x) => x.trim()).length !== 3) return "le idee di post devono essere 3";
  return null;
}

export function componiMessaggio(p: PezziMessaggio): string {
  const idee = (p.idee ?? []).map(senzaNumero).filter(Boolean).map((x, i) => `${i + 1}. ${x}`);
  return [p.saluto, p.scena, p.problema_sito, p.soluzione, idee.length ? ["3 post con cui ripartire:", ...idee].join("\n") : "", (p.proposta ?? "").replace(/Alessio Loi\s*[—–-]\s*Karalisweb\.?\s*/gi, ""), "Alessio"]
    .map((x) => (x ?? "").trim())
    .filter(Boolean)
    .join("\n\n");
}

/** "Mario Rossi" → "Mario" (per il saluto). */
export const nomeDiBattesimo = (nome: string) => nome.trim().split(/\s+/)[0];
/** Il nome per il saluto, o null se ci sono solo le iniziali («I.E. Medda»): meglio «Buongiorno,» che «Buongiorno I.E.,». */
export const nomePerSaluto = (nome: string | null | undefined): string | null => {
  const n = nomeDiBattesimo(nome ?? "");
  return n.length >= 3 && !n.includes(".") ? n : null;
};

/**
 * Le pagine social dell'AZIENDA dai link del suo sito (v3.149): pagina Facebook, profilo Instagram, pagina LinkedIn
 * aziendale. Una per social, senza link di condivisione, post singoli o profili di persone.
 */
export type Social = "facebook" | "instagram" | "linkedin";
export const TRE_SOCIAL: Social[] = ["facebook", "instagram", "linkedin"];

const PAROLE_NON_NOME = new Set(["srl", "srls", "spa", "snc", "sas", "di", "e", "la", "il", "lo", "le", "dei", "del", "della", "the", "and", "group", "gruppo", "impresa", "ditta", "societa", "studio", "italia"]);
const compatto = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * v3.156 (Alessio, 9/12: "mi servono i 3 social principali", Wap Style aveva solo Instagram): il profilo dell'azienda
 * su un social tra i risultati di Google. Vale solo l'indirizzo di un profilo (non un post o un gruppo) e solo se il
 * nome dell'azienda, senza la forma societaria, si legge nel titolo o nell'indirizzo.
 */
export function profiloDaRisultati(social: Social, risultati: { url: string; titolo: string }[], nomeAzienda: string): string | null {
  const parole = nomeAzienda.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !PAROLE_NON_NOME.has(w));
  const nome = parole.join("");
  if (nome.length < 4) return null;
  for (const r of risultati) {
    const p = socialAziendaDaLink([r.url]).find((x) => x.social === social);
    if (!p) continue;
    const dove = compatto(`${r.titolo} ${p.url.replace(/^https?:\/\/[^/]+/, "")}`);
    if (dove.includes(nome)) return p.url;
  }
  return null;
}

export function socialAziendaDaLink(link: string[]): { social: "facebook" | "instagram" | "linkedin"; url: string }[] {
  const regole: { social: "facebook" | "instagram" | "linkedin"; re: RegExp; no: RegExp }[] = [
    // v3.168: le pagine nuove di Facebook sono «facebook.com/p/Nome-123» e i profili «profile.php?id=123»: prima si
    // salvava «facebook.com/p» (Edilsud). Su Instagram «popular», «explore»… non sono profili (Rinaldi).
    { social: "facebook", re: /^https?:\/\/(www\.|m\.|it-it\.)?(facebook|fb)\.com\/(?:p\/[^/?#]+|profile\.php\?id=\d+|people\/[^/?#]+\/\d+|(?!p\/|p$|profile\.php)[^/?#]+)/i, no: /sharer|share\.php|dialog|plugins|\/(events|groups|photo|watch|story|hashtag|login|help|policies|privacy|business|ads|marketplace|gaming|pages\/create)\b|tr\?/i },
    { social: "instagram", re: /^https?:\/\/(www\.)?instagram\.com\/(?!(?:p|reel|reels|explore|stories|tv|popular|accounts|about|developer|legal|direct|web|ar|challenge)(?:[/?#]|$))[A-Za-z0-9._]+/i, no: /\/(p|reel|explore|stories|tv)\//i },
    { social: "linkedin", re: /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/(company|school|showcase)\/[^/?#]+/i, no: /shareArticle|\/feed\//i },
  ];
  const out: { social: "facebook" | "instagram" | "linkedin"; url: string }[] = [];
  for (const r of regole) {
    const l = link.find((x) => r.re.test(x) && !r.no.test(x));
    if (l) out.push({ social: r.social, url: l.match(r.re)![0].replace(/\/+$/, "") });
  }
  return out;
}

// ─── v3.168: la ricerca allargata di email e titolare ────────────────────────
// Alessio, 15/12 ("Sì, allargala"): l'email e chi decide si cercano anche fuori dalla home e da chi siamo/contatti —
// nelle pagine privacy e note legali del sito, su Google (indirizzi del dominio dell'azienda) e nei siti che
// riportano i dati della Camera di Commercio, partendo dalla partita IVA scritta sul sito.

/** Il dominio del sito, senza www. */
export function dominioDi(sito: string | null | undefined): string | null {
  if (!sito) return null;
  const d = sito.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
  return d.includes(".") ? d : null;
}

/** Fuori dal sito (Google) vale solo un indirizzo sul dominio dell'azienda: un gmail trovato su Google può essere di chiunque. */
export function soloDelDominio(indirizzi: string[], sito: string | null): string[] {
  const d = dominioDi(sito);
  return d ? indirizzi.filter((e) => e.endsWith(`@${d}`)) : [];
}

/** La partita IVA italiana è valida? (11 cifre, l'ultima è il controllo) */
export function pivaValida(piva: string): boolean {
  if (!/^\d{11}$/.test(piva) || /^0+$/.test(piva)) return false;
  let somma = 0;
  for (let i = 0; i < 10; i++) {
    let c = Number(piva[i]);
    if (i % 2 === 1) {
      c *= 2;
      if (c > 9) c -= 9;
    }
    somma += c;
  }
  return (10 - (somma % 10)) % 10 === Number(piva[10]);
}

const PIVA = /(?:p\.?\s?\.?\s?i(?:va)?\.?|partita\s+i\.?v\.?a\.?|vat(?:\s+(?:number|n\.?))?|c\.?\s?f\.?\s*(?:e|\/|-)\s*p\.?\s?iva)\s*[:.\-n°#]*\s*(?:it\s?)?(\d{11})\b/gi;

/**
 * Le partite IVA scritte nelle pagine del sito, valide, nell'ordine in cui compaiono. La prima è quasi sempre quella
 * dell'azienda; quella di chi ha fatto il sito di solito viene dopo («realizzato da…»). Chi la usa controlla comunque
 * che i risultati parlino dell'azienda.
 */
export function partiteIvaNelleFonti(testi: string[]): string[] {
  const out: string[] = [];
  for (const t of testi) for (const m of t.matchAll(PIVA)) if (pivaValida(m[1]) && !out.includes(m[1])) out.push(m[1]);
  return out;
}

const PAGINE_CHI = /contatt|chi-?siamo|about|team|staff|titolare|fondator|storia|persone|azienda|dove-?siamo/i;
const PAGINE_LEGALI = /privacy|note-?legali|legal|impressum|informativa|dati-?societari|credits/i;

/**
 * Le pagine del sito da leggere oltre la home: prima chi sono e come contattarli (al massimo 4), poi privacy e note
 * legali (al massimo 2), dove di solito ci sono l'indirizzo email, la partita IVA e il legale rappresentante.
 * Solo pagine dello stesso sito, ognuna una volta.
 */
export function scegliPagine(link: { href: string; testo: string }[], base: string, quante = { chi: 4, legali: 2 }): string[] {
  let host: string;
  try {
    host = new URL(base).hostname.replace(/^www\./, "");
  } catch {
    return [];
  }
  const chi: string[] = [];
  const legali: string[] = [];
  for (const l of link) {
    let u: URL;
    try {
      u = new URL(l.href, base);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(u.protocol) || u.hostname.replace(/^www\./, "") !== host || u.pathname.length <= 1) continue;
    const url = u.origin + u.pathname;
    if (chi.includes(url) || legali.includes(url)) continue;
    const cosa = `${u.pathname} ${l.testo}`;
    if (PAGINE_LEGALI.test(cosa)) legali.push(url);
    else if (PAGINE_CHI.test(cosa)) chi.push(url);
  }
  return [...chi.slice(0, quante.chi), ...legali.slice(0, quante.legali)];
}

/** I siti con i dati della Camera di Commercio che Google indicizza meglio, per cercare l'azienda per nome. */
const SITI_REGISTRO = ["ufficiocamerale.it", "reportaziende.it", "informazione-aziende.it", "registroaziende.it", "companyreports.it"];

/** Le ricerche su Google nei registri: per partita IVA se c'è (è univoca), sennò per nome nei siti del registro. */
export function ricercheRegistro(nome: string, piva: string | null): string[] {
  const perNome = `"${nome}" ${SITI_REGISTRO.map((s) => `site:${s}`).join(" OR ")}`;
  return piva ? [`"${piva}"`, perNome] : [perNome];
}

// ─── v3.169: il titolare con una fonte sola, sulle aziende già analizzate ────

/** Un nome trovato con una fonte sola: lo guarda Alessio («È lui» / «Non è lui»). Sta in `profilo.titolare_possibile`. */
export interface TitolarePossibile {
  nome: string;
  ruolo: string;
  linkedin: string | null;
  fonti: { url: string; cosa: string; letto_il: string }[];
}

const oggetto = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function titolarePossibileDi(profilo: unknown): TitolarePossibile | null {
  const t = oggetto(oggetto(profilo).titolare_possibile);
  if (typeof t.nome !== "string" || !t.nome.trim() || !Array.isArray(t.fonti) || !t.fonti.length) return null;
  return { nome: t.nome, ruolo: typeof t.ruolo === "string" ? t.ruolo : "", linkedin: typeof t.linkedin === "string" ? t.linkedin : null, fonti: t.fonti as TitolarePossibile["fonti"] };
}

/** I nomi a cui Alessio ha detto «Non è lui» (`profilo.titolare_no`): non si ripropongono. */
export function titolariNoDi(profilo: unknown): string[] {
  const n = oggetto(profilo).titolare_no;
  return Array.isArray(n) ? n.filter((x): x is string => typeof x === "string") : [];
}

export const titolareGiaEscluso = (nome: string, profilo: unknown) => titolariNoDi(profilo).some((x) => norma(x) === norma(nome));
