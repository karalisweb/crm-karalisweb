import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireSession } from "@/lib/api-auth";
import { aggiungiReferenza, chiudiReferenze, sviluppoBni } from "@/lib/bni/sviluppo-server";

/** GET /api/bni/sviluppo — v3.159: la pagina Sviluppo BNI (fasi, richieste, 121 fissati, referenze da segnare e da contattare). */
export async function GET() {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  return NextResponse.json(await sviluppoBni());
}

const Azione = z.discriminatedUnion("azione", [
  z.object({ azione: z.literal("referenza"), membroId: z.string().min(1), nome: z.string().max(200).default(""), azienda: z.string().max(200).nullable().optional(), telefono: z.string().max(50).nullable().optional() }),
  z.object({ azione: z.literal("chiudi"), oneToOneId: z.string().min(1) }),
]);

/**
 * POST /api/bni/sviluppo — { azione: "referenza", membroId, nome, azienda?, telefono? } segna una referenza ricevuta
 * (la sua azienda entra nel CRM); { azione: "chiudi", oneToOneId } dice che le referenze di quel 121 sono finite.
 */
export async function POST(request: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const a = Azione.parse(await request.json());
    if (a.azione === "referenza") {
      if (!a.nome.trim() && !a.azienda?.trim()) return NextResponse.json({ error: "Scrivi almeno il nome o l'azienda" }, { status: 400 });
      return NextResponse.json({ success: true, ...(await aggiungiReferenza(a)) });
    }
    await chiudiReferenze(a.oneToOneId);
    return NextResponse.json({ success: true });
  } catch (e) {
    if (e instanceof ZodError) return NextResponse.json({ error: "Dati non validi" }, { status: 400 });
    if (e instanceof Error && e.message === "Membro non trovato") return NextResponse.json({ error: e.message }, { status: 404 });
    throw e;
  }
}
