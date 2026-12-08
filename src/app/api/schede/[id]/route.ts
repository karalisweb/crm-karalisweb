import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { aggiornaScheda, elencoDifettiRisolti, leggiScheda } from "@/lib/schede/server";
import { rispostaErrore } from "../_errore";

/** GET /api/schede/[id] — tutta la scheda con lo stato calcolato, e i casi studio con i difetti risolti. PUT — aggiorna una sezione: { sezione, dati }. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const { id } = await params;
    const [scheda, casi] = await Promise.all([leggiScheda(id), elencoDifettiRisolti()]);
    return NextResponse.json({ scheda, casi });
  } catch (err) {
    return rispostaErrore("leggi la scheda", err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const { id } = await params;
    const b = await req.json().catch(() => ({}));
    const dati = b.dati && typeof b.dati === "object" ? b.dati : {};
    return NextResponse.json(await aggiornaScheda(id, String(b.sezione ?? ""), dati, "alessio"));
  } catch (err) {
    return rispostaErrore("aggiorna la scheda", err);
  }
}
