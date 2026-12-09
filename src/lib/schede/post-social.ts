/**
 * v3.158 (Alessio, 9/12: "entra nel social che ti indico in cui pubblica e generami dei commenti da copiare con
 * Apri e Copia"): le regole pure per leggere gli ultimi post pubblici di un profilo (via Apify) e scegliere quelli da
 * commentare. Niente DB, niente rete: le usa post-server.ts.
 */

export type SocialPost = "linkedin" | "instagram" | "facebook";

export interface PostLetto {
  social: SocialPost;
  /** Il link del post, da aprire. */
  url: string;
  quando: Date;
  testo: string;
}

/** Quanto indietro si guarda: un post più vecchio non vale un commento. */
export const GIORNI_POST_RECENTI = 30;
/** Quanti post per profilo al massimo (e quanti ne chiede la lettura). */
export const POST_PER_PROFILO = 3;
/** Ogni quanto si rilegge un profilo che pubblica, quando Alessio apre la scheda. */
export const GIORNI_TRA_LE_LETTURE = 3;
/** Un post con meno testo di così non dà niente da commentare. */
const TESTO_MINIMO = 30;

/** Quale lettore di Apify usare per un profilo, e con quale richiesta. null = non si sa leggere. */
export function lettoreDi(social: string, url: string): { attore: string; input: Record<string, unknown> } | null {
  const u = url.trim();
  if (social === "instagram") {
    const nome = u.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
    if (!nome || ["p", "reel", "explore", "stories"].includes(nome.toLowerCase())) return null;
    return { attore: "apify/instagram-post-scraper", input: { username: [nome], resultsLimit: POST_PER_PROFILO } };
  }
  if (social === "facebook") {
    if (!/facebook\.com\//i.test(u)) return null;
    return { attore: "apify/facebook-posts-scraper", input: { startUrls: [{ url: u }], resultsLimit: POST_PER_PROFILO } };
  }
  if (social === "linkedin") {
    const pulito = u.replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/^https?:\/\/[a-z]{2}\.linkedin/i, "https://www.linkedin");
    if (/linkedin\.com\/company\//i.test(pulito)) return { attore: "harvestapi/linkedin-company-posts", input: { targetUrls: [pulito], maxPosts: POST_PER_PROFILO } };
    if (/linkedin\.com\/in\//i.test(pulito)) return { attore: "harvestapi/linkedin-profile-posts", input: { targetUrls: [pulito], maxPosts: POST_PER_PROFILO } };
  }
  return null;
}

const testo = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const quando = (v: unknown): Date | null => {
  if (typeof v === "number") return new Date(v > 1e12 ? v : v * 1000);
  if (typeof v === "string" && v.trim()) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
};

/** I post come li restituisce il lettore di Apify di quel social, in una forma sola. */
export function postDaApify(social: string, righe: unknown[]): PostLetto[] {
  const out: PostLetto[] = [];
  for (const r of righe) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    if (x.error || x.errorDescription) continue;
    if (social === "instagram") {
      const d = quando(x.timestamp);
      const url = testo(x.url) || (testo(x.shortCode) ? `https://www.instagram.com/p/${testo(x.shortCode)}/` : "");
      if (d && url) out.push({ social: "instagram", url, quando: d, testo: testo(x.caption) });
    } else if (social === "facebook") {
      const d = quando(x.time) ?? quando(x.timestamp);
      const url = testo(x.url) || testo(x.topLevelUrl);
      if (d && url) out.push({ social: "facebook", url, quando: d, testo: testo(x.text) });
    } else if (social === "linkedin") {
      const p = (x.postedAt ?? {}) as Record<string, unknown>;
      const d = quando(p.date) ?? quando(p.timestamp);
      const url = testo(x.linkedinUrl) || testo(x.shareLinkedinUrl);
      if (d && url) out.push({ social: "linkedin", url, quando: d, testo: testo(x.content) });
    }
  }
  return out;
}

/** Per riconoscere lo stesso post pubblicato su due social (Facebook e Instagram insieme, capita spesso). */
export function chiaveTesto(t: string): string {
  return t
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 80);
}

/**
 * Quali post commentare: dell'ultimo mese, con un po' di testo, non già proposti o commentati (per link o perché lo
 * stesso testo è già uscito su un altro social), dal più recente.
 */
export function postDaCommentare(post: PostLetto[], gia: { url: string; testo?: string | null }[], oggi = new Date(), max = POST_PER_PROFILO): PostLetto[] {
  const limite = oggi.getTime() - GIORNI_POST_RECENTI * 86_400_000;
  const urlVisti = new Set(gia.map((g) => g.url));
  const testiVisti = new Set(gia.map((g) => chiaveTesto(g.testo ?? "")).filter((k) => k.length >= 20));
  const scelti: PostLetto[] = [];
  for (const p of [...post].sort((a, b) => b.quando.getTime() - a.quando.getTime())) {
    if (p.quando.getTime() < limite || p.quando.getTime() > oggi.getTime() + 86_400_000) continue;
    if (p.testo.length < TESTO_MINIMO) continue;
    const k = chiaveTesto(p.testo);
    if (urlVisti.has(p.url) || testiVisti.has(k)) continue;
    urlVisti.add(p.url);
    testiVisti.add(k);
    scelti.push(p);
    if (scelti.length >= max) break;
  }
  return scelti;
}

/** Da rileggere: pubblica (segnato), si sa leggere, e non letto negli ultimi giorni. */
export function daRileggere(p: { social: string; url: string; ultimo_post?: unknown; post_letti_il?: unknown }, oggi = new Date()): boolean {
  if (!p.ultimo_post || !lettoreDi(p.social, p.url)) return false;
  const letto = quando(p.post_letti_il);
  return !letto || oggi.getTime() - letto.getTime() >= GIORNI_TRA_LE_LETTURE * 86_400_000;
}
