"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Sezione } from "@/components/ui/sezione";
import { Check, ChevronRight, Copy, ExternalLink, ListChecks, LogOut, X } from "lucide-react";
import type { ContatoreSettimana, LimitiAcquisizione, TestiAcquisizione } from "@/lib/acquisizione/coda";
import { MOTIVI_USCITA, NOMI_MOTIVO } from "@/lib/acquisizione/stato";
import { FASI, type Fase } from "@/lib/acquisizione/traccia";
import { giornoInParole, type Assenza, type SituazioneAssenze } from "@/lib/acquisizione/assenze";

/**
 * Sviluppo LinkedIn (v3.157, schermate approvate da Alessio il 9/12; prima «Passi di oggi»): ogni persona con le sue
 * risposte ai commenti e le tre tappe con la data — collegamento, newsletter, call — e il pulsante del passo dopo.
 * I commenti si fanno nell'artifact Commenti LinkedIn; mattina e sera il CRM ne copia i fatti. Regole: src/lib/acquisizione.
 */

type D = string | null;
interface PersonaT {
  id: string;
  nome: string;
  ruolo: string | null;
  azienda: string | null;
  profilo: string | null;
  stato: { codice: string; nome: string; invitoDal: D };
  commenti: number;
  risposte: number;
  collegamento: { gia: boolean; chiesto: D; accettato: D };
  newsletter: { invitato: D; iscritto: D; risposta: D };
  call: { proposta: D; riscritto: D; fissata: D; perQuando: string | null; fatta: D; esito: string | null };
  haDetto: { testo: string | null; quando: string; dal: D } | null;
  testo: string | null;
  testoMancante: boolean;
  bozzaId: string | null;
}
interface Dati {
  traccia: { persone: PersonaT[]; conteggi: Record<string, number>; usciti: number; assenza: SituazioneAssenze; ripartiDa: string[] };
  settimana: ContatoreSettimana;
  testi: TestiAcquisizione;
  limiti: LimitiAcquisizione;
  copiaDel: D;
  /** La copia è di meno di 36 ore fa (calcolato al caricamento). */
  fresca?: boolean;
}

interface Errore {
  passo?: string;
  error: string;
  dettaglio?: string;
  ora?: string;
  stato?: number;
}

async function chiama(url: string, metodo: "POST" | "PUT", corpo: unknown): Promise<{ ok: true; dati: Record<string, unknown> } | { ok: false; errore: Errore }> {
  try {
    const r = await fetch(url, { method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, errore: { ...d, error: d.error ?? `Errore ${r.status}`, stato: r.status } };
    return { ok: true, dati: d };
  } catch (e) {
    return { ok: false, errore: { error: "Connessione non riuscita", dettaglio: e instanceof Error ? e.message : String(e), ora: new Date().toISOString() } };
  }
}

/** L'errore intero, con il tasto per copiarlo (regola del progetto). */
function ErroreBox({ e, chiudi }: { e: Errore; chiudi: () => void }) {
  const testo = [`Passo: ${e.passo ?? "-"}`, `Errore: ${e.error}`, e.dettaglio && `Dettaglio: ${e.dettaglio}`, e.stato && `HTTP: ${e.stato}`, `Ora: ${e.ora ?? new Date().toISOString()}`, "Pagina: /sviluppo-linkedin", `Browser: ${navigator.userAgent}`]
    .filter(Boolean)
    .join("\n");
  return (
    <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-3 space-y-2 text-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium text-red-600 dark:text-red-400 break-words min-w-0">{e.error}</span>
        <button onClick={chiudi} aria-label="Chiudi"><X className="h-4 w-4" /></button>
      </div>
      <pre className="text-xs whitespace-pre-wrap break-words text-muted-foreground">{testo}</pre>
      <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(testo).then(() => toast.success("Errore copiato"))}><Copy className="h-3.5 w-3.5 mr-1" /> Copia errore</Button>
    </div>
  );
}

/** Il tasto "Esci" con il motivo. */
function Esci({ onEsci }: { onEsci: (motivo: string) => void }) {
  const [aperto, setAperto] = useState(false);
  if (!aperto) return <Button size="sm" variant="ghost" onClick={() => setAperto(true)}><LogOut className="h-3.5 w-3.5 mr-1" /> Esci</Button>;
  return (
    <div className="w-full space-y-1.5 rounded-md border p-2">
      <div className="text-xs text-muted-foreground">Perché esce?</div>
      <div className="flex flex-wrap gap-1.5">
        {MOTIVI_USCITA.map((m) => <Button key={m} size="sm" variant="outline" className="h-auto whitespace-normal text-left" onClick={() => onEsci(m)}>{NOMI_MOTIVO[m]}</Button>)}
        <Button size="sm" variant="ghost" onClick={() => setAperto(false)}>Annulla</Button>
      </div>
    </div>
  );
}

function AggiungiPersona({ fatto, errore }: { fatto: () => void; errore: (e: Errore) => void }) {
  const vuoto = { nome: "", aziendaNome: "", ruolo: "", linkedinUrl: "", instagramUrl: "", facebookUrl: "", socialPrincipale: "linkedin", collegato: false };
  const [f, setF] = useState(vuoto);
  const [occupato, setOccupato] = useState(false);
  const campo = (k: keyof typeof vuoto, label: string, tipo = "text") => (
    <Input type={tipo} placeholder={label} aria-label={label} value={String(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
  );
  const salva = async () => {
    setOccupato(true);
    const r = await chiama("/api/acquisizione/persona", "POST", { ...f, gradoLinkedin: f.collegato ? 1 : null });
    setOccupato(false);
    if (!r.ok) return errore(r.errore);
    toast.success(r.dati.nuova ? "Persona aggiunta" : "C'era già: aggiornata");
    setF(vuoto);
    fatto();
  };
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Finché l&apos;agente Ricerca non è acceso, le persone nuove le aggiungi da qui. Basta il nome e un profilo.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {campo("nome", "Nome e cognome")}
        {campo("aziendaNome", "Azienda")}
        {campo("ruolo", "Ruolo (es. Titolare)")}
        {campo("linkedinUrl", "Link LinkedIn", "url")}
        {campo("instagramUrl", "Link Instagram", "url")}
        {campo("facebookUrl", "Link Facebook", "url")}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1.5">Pubblica su
          <select className="rounded-md border bg-background px-2 py-1" value={f.socialPrincipale} onChange={(e) => setF({ ...f, socialPrincipale: e.target.value })}>
            <option value="linkedin">LinkedIn</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.collegato} onChange={(e) => setF({ ...f, collegato: e.target.checked })} /> Già collegato su LinkedIn</label>
      </div>
      <Button size="sm" disabled={occupato || !f.nome.trim()} onClick={salva}>Aggiungi</Button>
    </div>
  );
}

function TestiELimiti({ testi, limiti, salvato, errore }: { testi: TestiAcquisizione; limiti: LimitiAcquisizione; salvato: () => void; errore: (e: Errore) => void }) {
  const [t, setT] = useState(testi);
  const [l, setL] = useState(limiti);
  const [occupato, setOccupato] = useState(false);
  const area = (k: keyof TestiAcquisizione, label: string, aiuto: string): ReactNode => (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <Textarea rows={3} value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} />
      <span className="text-xs text-muted-foreground">{aiuto}</span>
    </label>
  );
  const numero = (k: "minutiAlGiorno" | "obiettivoSettimana" | "richiesteCallMinime" | "giorniTraCommenti", label: string) => (
    <label className="block space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input type="number" inputMode="numeric" value={l[k]} onChange={(e) => setL({ ...l, [k]: Number(e.target.value) })} />
    </label>
  );
  const salva = async () => {
    setOccupato(true);
    const r = await chiama("/api/acquisizione/config", "PUT", { testi: t, limiti: l });
    setOccupato(false);
    if (!r.ok) return errore(r.errore);
    toast.success("Salvato");
    salvato();
  };
  return (
    <div className="space-y-3">
      {area("invitoNewsletter", "Invito alla newsletter Mad Chef (LinkedIn)", "Sempre uguale, mai personalizzato.")}
      {area("invitoBlog", "Invito al blog o a Substack (Facebook, Instagram)", "Vuoto finché non c'è l'iscrizione al blog (GetResponse, più avanti).")}
      {area("richiestaCall", "Richiesta di call", "Scrivi {link} dove va il link al calendario; se manca, il link va in fondo.")}
      {area("sollecitoCall", "Riscrivi a chi non ha prenotato", "Si usa una volta sola, 5 giorni dopo la richiesta di call. {nome} e {link} come sopra.")}
      <label className="block space-y-1">
        <span className="text-sm font-medium">Link al calendario</span>
        <Input type="url" value={t.linkCalendario} onChange={(e) => setT({ ...t, linkCalendario: e.target.value })} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        {numero("minutiAlGiorno", "Minuti al giorno")}
        {numero("obiettivoSettimana", "Richieste di call a settimana")}
        {numero("richiesteCallMinime", "Richieste di call al giorno (minimo)")}
        {numero("giorniTraCommenti", "Giorni tra due commenti (senza bozza)")}
      </div>
      <Assenze assenze={l.assenze} cambia={(assenze) => setL({ ...l, assenze })} />
      <Button size="sm" disabled={occupato} onClick={salva}>Salva</Button>
    </div>
  );
}

/** v3.162: quando Alessio è via. Si salvano con il resto di «Testi e limiti». */
function Assenze({ assenze, cambia }: { assenze: Assenza[]; cambia: (a: Assenza[]) => void }) {
  const metti = (i: number, k: keyof Assenza, v: string) => cambia(assenze.map((a, j) => (j === i ? { ...a, [k]: v } : a)));
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">Quando sei via</div>
      <p className="text-xs text-muted-foreground">In questi giorni (compresi il primo e l&apos;ultimo) nessuno esce per silenzio.</p>
      {assenze.map((a, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5">dal <Input type="date" className="w-40" value={a.dal} max={a.al || undefined} onChange={(e) => metti(i, "dal", e.target.value)} /></label>
          <label className="flex items-center gap-1.5">al <Input type="date" className="w-40" value={a.al} min={a.dal || undefined} onChange={(e) => metti(i, "al", e.target.value)} /></label>
          <Button size="sm" variant="ghost" onClick={() => cambia(assenze.filter((_, j) => j !== i))}>Togli</Button>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => cambia([...assenze, { dal: "", al: "" }])}>Aggiungi un periodo</Button>
    </div>
  );
}

/** La riga sulle assenze, solo quando serve: mentre è via o nelle due settimane prima. */
function AvvisoAssenza({ a }: { a: SituazioneAssenze }) {
  const p = a.adesso ?? a.prossima;
  if (!p) return null;
  return (
    <p className="rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
      {a.adesso ? <>Sei via fino al <b>{giornoInParole(p.al)}</b>: nessuno esce per silenzio. Al rientro trovi qui le persone da cui ripartire.</> : <>Dal <b>{giornoInParole(p.dal)}</b> al <b>{giornoInParole(p.al)}</b> sei via: in quei giorni nessuno esce per silenzio.</>}
    </p>
  );
}

/** v3.141: l'indirizzo del connettore da incollare in claude.ai e i collegamenti attivi, con "Scollega". */
function CollegamentoClaude({ errore }: { errore: (e: Errore) => void }) {
  const [c, setC] = useState<{ indirizzo: string; collegamenti: { id: string; nome: string; dal: string; ultimoUso: string | null }[] } | null>(null);
  const leggi = useCallback(async () => {
    const r = await fetch("/api/acquisizione/connettore");
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return errore({ ...j, error: j.error ?? `Errore ${r.status}`, stato: r.status });
    setC(j);
  }, [errore]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento
    leggi();
  }, [leggi]);
  if (!c) return <Skeleton className="h-16 w-full" />;
  const quando = (d: string | null) => (d ? new Date(d).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "mai");
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">
        Gli agenti di claude.ai leggono e scrivono il CRM da qui. In claude.ai: Impostazioni → Connettori → Aggiungi connettore personalizzato, incolla
        l&apos;indirizzo, poi entra e premi «Consenti».
      </p>
      <div className="flex gap-2 min-w-0">
        <code className="flex-1 min-w-0 truncate rounded bg-muted px-2 py-1.5 text-xs">{c.indirizzo}</code>
        <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(c.indirizzo).then(() => toast.success("Copiato"))}>
          <Copy className="h-3.5 w-3.5" />
        </Button>
      </div>
      {c.collegamenti.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nessun collegamento attivo.</p>
      ) : (
        c.collegamenti.map((x) => (
          <div key={x.id} className="flex items-center justify-between gap-2 rounded border p-2">
            <div className="min-w-0">
              <div className="font-medium truncate">{x.nome}</div>
              <div className="text-xs text-muted-foreground">dal {quando(x.dal)} · ultimo uso {quando(x.ultimoUso)}</div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                const r = await chiama("/api/acquisizione/connettore", "POST", { scollega: x.id });
                if (!r.ok) return errore(r.errore);
                toast.success("Scollegato");
                leggi();
              }}
            >
              Scollega
            </Button>
          </div>
        ))
      )}
    </div>
  );
}

const ARTIFACT_COMMENTI = "https://claude.ai/artifact/Y84DvRTnR8aLLmysc3kn4V";
const giorno = (d: D) => (d ? new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : "");
type Fai = (personaId: string, tipo: string, extra?: Record<string, unknown>) => Promise<boolean>;

/** Una tappa della pista: fatta (verde), di oggi (oro), a metà (chiesta/invitata, in attesa), da fare (grigia). */
function Tappa({ nome, riga, come }: { nome: string; riga: string; come: "fatta" | "oggi" | "meta" | "vuota" }) {
  const pallino = { fatta: "bg-emerald-500", oggi: "bg-amber-400 ring-4 ring-amber-400/25", meta: "bg-emerald-500", vuota: "bg-muted-foreground/30" }[come];
  const linea = { fatta: "bg-emerald-500", oggi: "bg-muted-foreground/25", meta: "bg-gradient-to-r from-emerald-500 from-50% to-muted-foreground/25 to-50%", vuota: "bg-muted-foreground/25" }[come];
  return (
    <div className="relative min-w-0 pt-4 text-xs leading-snug">
      <span className={`absolute left-0 right-0 top-[5px] h-0.5 ${linea}`} />
      <span className={`absolute left-0 top-0.5 h-2.5 w-2.5 rounded-full ${pallino}`} />
      <div className={`font-semibold ${come === "oggi" ? "text-amber-500" : ""}`}>{nome}</div>
      <div className="text-muted-foreground break-words">{riga}</div>
    </div>
  );
}

function Pista({ p }: { p: PersonaT }) {
  const c = p.stato.codice;
  const col = p.collegamento.gia || p.collegamento.accettato
    ? { riga: p.collegamento.accettato ? `accettato il ${giorno(p.collegamento.accettato)}` : "già collegati", come: "fatta" as const }
    : p.collegamento.chiesto
      ? { riga: `chiesto il ${giorno(p.collegamento.chiesto)}, non ancora accettato`, come: "meta" as const }
      : c === "PRONTO_COLLEGAMENTO" ? { riga: "da chiedere, senza nota", come: "oggi" as const } : { riga: "—", come: "vuota" as const };
  const nl = p.newsletter.iscritto
    ? { riga: `iscritto il ${giorno(p.newsletter.iscritto)}`, come: "fatta" as const }
    : p.newsletter.risposta
      ? { riga: `ha risposto il ${giorno(p.newsletter.risposta)}`, come: "fatta" as const }
      : p.newsletter.invitato
        ? { riga: `invitato il ${giorno(p.newsletter.invitato)}, non ancora iscritto`, come: "meta" as const }
        : c === "PRONTO_INVITO" ? { riga: "da invitare", come: "oggi" as const } : c === "COLLEGATO" && p.stato.invitoDal ? { riga: `da invitare dal ${giorno(p.stato.invitoDal)}`, come: "vuota" as const } : { riga: "—", come: "vuota" as const };
  const call = p.call.fatta
    ? { riga: `fatta il ${giorno(p.call.fatta)}`, come: "fatta" as const }
    : p.call.fissata
      ? { riga: p.call.perQuando ? `fissata per ${p.call.perQuando}` : `prenotata il ${giorno(p.call.fissata)}`, come: "fatta" as const }
      : c === "DA_RISCRIVERE"
        ? { riga: `proposta il ${giorno(p.call.proposta)}, ${p.haDetto ? "aspetta te" : "non ha prenotato"}`, come: "oggi" as const }
      : p.call.proposta
        ? { riga: `proposta il ${giorno(p.call.proposta)}${p.call.riscritto ? `, riscritto il ${giorno(p.call.riscritto)}` : ""}, non ancora fissata`, come: "meta" as const }
        : c === "PRONTO_CALL" ? { riga: "da proporre", come: "oggi" as const } : { riga: "—", come: "vuota" as const };
  return (
    <div className="grid grid-cols-3 gap-2">
      <Tappa nome="Collegamento" {...col} />
      <Tappa nome="Newsletter" {...nl} />
      <Tappa nome="Call" {...call} />
    </div>
  );
}

/** Il passo dopo, secondo la fase: il pulsante principale e, se serve, il testo da copiare. */
const PASSO: Record<string, { tipo: string; label: string; copia?: string }> = {
  PRONTO_COLLEGAMENTO: { tipo: "COLLEGAMENTO_CHIESTO", label: "Collegamento chiesto" },
  PRONTO_INVITO: { tipo: "INVITO_MANDATO", label: "Invito mandato", copia: "Copia l'invito" },
  PRONTO_CALL: { tipo: "RICHIESTA_CALL", label: "Proposta mandata", copia: "Copia il messaggio" },
  DA_RISCRIVERE: { tipo: "SOLLECITO_CALL", label: "Ho riscritto", copia: "Copia il messaggio" },
};
/** Cosa si segna a mano se il giro del mattino non l'ha ancora visto. */
const SEGNA: Record<string, { tipo: string; label: string; esito?: string }[]> = {
  DA_COMMENTARE: [{ tipo: "RISPOSTA_A_COMMENTO", label: "Ha risposto a un commento" }],
  COLLEGAMENTO_IN_ATTESA: [{ tipo: "COLLEGAMENTO_ACCETTATO", label: "Ha accettato" }],
  COLLEGATO: [{ tipo: "RISPOSTA_A_COMMENTO", label: "Ha risposto a un commento" }],
  ATTESA_RISPOSTA: [{ tipo: "ISCRIZIONE", label: "Si è iscritto" }, { tipo: "RISPOSTA_INVITO", label: "Ha risposto" }],
  CALL_RICHIESTA: [{ tipo: "CALL_PRENOTATA", label: "Ha fissato la call" }, { tipo: "RIFIUTO", label: "Ha rifiutato" }],
  DA_RISCRIVERE: [{ tipo: "CALL_PRENOTATA", label: "Ha fissato la call" }, { tipo: "RIFIUTO", label: "Ha rifiutato" }],
  CALL_FISSATA: [{ tipo: "CALL_FATTA", esito: "BISOGNO", label: "Call fatta: ha un bisogno" }, { tipo: "CALL_FATTA", esito: "NESSUN_BISOGNO", label: "Call fatta: nessun bisogno" }],
};

/** «Altro»: cosa segnare a mano quando risponde in chat o esce. Chiuso, così la riga resta corta (v3.164). */
function Altro({ p, occupato, esegui }: { p: PersonaT; occupato: boolean; esegui: (tipo: string, extra?: Record<string, unknown>) => void }) {
  const [dal, setDal] = useState("");
  const [detto, setDetto] = useState("");
  const segna = SEGNA[p.stato.codice] ?? [];
  const puoRispondere = ["CALL_RICHIESTA", "DA_RISCRIVERE"].includes(p.stato.codice);
  return (
    <div className="space-y-3 rounded-md border p-3">
      {segna.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {segna.map((x) => <Button key={x.label} size="sm" variant="outline" disabled={occupato} onClick={() => esegui(x.tipo, x.esito ? { esito: x.esito } : undefined)}>{x.label}</Button>)}
        </div>
      )}
      {puoRispondere && (
        <div className="space-y-1.5">
          <div className="text-xs text-muted-foreground">Ti ha risposto in chat? Scrivi cosa ha detto e, se vuole risentirti più avanti, da quando.</div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Input className="min-w-0 flex-1 basis-48" aria-label="Cosa ha detto" placeholder="Cosa ha detto" value={detto} onChange={(e) => setDetto(e.target.value)} />
            <Input type="date" className="w-40" aria-label="Da risentire dal" value={dal} onChange={(e) => setDal(e.target.value)} />
            <Button size="sm" variant="outline" disabled={occupato || (!detto.trim() && !dal)} onClick={() => esegui("RISPOSTA_CALL", { testo: detto, esito: dal || undefined })}>Segna</Button>
          </div>
        </div>
      )}
      <Esci onEsci={(m) => esegui("USCITA", { esito: m })} />
    </div>
  );
}

function RigaPersona({ p, fai }: { p: PersonaT; fai: Fai }) {
  const [occupato, setOccupato] = useState(false);
  const [testo, setTesto] = useState(false);
  const [altro, setAltro] = useState(false);
  const esegui = async (tipo: string, extra?: Record<string, unknown>) => {
    setOccupato(true);
    await fai(p.id, tipo, extra);
    setOccupato(false);
  };
  const passo = PASSO[p.stato.codice];
  return (
    <Card className="py-0"><CardContent className="space-y-3 p-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="min-w-0">
          <div className="font-medium break-words">{p.nome}</div>
          <div className="text-xs text-muted-foreground break-words">{[p.ruolo, p.azienda && !p.ruolo?.toLowerCase().includes(p.azienda.toLowerCase()) ? p.azienda : null].filter(Boolean).join(" · ")}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            <b className="text-foreground">{p.risposte}</b> {p.risposte === 1 ? "risposta" : "risposte"} su {p.commenti} {p.commenti === 1 ? "commento" : "commenti"}
          </div>
        </div>
        <Pista p={p} />
      </div>
      {p.haDetto && (
        <p className="rounded-md border border-amber-400/40 bg-amber-400/5 p-2 text-sm break-words">
          <b>Ti ha risposto il {giorno(p.haDetto.quando)}</b>{p.haDetto.testo ? <>: «{p.haDetto.testo}»</> : null}
          {p.haDetto.dal && <span className="text-muted-foreground"> · da risentire dal {giorno(p.haDetto.dal)}</span>}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {p.profilo && <Button size="sm" variant="outline" asChild><a href={p.profilo} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5 mr-1" /> Profilo</a></Button>}
        {passo?.copia && p.testo && <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(p.testo!).then(() => toast.success("Testo copiato"))}><Copy className="h-3.5 w-3.5 mr-1" /> {passo.copia}</Button>}
        {passo && <Button size="sm" disabled={occupato} onClick={() => esegui(passo.tipo, p.bozzaId ? { bozzaId: p.bozzaId, testo: p.testo } : p.testo ? { testo: p.testo } : undefined)}><Check className="h-3.5 w-3.5 mr-1" /> {passo.label}</Button>}
        {passo?.copia && p.testo && <Button size="sm" variant="ghost" aria-expanded={testo} onClick={() => setTesto(!testo)}>{testo ? "Nascondi il testo" : "Leggi il testo"}</Button>}
        <Button size="sm" variant="ghost" aria-expanded={altro} onClick={() => setAltro(!altro)}>{altro ? "Chiudi" : "Altro"}</Button>
      </div>
      {passo?.copia && p.testoMancante && <p className="text-xs text-amber-600 dark:text-amber-400">Manca il testo fisso: scrivilo in «Tutto il resto → Testi e limiti».</p>}
      {testo && p.testo && <p className="whitespace-pre-wrap break-words rounded-md border p-2 text-xs">{p.testo}</p>}
      {altro && <Altro p={p} occupato={occupato} esegui={esegui} />}
    </CardContent></Card>
  );
}

const QUANTI_PER_GRUPPO = 10;

/** v3.164: in ogni gruppo, cosa fa Alessio e chi controlla. */
function ChiFaCosa({ fase }: { fase: Fase }) {
  return (
    <div className="space-y-0.5 text-sm">
      <p><b>Tu:</b> {fase.tu}</p>
      <p className="text-muted-foreground"><b>Chi controlla:</b> {fase.controlla}</p>
    </div>
  );
}

function Gruppo({ titolo, fase, persone, fai }: { titolo: string; fase?: Fase; persone: PersonaT[]; fai: Fai }) {
  const [tutte, setTutte] = useState(false);
  if (!persone.length) return null;
  const viste = tutte ? persone : persone.slice(0, QUANTI_PER_GRUPPO);
  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold text-primary">{titolo} <span className="font-normal text-muted-foreground">· {persone.length}</span></div>
      {fase && <ChiFaCosa fase={fase} />}
      {viste.map((p) => <RigaPersona key={p.id} p={p} fai={fai} />)}
      {persone.length > viste.length && <button className="text-xs text-muted-foreground underline" onClick={() => setTutte(true)}>Mostra le altre {persone.length - viste.length}</button>}
    </div>
  );
}

export default function SviluppoLinkedinPage() {
  const [d, setD] = useState<Dati | null>(null);
  const [errore, setErrore] = useState<Errore | null>(null);
  const [fase, setFase] = useState<string>("TU");
  const [tuttiAlRientro, setTuttiAlRientro] = useState(false);

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/acquisizione/linkedin");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErrore({ ...j, error: j.error ?? `Errore ${r.status}`, stato: r.status });
      setD({ ...j, fresca: !!j.copiaDel && Date.now() - new Date(j.copiaDel).getTime() < 36 * 3_600_000 });
    } catch (e) {
      setErrore({ passo: "Sviluppo LinkedIn", error: "Connessione non riuscita", dettaglio: e instanceof Error ? e.message : String(e) });
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento, come in Oggi
    carica();
  }, [carica]);

  const fai = useCallback<Fai>(
    async (personaId, tipo, extra) => {
      const r = await chiama("/api/acquisizione/fatto", "POST", { personaId, tipo, ...extra });
      if (!r.ok) {
        setErrore(r.errore);
        return false;
      }
      toast.success(r.dati.trattativaId ? "Fatto: aperta la trattativa" : r.dati.nuova ? "Segnato" : "Era già segnato");
      await carica();
      return true;
    },
    [carica],
  );

  const persone = d?.traccia.persone ?? [];
  const riparti = tuttiAlRientro ? [] : (d?.traccia.ripartiDa ?? []).flatMap((id) => persone.filter((p) => p.id === id));
  const faseScelta = FASI.find((f) => f.codice === fase);
  const tuoi = FASI.filter((f) => f.tuoTurno);
  const nTu = tuoi.reduce((n, f) => n + (d?.traccia.conteggi[f.codice] ?? 0), 0);

  return (
    <div className="space-y-4 min-w-0 max-w-6xl mx-auto">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold flex items-center gap-2"><ListChecks className="h-6 w-6 text-primary" /> Sviluppo LinkedIn</h1>
        {d && (
          <p className="text-sm text-muted-foreground">
            Richieste di call questa settimana: <b className="text-foreground">{d.settimana.richiesteCall} su {d.settimana.obiettivo}</b> · i commenti li fai in{" "}
            <a href={ARTIFACT_COMMENTI} target="_blank" rel="noopener noreferrer" className="underline">Commenti LinkedIn →</a>
          </p>
        )}
        {d && (
          <p className={`text-xs ${d.fresca ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
            {d.copiaDel ? `Dati di LinkedIn aggiornati il ${new Date(d.copiaDel).toLocaleString("it-IT", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : "I dati di LinkedIn non sono ancora arrivati."}
          </p>
        )}
      </div>

      {errore && <ErroreBox e={errore} chiudi={() => setErrore(null)} />}

      {!d ? (
        <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
      ) : (
        <>
          <AvvisoAssenza a={d.traccia.assenza} />
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <div className="text-xs font-semibold text-primary">Tocca a te</div>
              <div className="flex flex-wrap gap-1.5">
                <BottoneFase attiva={fase === "TU"} tuo onClick={() => setFase("TU")} nome="Tutti" n={nTu} />
                {tuoi.map((f) => <BottoneFase key={f.codice} attiva={fase === f.codice} tuo onClick={() => setFase(f.codice)} nome={f.nome} n={d.traccia.conteggi[f.codice] ?? 0} />)}
              </div>
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="text-xs font-semibold text-muted-foreground">In attesa · controllano Claude e il CRM</div>
              <div className="flex flex-wrap gap-1.5">
                {FASI.filter((f) => !f.tuoTurno).map((f) => <BottoneFase key={f.codice} attiva={fase === f.codice} tuo={false} onClick={() => setFase(f.codice)} nome={f.nome} n={d.traccia.conteggi[f.codice] ?? 0} />)}
              </div>
            </div>
          </div>

          {fase === "TU" ? (
            nTu === 0 ? (
              <Card><CardContent className="p-4 text-sm text-muted-foreground">Oggi qui non c&apos;è niente da fare: i commenti li trovi in Commenti LinkedIn.</CardContent></Card>
            ) : riparti.length ? (
              <div className="space-y-2">
                <Gruppo titolo="Riparti da qui · i più vicini alla call" persone={riparti} fai={fai} />
                {nTu > riparti.length && <button className="text-sm text-muted-foreground underline" onClick={() => setTuttiAlRientro(true)}>Mostra tutti ({nTu})</button>}
              </div>
            ) : (
              tuoi.map((f) => <Gruppo key={f.codice} titolo={f.tuoTurno!} fase={f} persone={persone.filter((p) => p.stato.codice === f.codice)} fai={fai} />)
            )
          ) : (
            <Gruppo titolo={faseScelta?.nome ?? fase} fase={faseScelta} persone={persone.filter((p) => p.stato.codice === fase)} fai={fai} />
          )}
          {fase !== "TU" && !persone.some((p) => p.stato.codice === fase) && <p className="text-sm text-muted-foreground">Nessuno in questa fase.</p>}

          <details className="group rounded-lg border">
            <summary className="flex cursor-pointer select-none list-none items-center gap-2 p-3 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
              <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" /> Tutto il resto (aggiungi una persona, testi e limiti, collegamento con Claude)
            </summary>
            <div className="space-y-4 p-3 pt-0">
              <p className="text-xs text-muted-foreground">Usciti dal percorso: {d.traccia.usciti} (4 settimane senza un segno, rifiuto, nessun bisogno).</p>
              <Sezione id="passi:aggiungi" titolo="Aggiungi una persona">
                <AggiungiPersona fatto={carica} errore={setErrore} />
              </Sezione>
              <Sezione id="passi:testi" titolo="Testi e limiti">
                <TestiELimiti testi={d.testi} limiti={d.limiti} salvato={carica} errore={setErrore} />
              </Sezione>
              <Sezione id="passi:claude" titolo="Collegamento con Claude">
                <CollegamentoClaude errore={setErrore} />
              </Sezione>
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function BottoneFase({ nome, n, attiva, tuo, onClick }: { nome: string; n: number; attiva: boolean; tuo: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-left text-xs leading-tight ${attiva ? "border-primary bg-primary text-primary-foreground" : tuo ? "border-primary/60 text-primary" : "text-muted-foreground"}`}>
      {nome}
      <span className={`block text-base font-semibold ${attiva ? "" : tuo ? "text-primary" : "text-foreground"}`}>{n}</span>
    </button>
  );
}
