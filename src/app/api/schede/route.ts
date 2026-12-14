import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { creaScheda, elencoDifettiRisolti, listaDelMattinoSchede, schedePerStato } from "@/lib/schede/server";
import { rispostaErrore } from "./_errore";

/**
 * GET /api/schede — le schede azienda per stato (calcolato), la lista del mattino, i casi studio con i difetti risolti.
 * POST /api/schede — crea una scheda (o risponde con quella che c'è già). Corpo: { nome, sito?, partitaIva?, … }.
 */
export async function GET() {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const adesso = new Date();
    const [r, lista, casi] = await Promise.all([schedePerStato(adesso), listaDelMattinoSchede(adesso), elencoDifettiRisolti()]);
    return NextResponse.json({
      totale: r.totale,
      motivi: r.motivi,
      gruppi: r.gruppi.map((g) => ({
        codice: g.codice,
        nome: g.nome,
        schede: g.schede.map(({ s, stato }) => ({
          id: s.id,
          azienda: s.lead.name,
          sito: s.lead.website,
          settore: s.lead.category,
          titolare: s.titolareNome ?? (s.passi.some((x) => x.tipo === "SOLO_AZIENDA") ? (stato.codice === "DA_SCRIVERE" ? "titolare non trovato: si scrive una mail" : "titolare non trovato: si scalda la pagina dell'azienda") : null),
          difetto: s.difetto,
          motivo: stato.motivo,
          nota: stato.nota,
          aggiornata: s.updatedAt,
        })),
      })),
      lista,
      casi,
    });
  } catch (err) {
    return rispostaErrore("carica le schede", err);
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    const num = (v: unknown) => (v == null || v === "" ? null : Number(v));
    const r = await creaScheda({
      nome: String(b.nome ?? ""),
      sito: b.sito ?? null,
      partitaIva: b.partitaIva ?? null,
      indirizzo: b.indirizzo ?? null,
      settore: b.settore ?? null,
      telefono: b.telefono ?? null,
      mapsUrl: b.mapsUrl ?? null,
      voto: num(b.voto),
      recensioni: num(b.recensioni),
      casoStudioId: b.casoStudioId || null,
      chi: "alessio",
    });
    return NextResponse.json(r);
  } catch (err) {
    return rispostaErrore("crea la scheda", err);
  }
}

