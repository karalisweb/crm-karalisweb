/**
 * Prova dei 4 casi della catena delle schede, dall'inizio alla fine, con le stesse funzioni dell'app (niente AI, niente
 * rete: quello che farebbero gli agenti si scrive come lo scriverebbero loro). Solo sulla COPIA locale:
 *   DATABASE_URL=postgresql://alessioloi@localhost:5432/sales_app_copia npx tsx scripts/prova-scenari-schede.ts
 * Crea aziende "PROVA SCENARIO …", controlla ogni stato e alla fine le cancella.
 */
import { db } from "../src/lib/db";
import { chiaveInterazione, statoPersona, type Tipo } from "../src/lib/acquisizione/stato";
import { caricaFlusso } from "../src/lib/acquisizione/server";
import { aggiornaScheda, aggiungiPasso, creaScheda, decidiScheda, leggiScheda, listaDelMattinoSchede } from "../src/lib/schede/server";

if (!/sales_app_copia/.test(process.env.DATABASE_URL ?? "")) {
  console.error("Solo sulla copia locale (sales_app_copia).");
  process.exit(1);
}

const OGGI = new Date();
const fa = (giorni: number) => new Date(OGGI.getTime() - giorni * 86_400_000);
const ieri = fa(1).toISOString().slice(0, 10);
let errori = 0;
const righe: string[] = [];

async function stato(id: string, atteso: string, passo: string) {
  const s = await leggiScheda(id);
  const ok = s.stato.codice === atteso;
  if (!ok) errori++;
  righe.push(`   ${ok ? "OK " : "NO "} ${passo} → ${s.stato.nome}${s.stato.motivo ? ` (${s.stato.motivo})` : ""}${ok ? "" : `   [atteso ${atteso}]`}`);
  return s;
}

async function interazione(personaId: string, tipo: Tipo, giorni: number, postUrl: string | null = null) {
  const quando = fa(giorni);
  await db.interazione.create({ data: { personaId, tipo, quando, postUrl, registrataDa: "prova", chiave: chiaveInterazione(personaId, tipo, postUrl, quando) } });
}

/** Punto 1 come lo fa il Ricercatore. */
async function trovata(n: number) {
  const sito = `https://prova-scenario-${n}.example.it`;
  const { id } = await creaScheda({ nome: `PROVA SCENARIO ${n}`, sito, settore: "Ditta specializzata in piscine", chi: "ricercatore" });
  await stato(id, "TROVATA", "1. Trovata dal Ricercatore");
  return { id, sito };
}

/** Punto 2 come lo fa l'Investigatore. */
async function titolare(id: string, sito: string, social: Record<string, unknown>[], dueFonti = true) {
  await aggiornaScheda(id, "titolare", {
    nome: "Mario Prova",
    ruolo: "Titolare",
    fonti: [{ url: `${sito}/chi-siamo`, cosa: "sito dell'azienda", letto_il: ieri }, ...(dueFonti ? [{ url: "https://it.linkedin.com/in/mario-prova", cosa: "profilo LinkedIn", letto_il: ieri }] : [])],
    social,
  }, "investigatore");
  await aggiungiPasso(id, dueFonti ? "TITOLARE_DUE_FONTI" : "TITOLARE_UNA_FONTE", { chi: "investigatore" });
}

/** Punto 3 come lo fa l'Analista: con un caso studio che ha lo stesso problema, o senza (il problema non scarta più). */
async function problema(id: string, sito: string, difettoId: string | null, voce: string) {
  await aggiornaScheda(id, "osservazione", { voce, esito: "difetto", dettaglio: "Chi siamo dice solo «il nostro staff qualificato»", fonte: `${sito}/chi-siamo`, letto_il: ieri }, "analista");
  await aggiornaScheda(id, "analisi", { difetto: "Nella pagina Chi siamo c'è scritto solo «il nostro staff qualificato», nessun nome.", soluzione: "I nomi delle persone nella pagina Chi siamo.", ...(difettoId ? { difetto_risolto_id: difettoId } : {}) }, "analista");
  await aggiungiPasso(id, "ANALIZZATA", { chi: "analista" });
  await stato(id, "ANALIZZATA", `3. Problema trovato ${difettoId ? "(un caso studio l'ha già risolto)" : "(nessun caso studio uguale: si tiene lo stesso)"}`);
}

async function main() {
  const dr = await db.difettoRisolto.findFirst({ where: { attivo: true, risultato: { not: "" }, casoStudio: { stato: "ATTIVO" } }, select: { id: true, voce: true } });
  if (!dr) throw new Error("Nessun difetto risolto attivo nella copia locale.");
  await pulisci();
  const linkedinAttivo = (n: number) => [{ social: "linkedin", url: `https://it.linkedin.com/in/mario-prova-${n}`, di: "titolare", ultimo_post: fa(10).toISOString().slice(0, 10), letto_il: ieri }];

  // ── A. Titolare che si trova, attivo su LinkedIn: fino alla call ──
  righe.push("\nA. Titolare che si trova, attivo sui social → fino alla call");
  {
    const { id, sito } = await trovata(1);
    await titolare(id, sito, linkedinAttivo(1));
    await stato(id, "TITOLARE_TROVATO", "2. Titolare con due fonti");
    await problema(id, sito, dr.id, dr.voce);
    const lista = await listaDelMattinoSchede();
    const inLista = lista.voci.some((v) => v.schedaId === id && v.tipo === "APPROVARE");
    if (!inLista) errori++;
    righe.push(`   ${inLista ? "OK " : "NO "} nella lista del mattino: «sì o no»`);
    const s = await decidiScheda(id, true, { chi: "alessio" });
    righe.push(`   OK  4. Alessio dice sì → ${s.nome}`);
    const p = (await leggiScheda(id)).personaId!;
    const nellaLista = (await caricaFlusso()).some((x) => x.id === p);
    if (!nellaLista) errori++;
    righe.push(`   ${nellaLista ? "OK " : "NO "} 5. Il titolare è nella stessa lista delle persone da commentare`);
    await interazione(p, "COMMENTO", 3, "https://www.linkedin.com/feed/update/prova-1");
    await stato(id, "IN_RISCALDAMENTO", "5. Alessio commenta un suo post");
    await interazione(p, "RISPOSTA_A_COMMENTO", 2, "https://www.linkedin.com/feed/update/prova-1");
    await stato(id, "PRONTA_CONTATTO", "5. Il titolare risponde al commento");
    const inPassi = (await caricaFlusso()).find((x) => x.id === p);
    const stessaRegola = !!inPassi && statoPersona(inPassi, inPassi.interazioni, OGGI).codice === "PRONTO_CALL";
    if (!stessaRegola) errori++;
    righe.push(`   ${stessaRegola ? "OK " : "NO "} anche in «Passi di oggi» ora tocca al messaggio (stessa regola della scheda)`);
    await aggiornaScheda(id, "contatto", { bozza_messaggio: "Buongiorno Mario, … https://calendar.app.google/x  Alessio" }, "bozza_messaggio_scheda");
    righe.push("   OK  6. Il CRM prepara la bozza (qui scritta a mano: in produzione la scrive l'AI)");
    await interazione(p, "RICHIESTA_CALL", 1);
    await stato(id, "CONTATTATA", "6. Alessio manda il messaggio («Messaggio mandato»)");
    await interazione(p, "CALL_PRENOTATA", 0);
    await stato(id, "CALL_FISSATA", "6. Prenota la call (calendario o «Call fissata»)");
  }

  // ── B. Titolare che non si trova, e l'azienda non è sui social: si scarta prima di analizzare il sito ──
  righe.push("\nB. Titolare che non si trova e azienda non sui social");
  {
    const { id } = await trovata(2);
    await aggiungiPasso(id, "SCARTATA", { chi: "investigatore", motivo: "SENZA_TITOLARE", nota: "Nessun titolare con una fonte, e il sito non porta a Facebook o Instagram." });
    await stato(id, "SCARTATA", "2. Nessuna fonte → scartata con il motivo (il sito non si analizza: niente spesa)");
    let rifiutato = false;
    try {
      await decidiScheda(id, true);
    } catch {
      rifiutato = true;
    }
    if (!rifiutato) errori++;
    righe.push(`   ${rifiutato ? "OK " : "NO "} non si può più approvare né contattare`);
  }

  // ── E. Titolare che non si trova, ma l'azienda è su Instagram: si scalda la pagina ──
  righe.push("\nE. Titolare che non si trova, ma l'azienda è su Instagram: si scalda la pagina");
  {
    const { id, sito } = await trovata(7);
    await aggiornaScheda(id, "social", { social: [{ social: "instagram", url: "https://www.instagram.com/provascenario7", di: "azienda", letto_il: ieri }] }, "investigatore");
    await aggiungiPasso(id, "SOLO_AZIENDA", { chi: "investigatore" });
    await stato(id, "TITOLARE_TROVATO", "2. Titolare non trovato, pagina Instagram dell'azienda sì → si va avanti");
    await problema(id, sito, null, "prove_visibili");
    await decidiScheda(id, true, { chi: "alessio" });
    const s = await leggiScheda(id);
    const pagina = await db.persona.findUnique({ where: { id: s.personaId! }, select: { nome: true, instagramUrl: true } });
    const ok = !!pagina?.instagramUrl && pagina.nome.startsWith("Pagina di");
    if (!ok) errori++;
    righe.push(`   ${ok ? "OK " : "NO "} 4. Sì → nella lista da commentare c'è «${pagina?.nome}» con il suo Instagram`);
    await stato(id, "IN_RISCALDAMENTO", "5. Si scalda la pagina dell'azienda");
    await interazione(s.personaId!, "COMMENTO", 3, "https://www.instagram.com/p/prova-7");
    await interazione(s.personaId!, "RISPOSTA_A_COMMENTO", 1, "https://www.instagram.com/p/prova-7");
    await stato(id, "PRONTA_CONTATTO", "5. La pagina risponde al commento → il messaggio va alla pagina");
  }

  // ── B bis. Titolare trovato ma né lui né l'azienda sui social ──
  righe.push("\nB bis. Titolare trovato ma nessun social (né suo né dell'azienda)");
  {
    const { id, sito } = await trovata(6);
    await titolare(id, sito, []);
    await aggiungiPasso(id, "SCARTATA", { chi: "investigatore", motivo: "SENZA_SOCIAL", nota: "Nessun profilo LinkedIn e nessuna pagina social dal sito." });
    await stato(id, "SCARTATA", "2. Non si può scaldare → scartata subito");
  }

  // ── C. Titolare che si trova ma poco presente (LinkedIn fermo, Facebook dell'azienda vuoto) ──
  righe.push("\nC. Titolare che si trova ma poco presente sui social (LinkedIn e Meta)");
  {
    const { id, sito } = await trovata(3);
    await titolare(id, sito, [
      { social: "linkedin", url: "https://it.linkedin.com/in/mario-prova-3", di: "titolare", letto_il: ieri },
      { social: "facebook", url: "https://www.facebook.com/provascenario3", di: "azienda", letto_il: ieri },
    ]);
    await problema(id, sito, null, "chiarezza_offerta");
    await decidiScheda(id, true, { chi: "alessio" });
    await stato(id, "IN_RISCALDAMENTO", "4. Sì → profili ancora da guardare: si prova a scaldare");
    await aggiornaScheda(id, "social", {
      social: [
        { social: "linkedin", url: "https://it.linkedin.com/in/mario-prova-3", di: "titolare", ultimo_post: fa(240).toISOString().slice(0, 10), letto_il: ieri },
        { social: "facebook", url: "https://www.facebook.com/provascenario3", di: "azienda", controllato: true, letto_il: ieri },
      ],
    }, "commenti");
    // v3.160: con il LinkedIn di chi decide gli si scrive lì.
    await stato(id, "SOCIAL_FERMI", "5. Guardati i profili: LinkedIn fermo da 8 mesi, Facebook senza post → messaggio su LinkedIn");
  }

  // ── D. Titolare che non posta, ma la sua azienda sì: si commentano i post dell'azienda ──
  righe.push("\nD. Titolare a cui si commentano i post (suoi e/o dell'azienda)");
  {
    const { id, sito } = await trovata(4);
    await titolare(id, sito, [
      { social: "linkedin", url: "https://it.linkedin.com/in/mario-prova-4", di: "titolare", controllato: true, letto_il: ieri },
      { social: "instagram", url: "https://www.instagram.com/provascenario4", di: "azienda", ultimo_post: fa(5).toISOString().slice(0, 10), letto_il: ieri },
    ], false);
    await stato(id, "DA_VERIFICARE", "2. Titolare con una fonte sola → lo verifica Alessio");
    await aggiungiPasso(id, "TITOLARE_CONFERMATO", { chi: "alessio" });
    await stato(id, "TITOLARE_TROVATO", "2. Alessio conferma il profilo");
    await problema(id, sito, dr.id, dr.voce);
    await decidiScheda(id, true, { chi: "alessio" });
    const p = (await leggiScheda(id)).personaId!;
    await stato(id, "IN_RISCALDAMENTO", "4. Sì → il titolare non posta, l'Instagram dell'azienda sì: si scalda");
    await interazione(p, "COMMENTO", 4, "https://www.instagram.com/p/prova-4");
    await interazione(p, "MI_PIACE_RICEVUTO", 2, "https://www.instagram.com/p/prova-4");
    await stato(id, "PRONTA_CONTATTO", "5. Commento a un post dell'azienda, il titolare mette mi piace");

    // Variante: nessun segno per 4 settimane dopo il primo commento → chiusa per silenzio.
    const { id: id2, sito: sito2 } = await trovata(5);
    await titolare(id2, sito2, [{ social: "instagram", url: "https://www.instagram.com/provascenario5", di: "azienda", ultimo_post: fa(3).toISOString().slice(0, 10), letto_il: ieri }]);
    await problema(id2, sito2, null, "prove_visibili");
    await decidiScheda(id2, true, { chi: "alessio" });
    const p2 = (await leggiScheda(id2)).personaId!;
    await interazione(p2, "COMMENTO", 30, "https://www.instagram.com/p/prova-5");
    await stato(id2, "CHIUSA", "D bis. Commentato 30 giorni fa, nessun segno → chiusa per silenzio");
  }

  console.log(righe.join("\n"));
  console.log(`\n${errori ? `${errori} CONTROLLI FALLITI` : "Tutti i controlli passati."}`);
  // TIENI=1: lascia le aziende di prova per guardare la bacheca (si cancellano al giro dopo).
  if (!process.env.TIENI) await pulisci();
  await db.$disconnect();
  process.exit(errori ? 1 : 0);
}

async function pulisci() {
  const leads = await db.lead.findMany({ where: { name: { startsWith: "PROVA SCENARIO" } }, select: { id: true } });
  const ids = leads.map((l) => l.id);
  await db.persona.deleteMany({ where: { OR: [{ leadId: { in: ids } }, { nome: "Mario Prova" }, { nome: { startsWith: "Pagina di PROVA SCENARIO" } }] } });
  await db.schedaAzienda.deleteMany({ where: { leadId: { in: ids } } });
  await db.lead.deleteMany({ where: { id: { in: ids } } });
}

main().catch(async (e) => {
  console.log(righe.join("\n"));
  console.error("\nERRORE:", e instanceof Error ? e.message : e);
  await pulisci().catch(() => null);
  await db.$disconnect();
  process.exit(1);
});
