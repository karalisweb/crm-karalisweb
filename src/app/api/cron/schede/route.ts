import { conSegno } from "@/lib/giri";
import { NextRequest, NextResponse } from "next/server";
import { giroSchede } from "@/lib/schede/catena";

/**
 * POST /api/cron/schede — un giro della catena delle schede azienda: trova le aziende simili ai casi studio, il
 * problema già risolto e il titolare; prepara la bozza del primo messaggio quando il titolare dà un segno. Non approva
 * e non manda niente: decidere, scaldare e mandare sono di Alessio (v3.148). Protetto da CRON_SECRET.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  if (!expected || request.headers.get("authorization") !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const g = await conSegno("schede", () => giroSchede(new Date()));
    console.log("[schede]", JSON.stringify({ nuove: g.nuoveSchede, riprese: g.riprese.length, lette: g.lette.length, indirizzi: g.indirizzi.length, analizzate: g.analizzate.length, titolari: g.titolari.length, bozze: g.bozze.length, risposte: g.risposte, errori: g.errori.length }));
    return NextResponse.json({ success: true, ...g });
  } catch (error) {
    console.error("[schede] giro fallito:", error);
    return NextResponse.json({ success: false, passo: "giro schede", error: error instanceof Error ? error.message : String(error), ora: new Date().toISOString() }, { status: 500 });
  }
}
