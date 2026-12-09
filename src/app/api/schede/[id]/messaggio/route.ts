import { NextRequest, NextResponse } from "next/server";
import { requireSession, enforceUserRateLimit } from "@/lib/api-auth";
import { preparaMessaggioSocial } from "@/lib/schede/catena";
import { rispostaErrore } from "../../_errore";

/** POST /api/schede/[id]/messaggio — v3.160: «Un altro» nella scheda «Social fermi»: il CRM riscrive il messaggio con 3 idee diverse. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  const limited = enforceUserRateLimit("messaggio-social", gate.userId, 20, 10 * 60_000);
  if (limited) return limited;
  try {
    const { id } = await params;
    const testo = await preparaMessaggioSocial(id, new Date(), true);
    return NextResponse.json({ ok: true, testo });
  } catch (err) {
    return rispostaErrore("riscrivi il messaggio", err);
  }
}
