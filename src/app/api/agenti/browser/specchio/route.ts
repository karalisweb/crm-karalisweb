import { NextResponse } from "next/server";
import { segnaCopia } from "@/lib/giri";
import { specchioDaArtifact, type DatiArtifact } from "@/lib/acquisizione/specchio";

/**
 * POST /api/agenti/browser/specchio — la copia dall'artifact «Commenti LinkedIn» al CRM (v3.142), alle 7:30 e alle 21:30.
 * Body: { persone: [...], post: [...], linkedin: { conns, subs }, fai: boolean }
 * `giri` (v3.163): [{ giorno, mattina, pomeriggio }], i giri dei commenti visti nell'artifact, per la mail delle 6 (solo nella copia della sera).
 * Con fai=false dice solo cosa entrerebbe. Protetto da AGENTI_BROWSER_KEY (middleware), come la coda degli agenti.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DatiArtifact & { fai?: boolean; giri?: unknown };
    if (!Array.isArray(body.persone) || !Array.isArray(body.post)) {
      return NextResponse.json({ error: "Servono persone e post (array)" }, { status: 400 });
    }
    const esito = await specchioDaArtifact(body, body.fai === true);
    if (body.fai === true) await segnaCopia(body.giri);
    return NextResponse.json(esito);
  } catch (err) {
    if (err instanceof SyntaxError) return NextResponse.json({ error: "JSON non valido" }, { status: 400 });
    console.error("[specchio] copia dall'artifact fallita:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Errore interno" }, { status: 500 });
  }
}
