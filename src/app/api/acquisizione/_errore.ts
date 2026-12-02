import { NextResponse } from "next/server";
import { ErroreAcquisizione } from "@/lib/acquisizione/server";

/** Errore completo e copiabile (regola del progetto): passo, messaggio, dettaglio, ora. */
export function rispostaErrore(passo: string, err: unknown) {
  if (err instanceof ErroreAcquisizione) return NextResponse.json({ passo, error: err.message, ora: new Date().toISOString() }, { status: err.status });
  console.error(`[acquisizione] ${passo}:`, err);
  return NextResponse.json(
    { passo, error: "Errore interno", dettaglio: err instanceof Error ? err.message : String(err), ora: new Date().toISOString() },
    { status: 500 },
  );
}
