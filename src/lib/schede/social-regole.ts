/**
 * v3.166 (Alessio, 14/12: "spesso vedi una pagina sbagliata, devo poter segnare che non ce l'ha o che quella
 * intercettata è sbagliata"): le regole pure sulle voci di `titolareSocial`. Niente DB.
 *
 * Una voce è un profilo (social, url, di, ultimo_post, controllato…) oppure uno dei due no di Alessio:
 *  - `sbagliato: true`: quella pagina non è loro. Resta scritta, così nessun agente la rimette;
 *  - `assente: true` (senza url): su quel social l'azienda non c'è.
 * Le voci con un no non contano per lo stato, per il messaggio e per la lettura dei post.
 */
import { socialAziendaDaLink } from "./catena-regole";
import { GIORNI_SOCIAL_ATTIVO, VOCI, type Voce } from "./stato";

export type VoceSocial = Record<string, unknown> & { social: string; url: string };

export const NOMI_SOCIAL: Record<string, string> = { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" };

const DOMINI: Record<string, RegExp> = {
  facebook: /^https?:\/\/([a-z0-9-]+\.)*(facebook|fb)\.com\/./i,
  instagram: /^https?:\/\/([a-z0-9-]+\.)*instagram\.com\/./i,
  linkedin: /^https?:\/\/([a-z0-9-]+\.)*linkedin\.com\/./i,
};

/** L'indirizzo è davvero di quel social (non un link di Instagram nella casella di Facebook). */
export const eDelSocial = (social: string, url: string) => !!DOMINI[social]?.test(url.trim());

/** Di chi è un profilo incollato a mano: un linkedin.com/in/… è di una persona, il resto è la pagina dell'azienda. */
export const diChiE = (url: string): "titolare" | "azienda" => (/linkedin\.com\/in\//i.test(url) ? "titolare" : "azienda");

/** Lo stesso profilo scritto in modi diversi (www, it., barra finale, parametri) ha la stessa chiave. */
export const chiaveProfilo = (u: string) => u.replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/^https?:\/\/([a-z]{2}\.(?=[a-z]+\.)|www\.|m\.|it-it\.)?/i, "").toLowerCase();

export function vociSocial(v: unknown): VoceSocial[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is VoceSocial => !!x && typeof x === "object" && typeof (x as VoceSocial).social === "string").map((x) => ({ ...x, url: typeof x.url === "string" ? x.url : "" }));
}

/**
 * Il profilo vale: c'è un indirizzo e Alessio non ha detto che è sbagliato. Dal v3.168 una pagina Facebook o Instagram
 * dell'azienda vale solo se l'indirizzo è davvero un profilo: quelli salvati monchi prima («facebook.com/p»,
 * «instagram.com/popular») non contano.
 */
export const vale = (x: { url?: unknown; sbagliato?: unknown; assente?: unknown; social?: unknown; di?: unknown }) =>
  !!x.url &&
  x.sbagliato !== true &&
  x.assente !== true &&
  !(x.di === "azienda" && (x.social === "facebook" || x.social === "instagram") && !socialAziendaDaLink([String(x.url)]).length);

/**
 * Le voci nuove dentro quelle che ci sono. Si uniscono per indirizzo. Un profilo vero toglie il «non ce l'ha» di quel
 * social. Quello che ha detto Alessio vince: un agente non rimette una pagina sbagliata né una dove lui ha detto che
 * l'azienda non c'è. Con `sostituisci` (sezione «titolare») i profili vecchi spariscono, i no di Alessio restano.
 */
export function unisciSocial(vecchie: VoceSocial[], nuove: VoceSocial[], opz: { daAlessio: boolean; sostituisci?: boolean }): VoceSocial[] {
  const no = vecchie.filter((v) => v.sbagliato === true || v.assente === true);
  const buone = opz.daAlessio
    ? nuove
    : nuove.filter((n) => !no.some((v) => (v.assente === true ? v.social === n.social : chiaveProfilo(v.url) === chiaveProfilo(n.url))));
  const base = opz.sostituisci ? no : vecchie;
  const restano = base.filter((v) =>
    v.assente === true ? !buone.some((n) => n.social === v.social && (vale(n) || n.assente !== undefined)) : !buone.some((n) => n.assente === undefined && chiaveProfilo(n.url) === chiaveProfilo(v.url)),
  );
  // `assente: false` è «non ce l'ha» annullato: toglie e non lascia niente.
  return [...restano, ...buone.filter((n) => n.assente !== false)];
}

// ─── Quando hanno pubblicato l'ultima volta (v3.170) ─────────────────────────

const dataDi = (v: unknown): Date | null => {
  if (typeof v !== "string" || !v.trim()) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * L'ultimo post di un profilo. Vince quello letto dal CRM (`post_ultimo`): `ultimo_post` è il giorno in cui Alessio ha
 * premuto «Pubblica», non la data del post, e teneva in lista pagine ferme da mesi. `letto` = la data è del post.
 */
export function ultimoPostDi(x: Record<string, unknown>): { ultimo: Date | null; guardato: boolean; letto: boolean } {
  const vero = dataDi(x.post_ultimo);
  if (dataDi(x.post_letti_il) && (!x.post_errore || vero)) return { ultimo: vero, guardato: true, letto: true };
  return { ultimo: dataDi(x.ultimo_post), guardato: x.controllato === true || !!x.ultimo_post, letto: false };
}

/** Alessio ha guardato la pagina e ha detto «Nessun post da 3 mesi»: il CRM non la rilegge. */
export const dettoFermo = (x: Record<string, unknown>) => x.controllato === true && !x.ultimo_post;

/**
 * v3.170: un'azienda «Da scaldare» sta nella lista di Alessio solo se c'è da fare qualcosa: un commento pronto da
 * pubblicare, o una pagina mai guardata che il CRM non è riuscito a leggere (la guarda lui). Se no aspetta, fuori lista.
 */
export function daScaldareOggi(voci: VoceSocial[], bozze: { stato: string; createdAt: Date }[], oggi: Date): boolean {
  const limite = oggi.getTime() - GIORNI_BOZZA_VALIDA * 86_400_000;
  if (bozze.some((b) => b.stato === "DA_PUBBLICARE" && b.createdAt.getTime() > limite)) return true;
  return voci.some((v) => vale(v) && !!v.post_errore && !ultimoPostDi(v).guardato);
}
/** Un commento scritto da più di un mese è su un post vecchio: non si propone più. */
export const GIORNI_BOZZA_VALIDA = 31;

// ─── I problemi, detti in modo che si vedano ────────────────────────────────

/**
 * Cosa succede al cliente che cerca, per ogni voce del sito. Con il «voi», perché finisce anche nei messaggi. Scene, non numeri: nessuna percentuale e nessuna promessa,
 * perché sulla singola azienda non le abbiamo misurate.
 */
export const COSA_SUCCEDE: Record<Voce, string> = {
  sito_telefono: "Chi apre il sito dal telefono fatica a leggere, torna indietro e apre quello dopo.",
  chiarezza_offerta: "Chi arriva sul sito non capisce subito se fate il lavoro che cerca, e chiama chi glielo dice chiaro.",
  modo_contatto: "Chi è pronto a chiedere un preventivo non trova come farlo, e lo chiede a un altro.",
  ultimo_aggiornamento: "Chi guarda vede notizie vecchie e si chiede se lavorate ancora.",
  recensioni: "Chi confronta due aziende chiama quella di cui parlano bene in tanti.",
  social: "Chi vi cerca sui social per farsi un'idea non trova niente di recente, e passa a chi mostra i lavori.",
  pubblicita: "Chi cerca adesso vede per primi i concorrenti che si fanno trovare.",
  prove_visibili: "Chi deve affidare un lavoro e dei soldi cerca una conferma prima di chiamare: se non la trova deve fidarsi sulla parola, e molti non lo fanno.",
};

export interface Problema {
  /** Il fatto. */
  fatto: string;
  /** Cosa succede a chi li cerca. */
  succede: string;
  /** Come lo risolve Karalisweb. */
  soluzione: string | null;
  /** La pagina dove si vede. */
  prova: string | null;
}

const elenco = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} e ${x.at(-1)}`);

export interface DatiProblemi {
  social: { social: string; url?: string; di?: string; ultimo_post?: unknown; controllato?: unknown; sbagliato?: unknown; assente?: unknown; post_letti_il?: unknown; post_ultimo?: unknown; post_errore?: unknown }[];
  difetto: string | null;
  soluzione: string | null;
  osservazioni: { voce: string; esito: string; fonteUrl: string | null }[];
  /** v3.167: i difetti in più trovati per la mail (mail-regole.ts). */
  altri?: { voce: Voce; fatto: string; soluzione: string; prova: string; succede?: string }[];
}

/** La voce del difetto principale: quella dell'ultima osservazione che lo mostra. */
export function voceDelDifetto(osservazioni: DatiProblemi["osservazioni"]): Voce | null {
  const o = osservazioni.filter((x) => x.esito === "difetto" && x.fonteUrl).at(-1);
  return o && (VOCI as readonly string[]).includes(o.voce) ? (o.voce as Voce) : null;
}

/** I problemi di un'azienda in ordine: i social fermi, il difetto trovato sul sito, gli altri del sito, i social dove non c'è. */
export function problemiDi(d: DatiProblemi, oggi = new Date()): Problema[] {
  const out: Problema[] = [];
  const buoni = d.social.filter((x) => vale(x) && x.di === "azienda");
  // «Fermi» e «non c'è» solo se lo ha detto chi ha guardato: un profilo non trovato non è un problema dimostrato.
  const fermi = buoni.filter((x) => dettoFermo(x) && !ultimoPostDi(x).letto);
  const pagine = buoni.map((x) => ({ x, ...ultimoPostDi(x) }));
  // Non si sa (mai guardata, o Alessio ha detto che pubblica e il CRM non ha letto i post): niente affermazioni.
  const nonSiSa = pagine.some((p) => !p.letto && !dettoFermo(p.x));
  const ultima = pagine.filter((p) => p.letto && p.ultimo).sort((a, b) => b.ultimo!.getTime() - a.ultimo!.getTime())[0] ?? null;
  const pubblica = !!ultima && oggi.getTime() - ultima.ultimo!.getTime() <= GIORNI_SOCIAL_ATTIVO * 86_400_000;
  if (ultima && !pubblica && !nonSiSa) {
    // v3.170: si dice la data vera, letta dal CRM: «fermi da 3 mesi» di un post di 2 mesi fa sarebbe falso.
    const quando = ultima.ultimo!.toLocaleDateString("it-IT", { day: "numeric", month: "long", ...(ultima.ultimo!.getFullYear() !== oggi.getFullYear() && { year: "numeric" }), timeZone: "Europe/Rome" });
    out.push({
      fatto: `${NOMI_SOCIAL[ultima.x.social] ?? ultima.x.social}: l'ultimo post è ${/^(8|11)\b/.test(quando) ? "dell'" : "del "}${quando}.`,
      succede: "Chi sente il vostro nome apre la pagina per vedere i lavori, trova tutto fermo e si chiede se siete ancora aperti. Poi chiama quello che i lavori li mostra.",
      soluzione: "Si ripubblica partendo dai lavori che fate già: voi mandate le foto dal telefono, noi scegliamo cosa pubblicare, scriviamo i testi e pubblichiamo.",
      prova: ultima.x.url ?? null,
    });
  } else if (fermi.length && !ultima && !nonSiSa && !pagine.some((p) => p.letto)) {
    const nomi = [...new Set(fermi.map((x) => NOMI_SOCIAL[x.social] ?? x.social))];
    out.push({
      fatto: `${elenco(nomi)}: nessun post da più di 3 mesi.`,
      succede: "Chi sente il vostro nome apre la pagina per vedere i lavori, trova tutto fermo e si chiede se siete ancora aperti. Poi chiama quello che i lavori li mostra.",
      soluzione: "Si ripubblica partendo dai lavori che fate già: voi mandate le foto dal telefono, noi scegliamo cosa pubblicare, scriviamo i testi e pubblichiamo.",
      prova: fermi[0].url ?? null,
    });
  }
  if (d.difetto) {
    const o = d.osservazioni.filter((x) => x.esito === "difetto" && x.fonteUrl).at(-1) ?? null;
    const voce = voceDelDifetto(d.osservazioni);
    out.push({
      fatto: d.difetto,
      succede: voce ? COSA_SUCCEDE[voce] : "Chi sta scegliendo a chi chiedere un preventivo resta con il dubbio, e chiama un altro.",
      soluzione: d.soluzione,
      prova: o?.fonteUrl ?? null,
    });
  }
  for (const a of d.altri ?? []) {
    if (a.fatto !== d.difetto) out.push({ fatto: a.fatto, succede: a.succede ?? COSA_SUCCEDE[a.voce] ?? COSA_SUCCEDE.chiarezza_offerta, soluzione: a.soluzione, prova: a.prova });
  }
  const assenti = [...new Set(d.social.filter((x) => x.assente === true).map((x) => NOMI_SOCIAL[x.social] ?? x.social))];
  if (assenti.length) {
    out.push({
      fatto: `${elenco(assenti)}: l'azienda non c'è.`,
      succede: "Chi vi cerca lì non vi trova, e trova chi fa lo stesso lavoro nella stessa zona.",
      soluzione: "Si parte da un social solo, quello dove stanno i vostri clienti, con i lavori già fatti.",
      prova: null,
    });
  }
  return out;
}
