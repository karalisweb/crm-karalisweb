import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { caricaConfig, salvaConfig } from "@/lib/acquisizione/server";
import { rispostaErrore } from "../_errore";

/** GET/PUT /api/acquisizione/config — i testi fissi e i limiti del flusso. */
export async function GET() {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await caricaConfig());
  } catch (err) {
    return rispostaErrore("leggi i testi", err);
  }
}

export async function PUT(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    return NextResponse.json(await salvaConfig({ testi: b.testi, limiti: b.limiti }));
  } catch (err) {
    return rispostaErrore("salva i testi", err);
  }
}
