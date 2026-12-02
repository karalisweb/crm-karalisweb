import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { oggiAcquisizione } from "@/lib/acquisizione/server";
import { rispostaErrore } from "../_errore";

/** GET /api/acquisizione/oggi — la coda "Passi di oggi", chi aspetta una risposta e il contatore della settimana. */
export async function GET() {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await oggiAcquisizione());
  } catch (err) {
    return rispostaErrore("coda di oggi", err);
  }
}
