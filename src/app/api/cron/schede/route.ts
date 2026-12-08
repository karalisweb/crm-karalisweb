import { NextRequest, NextResponse } from "next/server";
import { giroSchede } from "@/lib/schede/catena";

/**
 * POST /api/cron/schede — un giro della catena delle schede azienda (v3.146): ricerca, analisi, titolare,
 * approvazione, primo messaggio (feriali 9-18, max 5 al giorno), risposte. `?prova=1` fa tutto tranne mandare le
 * mail. Protetto da CRON_SECRET. Crontab: ogni ora dalle 8 alle 18 nei feriali.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  if (!expected || request.headers.get("authorization") !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const prova = request.nextUrl.searchParams.get("prova") === "1";
  try {
    const g = await giroSchede(new Date(), { prova });
    console.log("[schede]", JSON.stringify({ nuove: g.nuoveSchede, analizzate: g.analizzate.length, titolari: g.titolari.length, approvate: g.approvate, contattate: g.contattate.length, risposte: g.risposte, errori: g.errori.length }));
    return NextResponse.json({ success: true, ...g });
  } catch (error) {
    console.error("[schede] giro fallito:", error);
    return NextResponse.json({ success: false, passo: "giro schede", error: error instanceof Error ? error.message : String(error), ora: new Date().toISOString() }, { status: 500 });
  }
}
