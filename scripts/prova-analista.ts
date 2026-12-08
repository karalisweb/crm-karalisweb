/**
 * Prova dell'Analista (Fase 2) su aziende già nel CRM, SENZA scrivere niente: legge i siti, chiede all'AI e
 * applica le regole. Stampa il risultato in JSON. Uso (sul server, dove c'è la chiave AI):
 *   npx tsx scripts/prova-analista.ts https://sito1.it https://sito2.it ... > risultati.json
 */
import { db } from "../src/lib/db";
import { analizzaSito, controlliLeggibili, difettiDaControllare } from "../src/lib/schede/analista";
import { soluzioneDi } from "../src/lib/schede/analista-regole";

async function main() {
  const siti = process.argv.slice(2);
  const difetti = await difettiDaControllare();
  const out = [];
  for (const sito of siti) {
    const lead = await db.lead.findFirst({
      where: { website: sito },
      select: { name: true, website: true, category: true, address: true, googleRating: true, googleReviewsCount: true },
    });
    if (!lead?.website) {
      out.push({ sito, errore: "non trovata nel CRM" });
      continue;
    }
    try {
      const a = await analizzaSito({ ...lead, website: lead.website, googleRating: lead.googleRating == null ? null : Number(lead.googleRating) }, difetti);
      out.push({
        azienda: lead.name,
        sito,
        categoria: lead.category,
        pagineLette: a.pagine.map((p) => p.url),
        abbinato: a.abbinamento ? { caso: a.abbinamento.difetto.azienda, voce: a.abbinamento.difetto.voce, difetto: a.abbinamento.controllo.frase, soluzione: soluzioneDi(a.abbinamento), citazione: a.abbinamento.controllo.citazione, pagina: a.abbinamento.pagina } : null,
        sitoBucato: a.compromesso,
        controlli: controlliLeggibili(a),
        costCents: a.costCents,
      });
    } catch (e) {
      out.push({ azienda: lead.name, sito, errore: e instanceof Error ? e.message : String(e) });
    }
    console.error(`fatto: ${sito}`);
  }
  console.log(JSON.stringify(out, null, 2));
  await db.$disconnect();
}
main();
