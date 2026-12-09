/**
 * Le aziende pronte a diventare schede (v3.156): trovate con le chiavi dei casi studio attivi, con il sito, libere
 * (fuori dagli stadi chiusi, senza scheda, senza persone, senza lavorazione). Le usa il Ricercatore delle schede per
 * scegliere, e la ricerca di aziende nuove per sapere quando fermarsi (ce ne sono già abbastanza in attesa).
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const STADI_FUORI = ["NON_TARGET", "CLIENTE", "PERSO", "ARCHIVIATO"] as const;

/** Oltre queste aziende libere in attesa la ricerca di aziende nuove si ferma: bastano per qualche giorno. */
export const AZIENDE_LIBERE_MAX = 150;

export const FILTRO_LIBERE: Prisma.RitrovamentoWhereInput = {
  chiave: { casoStudio: { stato: "ATTIVO" } },
  lead: {
    website: { not: null },
    pipelineStage: { notIn: [...STADI_FUORI] },
    unsubscribed: false,
    scheda: null,
    persone: { none: {} },
    lavorazione: null,
  },
};

/** Quante aziende libere aspettano di diventare una scheda. */
export async function aziendeLibere(): Promise<number> {
  const r = await db.ritrovamento.findMany({ where: FILTRO_LIBERE, select: { leadId: true }, distinct: ["leadId"] });
  return r.length;
}
