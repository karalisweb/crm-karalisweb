import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { aggiungiPasso, decidiScheda } from "@/lib/schede/server";
import { rispostaErrore } from "../../_errore";

/**
 * POST /api/schede/[id]/passo — fa avanzare la scheda, solo se le regole lo ammettono.
 * Corpo: { decisione: "si" | "no" | "conferma_titolare", motivo?, nota? } oppure { tipo, motivo?, nota? }.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const { id } = await params;
    const b = await req.json().catch(() => ({}));
    const opz = { motivo: b.motivo ? String(b.motivo) : null, nota: b.nota ? String(b.nota) : null, chi: "alessio" };
    const stato =
      b.decisione === "si" || b.decisione === "no"
        ? await decidiScheda(id, b.decisione === "si", opz)
        : await aggiungiPasso(id, b.decisione === "conferma_titolare" ? "TITOLARE_CONFERMATO" : String(b.tipo ?? ""), opz);
    return NextResponse.json({ ok: true, stato });
  } catch (err) {
    return rispostaErrore("fai avanzare la scheda", err);
  }
}
