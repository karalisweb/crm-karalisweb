import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { registraInterazione } from "@/lib/acquisizione/server";
import { rispostaErrore } from "../_errore";

/**
 * POST /api/acquisizione/fatto — Alessio ha fatto un passo (o segna una risposta, una call, un'uscita).
 * Corpo: { personaId, tipo, bozzaId?, postUrl?, testo?, esito? }. Il tipo è uno di TIPI (stato.ts).
 */
export async function POST(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    const r = await registraInterazione(
      {
        personaId: String(b.personaId ?? ""),
        tipo: String(b.tipo ?? ""),
        bozzaId: b.bozzaId ? String(b.bozzaId) : null,
        postUrl: b.postUrl ? String(b.postUrl) : null,
        testo: b.testo ? String(b.testo) : null,
        esito: b.esito ? String(b.esito) : null,
        // v3.160: il social su cui Alessio ha mandato il messaggio (LinkedIn o Instagram), se la pagina lo sa.
        ...(["linkedin", "instagram", "facebook", "email", "whatsapp"].includes(String(b.piattaforma ?? "")) && { piattaforma: String(b.piattaforma) }),
        registrataDa: "alessio",
      },
      gate.userId,
    );
    return NextResponse.json(r);
  } catch (err) {
    return rispostaErrore("registra il fatto", err);
  }
}
