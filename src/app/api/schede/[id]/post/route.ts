import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { avviaLetture, lettureInCorso } from "@/lib/schede/post-server";
import { rispostaErrore } from "../../_errore";

/**
 * POST /api/schede/[id]/post — v3.158: il CRM legge gli ultimi post e scrive i commenti. Corpo: { url? }.
 * Con url legge quel profilo (appena segnato «Pubblica», o «Riprova»); senza, quelli da rileggere. Non aspetta la fine:
 * risponde con le letture in corso, la pagina rilegge la scheda finché finiscono.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const { id } = await params;
    const b = await req.json().catch(() => ({}));
    const avviate = await avviaLetture(id, typeof b.url === "string" ? b.url : null);
    return NextResponse.json({ avviate, letture: lettureInCorso(id) });
  } catch (err) {
    return rispostaErrore("leggi i post", err);
  }
}
