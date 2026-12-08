import { NextResponse } from "next/server";
import { ErroreSchede } from "@/lib/schede/server";

/** Errore completo e copiabile (regola del progetto): passo, messaggio, dettaglio, ora. */
export function rispostaErrore(passo: string, err: unknown) {
  if (err instanceof ErroreSchede) return NextResponse.json({ passo, error: err.message, ora: new Date().toISOString() }, { status: err.status });
  console.error(`[schede] ${passo}:`, err);
  return NextResponse.json({ passo, error: "Errore interno", dettaglio: err instanceof Error ? err.message : String(err), ora: new Date().toISOString() }, { status: 500 });
}
