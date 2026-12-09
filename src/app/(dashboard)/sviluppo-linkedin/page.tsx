"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Sezione } from "@/components/ui/sezione";
import { Check, Copy, ExternalLink, ListChecks, LogOut, MessageCircle, X } from "lucide-react";
import { NOMI_PASSO, TIPI_PASSO, type Coda, type ContatoreSettimana, type LimitiAcquisizione, type Passo, type PersonaInAttesa, type TestiAcquisizione } from "@/lib/acquisizione/coda";
import { MOTIVI_USCITA, NOMI_MOTIVO } from "@/lib/acquisizione/stato";

/**
 * Sviluppo LinkedIn (prima «Passi di oggi», poi «Relazioni»; v3.139, acquisizione fuori BNI): la coda di Alessio, prima chi è più vicino alla call.
 * Ogni voce: chi è, dove cliccare, il testo da copiare, "Fatto". Le regole stanno in src/lib/acquisizione/coda.ts.
 */

interface Dati {
  coda: Coda;
  settimana: ContatoreSettimana;
  testi: TestiAcquisizione;
  limiti: LimitiAcquisizione;
  persone: number;
}

interface Errore {
  passo?: string;
  error: string;
  dettaglio?: string;
  ora?: string;
  stato?: number;
}

const SOCIAL: Record<string, string> = { linkedin: "LinkedIn", facebook: "Facebook", instagram: "Instagram" };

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

function Numero({ valore, di, etichetta }: { valore: number; di?: number; etichetta: string }) {
  const pieno = di != null && valore >= di;
  return (
    <Card className="h-full"><CardContent className="p-3">
      <div className={`text-2xl font-bold ${pieno ? "text-green-600 dark:text-green-400" : ""}`}>{valore}{di != null && <span className="text-base text-muted-foreground">/{di}</span>}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{etichetta}</div>
      {di != null && <div className="mt-2 h-1.5 rounded bg-muted overflow-hidden"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (valore / di) * 100)}%` }} /></div>}
    </CardContent></Card>
  );
}

function Chi({ nome, azienda, ruolo, piattaforma, stato }: { nome: string; azienda: string | null; ruolo?: string | null; piattaforma: string | null; stato: string }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium break-words">{nome}</span>
        {piattaforma && <Badge variant="outline" className="text-[10px]">{SOCIAL[piattaforma] ?? piattaforma}</Badge>}
      </div>
      <div className="text-xs text-muted-foreground break-words">{[ruolo, azienda && !ruolo?.toLowerCase().includes(azienda.toLowerCase()) ? azienda : null].filter(Boolean).join(" · ")}</div>
      <div className="text-xs text-muted-foreground">{stato}</div>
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

function VocePasso({ p, fai, scarta }: { p: Passo; fai: (personaId: string, tipo: string, extra?: Record<string, unknown>) => Promise<boolean>; scarta: (bozzaId: string) => void }) {
  const [occupato, setOccupato] = useState(false);
  const [altro, setAltro] = useState(false);
  const esegui = async (tipo: string, extra?: Record<string, unknown>) => {
    setOccupato(true);
    await fai(p.personaId, tipo, extra);
    setOccupato(false);
  };
  const fatto = { CALL: "RICHIESTA_CALL", INVITO: "INVITO_MANDATO", COLLEGAMENTO: "COLLEGAMENTO_CHIESTO", COMMENTO: "COMMENTO", SEGUI: "SEGUITO" }[p.tipo];
  const dove = p.tipo === "COMMENTO" && p.postUrl ? "Apri il post" : p.tipo === "COLLEGAMENTO" ? "Apri il profilo LinkedIn" : "Apri il profilo";
  return (
    <Card><CardContent className="p-3 space-y-2">
      <Chi nome={p.nome} azienda={p.azienda} ruolo={p.ruolo} piattaforma={p.piattaforma} stato={`${p.stato.nome} · ${p.stato.commenti} comment${p.stato.commenti === 1 ? "o" : "i"}, ${p.stato.risposte} rispost${p.stato.risposte === 1 ? "a" : "e"}`} />
      {p.estratto && <div className="text-xs italic text-muted-foreground border-l-2 pl-2 break-words line-clamp-3">{p.estratto}</div>}
      {p.testo && (
        <div className="rounded-md bg-muted/60 p-2 text-sm whitespace-pre-wrap break-words">{p.testo}</div>
      )}
      {p.testoMancante && <div className="text-xs text-amber-600 dark:text-amber-400">Manca il testo fisso: scrivilo in «Testi e limiti», in fondo alla pagina.</div>}
      <div className="flex flex-wrap gap-2">
        {p.link ? (
          <a href={p.link} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="outline"><ExternalLink className="h-3.5 w-3.5 mr-1" /> {dove}</Button></a>
        ) : (
          <span className="text-xs text-muted-foreground self-center">Nessun profilo su {p.piattaforma ? SOCIAL[p.piattaforma] : "questo social"}</span>
        )}
        {p.testo && <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(p.testo!).then(() => toast.success("Testo copiato"))}><Copy className="h-3.5 w-3.5 mr-1" /> Copia</Button>}
        <Button size="sm" disabled={occupato} onClick={() => esegui(fatto, p.bozzaId ? { bozzaId: p.bozzaId } : undefined)}><Check className="h-3.5 w-3.5 mr-1" /> Fatto</Button>
        {p.bozzaId && <Button size="sm" variant="ghost" onClick={() => scarta(p.bozzaId!)}>Scarta bozza</Button>}
        <Button size="sm" variant="ghost" onClick={() => setAltro((x) => !x)}>Altro…</Button>
      </div>
      {altro && (
        <div className="flex flex-wrap gap-2 border-t pt-2">
          <Button size="sm" variant="outline" disabled={occupato} onClick={() => esegui("RISPOSTA_A_COMMENTO")}><MessageCircle className="h-3.5 w-3.5 mr-1" /> Ha risposto a un commento</Button>
          {p.tipo === "COLLEGAMENTO" && <Button size="sm" variant="outline" disabled={occupato} onClick={() => esegui("COLLEGAMENTO_ACCETTATO")}>È già collegato</Button>}
          <Esci onEsci={(m) => esegui("USCITA", { esito: m })} />
        </div>
      )}
    </CardContent></Card>
  );
}

/** Cosa si può segnare per chi aspetta: dipende dallo stato. */
const AZIONI_ATTESA: Record<string, { tipo: string; label: string; esito?: string }[]> = {
  COLLEGAMENTO_IN_ATTESA: [
    { tipo: "COLLEGAMENTO_ACCETTATO", label: "Ha accettato il collegamento" },
    { tipo: "RISPOSTA_A_COMMENTO", label: "Ha risposto a un commento" },
  ],
  COLLEGATO: [{ tipo: "RISPOSTA_A_COMMENTO", label: "Ha risposto a un commento" }],
  ATTESA_RISPOSTA: [
    { tipo: "ISCRIZIONE", label: "Si è iscritto" },
    { tipo: "RISPOSTA_INVITO", label: "Ha risposto all'invito" },
    { tipo: "RISPOSTA_A_COMMENTO", label: "Ha risposto a un commento" },
  ],
  CALL_RICHIESTA: [
    { tipo: "CALL_PRENOTATA", label: "Ha prenotato la call" },
    { tipo: "RIFIUTO", label: "Ha rifiutato la call" },
  ],
  CALL_FISSATA: [
    { tipo: "CALL_FATTA", esito: "BISOGNO", label: "Call fatta: ha un bisogno" },
    { tipo: "CALL_FATTA", esito: "NESSUN_BISOGNO", label: "Call fatta: nessun bisogno" },
  ],
};

function VoceAttesa({ a, fai }: { a: PersonaInAttesa; fai: (personaId: string, tipo: string, extra?: Record<string, unknown>) => Promise<boolean> }) {
  const [occupato, setOccupato] = useState(false);
  const esegui = async (tipo: string, extra?: Record<string, unknown>) => {
    setOccupato(true);
    await fai(a.personaId, tipo, extra);
    setOccupato(false);
  };
  return (
    <Card><CardContent className="p-3 space-y-2">
      <Chi nome={a.nome} azienda={a.azienda} piattaforma={a.piattaforma} stato={a.stato.codice === "COLLEGATO" && a.stato.invitoDal ? `Collegato: l'invito alla newsletter dal ${new Date(a.stato.invitoDal).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}` : a.stato.nome} />
      <div className="flex flex-wrap gap-2">
        {a.link && <a href={a.link} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="outline"><ExternalLink className="h-3.5 w-3.5 mr-1" /> Profilo</Button></a>}
        {a.stato.codice === "PRONTO_VENDITA" ? (
          <Link href="/trattative"><Button size="sm" variant="outline">Vai alle trattative</Button></Link>
        ) : (
          (AZIONI_ATTESA[a.stato.codice] ?? []).map((x) => (
            <Button key={x.label} size="sm" variant="outline" disabled={occupato} onClick={() => esegui(x.tipo, x.esito ? { esito: x.esito } : undefined)}>{x.label}</Button>
          ))
        )}
        <Esci onEsci={(m) => esegui("USCITA", { esito: m })} />
      </div>
    </CardContent></Card>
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
      <Button size="sm" disabled={occupato} onClick={salva}>Salva</Button>
    </div>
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

export default function PassiPage() {
  const [d, setD] = useState<Dati | null>(null);
  const [errore, setErrore] = useState<Errore | null>(null);

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/acquisizione/oggi");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setErrore({ ...j, error: j.error ?? `Errore ${r.status}`, stato: r.status });
      setD(j);
    } catch (e) {
      setErrore({ passo: "coda di oggi", error: "Connessione non riuscita", dettaglio: e instanceof Error ? e.message : String(e) });
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento, come in Oggi
    carica();
  }, [carica]);

  const fai = useCallback(
    async (personaId: string, tipo: string, extra?: Record<string, unknown>) => {
      const r = await chiama("/api/acquisizione/fatto", "POST", { personaId, tipo, ...extra });
      if (!r.ok) {
        setErrore(r.errore);
        return false;
      }
      toast.success(r.dati.trattativaId ? "Fatto: aperta la trattativa" : r.dati.nuova ? "Fatto" : "Era già segnato");
      await carica();
      return true;
    },
    [carica],
  );
  const scarta = useCallback(
    async (bozzaId: string) => {
      const r = await chiama("/api/acquisizione/bozza", "POST", { bozzaId });
      if (!r.ok) return setErrore(r.errore);
      await carica();
    },
    [carica],
  );

  return (
    <div className="space-y-4 min-w-0">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><ListChecks className="h-6 w-6 text-primary" /> Sviluppo LinkedIn</h1>
        <p className="text-sm text-muted-foreground">Fuori BNI: le persone da scaldare sui social fino alla call. Prima chi è più vicino alla call. Clicchi solo tu; il CRM conta e ricorda.</p>
      </div>

      {errore && <ErroreBox e={errore} chiudi={() => setErrore(null)} />}

      {!d ? (
        <div className="space-y-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Numero valore={d.settimana.richiesteCall} di={d.settimana.obiettivo} etichetta="Richieste di call (settimana)" />
            <Numero valore={d.settimana.risposte} etichetta="Risposte" />
            <Numero valore={d.settimana.callFissate} etichetta="Call fissate" />
            <Numero valore={d.settimana.callFatte} etichetta="Call fatte" />
          </div>
          <div className="text-xs text-muted-foreground">
            Oggi: circa {d.coda.minutiOggi} minuti su {d.limiti.minutiAlGiorno} · {d.persone} persone nel percorso
            {d.settimana.uscitiPerSilenzio > 0 && ` · ${d.settimana.uscitiPerSilenzio} uscite questa settimana per 4 settimane di silenzio`}
          </div>

          {d.persone === 0 && (
            <Card><CardContent className="p-4 text-sm text-muted-foreground">Nessuna persona ancora. Arriveranno dall&apos;agente Ricerca e dall&apos;archivio «Commenti LinkedIn»; intanto puoi aggiungerle a mano qui sotto.</CardContent></Card>
          )}
          {d.persone > 0 && d.coda.passi.length === 0 && (
            <Card><CardContent className="p-4 text-sm text-muted-foreground">Per oggi hai finito.</CardContent></Card>
          )}

          {TIPI_PASSO.map((tipo) => {
            const c = d.coda.conteggi[tipo];
            if (c.totale === 0) return null;
            const voci = d.coda.passi.filter((p) => p.tipo === tipo);
            return (
              <Sezione key={tipo} id={`passi:${tipo}`} titolo={NOMI_PASSO[tipo].titolo} conteggio={c.rimandati ? `${c.oggi} + ${c.rimandati} domani` : c.oggi}>
                <p className="text-xs text-muted-foreground">{NOMI_PASSO[tipo].spiega}</p>
                {voci.map((p) => <VocePasso key={p.chiave} p={p} fai={fai} scarta={scarta} />)}
                {c.rimandati > 0 && <p className="text-xs text-muted-foreground">Altri {c.rimandati} domani: oggi il tempo è finito.</p>}
              </Sezione>
            );
          })}

          {d.coda.inAttesa.length > 0 && (
            <Sezione id="passi:attesa" titolo="Aspettano una sua risposta" conteggio={d.coda.inAttesa.length}>
              <p className="text-xs text-muted-foreground">Quando risponde, accetta, si iscrive o prenota, segnalo qui (poi lo farà l&apos;agente che legge i social).</p>
              {d.coda.inAttesa.map((a) => <VoceAttesa key={a.personaId} a={a} fai={fai} />)}
            </Sezione>
          )}

          <Sezione id="passi:aggiungi" titolo="Aggiungi una persona">
            <AggiungiPersona fatto={carica} errore={setErrore} />
          </Sezione>
          <Sezione id="passi:testi" titolo="Testi e limiti">
            <TestiELimiti testi={d.testi} limiti={d.limiti} salvato={carica} errore={setErrore} />
          </Sezione>
          <Sezione id="passi:claude" titolo="Collegamento con Claude">
            <CollegamentoClaude errore={setErrore} />
          </Sezione>
        </>
      )}
    </div>
  );
}
