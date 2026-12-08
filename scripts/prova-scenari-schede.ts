/**
 * Prova dei 4 casi della catena delle schede, dall'inizio alla fine, con le stesse funzioni dell'app (niente AI, niente
 * rete: quello che farebbero gli agenti si scrive come lo scriverebbero loro). Solo sulla COPIA locale:
 *   DATABASE_URL=postgresql://alessioloi@localhost:5432/sales_app_copia npx tsx scripts/prova-scenari-schede.ts
 * Crea aziende "PROVA SCENARIO …", controlla ogni stato e alla fine le cancella.
 */
import { db } from "../src/lib/db";
import { chiaveInterazione, type Tipo } from "../src/lib/acquisizione/stato";
import { aggiornaScheda, aggiungiPasso, creaScheda, decidiScheda, leggiScheda, listaDelMattinoSchede, titolariDaScaldare } from "../src/lib/schede/server";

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

/** Punti 1 e 2 come li fanno Ricercatore e Analista: la scheda, l'osservazione con la fonte, il problema abbinato. */
async function trovataEAnalizzata(n: number, difettoId: string, voce: string) {
  const sito = `https://prova-scenario-${n}.example.it`;
  const { id } = await creaScheda({ nome: `PROVA SCENARIO ${n}`, sito, settore: "Ditta specializzata in piscine", chi: "ricercatore" });
  await stato(id, "TROVATA", "1. Trovata dal Ricercatore");
  await aggiornaScheda(id, "osservazione", { voce, esito: "difetto", dettaglio: "Chi siamo dice solo «il nostro staff qualificato»", fonte: `${sito}/chi-siamo`, letto_il: ieri }, "analista");
  await aggiornaScheda(id, "analisi", { difetto: "Nella pagina Chi siamo c'è scritto solo «il nostro staff qualificato», nessun nome.", soluzione: "I nomi delle persone nella pagina Chi siamo.", difetto_risolto_id: difettoId }, "analista");
  await aggiungiPasso(id, "ANALIZZATA", { chi: "analista" });
  await stato(id, "ANALIZZATA", "2. Problema già risolto da un caso studio");
  return { id, sito };
}

async function titolare(id: string, sito: string, social: Record<string, unknown>[], dueFonti = true) {
  await aggiornaScheda(id, "titolare", {
    nome: "Mario Prova",
    ruolo: "Titolare",
    fonti: [{ url: `${sito}/chi-siamo`, cosa: "sito dell'azienda", letto_il: ieri }, ...(dueFonti ? [{ url: "https://it.linkedin.com/in/mario-prova", cosa: "profilo LinkedIn", letto_il: ieri }] : [])],
    social,
  }, "investigatore");
  await aggiungiPasso(id, dueFonti ? "TITOLARE_DUE_FONTI" : "TITOLARE_UNA_FONTE", { chi: "investigatore" });
}

async function main() {
  const dr = await db.difettoRisolto.findFirst({ where: { attivo: true, risultato: { not: "" }, casoStudio: { stato: "ATTIVO" } }, select: { id: true, voce: true } });
  if (!dr) throw new Error("Nessun difetto risolto attivo nella copia locale.");
  await pulisci();

  // ── A. Titolare che si trova, attivo su LinkedIn: fino alla call ──
  righe.push("\nA. Titolare che si trova, attivo sui social → fino alla call");
  {
    const { id, sito } = await trovataEAnalizzata(1, dr.id, dr.voce);
    await titolare(id, sito, [{ social: "linkedin", url: "https://it.linkedin.com/in/mario-prova", di: "titolare", ultimo_post: fa(10).toISOString().slice(0, 10), letto_il: ieri }]);
    await stato(id, "TITOLARE_TROVATO", "3. Titolare con due fonti");
    const lista = await listaDelMattinoSchede();
    righe.push(`   ${lista.voci.some((v) => v.schedaId === id && v.tipo === "APPROVARE") ? "OK " : "NO "} nella lista del mattino: «Approvare»`);
    const s = await decidiScheda(id, true, { chi: "alessio" });
    righe.push(`   OK  4. Alessio dice sì → ${s.nome}`);
    const p = (await leggiScheda(id)).personaId!;
    righe.push(`   ${(await titolariDaScaldare()).some((x) => x.id === id) ? "OK " : "NO "} 5. Nei giri dei commenti (profili_da_controllare)`);
    await interazione(p, "COMMENTO", 3, "https://www.linkedin.com/feed/update/prova-1");
    await stato(id, "IN_RISCALDAMENTO", "5. Alessio commenta un suo post");
    await interazione(p, "RISPOSTA_A_COMMENTO", 2, "https://www.linkedin.com/feed/update/prova-1");
    await stato(id, "PRONTA_CONTATTO", "5. Il titolare risponde al commento");
    await aggiornaScheda(id, "contatto", { bozza_messaggio: "Buongiorno Mario, … https://calendar.app.google/x  Alessio" }, "bozza_messaggio_scheda");
    righe.push("   OK  6. Il CRM prepara la bozza (qui scritta a mano: in produzione la scrive l'AI)");
    await interazione(p, "RICHIESTA_CALL", 1);
    await stato(id, "CONTATTATA", "6. Alessio manda il messaggio («Messaggio mandato»)");
    await interazione(p, "CALL_PRENOTATA", 0);
    await stato(id, "CALL_FISSATA", "6. Prenota la call (calendario o «Call fissata»)");
  }

  // ── B. Titolare che non si trova ──
  righe.push("\nB. Titolare che non si trova");
  {
    const { id } = await trovataEAnalizzata(2, dr.id, dr.voce);
    await aggiungiPasso(id, "SCARTATA", { chi: "investigatore", motivo: "SENZA_TITOLARE", nota: "Cercato sul sito e su Google e LinkedIn." });
    await stato(id, "SCARTATA", "3. Nessuna fonte → scartata con il motivo");
    let rifiutato = false;
    try {
      await decidiScheda(id, true);
    } catch {
      rifiutato = true;
    }
    righe.push(`   ${rifiutato ? "OK " : "NO "} non si può più approvare né contattare`);
    if (!rifiutato) errori++;
  }

  // ── C. Titolare che si trova ma poco presente (LinkedIn fermo, Facebook dell'azienda vuoto) ──
  righe.push("\nC. Titolare che si trova ma poco presente sui social (LinkedIn e Meta)");
  {
    const { id, sito } = await trovataEAnalizzata(3, dr.id, dr.voce);
    await titolare(id, sito, [
      { social: "linkedin", url: "https://it.linkedin.com/in/mario-prova-3", di: "titolare", letto_il: ieri },
      { social: "facebook", url: "https://www.facebook.com/provascenario3", di: "azienda", letto_il: ieri },
    ]);
    await decidiScheda(id, true, { chi: "alessio" });
    await stato(id, "IN_RISCALDAMENTO", "4. Sì → profili ancora da guardare: si prova a scaldare");
    await aggiornaScheda(id, "social", {
      social: [
        { social: "linkedin", url: "https://it.linkedin.com/in/mario-prova-3", di: "titolare", ultimo_post: fa(240).toISOString().slice(0, 10), letto_il: ieri },
        { social: "facebook", url: "https://www.facebook.com/provascenario3", di: "azienda", controllato: true, letto_il: ieri },
      ],
    }, "giro commenti");
    await stato(id, "VIA_BNI", "5. Il giro dei commenti segna: LinkedIn fermo da 8 mesi, Facebook senza post");
    righe.push(`   ${(await titolariDaScaldare()).some((x) => x.id === id) ? "NO " : "OK "} esce dai giri dei commenti`);
  }

  // ── D. Titolare che non posta, ma la sua azienda sì: si commentano i post dell'azienda ──
  righe.push("\nD. Titolare a cui si commentano i post (suoi e/o dell'azienda)");
  {
    const { id, sito } = await trovataEAnalizzata(4, dr.id, dr.voce);
    await titolare(id, sito, [
      { social: "linkedin", url: "https://it.linkedin.com/in/mario-prova-4", di: "titolare", controllato: true, letto_il: ieri },
      { social: "instagram", url: "https://www.instagram.com/provascenario4", di: "azienda", ultimo_post: fa(5).toISOString().slice(0, 10), letto_il: ieri },
    ], false);
    await stato(id, "DA_VERIFICARE", "3. Titolare con una fonte sola → lo verifica Alessio");
    await aggiungiPasso(id, "TITOLARE_CONFERMATO", { chi: "alessio" });
    await stato(id, "TITOLARE_TROVATO", "3. Alessio conferma il profilo");
    await decidiScheda(id, true, { chi: "alessio" });
    const p = (await leggiScheda(id)).personaId!;
    await stato(id, "IN_RISCALDAMENTO", "4. Sì → il titolare non posta, l'Instagram dell'azienda sì: si scalda");
    await interazione(p, "COMMENTO", 4, "https://www.instagram.com/p/prova-4");
    await interazione(p, "MI_PIACE_RICEVUTO", 2, "https://www.instagram.com/p/prova-4");
    await stato(id, "PRONTA_CONTATTO", "5. Commento a un post dell'azienda, il titolare mette mi piace");

    // Variante: nessun segno per 4 settimane dopo il primo commento → chiusa per silenzio.
    const { id: id2, sito: sito2 } = await trovataEAnalizzata(5, dr.id, dr.voce);
    await titolare(id2, sito2, [{ social: "instagram", url: "https://www.instagram.com/provascenario5", di: "azienda", ultimo_post: fa(3).toISOString().slice(0, 10), letto_il: ieri }]);
    await decidiScheda(id2, true, { chi: "alessio" });
    const p2 = (await leggiScheda(id2)).personaId!;
    await interazione(p2, "COMMENTO", 30, "https://www.instagram.com/p/prova-5");
    await stato(id2, "CHIUSA", "D bis. Commentato 30 giorni fa, nessun segno → chiusa per silenzio");
  }

  console.log(righe.join("\n"));
  console.log(`\n${errori ? `${errori} CONTROLLI FALLITI` : "Tutti i controlli passati."}`);
  await pulisci();
  await db.$disconnect();
  process.exit(errori ? 1 : 0);
}

async function pulisci() {
  const leads = await db.lead.findMany({ where: { name: { startsWith: "PROVA SCENARIO" } }, select: { id: true } });
  const ids = leads.map((l) => l.id);
  await db.persona.deleteMany({ where: { OR: [{ leadId: { in: ids } }, { nome: "Mario Prova" }] } });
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
