import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { salvaDifettoRisolto } from "@/lib/schede/server";
import { rispostaErrore } from "../_errore";

/** POST /api/schede/difetti — salva cosa ha risolto un caso studio: { id?, casoStudioId, voce, difetto, risultato, soluzione?, fonte?, attivo? }. */
export async function POST(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    const r = await salvaDifettoRisolto({
      id: b.id || null,
      casoStudioId: String(b.casoStudioId ?? ""),
      voce: String(b.voce ?? ""),
      difetto: String(b.difetto ?? ""),
      risultato: String(b.risultato ?? ""),
      soluzione: b.soluzione ?? null,
      fonte: b.fonte ?? null,
      attivo: b.attivo !== false,
    });
    return NextResponse.json(r);
  } catch (err) {
    return rispostaErrore("salva il difetto risolto", err);
  }
}
