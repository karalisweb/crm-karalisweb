/**
 * v3.158: il CRM legge gli ultimi post pubblici dei profili dove l'azienda pubblica (Apify, senza login) e scrive un
 * commento per ognuno, nello stile di Alessio. I commenti sono bozze (BozzaCommento della persona del titolare): le
 * copia e le pubblica Alessio, il CRM non pubblica niente.
 *
 * Lo stato della lettura sta nella voce del profilo in `titolareSocial` (post_letti_il, post_trovati, post_ultimo,
 * post_errore); quella in corso solo in memoria (un processo solo).
 */
import { ApifyClient } from "apify-client";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { chiediJSON, type Schema } from "@/lib/agents/ai";
import { caricaIstruzioni, proponiBozza } from "@/lib/acquisizione/server";
import { daRileggere, GIORNI_POST_RECENTI, lettoreDi, postDaApify, postDaCommentare, type PostLetto } from "./post-social";

const inCorso = new Map<string, Set<string>>();
const chiaveUrl = (u: string) => u.replace(/[?#].*$/, "").replace(/\/+$/, "").replace(/^https?:\/\/(www\.|it\.)?/, "").toLowerCase();

/** I profili di cui il CRM sta leggendo i post adesso. */
export function lettureInCorso(schedaId: string): string[] {
  return [...(inCorso.get(schedaId) ?? [])];
}

type Voce = Record<string, unknown> & { social: string; url: string };

function vociDi(v: unknown): Voce[] {
  return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object" && typeof (x as Voce).url === "string") as Voce[]) : [];
}

/** Aggiorna i campi di lettura di un profilo, rileggendo la scheda (altri possono averla cambiata nel frattempo). */
async function segnaVoce(schedaId: string, url: string, campi: Record<string, unknown>) {
  const s = await db.schedaAzienda.findUnique({ where: { id: schedaId }, select: { titolareSocial: true } });
  if (!s) return;
  const voci = vociDi(s.titolareSocial).map((v) => (chiaveUrl(v.url) === chiaveUrl(url) ? { ...v, ...campi } : v));
  await db.schedaAzienda.update({ where: { id: schedaId }, data: { titolareSocial: voci as unknown as Prisma.InputJsonValue } });
}

/**
 * Avvia la lettura dei post: del profilo indicato (appena segnato «Pubblica», o «Riprova»), oppure di quelli che
 * pubblicano e non sono stati letti da qualche giorno. Non aspetta: la pagina chiede a che punto è.
 */
export async function avviaLetture(schedaId: string, url?: string | null): Promise<string[]> {
  const s = await db.schedaAzienda.findUnique({
    where: { id: schedaId },
    select: { id: true, titolareSocial: true, personaId: true, titolareNome: true, lead: { select: { name: true, category: true } } },
  });
  if (!s?.personaId) return [];
  const voci = vociDi(s.titolareSocial).filter((v) => (url ? chiaveUrl(v.url) === chiaveUrl(url) && !!v.ultimo_post && !!lettoreDi(v.social, v.url) : daRileggere(v)));
  const attive = inCorso.get(schedaId) ?? new Set<string>();
  inCorso.set(schedaId, attive);
  const avviate: string[] = [];
  for (const v of voci) {
    if (attive.has(v.url)) continue;
    attive.add(v.url);
    avviate.push(v.url);
    const azienda = { nome: s.lead.name, settore: s.lead.category, titolare: s.titolareNome };
    void leggiProfilo(schedaId, s.personaId, v, azienda)
      .catch(async (err) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[post-social] scheda ${schedaId} ${v.url}: ${msg}`);
        await segnaVoce(schedaId, v.url, { post_letti_il: new Date().toISOString(), post_errore: msg.slice(0, 300) }).catch(() => {});
      })
      .finally(() => attive.delete(v.url));
  }
  return avviate;
}

interface Azienda {
  nome: string;
  settore: string | null;
  titolare: string | null;
}

async function leggiProfilo(schedaId: string, personaId: string, v: Voce, azienda: Azienda): Promise<void> {
  const lettore = lettoreDi(v.social, v.url);
  if (!lettore) throw new Error(`Non so leggere i post di questo profilo (${v.url}).`);
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error("Manca APIFY_TOKEN: senza, il CRM non può leggere i post.");
  const client = new ApifyClient({ token });
  const run = await client.actor(lettore.attore).call(lettore.input, { waitSecs: 240, log: null });
  // v3.166: mentre il CRM leggeva, Alessio può aver segnato la pagina come sbagliata: niente commenti.
  const adesso = await db.schedaAzienda.findUnique({ where: { id: schedaId }, select: { titolareSocial: true } });
  if (!vociDi(adesso?.titolareSocial).some((x) => chiaveUrl(x.url) === chiaveUrl(v.url) && x.sbagliato !== true)) return;
  if (run.status !== "SUCCEEDED") throw new Error(`La lettura dei post non è riuscita (${run.status}). Riprova più tardi.`);
  const { items } = await client.dataset(run.defaultDatasetId).listItems({ limit: 20 });
  const letti = postDaApify(v.social, items);

  const [bozze, commentati] = await Promise.all([
    db.bozzaCommento.findMany({ where: { personaId, tipo: "COMMENTO" }, select: { postUrl: true, estratto: true } }),
    db.interazione.findMany({ where: { personaId, tipo: "COMMENTO", postUrl: { not: null } }, select: { postUrl: true, testo: true } }),
  ]);
  const gia = [...bozze.map((b) => ({ url: b.postUrl, testo: b.estratto })), ...commentati.map((c) => ({ url: c.postUrl!, testo: null }))];
  const scelti = postDaCommentare(letti, gia);
  const ultimo = letti.reduce<Date | null>((m, p) => (!m || p.quando > m ? p.quando : m), null);
  const recenti = letti.filter((p) => Date.now() - p.quando.getTime() < GIORNI_POST_RECENTI * 86_400_000).length;

  if (scelti.length) {
    const commenti = await scriviCommenti(azienda, v, scelti);
    for (const [i, p] of scelti.entries()) {
      const testo = commenti[i]?.trim();
      if (!testo) continue;
      const estratto = p.testo.length >= 30 ? p.testo : [p.testo, `Solo foto${p.descrizione ? `: ${p.descrizione}` : ""}`].filter(Boolean).join(" · ");
      await proponiBozza({ personaId, tipo: "COMMENTO", postUrl: p.url, piattaforma: p.social, estratto: estratto.slice(0, 600), testo, quando: p.quando });
    }
  }
  await segnaVoce(schedaId, v.url, {
    post_letti_il: new Date().toISOString(),
    post_trovati: recenti,
    post_ultimo: ultimo?.toISOString() ?? null,
    post_errore: null,
  });
}

const SCHEMA: Schema = {
  type: "object",
  properties: {
    commenti: {
      type: "array",
      items: {
        type: "object",
        properties: { numero: { type: "integer", description: "Il numero del post" }, testo: { type: "string", description: "Il commento" } },
        required: ["numero", "testo"],
      },
    },
  },
  required: ["commenti"],
};

/** Lo stile di Alessio (la parte su come scrive) e le ultime lezioni, dalle istruzioni dell'agente dei commenti. */
async function stileDiAlessio(): Promise<string> {
  const ist = (await caricaIstruzioni()).commenti ?? {};
  const stile = (ist.stile ?? "").split(/\n## Filtro attivit/i)[0].trim();
  const lezioni = (ist.lezioni ?? "").trim().slice(-2500);
  return [stile, lezioni ? `## Ultime lezioni (correzioni di Alessio)\n${lezioni}` : ""].filter(Boolean).join("\n\n");
}

/** Scarica la foto di un post per farla guardare all'AI (formati che legge; niente file enormi). */
async function scaricaFoto(url: string): Promise<{ mime: string; data: string } | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const mime = (r.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!r.ok || !["image/jpeg", "image/png", "image/webp"].includes(mime)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 4_000_000 ? null : { mime, data: buf.toString("base64") };
  } catch {
    return null;
  }
}

async function scriviCommenti(azienda: Azienda, v: Voce, post: PostLetto[]): Promise<string[]> {
  const diChi = v.di === "azienda" ? `della pagina ${v.social} dell'azienda (rivolgiti all'azienda con il "voi")` : `del profilo ${v.social} di ${azienda.titolare ?? "titolare"} (dai del tu)`;
  const sistema = `Scrivi commenti a post social per conto di Alessio Loi, imprenditore sardo che lavora con le PMI sulla strategia digitale. Li copia e li pubblica lui: devono sembrare scritti da lui, da imprenditore a imprenditore.

Regole che valgono sempre:
- Uno per post, in italiano, 2-3 righe brevi separate da un a capo: aggancio a un punto preciso del post, un'osservazione concreta, una domanda vera a cui viene voglia di rispondere.
- Su Instagram più corto (1-2 frasi).
- Commenta quello di cui parla il post. Niente marketing a ogni costo, niente consigli non richiesti.
- Niente link, niente "contattami", mai Karalisweb né Metodo SD, niente vendita, niente complimenti vuoti.
- Non citare difetti del loro sito o della loro comunicazione.
- Alessio non fa il loro mestiere: mai "il nostro mestiere", "noi del settore", "anche noi in cantiere". Parla da
  imprenditore che osserva, o dalla sua esperienza con i clienti.
- Non inventare fatti che non sono nel post o nella foto. Se un post è solo una foto, commenta quello che si vede
  davvero (un lavoro, un cantiere, un prodotto, un evento), con una domanda concreta; se dalla foto non si capisce niente
  di preciso, lascia il commento vuoto.
- Virgolette dritte, niente elenchi, niente grassetti, emoji solo se il post scherza.

COME SCRIVE ALESSIO:
${await stileDiAlessio()}`;
  const foto = await Promise.all(post.map((p) => (p.immagine ? scaricaFoto(p.immagine) : Promise.resolve(null))));
  const immagini: { mime: string; data: string }[] = [];
  const righe = post.map((p, i) => {
    const f = foto[i];
    if (f) immagini.push(f);
    const allegata = f ? ` [la sua foto è l'immagine ${immagini.length} allegata]` : "";
    const corpo = p.testo ? p.testo.slice(0, 1500) : "(nessun testo: solo la foto)";
    return `POST ${i + 1} (${p.quando.toISOString().slice(0, 10)})${allegata}:\n${corpo}${p.descrizione ? `\nDescrizione automatica della foto: ${p.descrizione}` : ""}`;
  });
  const testo = [`Azienda: ${azienda.nome}${azienda.settore ? ` (${azienda.settore})` : ""}. I post sono ${diChi}.`, "", ...righe].join("\n\n");
  const ai = await chiediJSON<{ commenti: { numero: number; testo: string }[] }>({ sistema, testo, schema: SCHEMA, maxTokens: 1500, ...(immagini.length && { immagini }) });
  return post.map((_, i) => ai.dati.commenti.find((c) => c.numero === i + 1)?.testo ?? "");
}
