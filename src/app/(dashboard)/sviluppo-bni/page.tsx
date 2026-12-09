"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ChevronRight, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErroreBox, type Errore } from "@/components/schede/comuni";
import { linkWhatsApp } from "@/components/agents/voci-cassetta";
import { COSA_CHIEDERE, type Fase } from "@/lib/bni/sviluppo";

/**
 * Sviluppo BNI (v3.159, schermate approvate da Alessio il 9/12): i 4 passi del diagramma — chiedi il 121, fai il 121,
 * segna le referenze, contatta la referenza (poi call e vendita). In alto le fasi con i numeri, sotto «Tocca a te».
 * Regole in src/lib/bni/sviluppo.ts; il resto del mondo BNI (motore 121, capitoli, rubrica) in «Tutto il resto».
 */

type D = string;
interface Richiesta { voceId: string; membroId: string; nome: string; chi: string; telefono: string | null; messaggio: string; followup: string; mandataIl: D | null; followupAt: D | null }
interface Fissato { membroId: string; nome: string; chi: string; quando: D; telefono: string | null }
interface Fatto { oneToOneId: string; membroId: string; nome: string; chi: string; data: D; referenze: number; chiuso: boolean }
interface Referenza { id: string; nome: string; azienda: string | null; telefono: string | null; membro: string; ricevutaIl: D | null; contattataIl: D | null; callIl: D | null; clienteIl: D | null; messaggio: string }
interface Dati {
  inPausa: boolean;
  fasi: Fase[];
  richieste: { daMandare: Richiesta[]; senzaRisposta: Richiesta[]; inAttesa: Richiesta[] };
  fissati: Fissato[];
  segnare: Fatto[];
  referenze: Referenza[];
  resto: { rubrica: number; daFarsiPresentare: number; clienti: number };
}

const giorno = (d: D | null) => (d ? new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "Europe/Rome" }) : "");
const quando = (d: D) => new Date(d).toLocaleString("it-IT", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

async function manda(url: string, metodo: "POST" | "PATCH", corpo: unknown): Promise<Errore | null> {
  try {
    const r = await fetch(url, { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    if (r.ok) return null;
    const d = await r.json().catch(() => ({}));
    return { ...d, error: d.error ?? `Errore ${r.status}`, stato: r.status, passo: url, ora: new Date().toISOString() };
  } catch (e) {
    return { error: "Connessione non riuscita", dettaglio: e instanceof Error ? e.message : String(e), passo: url, ora: new Date().toISOString() };
  }
}

const copia = (testo: string, cosa = "Messaggio copiato") =>
  navigator.clipboard.writeText(testo).then(
    () => toast.success(cosa),
    () => toast.error("Non riesco a copiare: selezionalo e copialo a mano"),
  );

/** Una tappa: verde se fatta (con la data), oro se è quella di adesso. */
function Tappa({ testo, fatta, ora }: { testo: string; fatta?: boolean; ora?: boolean }) {
  const c = fatta ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : ora ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground";
  return <span className={`rounded-md px-2 py-0.5 text-xs ${c}`}>{testo}</span>;
}

/** Una riga: chi, le tappe, (le referenze), i pulsanti. Sul computer in fila, sul telefono una sotto l'altra. */
function Riga({ nome, chi, tappe, extra, azioni, sotto }: { nome: ReactNode; chi: string; tappe: ReactNode; extra?: ReactNode; azioni: ReactNode; sotto?: ReactNode }) {
  return (
    <div className="border-t py-3 grid gap-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] xl:items-center">
      <div className="min-w-0"><div className="font-medium break-words">{nome}</div><div className="text-xs text-muted-foreground break-words">{chi}</div></div>
      <div className="flex flex-wrap gap-1">{tappe}</div>
      <div className="flex flex-wrap gap-1">{extra}</div>
      <div className="flex flex-wrap gap-2 xl:justify-end">{azioni}</div>
      {sotto && <div className="xl:col-span-4">{sotto}</div>}
    </div>
  );
}

function Gruppo({ n, titolo, conta, spiega, aperto = true, children }: { n: number; titolo: string; conta?: number; spiega: string; aperto?: boolean; children: ReactNode }) {
  return (
    <details open={aperto} className="group rounded-xl border bg-card">
      <summary className="flex cursor-pointer select-none list-none items-center gap-2 p-3 font-semibold [&::-webkit-details-marker]:hidden">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pink-600 text-xs text-white">{n}</span>
        {titolo}
        {!!conta && <span className="rounded-full bg-amber-500/15 px-2 text-sm text-amber-700 dark:text-amber-300">{conta}</span>}
        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90" />
      </summary>
      <div className="px-3 pb-3">
        <p className="mb-2 text-sm text-muted-foreground">{spiega}</p>
        {children}
      </div>
    </details>
  );
}

function BottoneWa({ telefono, testo }: { telefono: string | null; testo: string }) {
  const wa = linkWhatsApp(telefono, testo);
  if (!wa) return <Button size="sm" variant="outline" disabled title="Manca il cellulare">Apri WhatsApp</Button>;
  return <Button size="sm" variant="outline" asChild><a href={wa} target="_blank" rel="noreferrer">Apri WhatsApp <ExternalLink className="h-3 w-3" /></a></Button>;
}

export default function SviluppoBniPage() {
  const [d, setD] = useState<Dati | null>(null);
  const [errore, setErrore] = useState<Errore | null>(null);
  const [occupato, setOccupato] = useState(false);
  const [aperti, setAperti] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState<Record<string, { nome: string; azienda: string; telefono: string }>>({});
  const [tutti, setTutti] = useState(false);
  const [date, setDate] = useState<Record<string, string>>({});

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/bni/sviluppo");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErrore({ ...j, error: j.error ?? `Errore ${r.status}`, stato: r.status, passo: "carica la pagina" });
      setD(j);
    } catch (e) {
      setErrore({ error: "Connessione non riuscita", dettaglio: e instanceof Error ? e.message : String(e), passo: "carica la pagina" });
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento
    carica();
  }, [carica]);

  const fai = async (url: string, metodo: "POST" | "PATCH", corpo: unknown, ok: string) => {
    setOccupato(true);
    const e = await manda(url, metodo, corpo);
    setOccupato(false);
    if (e) return setErrore(e), false;
    toast.success(ok);
    setErrore(null);
    await carica();
    return true;
  };

  if (!d) return <div className="space-y-3 p-4">{errore ? <ErroreBox e={errore} chiudi={() => setErrore(null)} pagina="/sviluppo-bni" /> : <><Skeleton className="h-8 w-60" /><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></>}</div>;

  const pronte = d.richieste.daMandare.length + d.richieste.senzaRisposta.length;
  // In pausa (fino a gennaio) le richieste già pronte restano da parte, chiuse.
  const chiedi = d.inPausa ? 0 : pronte;
  const segnare = tutti ? d.segnare : d.segnare.slice(0, 5);
  const daChiudere = d.segnare.filter((f) => !f.referenze).length;

  return (
    <div className="min-w-0 space-y-4 p-4 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Sviluppo BNI</h1>
        <p className="text-sm text-muted-foreground">121 → referenze → call.{d.inPausa ? " I nuovi 121 ripartono a gennaio." : ""}</p>
      </div>
      {errore && <ErroreBox e={errore} chiudi={() => setErrore(null)} pagina="/sviluppo-bni" />}

      <div className="flex flex-wrap items-stretch gap-1.5">
        {d.fasi.map((f, i) => (
          <div key={f.codice} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-xs text-muted-foreground">›</span>}
            <div className={`rounded-lg border px-2.5 py-1 text-xs ${f.tuo ? "border-amber-500/50 bg-amber-500/10" : "bg-card"} text-muted-foreground`}>
              <b className={`block text-lg leading-tight ${f.tuo ? "text-amber-700 dark:text-amber-300" : "text-foreground"} ${f.numero === null ? "text-sm" : ""}`}>{f.numero ?? "in pausa"}</b>
              {f.nome}
            </div>
          </div>
        ))}
      </div>

      <Gruppo n={1} titolo="Chiedi il 121" conta={chiedi} spiega="I membri di altri capitoli che il CRM ha trovato, con il cellulare e il messaggio pronto. Chi non risponde in 72 ore riceve il follow-up." aperto={chiedi > 0}>
        {!chiedi && <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-sm">{d.inPausa ? "In pausa fino a gennaio: qui non c'è niente da fare. A gennaio ritrovi qui le richieste di ogni giorno." : "Nessuna richiesta da mandare oggi."}</p>}
        {d.inPausa && !!pronte && <p className="mt-2 text-xs text-muted-foreground">Le {pronte} richieste già pronte (da mandare o da sollecitare) restano da parte fino a gennaio.</p>}
        {!d.inPausa && d.richieste.daMandare.map((r) => (
          <Riga key={r.voceId} nome={r.nome} chi={r.chi} tappe={<Tappa testo="121 da chiedere" ora />}
            azioni={<>
              <Button size="sm" variant="outline" onClick={() => copia(r.messaggio)}><Copy className="h-3 w-3" /> Copia il messaggio</Button>
              <BottoneWa telefono={r.telefono} testo={r.messaggio} />
              <Button size="sm" disabled={occupato} onClick={() => fai(`/api/cassetta/${r.voceId}`, "POST", { decisione: "APPROVATO" }, "Segnato: 121 chiesto")}>121 chiesto</Button>
            </>} />
        ))}
        {!d.inPausa && d.richieste.senzaRisposta.map((r) => (
          <Riga key={r.voceId} nome={r.nome} chi={r.chi} tappe={<><Tappa testo={`chiesto il ${giorno(r.mandataIl)}`} fatta />{r.followupAt && <Tappa testo={`follow-up il ${giorno(r.followupAt)}`} fatta />}<Tappa testo="nessuna risposta" ora /></>}
            azioni={<>
              <Button size="sm" variant="outline" onClick={() => copia(r.followup, "Follow-up copiato")}><Copy className="h-3 w-3" /> Copia il follow-up</Button>
              <BottoneWa telefono={r.telefono} testo={r.followup} />
              <Button size="sm" disabled={occupato} onClick={() => fai(`/api/ricerca/bni/richieste/${r.voceId}`, "PATCH", { followup: true }, "Segnato: follow-up mandato")}>Follow-up mandato</Button>
            </>} />
        ))}
        {!!d.richieste.inAttesa.length && (
          <details className="mt-2 rounded-md border p-2 text-sm">
            <summary className="cursor-pointer text-muted-foreground">Aspetto risposta ({d.richieste.inAttesa.length}): quando fissate, scrivi il giorno</summary>
            {d.richieste.inAttesa.map((r) => (
              <Riga key={r.voceId} nome={r.nome} chi={r.chi} tappe={<Tappa testo={`chiesto il ${giorno(r.mandataIl)}`} fatta />}
                azioni={<>
                  <Input type="datetime-local" className="h-8 w-52" value={date[r.membroId] ?? ""} onChange={(e) => setDate({ ...date, [r.membroId]: e.target.value })} aria-label={`Giorno del 121 con ${r.nome}`} />
                  <Button size="sm" disabled={occupato || !date[r.membroId]} onClick={() => fai(`/api/ricerca/bni/membri/${r.membroId}`, "PATCH", { next121At: new Date(date[r.membroId]).toISOString() }, "121 fissato")}>Fissato</Button>
                </>} />
            ))}
          </details>
        )}
      </Gruppo>

      <Gruppo n={2} titolo="Fai il 121" conta={d.fissati.length} spiega="I 121 in programma, dal più vicino. Prima di andare: cosa chiedergli. Dopo: «121 fatto».">
        {!d.fissati.length && <p className="text-sm text-muted-foreground">Nessun 121 in programma.</p>}
        {d.fissati.map((f) => (
          <Riga key={f.membroId} nome={f.nome} chi={f.chi} tappe={<><Tappa testo="chiesto" fatta /><Tappa testo={`fissato ${quando(f.quando)}`} ora /><Tappa testo="fatto —" /></>}
            azioni={<>
              <Button size="sm" variant="outline" onClick={() => setAperti({ ...aperti, [f.membroId]: !aperti[f.membroId] })}>Cosa chiedergli</Button>
              <Button size="sm" disabled={occupato} onClick={async () => {
                const t = new Date(f.quando).getTime();
                const ok = await fai(`/api/ricerca/bni/membri/${f.membroId}/121`, "POST", { data: new Date(Math.min(t, Date.now())).toISOString(), formato: "PRESENZA" }, "Segnato: 121 fatto");
                // Segnato prima dell'ora in calendario: il 121 fissato è questo, si toglie dal calendario.
                if (ok && t > Date.now()) {
                  await manda(`/api/ricerca/bni/membri/${f.membroId}`, "PATCH", { next121At: null });
                  await carica();
                }
              }}>121 fatto</Button>
            </>}
            sotto={aperti[f.membroId] && (
              <div className="rounded-md border bg-muted/30 p-2 text-sm">
                <b>Al 121 chiedigli chi conosce, in quest&apos;ordine:</b>
                <ol className="ml-5 list-decimal">{COSA_CHIEDERE.map((c) => <li key={c}>{c}</li>)}</ol>
                <Link href={`/bni/membri/${f.membroId}`} className="mt-1 inline-block text-xs underline">La sua scheda (cosa fa, cosa cerca) →</Link>
              </div>
            )} />
        ))}
      </Gruppo>

      <Gruppo n={3} titolo="Segna le referenze" conta={daChiudere} spiega="Dopo il 121: chi ti ha passato, con nome, azienda e telefono. Se non ti ha dato niente, «Nessuna»; quando hai segnato tutte le sue, «Finito».">
        {!d.segnare.length && <p className="text-sm text-muted-foreground">Nessun 121 con le referenze da segnare.</p>}
        {segnare.map((f) => {
          const v = form[f.oneToOneId];
          return (
            <Riga key={f.oneToOneId} nome={f.nome} chi={f.chi} tappe={<Tappa testo={`121 fatto il ${giorno(f.data)}`} fatta />}
              extra={f.referenze ? <Tappa testo={`${f.referenze} referenz${f.referenze === 1 ? "a" : "e"}`} fatta /> : <Tappa testo="referenze: nessuna segnata" ora />}
              azioni={<>
                <Button size="sm" onClick={() => {
                  const resto = { ...form };
                  if (v) delete resto[f.oneToOneId];
                  else resto[f.oneToOneId] = { nome: "", azienda: "", telefono: "" };
                  setForm(resto);
                }}>Aggiungi referenza</Button>
                <Button size="sm" variant="outline" disabled={occupato} onClick={() => fai("/api/bni/sviluppo", "POST", { azione: "chiudi", oneToOneId: f.oneToOneId }, f.referenze ? "Referenze segnate" : "Segnato: nessuna referenza")}>{f.referenze ? "Finito" : "Nessuna"}</Button>
              </>}
              sotto={v && (
                <div className="grid gap-2 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
                  <Input placeholder="Nome e cognome" value={v.nome} onChange={(e) => setForm({ ...form, [f.oneToOneId]: { ...v, nome: e.target.value } })} />
                  <Input placeholder="Azienda" value={v.azienda} onChange={(e) => setForm({ ...form, [f.oneToOneId]: { ...v, azienda: e.target.value } })} />
                  <Input placeholder="Telefono" inputMode="tel" value={v.telefono} onChange={(e) => setForm({ ...form, [f.oneToOneId]: { ...v, telefono: e.target.value } })} />
                  <Button disabled={occupato || (!v.nome.trim() && !v.azienda.trim())} onClick={async () => {
                    if (await fai("/api/bni/sviluppo", "POST", { azione: "referenza", membroId: f.membroId, ...v }, "Referenza segnata")) {
                      const resto = { ...form };
                      delete resto[f.oneToOneId];
                      setForm(resto);
                    }
                  }}>Salva</Button>
                </div>
              )} />
          );
        })}
        {d.segnare.length > 5 && <Button size="sm" variant="outline" className="mt-2" onClick={() => setTutti(!tutti)}>{tutti ? "Mostra solo i più recenti" : `Mostra gli altri ${d.segnare.length - 5}`}</Button>}
      </Gruppo>

      <Gruppo n={4} titolo="Contatta la referenza" conta={d.referenze.length} spiega="Le referenze, dalla prima che ti hanno dato. Il messaggio dice chi te l'ha passata. Poi la call e la vendita.">
        {!d.referenze.length && <p className="text-sm text-muted-foreground">Nessuna referenza da contattare.</p>}
        {d.referenze.map((r) => {
          const url = `/api/ricerca/bni/presentazioni/${r.id}`;
          const azioni = !r.contattataIl && !r.callIl ? (
            <>
              <Button size="sm" variant="outline" onClick={() => copia(r.messaggio)}><Copy className="h-3 w-3" /> Copia il messaggio</Button>
              <BottoneWa telefono={r.telefono} testo={r.messaggio} />
              <Button size="sm" disabled={occupato} onClick={() => fai(url, "PATCH", { contattata: true }, "Segnato: contattata")}>Contattata</Button>
            </>
          ) : !r.callIl ? (
            <>
              <Button size="sm" disabled={occupato} onClick={() => fai(url, "PATCH", { incontro: true }, "Segnato: call fissata")}>Call fissata</Button>
              <Button size="sm" variant="outline" disabled={occupato} onClick={() => fai(url, "PATCH", { stato: "NO" }, "Segnato: non interessata")}>Non interessata</Button>
            </>
          ) : (
            <>
              <Button size="sm" disabled={occupato} onClick={() => fai(url, "PATCH", { cliente: true }, "È cliente!")}>È cliente</Button>
              <Button size="sm" variant="outline" disabled={occupato} onClick={() => fai(url, "PATCH", { stato: "NO" }, "Segnato: non ha comprato")}>Non ha comprato</Button>
            </>
          );
          return (
            <Riga key={r.id} nome={<>{r.azienda && r.azienda !== r.nome ? `${r.nome} · ${r.azienda}` : r.nome}</>} chi={`referenza di ${r.membro}${r.telefono ? ` · ${r.telefono}` : ""}`}
              tappe={<>
                <Tappa testo={r.contattataIl ? `contatto il ${giorno(r.contattataIl)}` : "contatto —"} fatta={!!r.contattataIl || !!r.callIl} ora={!r.contattataIl && !r.callIl} />
                <Tappa testo={r.callIl ? `call il ${giorno(r.callIl)}` : "call —"} fatta={!!r.callIl} ora={!!r.contattataIl && !r.callIl} />
                <Tappa testo="vendita —" ora={!!r.callIl} />
              </>}
              azioni={azioni} />
          );
        })}
      </Gruppo>

      <details className="group rounded-lg border">
        <summary className="flex cursor-pointer select-none list-none items-center gap-2 p-3 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" /> Tutto il resto (motore 121, capitoli, rubrica, la settimana)
        </summary>
        <div className="space-y-2 p-3 pt-0 text-sm">
          <div><Link href="/bni" className="underline">Incontri BNI</Link>: il motore 121, i capitoli, il calendario, i numeri della settimana, i collegamenti LinkedIn con i membri.</div>
          <div><Link href="/bni/membri" className="underline">Rubrica BNI</Link>: {d.resto.rubrica.toLocaleString("it-IT")} membri attivi.</div>
          <div>Persone da farti presentare (suggerite dopo i 121): {d.resto.daFarsiPresentare}, nelle schede dei membri.</div>
          <div>Referenze diventate clienti: {d.resto.clienti}.</div>
        </div>
      </details>
    </div>
  );
}
