import { NextResponse } from "next/server";
import { specchioDaArtifact, type DatiArtifact } from "@/lib/acquisizione/specchio";

/**
 * POST /api/agenti/browser/specchio — la copia della sera dall'artifact «Commenti LinkedIn» al CRM (v3.142).
 * Body: { persone: [...], post: [...], linkedin: { conns, subs }, fai: boolean }
 * Con fai=false dice solo cosa entrerebbe. Protetto da AGENTI_BROWSER_KEY (middleware), come la coda degli agenti.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as DatiArtifact & { fai?: boolean };
    if (!Array.isArray(body.persone) || !Array.isArray(body.post)) {
      return NextResponse.json({ error: "Servono persone e post (array)" }, { status: 400 });
    }
    return NextResponse.json(await specchioDaArtifact(body, body.fai === true));
  } catch (err) {
    if (err instanceof SyntaxError) return NextResponse.json({ error: "JSON non valido" }, { status: 400 });
    console.error("[specchio] copia dall'artifact fallita:", err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "Errore interno" }, { status: 500 });
  }
}
