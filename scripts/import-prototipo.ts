/**
 * v3.141 (Fase 5) — import una tantum del prototipo «Commenti LinkedIn» (claude.ai) nel CRM.
 *
 * Legge la cartella con i JSON del database della pagina (una sottocartella per raccolta: persone, post, seguiti,
 * config) e scrive con le STESSE funzioni del connettore e della pagina "Passi di oggi" (aggiungiPersona,
 * registraInterazione, proponiBozza): niente scritture a mano, doppioni riconosciuti dal profilo LinkedIn.
 * Si può rilanciare: le interazioni hanno una chiave unica e le bozze non si ripropongono.
 *
 *   npx tsx scripts/import-prototipo.ts <cartella>          → prova: dice cosa farebbe, non scrive
 *   npx tsx scripts/import-prototipo.ts <cartella> --fai    → scrive
 *
 * Cosa diventa cosa:
 *   persone + seguiti + autori dei post  → persone (fonte "prototipo"), una per profilo LinkedIn
 *   post commentato                       → COMMENTO (col testo pubblicato); risposta → RISPOSTA_A_COMMENTO
 *   passi (collegamento, accettato, newsletter, iscritto, proposta) → le interazioni dello stesso nome
 *   conns / subs (config/linkedin)        → già collegato (grado 1) / iscritto alla newsletter
 *   post da fare degli ultimi giorni       → bozze di commento; bozze "call1"/"proposta" → messaggio di richiesta call
 *   config/crm                             → testi fissi (solo i campi ancora vuoti)
 *   config/regole                          → istruzioni dell'agente "commenti" (procedura, stile, lezioni)
 *   chi nel prototipo non era nel percorso (non in "persone", seguito spento) → esce (ALTRO), la storia resta
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { db } from "@/lib/db";
import { aggiungiPersona, caricaConfig, proponiBozza, registraInterazione, salvaConfig, salvaIstruzioni, type NuovaInterazione } from "@/lib/acquisizione/server";

const CARTELLA = process.argv[2];
const FAI = process.argv.includes("--fai");
const OGGI = new Date();
/** Le bozze dei post da fare più vecchie di così non servono più (il post è vecchio). */
const GIORNI_BOZZE = 3;

type Doc = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function leggi(raccolta: string): Doc[] {
  const dir = join(CARTELLA, raccolta);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Doc);
}

function slugDi(url: unknown): string | null {
  const m = /\/in\/([^/?#]+)/i.exec(typeof url === "string" ? url : "");
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return m[1].toLowerCase();
  }
}

/** "2026-11-15" → le 10 del mattino (ora italiana circa); un ISO completo resta com'è. Mai nel futuro. */
function data(v: unknown, ore = 10): Date | null {
  const t = s(v);
  if (!t) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(t) ? new Date(`${t}T${String(ore).padStart(2, "0")}:00:00+01:00`) : new Date(t);
  if (Number.isNaN(d.getTime())) return null;
  return d > OGGI ? OGGI : d;
}

/** "Titolare · Rossi srl" → "Rossi srl". */
const aziendaDalRuolo = (ruolo: string | null) => (ruolo?.includes("·") ? ruolo.split("·").slice(1).join("·").trim() || null : null);

/** "slug=MM-GG slug2=…" (conns) o "slug=1" (subs). */
function coppie(testo: unknown): Map<string, string> {
  const m = new Map<string, string>();
  for (const pezzo of (typeof testo === "string" ? testo : "").split(/\s+/)) {
    const i = pezzo.lastIndexOf("=");
    if (i > 0) m.set(pezzo.slice(0, i).toLowerCase(), pezzo.slice(i + 1));
  }
  return m;
}

interface Scheda {
  slug: string;
  profilo: string;
  persona: Doc | null;
  seguito: Doc | null;
  post: Doc[];
}

async function main() {
  if (!CARTELLA || !existsSync(CARTELLA)) throw new Error("Serve la cartella con i JSON del prototipo (persone, post, seguiti, config)");
  const persone = leggi("persone");
  const post = leggi("post");
  const seguiti = leggi("seguiti");
  const config = Object.fromEntries(leggi("config").map((d) => [String(d.id ?? ""), d]));
  // I file salvati da ArtifactData non hanno l'id dentro: lo prendo dal nome del file.
  const cfg = (nome: string): Doc => {
    if (config[nome]) return config[nome];
    const f = join(CARTELLA, "config", `${nome}.json`);
    return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Doc) : {};
  };
  const linkedin = cfg("linkedin");
  const conns = coppie(linkedin.conns);
  const subs = coppie(linkedin.subs);
  console.log(`Prototipo: ${persone.length} persone, ${post.length} post, ${seguiti.length} seguiti, ${conns.size} collegati, ${subs.size} iscritti`);
  console.log(FAI ? "SCRIVO nel DB." : "PROVA: non scrivo niente (aggiungi --fai per scrivere).");

  // ─── Le schede: una per profilo LinkedIn ──────────────────────────────────
  const schede = new Map<string, Scheda>();
  const scheda = (url: unknown): Scheda | null => {
    const slug = slugDi(url);
    if (!slug) return null;
    if (!schede.has(slug)) schede.set(slug, { slug, profilo: `https://www.linkedin.com/in/${slug}`, persona: null, seguito: null, post: [] });
    return schede.get(slug)!;
  };
  for (const p of persone) {
    const sc = scheda(p.profilo);
    if (sc) sc.persona = p;
  }
  for (const g of seguiti) {
    const sc = scheda(g.profilo);
    if (sc) sc.seguito = g;
  }
  const senzaProfilo: string[] = [];
  for (const t of post) {
    const sc = scheda(t.profilo);
    if (sc) sc.post.push(t);
    else senzaProfilo.push(String(t.autore ?? "?"));
  }

  const conta: Record<string, number> = {};
  const piu = (k: string, n = 1) => (conta[k] = (conta[k] ?? 0) + n);
  const problemi: string[] = [];

  for (const sc of [...schede.values()].sort((a, b) => a.slug.localeCompare(b.slug))) {
    const p = sc.persona;
    const g = sc.seguito;
    const ultimo = [...sc.post].sort((a, b) => String(b.data).localeCompare(String(a.data)))[0];
    const nome = s(p?.nome) ?? s(g?.autore) ?? s(ultimo?.autore) ?? sc.slug;
    const ruolo = s(p?.ruolo) ?? s(g?.ruolo) ?? s(ultimo?.ruolo);
    const settore = s(p?.settore) ?? s(g?.settore) ?? s(ultimo?.settore);
    const passi = (p?.passi ?? {}) as Record<string, string>;
    const collegato = p?.collegato === true || !!passi.accettato || conns.has(sc.slug);
    const nota = ["Dal prototipo «Commenti LinkedIn».", settore ? `Settore: ${settore}.` : null, s(g?.nota)].filter(Boolean).join(" ");

    // Chi esce: non era nel percorso del prototipo (non in "persone") e non è più seguito.
    const fuori = !p && (!g || g.attivo === false);
    piu(fuori ? "persone fuori dal percorso (escono, la storia resta)" : "persone nel percorso");

    // ─── Le interazioni ─────────────────────────────────────────────────────
    const fatti: Omit<NuovaInterazione, "personaId">[] = [];
    const giorniCommento = new Set<string>();
    for (const t of sc.post) {
      if (t.stato !== "commentato") continue;
      const quando = data(t.quando) ?? data(t.data);
      const link = s(t.link);
      if (!quando || !link) {
        problemi.push(`${nome}: post commentato senza data o link (${String(t.data)})`);
        continue;
      }
      giorniCommento.add(quando.toISOString().slice(0, 10));
      fatti.push({ tipo: "COMMENTO", postUrl: link, testo: s(t.testoFinale) ?? s(t.bozza), quando });
      if (t.risposta === true) {
        const dopo = new Date(Math.min(quando.getTime() + 3_600_000, OGGI.getTime()));
        fatti.push({ tipo: "RISPOSTA_A_COMMENTO", postUrl: link, testo: s(t.rispostaTesto), quando: dopo });
      }
    }
    // Commenti segnati nei passi ma senza il post (pochi): uno per giorno, se quel giorno non c'è già.
    for (const k of ["commento1", "commento2"]) {
      const d = data(passi[k]);
      if (!d || giorniCommento.has(d.toISOString().slice(0, 10))) continue;
      const giaPrima = [...giorniCommento].some((g2) => Math.abs(new Date(g2).getTime() - d.getTime()) < 2 * 86_400_000);
      if (giaPrima) continue;
      giorniCommento.add(d.toISOString().slice(0, 10));
      fatti.push({ tipo: "COMMENTO", quando: d, testo: "(dal prototipo: commento senza il post)" });
    }
    const chiesto = data(passi.collegamento);
    if (chiesto) fatti.push({ tipo: "COLLEGAMENTO_CHIESTO", quando: chiesto });
    const accettato = data(passi.accettato) ?? (chiesto && conns.has(sc.slug) ? data(`2026-${conns.get(sc.slug)}`) : null);
    if (accettato) fatti.push({ tipo: "COLLEGAMENTO_ACCETTATO", quando: accettato < (chiesto ?? accettato) ? chiesto! : accettato });
    const invito = data(passi.newsletter);
    if (invito) fatti.push({ tipo: "INVITO_MANDATO", quando: invito, testo: "Invito alla newsletter" });
    const iscritto = data(passi.iscritto) ?? (invito && subs.has(sc.slug) ? invito : null);
    if (iscritto) fatti.push({ tipo: "ISCRIZIONE", quando: iscritto });
    const proposta = data(passi.proposta);
    if (proposta) fatti.push({ tipo: "RICHIESTA_CALL", quando: proposta });
    const prenotata = (p?.prenotata ?? {}) as Record<string, string>;
    for (const [quale, giorno] of Object.entries(prenotata)) {
      fatti.push({ tipo: "CALL_PRENOTATA", postUrl: `prototipo:${quale}`, quando: proposta ?? data(p?.aggiornato) ?? OGGI, testo: `Call (${quale}) il ${giorno}` });
    }
    for (const k of ["call1", "call2"]) if (passi[k]) problemi.push(`${nome}: passo ${k} del ${passi[k]} senza esito: segnalo a mano com'è andata`);
    if (fuori) {
      const quando = data(String(g?.nota ?? "").match(/disattivato il (\d{4}-\d{2}-\d{2})/)?.[1]) ?? data(ultimo?.data) ?? OGGI;
      fatti.push({ tipo: "USCITA", esito: "ALTRO", quando, testo: g ? "Nel prototipo non era più seguito (poco attivo)" : "Nel prototipo non era nel percorso" });
    }
    for (const f of fatti) piu(`interazioni ${f.tipo}`);

    // ─── Le bozze ───────────────────────────────────────────────────────────
    const bozze: { tipo: string; postUrl?: string; estratto?: string | null; testo: string; quando: Date }[] = [];
    if (!fuori) {
      for (const t of sc.post) {
        const quando = data(t.data);
        if (t.stato !== "da_fare" || !quando || OGGI.getTime() - quando.getTime() > GIORNI_BOZZE * 86_400_000) continue;
        const testo = s(t.bozza);
        const link = s(t.link);
        if (testo && link) bozze.push({ tipo: "COMMENTO", postUrl: link, estratto: s(t.estratto), testo, quando: data(t.data, 7)! });
      }
      const msg = (p?.bozze ?? {}) as Record<string, string>;
      const call = s(msg.call1) ?? s(msg.proposta);
      if (call && !proposta) bozze.push({ tipo: "CALL", testo: call, quando: data(p?.aggiornato) ?? OGGI });
    }
    for (const b of bozze) piu(`bozze ${b.tipo}`);

    if (!FAI) continue;

    // ─── Scrivo ─────────────────────────────────────────────────────────────
    let personaId: string;
    try {
      // Chi c'è già nel CRM (anche con l'URL scritto in un altro modo) si riusa.
      const gia = await db.persona.findFirst({
        where: { OR: [`/in/${sc.slug}`, `/in/${sc.slug}/`].map((fine) => ({ linkedinUrl: { endsWith: fine, mode: "insensitive" as const } })) },
        select: { linkedinUrl: true },
      });
      const r = await aggiungiPersona({
        nome,
        ruolo,
        aziendaNome: s(p?.azienda) ?? aziendaDalRuolo(ruolo),
        linkedinUrl: gia?.linkedinUrl ?? sc.profilo,
        socialPrincipale: "linkedin",
        gradoLinkedin: collegato ? 1 : null,
        fonte: "prototipo",
        note: nota,
      });
      personaId = r.id;
      piu(r.nuova ? "persone create" : "persone già nel CRM (riusate)");
    } catch (e) {
      problemi.push(`${nome} (${sc.slug}): ${(e as Error).message}`);
      continue;
    }
    for (const f of fatti) {
      try {
        const r = await registraInterazione({ ...f, personaId, piattaforma: f.tipo === "CALL_PRENOTATA" ? "calendario" : "linkedin", registrataDa: "import" });
        if (!r.nuova) piu("interazioni già presenti");
      } catch (e) {
        problemi.push(`${nome}: ${f.tipo}: ${(e as Error).message}`);
      }
    }
    for (const b of bozze) {
      try {
        const r = await proponiBozza({ personaId, tipo: b.tipo, postUrl: b.postUrl, estratto: b.estratto, testo: b.testo, piattaforma: "linkedin", quando: b.quando });
        if (!r.nuova) piu("bozze già presenti");
      } catch (e) {
        problemi.push(`${nome}: bozza ${b.tipo}: ${(e as Error).message}`);
      }
    }
  }

  // ─── Testi fissi e istruzioni dell'agente ─────────────────────────────────
  const crm = cfg("crm");
  const regole = cfg("regole");
  const attuale = await caricaConfig();
  const testi = { ...attuale.testi };
  const news = s(crm.news);
  if (!testi.invitoNewsletter.trim() && s(crm.tnews)) testi.invitoNewsletter = s(crm.tnews)!.split("{newsletter}").join(news ?? "");
  if (!testi.richiestaCall.trim() && s(crm.tcall)) testi.richiestaCall = s(crm.tcall)!.split("{calendario}").join("{link}");
  if (!testi.linkCalendario.trim() && s(crm.cal)) testi.linkCalendario = s(crm.cal)!;
  const cambiati = (Object.keys(testi) as (keyof typeof testi)[]).filter((k) => testi[k] !== attuale.testi[k]);
  console.log(`Testi fissi da riempire: ${cambiati.join(", ") || "nessuno (ci sono già)"}`);
  // La procedura del prototipo parlava della pagina di claude.ai: si usa quella riscritta per il connettore (docs/agenti).
  const procedura = readFileSync(join(process.cwd(), "docs/agenti/procedura-commenti.md"), "utf8");
  const istruzioni = { procedura, stile: (s(regole.stile_e_criteri) ?? "").split('nella lista "seguiti" (database della pagina)').join("nel CRM (aggiungi_persona)"), lezioni: s(regole.lezioni) ?? "" };
  console.log(`Istruzioni dell'agente "commenti": procedura ${istruzioni.procedura.length} caratteri, stile ${istruzioni.stile.length}, lezioni ${istruzioni.lezioni.length}`);
  if (FAI) {
    if (cambiati.length) await salvaConfig({ testi });
    await salvaIstruzioni("commenti", istruzioni);
  }

  console.log("\nConteggi:");
  for (const [k, v] of Object.entries(conta).sort()) console.log(`  ${k}: ${v}`);
  if (senzaProfilo.length) console.log(`\nPost senza profilo LinkedIn (non agganciati): ${senzaProfilo.length} — ${[...new Set(senzaProfilo)].join(", ")}`);
  console.log(`\nDa guardare (${problemi.length}):`);
  for (const p of problemi) console.log(`  - ${p}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
