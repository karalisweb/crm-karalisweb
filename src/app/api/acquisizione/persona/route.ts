import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { aggiungiPersona } from "@/lib/acquisizione/server";
import { rispostaErrore } from "../_errore";

/** POST /api/acquisizione/persona — una persona nuova nel flusso (a mano, finché non arriva l'agente Ricerca). */
export async function POST(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    const grado = b.gradoLinkedin != null && b.gradoLinkedin !== "" ? Number(b.gradoLinkedin) : null;
    return NextResponse.json(
      await aggiungiPersona({
        nome: String(b.nome ?? ""),
        ruolo: b.ruolo ?? null,
        aziendaNome: b.aziendaNome ?? null,
        linkedinUrl: b.linkedinUrl ?? null,
        facebookUrl: b.facebookUrl ?? null,
        instagramUrl: b.instagramUrl ?? null,
        socialPrincipale: b.socialPrincipale ?? null,
        gradoLinkedin: grado,
        fonte: "altro",
      }),
    );
  } catch (err) {
    return rispostaErrore("aggiungi la persona", err);
  }
}
