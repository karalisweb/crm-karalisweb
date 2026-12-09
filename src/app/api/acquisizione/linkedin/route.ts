import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { linkedinDiOggi } from "@/lib/acquisizione/server";
import { rispostaErrore } from "../_errore";

/** GET /api/acquisizione/linkedin — Sviluppo LinkedIn (v3.157): ogni persona con le risposte e le tre tappe con la data. */
export async function GET() {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await linkedinDiOggi());
  } catch (err) {
    return rispostaErrore("Sviluppo LinkedIn", err);
  }
}
