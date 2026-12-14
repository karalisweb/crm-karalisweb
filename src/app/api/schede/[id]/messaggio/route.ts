import { NextRequest, NextResponse } from "next/server";
import { requireSession, enforceUserRateLimit } from "@/lib/api-auth";
import { preparaMail, preparaMessaggioSocial } from "@/lib/schede/catena";
import { leggiScheda } from "@/lib/schede/server";
import { rispostaErrore } from "../../_errore";

/** POST /api/schede/[id]/messaggio — v3.160: «Un altro» nella scheda «Social fermi»: il CRM riscrive il messaggio con 3 idee diverse (o la mail, v3.167). */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  const limited = enforceUserRateLimit("messaggio-social", gate.userId, 20, 10 * 60_000);
  if (limited) return limited;
  try {
    const { id } = await params;
    // v3.167: senza LinkedIn né social vivi è una mail.
    const mail = (await leggiScheda(id)).stato.codice === "DA_SCRIVERE";
    const testo = await (mail ? preparaMail : preparaMessaggioSocial)(id, new Date(), true);
    return NextResponse.json({ ok: true, testo });
  } catch (err) {
    return rispostaErrore("riscrivi il messaggio", err);
  }
}
