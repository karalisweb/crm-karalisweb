/**
 * v3.167 (Alessio, 14/12: "se non trovo nulla né social (inesistenti o fermi) né LinkedIn, mando mail con 3 difetti e
 * 3 soluzioni"): le regole pure della mail. I difetti sono quelli provati; il CRM prepara, la manda Alessio.
 */
import { PARLA_DI_FOTO, PAROLE_VIETATE } from "./catena-regole";
import type { Voce } from "./stato";

export const QUANTI_DIFETTI = 3;

/** Un difetto in più del sito, trovato per la mail: sta in `profilo.difetti_mail` della scheda. */
export interface DifettoMail {
  voce: Voce;
  fatto: string;
  soluzione: string;
  prova: string;
  /** Cosa succede al cliente, se quello della voce (COSA_SUCCEDE) non calza. */
  succede?: string;
}

export interface DatiMisurati {
  /** L'indirizzo finale della home (dopo i reindirizzamenti). */
  url: string;
  html: string;
  /** Il sito risponde anche in https? null = non provato. */
  httpsFunziona: boolean | null;
  recensioni: number | null;
  voto: number | null;
  mapsUrl: string | null;
  /** I testi delle pagine lette: servono a trovare i testi di prova rimasti online. */
  pagine?: { url: string; testo: string }[];
}

const TESTO_DI_PROVA = /lorem ipsum[^.]{0,40}|dolor sit amet[^.]{0,30}|testo (statico |di prova )?da inserire|testo di prova|testo segnaposto|scrivi qui la tua didascalia/i;

/**
 * I difetti che si misurano senza AI, i più gravi prima. Solo cose che Alessio può far vedere aprendo la pagina:
 * niente punteggi, niente stime.
 */
export function difettiMisurati(d: DatiMisurati, oggi = new Date()): DifettoMail[] {
  const out: DifettoMail[] = [];
  if (d.url.startsWith("http://") && d.httpsFunziona === false) {
    out.push({ voce: "modo_contatto", fatto: "Il sito non ha il lucchetto: il browser scrive «Non sicuro» accanto al vostro indirizzo.", soluzione: "Mettere il certificato di sicurezza e far aprire tutte le pagine con il lucchetto.", prova: d.url, succede: "Chi legge «Non sicuro» non lascia il telefono né la mail: chiude la pagina." });
  }
  if (d.html.length > 500 && /<body[\s>]/i.test(d.html) && !/<meta[^>]+name\s*=\s*["']?viewport/i.test(d.html)) {
    out.push({ voce: "sito_telefono", fatto: "Il sito non si adatta al telefono: la pagina si apre rimpicciolita e va allargata con le dita per leggerla.", soluzione: "Rifare le pagine perché si leggano dal telefono, con il pulsante per chiamare sempre in vista.", prova: d.url });
  }
  const finta = d.pagine?.find((p) => TESTO_DI_PROVA.test(p.testo));
  if (finta) {
    const parole = finta.testo.match(TESTO_DI_PROVA)![0].trim().split(/\s+/).slice(0, 5).join(" ");
    const nome = decodeURIComponent(new URL(finta.url).pathname).replace(/\/+$/, "").split("/").pop()?.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim();
    out.push({ voce: "prove_visibili", fatto: `${nome ? `Nella pagina «${nome}»` : "Nella pagina iniziale"} è rimasto il testo finto di chi ha montato il sito: «${parole}…».`, soluzione: "Mettere al suo posto i vostri lavori veri: cosa avete fatto, dove e per chi.", prova: finta.url, succede: "Chi apre quella pagina per farsi un'idea trova parole messe lì a caso, e pensa a un'azienda che lascia le cose a metà." });
  }
  const titolo = d.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim() ?? null;
  if (titolo && /^(home|home ?page|index|untitled|senza titolo|pagina iniziale|benvenuti)$/i.test(titolo)) {
    out.push({ voce: "chiarezza_offerta", fatto: `Il titolo della vostra pagina, quello che si legge nella scheda del browser, è solo «${titolo}».`, soluzione: "Scrivere nel titolo cosa fate e dove, con il nome dell'azienda.", prova: d.url });
  }
  if (d.recensioni != null && d.mapsUrl && d.recensioni < 10) {
    const quante = d.recensioni === 0 ? "nessuna recensione" : d.recensioni === 1 ? "una recensione sola" : `${d.recensioni} recensioni`;
    out.push({ voce: "recensioni", fatto: `Su Google avete ${quante}.`, soluzione: "Chiedere la recensione a ogni lavoro finito, con un link già pronto da mandare al cliente.", prova: d.mapsUrl });
  }
  // L'anno in fondo alla pagina: il più recente che si legge accanto a ©. Due anni fa o più.
  const testo = d.html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&copy;|&#169;/gi, "©").replace(/&[a-z]+;/gi, " ");
  const anni = [...testo.matchAll(/(?:©|copyright)[^0-9]{0,40}((?:19|20)\d{2})(?:\s*[-–/]\s*((?:19|20)\d{2}))?/gi)].map((m) => Number(m[2] ?? m[1]));
  const anno = anni.length ? Math.max(...anni) : null;
  if (anno && anno <= oggi.getFullYear() - 2) {
    out.push({ voce: "ultimo_aggiornamento", fatto: `In fondo al sito c'è ancora scritto ${anno}.`, soluzione: "Aggiornare il sito con i lavori di quest'anno e tenerlo vivo.", prova: d.url });
  }
  return out;
}

const parole = (t: string) => t.toLowerCase().replace(/[^a-zàèéìòù0-9]+/g, " ").trim();
const citate = (t: string) => [...t.matchAll(/«([^»]+)»/g)].map((m) => parole(m[1])).filter((q) => q.split(" ").length >= 3);

/** Due difetti sono lo stesso se citano le stesse parole del sito (o sono tutti e due un testo finto rimasto online). */
export function stessoDifetto(a: string, b: string): boolean {
  if (TESTO_DI_PROVA.test(a) && TESTO_DI_PROVA.test(b)) return true;
  return citate(a).some((x) => citate(b).some((y) => x.includes(y) || y.includes(x)));
}

/** I difetti in più da tenere, senza doppioni: prima voci diverse tra loro e da quella già nota, poi il resto. */
export function scegliDifetti(tutti: DifettoMail[], voceNota: string | null, noto: string | null = null, quanti = QUANTI_DIFETTI): DifettoMail[] {
  const candidati = tutti.filter((c, i) => !(noto && stessoDifetto(c.fatto, noto)) && !tutti.slice(0, i).some((x) => stessoDifetto(x.fatto, c.fatto)));
  const viste = new Set(voceNota ? [voceNota] : []);
  const primi: DifettoMail[] = [];
  const dopo: DifettoMail[] = [];
  for (const c of candidati) {
    const tipo = c.succede ?? c.voce;
    if (viste.has(tipo)) dopo.push(c);
    else {
      viste.add(tipo);
      primi.push(c);
    }
  }
  return [...primi, ...dopo].slice(0, quanti);
}

export function difettiMailDi(profilo: unknown): DifettoMail[] {
  const v = (profilo as { difetti_mail?: unknown } | null)?.difetti_mail;
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object" && typeof (x as DifettoMail).fatto === "string") as DifettoMail[]) : [];
}

// ─── Il testo ───────────────────────────────────────────────────────────────

export interface PezziMail {
  oggetto: string;
  apertura: string;
  difetti: { titolo: string; problema: string; soluzione: string }[];
  proposta: string;
}

const pulito = (t: string | null | undefined) => (t ?? "").trim();
const maiuscola = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function componiMail(p: PezziMail, nome: string | null): string {
  const difetti = p.difetti.map((d, i) => `${i + 1}. ${pulito(d.titolo).replace(/^\d+\s*[.)]\s*/, "").replace(/\.$/, "")}\n${pulito(d.problema)}\nCome si risolve: ${maiuscola(pulito(d.soluzione).replace(/^come si risolve:\s*/i, ""))}`);
  return unisciMail({
    oggetto: pulito(p.oggetto).replace(/^oggetto:\s*/i, ""),
    testo: [`Buongiorno${nome ? ` ${nome}` : ""},`, pulito(p.apertura), ...difetti, pulito(p.proposta), "Alessio Loi\nKaralisweb", "Se non vi interessa rispondetemi «no» e non vi scrivo più."].join("\n\n"),
  });
}

/** Parla di loro in terza persona, dentro una mail scritta a loro. */
const TERZA_PERSONA = /\bloro (mandano|fanno|hanno)\b|\b(che|se) fanno (già|il lavoro)\b|\b(hanno|avevano) già fatto\b|\bse lavorano ancora\b|\bil loro (nome|sito|lavoro)\b/i;

/**
 * v3.171.1 (Cedim, 15/12: un elenco di 20 parole copiato dal sito tra «»): una citazione nella mail sta in 12 parole.
 * Il fatto che arriva a chi scrive ha già le citazioni accorciate; oltre le 15 la mail si rifà.
 */
export const PAROLE_CITAZIONE = 12;
const contaParole = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
export const citazioneLunga = (t: string) => [...t.matchAll(/«([^»]+)»/g)].some((m) => contaParole(m[1]) > PAROLE_CITAZIONE + 3);
export const accorciaCitazioni = (t: string) =>
  t.replace(/«([^»]+)»/g, (tutto, q: string) => (contaParole(q) > PAROLE_CITAZIONE ? `«${q.trim().split(/\s+/).slice(0, PAROLE_CITAZIONE).join(" ").replace(/[,.;:]$/, "")}…»` : tutto));

/** Una bozza con un errore che non deve partire (scritta prima del v3.167.2 o con una citazione lunga): il giro la riscrive. */
export const mailDaRifare = (bozza: string) => TERZA_PERSONA.test(bozza) || /^Buongiorno [A-Z]\./m.test(bozza) || citazioneLunga(bozza);

/**
 * v3.171 (CO.M.IN., 17/12: «nessun cantiere documentato», ma la pagina ha 15 foto di lavori): che mancano lavori,
 * cantieri o realizzazioni si scrive solo se lo dice il fatto. Le foto il CRM non le guarda.
 */
export const NEGA_LAVORI = /\b(non|senza|nessun[ao]?|né|manca(?:no)?|alcun[ao]?)\b[^.]{0,40}\b(cantier[ei]|lavori|realizzazion[ei]|referenz[ae]|opere)\b/i;
const SOCIALE = /ultimo post|nessun post|l'azienda non c'è/i;

/** Il problema ricopia la frase fissa data come spunto (8 parole di fila uguali): va scritta la scena di quel fatto. */
export function ricopiaSpunto(problema: string, spunto: string): boolean {
  const s = parole(spunto).split(" ");
  const t = ` ${parole(problema)} `;
  for (let i = 0; i + 8 <= s.length; i++) if (t.includes(` ${s.slice(i, i + 8).join(" ")} `)) return true;
  return false;
}

/**
 * La mail va bene? Il motivo se no. `attesi` = quanti difetti provati ha ricevuto chi scrive, `fatti` = i difetti.
 * v3.170: «non trova foto» (Cedim) non si può dire: il CRM legge solo i testi.
 */
export function mailNonValida(p: PezziMail, attesi: number, fatti: string[] = [], spunti: string[] = []): string | null {
  if (!pulito(p.oggetto) || !pulito(p.apertura) || !pulito(p.proposta)) return "mancano oggetto, apertura o proposta";
  if (pulito(p.oggetto).length > 80) return "l'oggetto è troppo lungo (massimo 80 caratteri)";
  if (p.difetti?.length !== attesi) return `i difetti devono essere ${attesi}, uno per ogni FATTO ricevuto`;
  if (p.difetti.some((d) => !pulito(d.titolo) || !pulito(d.problema) || !pulito(d.soluzione))) return "ogni difetto vuole titolo, problema e soluzione";
  const foto = p.difetti.findIndex((d, i) => PARLA_DI_FOTO.test(`${d.titolo}. ${d.problema}`) && !PARLA_DI_FOTO.test(fatti[i] ?? ""));
  if (foto >= 0) return `il difetto ${foto + 1} dice che mancano foto, immagini o volti: dai testi non si vede, toglilo`;
  const lavori = p.difetti.findIndex((d, i) => fatti[i] !== undefined && !SOCIALE.test(fatti[i]) && NEGA_LAVORI.test(`${d.titolo}. ${d.problema}`) && !NEGA_LAVORI.test(fatti[i]));
  if (lavori >= 0) return `il difetto ${lavori + 1} dice che mancano lavori o cantieri, ma il FATTO non lo dice (spesso ci sono in foto): racconta solo il fatto`;
  const lunga = p.difetti.findIndex((d) => citazioneLunga(`${d.titolo} ${d.problema}`));
  if (lunga >= 0) return `il difetto ${lunga + 1} copia una frase del sito troppo lunga: tra «» al massimo ${PAROLE_CITAZIONE} parole; se è un elenco, dì in breve cosa contiene`;
  const copia = p.difetti.findIndex((d, i) => !!spunti[i] && ricopiaSpunto(d.problema, spunti[i]));
  if (copia >= 0) return `il difetto ${copia + 1} ricopia la frase di COSA SUCCEDE AL CLIENTE: scrivi la scena di quel fatto, con parole tue`;
  const tutto = componiMail(p, null);
  if (PAROLE_VIETATE.test(tutto)) return "offre qualcosa di gratuito";
  if (/https?:\/\/|www\./i.test(tutto)) return "contiene un link";
  if (p.difetti.some((d) => /\b(togli|puoi|metti|scrivi|tuo|tua|tuoi|tue)\b/i.test(`${d.problema} ${d.soluzione}`.replace(/«[^»]*»/g, "")))) return "dà del tu: in tutta la mail si dà del voi, anche nelle soluzioni";
  if (TERZA_PERSONA.test(tutto)) return "parla dell'azienda in terza persona: scrivi a loro, sempre con il voi";
  if (tutto.length > 2200) return "troppo lunga";
  if (/\{[a-z_]+\}|\[[A-Z ]+\]/.test(tutto)) return "ci sono segnaposto non sostituiti";
  if (/documento strategico|brand check|metodo strategico/i.test(tutto)) return "usa parole interne di Karalisweb";
  return null;
}

/** La bozza tiene l'oggetto nella prima riga («Oggetto: …»), così si salva in un campo solo. */
export const unisciMail = (m: { oggetto: string; testo: string }) => `Oggetto: ${m.oggetto.replace(/\s+/g, " ").trim()}\n\n${m.testo.trim()}`;
export function dividiMail(bozza: string): { oggetto: string; testo: string } {
  const m = bozza.match(/^Oggetto:[ \t]*(.*)\r?\n+([\s\S]*)$/);
  return m ? { oggetto: m[1].trim(), testo: m[2] } : { oggetto: "", testo: bozza };
}
export const linkMail = (a: string, m: { oggetto: string; testo: string }) => `mailto:${encodeURIComponent(a).replace(/%40/g, "@")}?subject=${encodeURIComponent(m.oggetto)}&body=${encodeURIComponent(m.testo.replace(/\r?\n/g, "\r\n"))}`;

export const emailValida = (e: string) => /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(e) && !/\.(comp|itp|comt|itt|comtel|ittel)$/i.test(e);

/**
 * Un difetto letto dall'AI nei testi vale per la mail? Oltre alla prova sul sito (verificaControllo): niente cose che dai
 * testi non si vedono (moduli, pulsanti), una data è vecchia solo se l'anno citato ha almeno 2 anni, e un «non c'è» va
 * provato come una mancanza, anche se c'è una citazione.
 */
export function difettoDaiTestiNo(d: { voce: string; frase: string; citazione: string; mancanza: boolean }, oggi = new Date(), testi: string[] = []): string | null {
  if (/\bmodul[oi]\b|\bform\b|\bpulsant|\bbotton|\bclicc|\blink\b|\bmapp[ae]\b/i.test(d.frase)) return "parla di moduli o pulsanti, che dai testi non si vedono";
  if (d.voce === "ultimo_aggiornamento") {
    const anni = [...`${d.citazione} ${d.frase}`.matchAll(/\b((?:19|20)\d{2})\b/g)].map((m) => Number(m[1]));
    if (!anni.length || Math.max(...anni) > oggi.getFullYear() - 2) return "la data citata non è vecchia di almeno 2 anni";
    // Un lavoro del 2020 non dice niente se altrove c'è una data recente (l'anno del © non conta: spesso si scrive da solo).
    const recente = oggi.getFullYear() - 1;
    const altrove = testi.join(" ").replace(/(?:©|copyright)[^0-9]{0,40}\d{4}(\s*[-–/]\s*\d{4})?/gi, " ");
    if ([...altrove.matchAll(/\b(20\d{2})\b/g)].some((m) => Number(m[1]) >= recente && Number(m[1]) <= oggi.getFullYear())) return "sul sito c'è anche una data recente";
  }
  return null;
}

/** La frase nega qualcosa ("non fornite", "senza", "manca"): va provata come una mancanza. */
export const nega = (frase: string) => /\bnon\b|\bsenza\b|\bmanca(no)?\b|\bnessun[oa]?\b|\bné\b|\bsolo\b/i.test(frase.replace(/«[^»]*»/g, ""));
