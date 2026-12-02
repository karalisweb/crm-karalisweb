import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { scartaBozza } from "@/lib/acquisizione/server";
import { rispostaErrore } from "../_errore";

/** POST /api/acquisizione/bozza — { bozzaId }: la bozza del commento non va bene, si scarta. */
export async function POST(req: NextRequest) {
  const gate = await requireSession();
  if (!gate.ok) return gate.response;
  try {
    const b = await req.json().catch(() => ({}));
    await scartaBozza(String(b.bozzaId ?? ""));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return rispostaErrore("scarta la bozza", err);
  }
}
