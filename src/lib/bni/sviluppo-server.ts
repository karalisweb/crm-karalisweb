/**
 * v3.159 Sviluppo BNI: carica i dati della pagina (richieste, 121 fissati, 121 fatti, referenze) e registra le
 * referenze segnate da Alessio. Le regole stanno in sviluppo.ts (pure, testate).
 */
import { db } from "@/lib/db";
import { testoFollowup121 } from "@/lib/agents/bni";
import { presentato } from "@/lib/agents/motore";
import { contaFasi, daSegnare, dividiRichieste, messaggioReferenza, referenzeAperte, RIPRESA_121, type Fatto121, type Referenza, type Richiesta } from "./sviluppo";

const chiDi = (m: { profession: string | null; chapter: string | null }) => [m.profession, m.chapter].filter(Boolean).join(" · ");

export async function sviluppoBni(oggi = new Date()) {
  const ieri = new Date(oggi.getTime() - 86400_000);
  const [voci, fissati, uni, presentazioni, daFarsiPresentare, rubrica] = await Promise.all([
    db.approvalItem.findMany({
      where: { kind: "MESSAGGIO_BNI", status: { in: ["IN_ATTESA", "APPROVATO"] }, createdAt: { gt: new Date(oggi.getTime() - 60 * 86400_000) }, bniMembroId: { not: null } },
      orderBy: { createdAt: "desc" },
      select: { id: true, status: true, createdAt: true, decidedAt: true, payload: true, bniMembro: { select: { id: true, name: true, profession: true, chapter: true, phone: true, next121At: true, conosciutoAt: true, isCustomer: true, _count: { select: { oneToOnes: true } } } } },
      take: 300,
    }),
    db.bniMembro.findMany({
      where: { next121At: { gte: ieri } },
      orderBy: { next121At: "asc" },
      select: { id: true, name: true, profession: true, chapter: true, phone: true, next121At: true },
      take: 50,
    }),
    db.oneToOne.findMany({
      orderBy: { date: "desc" },
      select: { id: true, date: true, referenzeChiuseAt: true, membro: { select: { id: true, name: true, profession: true, chapter: true } } },
    }),
    db.bniPresentazione.findMany({
      where: { stato: "PRESENTATO" },
      select: { id: true, nome: true, ruolo: true, azienda: true, telefono: true, presentatoAt: true, contattataAt: true, incontroAt: true, clienteAt: true, leadId: true, membro: { select: { id: true, name: true } } },
    }),
    db.bniPresentazione.count({ where: { stato: { in: ["DA_CHIEDERE", "CHIESTA"] } } }),
    db.bniMembro.count({ where: { status: "ATTIVO" } }),
  ]);

  // Una richiesta per membro (la più recente), solo per chi non conosci ancora e non ha il 121 fissato.
  const viste = new Set<string>();
  const richieste: Richiesta[] = [];
  for (const v of voci) {
    const m = v.bniMembro;
    if (!m || viste.has(m.id)) continue;
    viste.add(m.id);
    const conosciuto = !!m.conosciutoAt || m._count.oneToOnes > 0 || m.isCustomer;
    const fissato = !!m.next121At && m.next121At > ieri;
    if (conosciuto || fissato) continue;
    const p = (v.payload ?? {}) as { messaggio?: string; telefono?: string | null; followupAt?: string };
    richieste.push({
      voceId: v.id,
      membroId: m.id,
      nome: m.name,
      chi: chiDi(m),
      telefono: m.phone ?? p.telefono ?? null,
      messaggio: p.messaggio ?? "",
      followup: testoFollowup121(m.name),
      mandataIl: v.status === "APPROVATO" ? (v.decidedAt ?? v.createdAt) : null,
      followupAt: v.status === "APPROVATO" && p.followupAt ? new Date(p.followupAt) : null,
    });
  }
  const divise = dividiRichieste(richieste, oggi);

  // L'ultimo 121 di ogni membro, con le referenze segnate per lui.
  const perMembro = new Map<string, number>();
  for (const p of presentazioni) perMembro.set(p.membro.id, (perMembro.get(p.membro.id) ?? 0) + 1);
  const ultimi = new Map<string, Fatto121>();
  for (const u of uni) {
    if (ultimi.has(u.membro.id)) continue;
    ultimi.set(u.membro.id, { oneToOneId: u.id, membroId: u.membro.id, nome: u.membro.name, chi: chiDi(u.membro), data: u.date, referenze: perMembro.get(u.membro.id) ?? 0, chiuso: !!u.referenzeChiuseAt });
  }
  const segnare = daSegnare([...ultimi.values()].filter((f) => f.data <= oggi));

  const referenze: (Referenza & { leadId: string | null; messaggio: string })[] = presentazioni.map((p) => ({
    id: p.id,
    nome: p.nome,
    azienda: p.azienda ?? (p.ruolo?.split(" · ").pop() || null),
    telefono: p.telefono,
    membro: p.membro.name,
    ricevutaIl: p.presentatoAt,
    contattataIl: p.contattataAt,
    callIl: p.incontroAt,
    clienteIl: p.clienteAt,
    leadId: p.leadId,
    messaggio: messaggioReferenza(p.nome, p.membro.name),
  }));
  const aperte = referenzeAperte(referenze) as typeof referenze;

  return {
    inPausa: oggi < RIPRESA_121,
    fasi: contaFasi({ richieste: divise, fissati: fissati.filter((f) => f.next121At! >= oggi).length, fatti: ultimi.size, segnare: segnare.length, referenze }, oggi),
    richieste: divise,
    fissati: fissati.map((f) => ({ membroId: f.id, nome: f.name, chi: chiDi(f), quando: f.next121At!, telefono: f.phone })),
    segnare,
    referenze: aperte,
    resto: { rubrica, daFarsiPresentare, clienti: referenze.length - aperte.length },
  };
}

/** Alessio segna una referenza ricevuta al 121: entra come presentazione PRESENTATO e la sua azienda nel CRM. */
export async function aggiungiReferenza(n: { membroId: string; nome: string; azienda?: string | null; telefono?: string | null }, oggi = new Date()): Promise<{ id: string; leadId: string | null }> {
  const nome = n.nome.trim();
  const azienda = n.azienda?.trim() || null;
  const telefono = n.telefono?.trim() || null;
  const membro = await db.bniMembro.findUnique({ where: { id: n.membroId }, select: { id: true } });
  if (!membro) throw new Error("Membro non trovato");
  const p = await db.bniPresentazione.create({
    data: { membroId: membro.id, nome: nome || azienda || "Referenza", ruolo: azienda, azienda, telefono, stato: "PRESENTATO", presentatoAt: oggi, perche: "Referenza ricevuta al 121" },
    select: { id: true },
  });
  const leadId = await presentato(p.id, oggi);
  const ultimo = await db.oneToOne.findFirst({ where: { membroId: membro.id }, orderBy: { date: "desc" }, select: { id: true } });
  if (ultimo) await db.oneToOne.update({ where: { id: ultimo.id }, data: { referralsCount: { increment: 1 } } });
  return { id: p.id, leadId };
}

/** Le referenze di questo 121 sono tutte segnate (o non ce ne sono). */
export async function chiudiReferenze(oneToOneId: string, oggi = new Date()): Promise<void> {
  await db.oneToOne.update({ where: { id: oneToOneId }, data: { referenzeChiuseAt: oggi } });
}
