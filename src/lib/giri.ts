/**
 * Il segno di ogni giro automatico (v3.163): una riga al giorno in agent_runs per ogni lavoro, con agent «giro:<nome>».
 * Serve alla mail delle 6 per dire cosa non è partito. Non ferma mai il lavoro: se il segno non si scrive, si va avanti.
 */
import { db } from "@/lib/db";
import { mezzanotteRoma } from "@/lib/agents/bni-regole";
import { GIRI_SERVER, giriSaltati, leggiGiriCommenti, type GiriCommenti, type GiroServer } from "./giri-regole";

const COPIA = "copia";
const agente = (nome: string) => `giro:${nome}`;
const giornoRoma = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
const DUE_SETTIMANE = 14 * 86_400_000;
/** Prima di quest'ora una copia è quella delle 7:30, o quella in ritardo della sera prima: i giri di oggi non sono ancora finiti. */
const ORA_DELLA_COPIA = 16;

async function segna(nome: string, input: object, adesso: Date): Promise<void> {
  const id = `giro:${nome}:${giornoRoma(adesso)}`;
  const dati = { input, finishedAt: adesso };
  await db.agentRun.upsert({
    where: { id },
    create: { id, agent: agente(nome), status: "FATTO", attempts: 1, queuedAt: adesso, startedAt: adesso, ...dati },
    update: { attempts: { increment: 1 }, ...dati },
  });
}

/** Fa il lavoro e ne lascia il segno, anche quando va in errore (l'errore prosegue com'era). */
export async function conSegno<T>(nome: GiroServer, lavoro: () => Promise<T>): Promise<T> {
  const scrivi = async (riuscito: boolean, errore?: string) => {
    try {
      const adesso = new Date();
      const oggi = await db.agentRun.findUnique({ where: { id: `giro:${nome}:${giornoRoma(adesso)}` }, select: { input: true } });
      const giaRiuscito = (oggi?.input as { riuscito?: boolean } | null)?.riuscito === true;
      await segna(nome, { riuscito: riuscito || giaRiuscito, ...(errore && { ultimoErrore: errore.slice(0, 300) }) }, adesso);
    } catch (e) {
      console.error(`[giri] segno di ${nome} non scritto:`, e);
    }
  };
  try {
    const r = await lavoro();
    await scrivi(true);
    return r;
  } catch (e) {
    await scrivi(false, e instanceof Error ? e.message : String(e));
    throw e;
  }
}

/** La copia della sera è arrivata, con i giri dei commenti che ha visto nell'artifact. */
export async function segnaCopia(giri: unknown, adesso = new Date()): Promise<void> {
  await segna(COPIA, { giri: leggiGiriCommenti(giri) }, adesso).catch((e) => console.error("[giri] segno della copia non scritto:", e));
}

/** Le righe per la mail: cosa ieri non è partito. */
export async function giriSaltatiIeri(adesso = new Date()): Promise<string[]> {
  const oggi = mezzanotteRoma(adesso);
  const inizioIeri = mezzanotteRoma(adesso, -1);
  const nomi = [...(Object.keys(GIRI_SERVER) as GiroServer[]), COPIA];
  const righe = await db.agentRun.findMany({
    where: { agent: { in: nomi.map(agente) }, queuedAt: { gte: new Date(inizioIeri.getTime() - DUE_SETTIMANE), lt: oggi } },
    select: { agent: true, queuedAt: true, finishedAt: true, input: true },
  });
  const di = (nome: string) => {
    const sue = righe.filter((r) => r.agent === agente(nome));
    return { ieri: sue.filter((r) => r.queuedAt >= inizioIeri), prima: sue.some((r) => r.queuedAt < inizioIeri) };
  };
  const server = Object.fromEntries(
    (Object.keys(GIRI_SERVER) as GiroServer[]).map((k) => {
      const x = di(k);
      return [k, { ieri: x.ieri.length > 0, prima: x.prima, tuttiInErrore: x.ieri.length > 0 && x.ieri.every((r) => (r.input as { riuscito?: boolean } | null)?.riuscito === false) }];
    }),
  ) as Record<GiroServer, { ieri: boolean; prima: boolean; tuttiInErrore: boolean }>;
  const dopoLe = inizioIeri.getTime() + ORA_DELLA_COPIA * 3_600_000;
  const sera = di(COPIA).ieri.filter((r) => (r.finishedAt?.getTime() ?? 0) >= dopoLe);
  const giri: GiriCommenti[] = sera.flatMap((r) => leggiGiriCommenti((r.input as { giri?: unknown } | null)?.giri));
  return giriSaltati({ ieri: giornoRoma(inizioIeri), server, copia: { ieri: sera.length > 0, giri } });
}
