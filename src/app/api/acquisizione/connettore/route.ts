import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { collegamenti, scollega } from "@/lib/connettore/chiavi";
import { PERCORSO_CONNETTORE } from "@/lib/connettore/regole";
import { baseDi } from "@/lib/connettore/risposte";
import { rispostaErrore } from "../_errore";

/** GET /api/acquisizione/connettore — l'indirizzo da incollare in claude.ai e i collegamenti attivi (v3.141). */
export async function GET(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const lista = await collegamenti();
    return NextResponse.json({
      indirizzo: `${baseDi(req)}${PERCORSO_CONNETTORE}`,
      collegamenti: lista.map((c) => ({ id: c.id, nome: c.app.nome, dal: c.createdAt, ultimoUso: c.ultimoUso })),
    });
  } catch (err) {
    return rispostaErrore("leggi i collegamenti", err);
  }
}

/** POST /api/acquisizione/connettore — { scollega: id }: il collegamento non apre più, da subito. */
export async function POST(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    const ok = await scollega(String(b.scollega ?? ""));
    return NextResponse.json({ ok });
  } catch (err) {
    return rispostaErrore("scollega", err);
  }
}
