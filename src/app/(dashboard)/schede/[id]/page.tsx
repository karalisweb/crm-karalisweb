"use client";

import { use, useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Check, ChevronRight, Copy, ExternalLink, Plus, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Sezione } from "@/components/ui/sezione";
import { chiama, coloreStato, ErroreBox, giorno, oggiIso, type Errore } from "@/components/schede/comuni";
import { ESITI, MOTIVI_SCARTO, NOMI_MOTIVO_SCHEDA, NOMI_VOCE, VOCI } from "@/lib/schede/stato";

/**
 * Una scheda azienda (v3.143): ogni sezione con le sue fonti, i passi possibili nello stato in cui è, il riscaldamento
 * del titolare dopo l'approvazione. Se un passo non è ammesso il CRM dice perché (stato.ts → passoAmmesso).
 */

interface Fonte { url: string; cosa?: string | null; letto_il?: string | null }
interface Social { social: string; url: string; di?: string; ultimo_post?: string | null; controllato?: boolean; letto_il?: string | null }
interface Scheda {
  id: string;
  partitaIva: string | null;
  casoStudioId: string | null;
  fatturato: number | null;
  dipendenti: number | null;
  dimensioneFonte: string | null;
  dimensioneLettaIl: string | null;
  difetto: string | null;
  soluzione: string | null;
  difettoRisoltoId: string | null;
  concorrente: { nome: string; voto?: number | null; recensioni?: number | null; fonte: string; letto_il: string } | null;
  titolareNome: string | null;
  titolareRuolo: string | null;
  titolareFonti: Fonte[];
  titolareSocial: Social[];
  personaId: string | null;
  bozzaMessaggio: string | null;
  messaggioSocial: string | null;
  createdAt: string;
  lead: { name: string; website: string | null; email: string | null; address: string | null; category: string | null; phone: string | null; googleMapsUrl: string | null; googleRating: number | null; googleReviewsCount: number | null };
  casoStudio: { id: string; titolo: string } | null;
  difettoRisolto: { id: string; voce: string; difetto: string; risultato: string; soluzione: string | null; casoStudio: { titolo: string } } | null;
  persona: { id: string; nome: string; interazioni: { tipo: string; quando: string; esito: string | null; postUrl: string | null; testo: string | null; registrataDa: string }[] } | null;
  osservazioni: { id: string; voce: string; esito: string; dettaglio: string | null; fonteUrl: string; lettoIl: string; agente: string }[];
  passi: { id: string; tipo: string; motivo: string | null; nota: string | null; chi: string; quando: string }[];
  stato: { codice: string; nome: string; motivo: string | null; nota: string | null; titolareAttivo: boolean; silenzioDal: string | null };
}
interface Caso { id: string; titolo: string; difettiRisolti: { id: string; voce: string; difetto: string; risultato: string; attivo: boolean }[] }

/** Il titolo del riquadro a destra, dove tocca ad Alessio. */
const TOCCA_A_TE: Record<string, string> = {
  DA_VERIFICARE: "Tocca a te: conferma il titolare",
  ANALIZZATA: "Tocca a te: sì o no",
  IN_RISCALDAMENTO: "Tocca a te: scaldalo",
  PRONTA_CONTATTO: "Tocca a te: manda il messaggio",
  CONTATTATA: "Tocca a te: com'è andata?",
};
const PRIMA = ["TROVATA", "DA_VERIFICARE", "TITOLARE_TROVATO", "ANALIZZATA"];
const DOPO = ["IN_RISCALDAMENTO", "VIA_BNI", "PRONTA_CONTATTO", "CONTATTATA", "CALL_FISSATA"];
const nomeMotivo = (m: string | null) => (m ? NOMI_MOTIVO_SCHEDA[m as keyof typeof NOMI_MOTIVO_SCHEDA] ?? m : "");
const nomeVoce = (v: string) => NOMI_VOCE[v as keyof typeof NOMI_VOCE] ?? v;

/** Il motivo per cui il CRM contatta (o ha contattato) quest'azienda, e cosa le ha scritto. */
function PercheContattarla({ s }: { s: Scheda }) {
  const mandata = s.persona?.interazioni.filter((i) => i.tipo === "RICHIESTA_CALL").at(-1) ?? null;
  const risposte = s.persona?.interazioni.filter((i) => i.tipo === "RISPOSTA_MAIL") ?? [];
  const soluzione = s.soluzione ?? s.difettoRisolto?.soluzione ?? null;
  const prova = s.osservazioni.filter((o) => o.esito === "difetto" && o.fonteUrl).at(-1)?.fonteUrl ?? null;
  return (
    <Card className="py-0 border-emerald-500/40">
      <CardContent className="p-3 space-y-2 text-sm">
        <div className="font-medium">Perché contattarla</div>
        <div className="break-words"><span className="text-muted-foreground">Il problema: </span>{s.difetto}</div>
        {prova && <div><Link2 url={prova} testo="Controlla sul sito →" /></div>}
        {s.difettoRisolto && <div className="break-words"><span className="text-muted-foreground">Già risolto per: </span>{s.difettoRisolto.casoStudio.titolo}</div>}
        {soluzione && <div className="break-words"><span className="text-muted-foreground">Cosa le proponi: </span>{soluzione}</div>}
        {!s.titolareNome && s.passi.some((x) => x.tipo === "SOLO_AZIENDA") && <div className="break-words"><span className="text-muted-foreground">A chi: </span>alla pagina dell&apos;azienda (il titolare non si trova), all&apos;attenzione del titolare</div>}
        {s.titolareNome && <div className="break-words"><span className="text-muted-foreground">A chi: </span>{s.titolareNome}{s.titolareRuolo ? ` (${s.titolareRuolo})` : ""}{s.lead.email ? ` · ${s.lead.email}` : " · nessuna email sul sito"}</div>}
        {mandata ? (
          <details className="rounded-md border p-2">
            <summary className="cursor-pointer">Messaggio mandato il {giorno(mandata.quando)}{risposte.length ? ` · ha risposto (${risposte.length})` : " · nessuna risposta per ora"}</summary>
            <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm">{mandata.testo}</pre>
            {risposte.map((r, i) => <pre key={i} className="mt-2 whitespace-pre-wrap break-words font-sans text-sm border-t pt-2"><span className="text-muted-foreground">Risposta del {giorno(r.quando)}: </span>{r.testo}</pre>)}
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** Cosa manca per il passo dopo: lo dice la scheda, non la memoria di Alessio. */
function prossimo(s: Scheda): string {
  switch (s.stato.codice) {
    case "TROVATA":
      return "Il CRM cerca il titolare (sito, Google, LinkedIn, registro delle imprese). Puoi anche scriverlo tu qui sotto.";
    case "DA_VERIFICARE":
      return "Il titolare ha una fonte sola: guarda il profilo e conferma, o scarta.";
    case "TITOLARE_TROVATO":
      return "Il CRM legge il sito e cerca il problema. Puoi anche scriverlo tu qui sotto.";
    case "ANALIZZATA":
      return "Tocca a te: sì o no. Con il sì il titolare va nella lista delle persone da commentare.";
    case "IN_RISCALDAMENTO":
      return "Scaldalo: mi piace e commenti (come domande) ai suoi post o a quelli della sua azienda. Segna quello che fai e il suo primo segno.";
    case "VIA_BNI":
      return "Né lui né l'azienda pubblicano: porta la scheda nei 121 con la domanda «conosci qualcuno in questa azienda?».";
    case "PRONTA_CONTATTO":
      return "Ha risposto: il CRM ti prepara il messaggio. Mandalo tu e premi «Messaggio mandato».";
    case "CONTATTATA":
      return "Messaggio mandato: segna la call fissata o il rifiuto.";
    default:
      return "";
  }
}

function Riga({ etichetta, children }: { etichetta: string; children: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:gap-3 text-sm">
      <span className="text-muted-foreground sm:w-40 shrink-0">{etichetta}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

const Mancante = () => <span className="text-amber-600 dark:text-amber-400">mancante</span>;
const Link2 = ({ url, testo }: { url: string; testo?: string }) => (
  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline break-all">{testo ?? url}<ExternalLink className="h-3 w-3 shrink-0" /></a>
);

function Campo({ etichetta, children }: { etichetta: string; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-xs text-muted-foreground">{etichetta}</span>{children}</label>;
}
const Select = (p: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className="w-full rounded-md border bg-background px-3 py-2 text-sm" />;

export default function SchedaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [s, setS] = useState<Scheda | null>(null);
  const [casi, setCasi] = useState<Caso[]>([]);
  const [errore, setErrore] = useState<Errore | null>(null);
  const [occupato, setOccupato] = useState(false);

  const carica = useCallback(async () => {
    const r = await chiama<{ scheda: Scheda; casi: Caso[] }>(`/api/schede/${id}`, "GET");
    if (r.ok) {
      setS(r.dati.scheda);
      setCasi(r.dati.casi);
    } else setErrore(r.errore);
  }, [id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento
    carica();
  }, [carica]);

  /** Una chiamata che cambia la scheda: poi si ricarica (lo stato lo ricalcola il CRM). */
  const fai = async (url: string, metodo: "POST" | "PUT", corpo: unknown, ok = "Fatto") => {
    setOccupato(true);
    const r = await chiama(url, metodo, corpo);
    setOccupato(false);
    if (!r.ok) {
      setErrore(r.errore);
      return false;
    }
    toast.success(ok);
    setErrore(null);
    await carica();
    return true;
  };
  const sezione = (sez: string, dati: unknown, ok?: string) => fai(`/api/schede/${id}`, "PUT", { sezione: sez, dati }, ok);
  const passo = (corpo: Record<string, unknown>, ok?: string) => fai(`/api/schede/${id}/passo`, "POST", corpo, ok);

  if (!s) return <div className="space-y-3 p-4">{errore ? <ErroreBox e={errore} chiudi={() => setErrore(null)} pagina={`/schede/${id}`} /> : <><Skeleton className="h-8 w-60" /><Skeleton className="h-40 w-full" /></>}</div>;

  const aperta = PRIMA.includes(s.stato.codice) || DOPO.includes(s.stato.codice);
  const prima = PRIMA.includes(s.stato.codice);

  return (
    <div className="min-w-0 space-y-4 p-4 max-w-5xl mx-auto">
      <Link href="/schede" className="inline-flex items-center gap-1 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Aziende</Link>
      <div className="space-y-1">
        <h1 className="text-xl font-bold break-words">{s.lead.name}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={coloreStato(s.stato.codice)}>{s.stato.nome}</Badge>
          {s.stato.motivo && <span className="text-sm text-muted-foreground">{nomeMotivo(s.stato.motivo)}{s.stato.nota ? `: ${s.stato.nota}` : ""}</span>}
        </div>
      </div>
      {errore && <ErroreBox e={errore} chiudi={() => setErrore(null)} pagina={`/schede/${id}`} />}

      {/* v3.155 (approvato da Alessio il 9/12): sul telefono una colonna; sul computer il perché a sinistra e «Tocca a te» a destra. */}
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px] md:items-start">
        <div className="min-w-0 space-y-4">
          {s.difetto && ["ANALIZZATA", "IN_RISCALDAMENTO", "PRONTA_CONTATTO", "CONTATTATA"].includes(s.stato.codice) && <PercheContattarla s={s} />}
          {s.stato.codice === "DA_VERIFICARE" && (
            <Card className="py-0"><CardContent className="p-3 space-y-1 text-sm">
              <div><span className="text-muted-foreground">Il titolare sarebbe: </span><span className="font-medium">{s.titolareNome}</span>{s.titolareRuolo && ` · ${s.titolareRuolo}`}</div>
              {s.titolareFonti.map((f) => <div key={f.url}><Link2 url={f.url} testo={`${f.cosa || "fonte"} →`} /></div>)}
            </CardContent></Card>
          )}
          {s.stato.codice === "IN_RISCALDAMENTO" && (
            <Card className="py-0"><CardContent className="p-3 space-y-2 text-sm">
              <div className="font-medium">Prima guarda se pubblica (ultimi 3 mesi)</div>
              <ProfiliSocial s={s} occupato={occupato} sezione={sezione} />
            </CardContent></Card>
          )}
          {(s.stato.codice === "PRONTA_CONTATTO" || (s.bozzaMessaggio && s.stato.codice === "CONTATTATA")) && <Contatto s={s} aperta={aperta} occupato={occupato} sezione={sezione} />}
        </div>
        {prossimo(s) && (
          <Card className="py-0 border-primary/40 md:sticky md:top-4"><CardContent className="p-3 space-y-3 text-sm">
            <div className="font-semibold">{TOCCA_A_TE[s.stato.codice] ?? "Prossimo passo"}</div>
            <p className="text-muted-foreground">{prossimo(s)}</p>
            <Decisioni s={s} occupato={occupato} passo={passo} />
            {s.persona && <AzioniTitolare s={s} occupato={occupato} fai={fai} />}
          </CardContent></Card>
        )}
      </div>

      {/* v3.153 (Alessio: "troppe informazioni"): tutto quello che non serve al passo di oggi sta qui, chiuso. */}
      <details className="group rounded-lg border">
        <summary className="flex cursor-pointer select-none list-none items-center gap-2 p-3 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
          <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" /> Tutto il resto (azienda, osservazioni, titolare, storico)
        </summary>
        <div className="space-y-4 p-3 pt-0">
      <StoricoTitolare s={s} />
      <Sezione id="scheda-azienda" titolo="Azienda" conteggio={s.partitaIva ? "P.IVA ok" : "P.IVA mancante"}>
        <Riga etichetta="Sito">{s.lead.website ? <Link2 url={s.lead.website} /> : <Mancante />}</Riga>
        <Riga etichetta="Indirizzo">{s.lead.address ?? <Mancante />}</Riga>
        <Riga etichetta="Settore">{s.lead.category ?? <Mancante />}</Riga>
        <Riga etichetta="Google Maps">{s.lead.googleMapsUrl ? <Link2 url={s.lead.googleMapsUrl} testo="scheda" /> : <Mancante />}{s.lead.googleRating != null && ` · ${s.lead.googleRating}★ (${s.lead.googleReviewsCount ?? 0} recensioni)`}</Riga>
        <Riga etichetta="Partita IVA">{s.partitaIva ?? <Mancante />}</Riga>
        <Riga etichetta="Caso studio">{s.casoStudio?.titolo ?? <Mancante />}</Riga>
        <Riga etichetta="Creata">{giorno(s.createdAt)}</Riga>
        {prima && <FormAzienda s={s} casi={casi} occupato={occupato} sezione={sezione} />}
      </Sezione>

      <Sezione id="scheda-dimensione" titolo="Dimensione" conteggio={s.fatturato != null || s.dipendenti != null ? "con fonte" : "mancante"}>
        <Riga etichetta="Fatturato">{s.fatturato != null ? `${s.fatturato.toLocaleString("it-IT")} €` : <Mancante />}</Riga>
        <Riga etichetta="Dipendenti">{s.dipendenti ?? <Mancante />}</Riga>
        {s.dimensioneFonte && <Riga etichetta="Fonte">{<Link2 url={s.dimensioneFonte} />} · letto il {giorno(s.dimensioneLettaIl)}</Riga>}
        {aperta && <FormDimensione occupato={occupato} sezione={sezione} />}
      </Sezione>

      <Sezione id="scheda-osservazioni" titolo="Osservazioni" conteggio={s.osservazioni.length}>
        {s.osservazioni.length === 0 && <p className="text-sm text-muted-foreground">Nessuna osservazione ancora.</p>}
        {s.osservazioni.map((o) => (
          <div key={o.id} className="rounded-md border p-2 text-sm space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{nomeVoce(o.voce)}</span>
              <Badge variant="outline" className={o.esito === "difetto" ? "border-red-500/40 text-red-600 dark:text-red-400" : o.esito === "mancante" ? "border-amber-500/40 text-amber-600 dark:text-amber-400" : ""}>{o.esito}</Badge>
            </div>
            {o.dettaglio && <div className="break-words">{o.dettaglio}</div>}
            <div className="text-xs text-muted-foreground break-words"><Link2 url={o.fonteUrl} testo="fonte" /> · letto il {giorno(o.lettoIl)} · {o.agente}</div>
          </div>
        ))}
        {aperta && <FormOsservazione occupato={occupato} sezione={sezione} />}
      </Sezione>

      <Sezione id="scheda-analisi" titolo="Problema" conteggio={s.difetto ? "trovato" : "da trovare"}>
        <Riga etichetta="Difetto principale">{s.difetto ?? <Mancante />}</Riga>
        <Riga etichetta="Soluzione">{s.soluzione ?? s.difettoRisolto?.soluzione ?? <Mancante />}</Riga>
        <Riga etichetta="Caso abbinato">{s.difettoRisolto ? <>{s.difettoRisolto.casoStudio.titolo} — {s.difettoRisolto.difetto} <span className="text-muted-foreground">(risultato: {s.difettoRisolto.risultato})</span></> : <Mancante />}</Riga>
        <Riga etichetta="Concorrente">{s.concorrente ? <>{s.concorrente.nome}{s.concorrente.voto != null && ` · ${s.concorrente.voto}★`}{s.concorrente.recensioni != null && ` (${s.concorrente.recensioni})`} · <Link2 url={s.concorrente.fonte} testo="fonte" /></> : <Mancante />}</Riga>
        {s.stato.codice === "TITOLARE_TROVATO" && <FormAnalisi s={s} casi={casi} occupato={occupato} sezione={sezione} passo={passo} />}
      </Sezione>

      <Sezione id="scheda-titolare" titolo="Titolare" conteggio={s.titolareNome ? `${s.titolareFonti.length} font${s.titolareFonti.length === 1 ? "e" : "i"}` : s.passi.some((x) => x.tipo === "SOLO_AZIENDA") ? "pagina dell'azienda" : "mancante"}>
        <Riga etichetta="Nome">{s.titolareNome ?? (s.passi.some((x) => x.tipo === "SOLO_AZIENDA") ? "Non trovato: si scalda la pagina dell'azienda" : <Mancante />)}{s.titolareRuolo && ` · ${s.titolareRuolo}`}</Riga>
        <Riga etichetta="Fonti">{s.titolareFonti.length ? <span className="space-y-1 block">{s.titolareFonti.map((f) => <span key={f.url} className="block"><Link2 url={f.url} testo={f.cosa || f.url} /> · {giorno(f.letto_il)}</span>)}</span> : <Mancante />}</Riga>
        <Riga etichetta="Social"><ProfiliSocial s={s} occupato={occupato} sezione={sezione} /></Riga>
        {s.persona && <Riga etichetta="Nel CRM">{s.persona.nome}</Riga>}
        {["TROVATA", "DA_VERIFICARE"].includes(s.stato.codice) && <FormTitolare s={s} occupato={occupato} sezione={sezione} passo={passo} />}
      </Sezione>

      <Sezione id="scheda-passi" titolo="Passi" conteggio={s.passi.length}>
        {s.passi.map((p) => (
          <div key={p.id} className="text-sm flex flex-wrap gap-x-2">
            <span className="text-muted-foreground">{giorno(p.quando)}</span>
            <span className="font-medium">{p.tipo}</span>
            {p.motivo && <span>{nomeMotivo(p.motivo)}</span>}
            {p.nota && <span className="text-muted-foreground break-words">«{p.nota}»</span>}
            <span className="text-muted-foreground">· {p.chi}</span>
          </div>
        ))}
      </Sezione>
        </div>
      </details>
    </div>
  );
}

type Sez = (sez: string, dati: unknown, ok?: string) => Promise<boolean>;

/**
 * I profili social del titolare e della sua azienda, con l'ultimo post. Chi li guarda (tu, mentre commenti) segna se
 * pubblicano: se nessuno ha post negli ultimi 3 mesi la scheda va da sola «via BNI» (v3.152).
 */
const TRE_SOCIAL = [
  { social: "facebook", nome: "Facebook", sito: "facebook.com" },
  { social: "instagram", nome: "Instagram", sito: "instagram.com" },
  { social: "linkedin", nome: "LinkedIn", sito: "linkedin.com" },
] as const;

/**
 * v3.156 (Alessio, 9/12: "mi servono i 3 social principali"): sempre Facebook, Instagram e LinkedIn, del titolare e
 * dell'azienda. Per ognuno: «Pubblica» o «Nessun post da 3 mesi»; se il CRM non l'ha trovato, il link per cercarlo e
 * un campo per incollarlo.
 */
function ProfiliSocial({ s, occupato, sezione }: { s: Scheda; occupato: boolean; sezione: Sez }) {
  const aperta = !["SCARTATA", "CHIUSA"].includes(s.stato.codice);
  const [incolla, setIncolla] = useState<Record<string, string>>({});
  const segna = (x: Social, recente: boolean) =>
    sezione("social", { social: [{ social: x.social, url: x.url, di: x.di ?? "titolare", ultimo_post: recente ? oggiIso() : "", controllato: true, letto_il: oggiIso() }] }, recente ? "Segnato: pubblica" : "Segnato: nessun post");
  const aggiungi = (social: string) => {
    const url = (incolla[social] ?? "").trim();
    if (!url) return;
    sezione("social", { social: [{ social, url, di: "azienda", letto_il: oggiIso() }] }, "Profilo aggiunto").then((ok) => ok && setIncolla({ ...incolla, [social]: "" }));
  };
  const nomeCerca = s.lead.name.replace(/\s+(s\.?r\.?l\.?s?|s\.?p\.?a\.?|s\.?n\.?c\.?|s\.?a\.?s\.?)\s*$/i, "").trim();
  return (
    <span className="space-y-3 block">
      {TRE_SOCIAL.map((t) => {
        const profili = s.titolareSocial.filter((x) => x.social === t.social);
        return (
          <span key={t.social} className="block space-y-1">
            <span className="block font-medium">{t.nome}</span>
            {profili.map((x) => (
              <span key={x.url} className="block">
                <Link2 url={x.url} testo={x.di === "azienda" ? "pagina dell'azienda" : "profilo del titolare"} /> · {x.ultimo_post ? `pubblica (segnato il ${giorno(x.ultimo_post)})` : x.controllato ? "nessun post negli ultimi 3 mesi" : "da guardare"}
                {aperta && (
                  <span className="mt-1 flex flex-wrap gap-1">
                    <Button size="sm" variant="outline" disabled={occupato} onClick={() => segna(x, true)}>Pubblica</Button>
                    <Button size="sm" variant="outline" disabled={occupato} onClick={() => segna(x, false)}>Nessun post da 3 mesi</Button>
                  </span>
                )}
              </span>
            ))}
            {!profili.length && (
              <span className="block space-y-1">
                <span className="block text-muted-foreground">
                  Non trovato · <a className="underline" href={`https://www.google.com/search?q=${encodeURIComponent(`site:${t.sito} "${nomeCerca}"`)}`} target="_blank" rel="noreferrer">cercalo su Google</a>
                </span>
                {aperta && (
                  <span className="flex gap-1">
                    <Input className="h-8" placeholder={`Incolla il link di ${t.nome}`} value={incolla[t.social] ?? ""} onChange={(e) => setIncolla({ ...incolla, [t.social]: e.target.value })} />
                    <Button size="sm" variant="outline" disabled={occupato || !(incolla[t.social] ?? "").trim()} onClick={() => aggiungi(t.social)}>Aggiungi</Button>
                  </span>
                )}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
type Pas = (corpo: Record<string, unknown>, ok?: string) => Promise<boolean>;

function FormAzienda({ s, casi, occupato, sezione }: { s: Scheda; casi: Caso[]; occupato: boolean; sezione: Sez }) {
  const [piva, setPiva] = useState(s.partitaIva ?? "");
  const [caso, setCaso] = useState(s.casoStudioId ?? "");
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] items-end border-t pt-2">
      <Campo etichetta="Partita IVA"><Input value={piva} onChange={(e) => setPiva(e.target.value)} placeholder="11 cifre" /></Campo>
      <Campo etichetta="Caso studio"><Select value={caso} onChange={(e) => setCaso(e.target.value)}><option value="">—</option>{casi.map((c) => <option key={c.id} value={c.id}>{c.titolo}</option>)}</Select></Campo>
      <Button variant="outline" disabled={occupato} onClick={() => sezione("azienda", { partita_iva: piva, caso_studio_id: caso || null }, "Salvato")}>Salva</Button>
    </div>
  );
}

function FormDimensione({ occupato, sezione }: { occupato: boolean; sezione: Sez }) {
  const [f, setF] = useState({ fatturato: "", dipendenti: "", fonte: "", letto_il: oggiIso() });
  return (
    <div className="grid gap-2 sm:grid-cols-2 border-t pt-2">
      <Campo etichetta="Fatturato (euro)"><Input inputMode="numeric" value={f.fatturato} onChange={(e) => setF({ ...f, fatturato: e.target.value })} /></Campo>
      <Campo etichetta="Dipendenti"><Input inputMode="numeric" value={f.dipendenti} onChange={(e) => setF({ ...f, dipendenti: e.target.value })} /></Campo>
      <Campo etichetta="Fonte (pagina) *"><Input value={f.fonte} onChange={(e) => setF({ ...f, fonte: e.target.value })} placeholder="https://…" /></Campo>
      <Campo etichetta="Letto il *"><Input type="date" value={f.letto_il} onChange={(e) => setF({ ...f, letto_il: e.target.value })} /></Campo>
      <Button variant="outline" disabled={occupato} onClick={() => sezione("dimensione", f, "Dimensione salvata")}>Salva la dimensione</Button>
    </div>
  );
}

function FormOsservazione({ occupato, sezione }: { occupato: boolean; sezione: Sez }) {
  const vuoto = { voce: "sito_telefono", esito: "difetto", dettaglio: "", fonte: "", letto_il: oggiIso() };
  const [f, setF] = useState(vuoto);
  return (
    <div className="grid gap-2 sm:grid-cols-2 border-t pt-2">
      <Campo etichetta="Voce"><Select value={f.voce} onChange={(e) => setF({ ...f, voce: e.target.value })}>{VOCI.map((v) => <option key={v} value={v}>{NOMI_VOCE[v]}</option>)}</Select></Campo>
      <Campo etichetta="Esito"><Select value={f.esito} onChange={(e) => setF({ ...f, esito: e.target.value })}>{ESITI.map((v) => <option key={v} value={v}>{v}</option>)}</Select></Campo>
      <div className="sm:col-span-2"><Campo etichetta="Cosa si vede"><Textarea rows={2} value={f.dettaglio} onChange={(e) => setF({ ...f, dettaglio: e.target.value })} /></Campo></div>
      <Campo etichetta="Fonte (pagina) *"><Input value={f.fonte} onChange={(e) => setF({ ...f, fonte: e.target.value })} placeholder="https://…" /></Campo>
      <Campo etichetta="Letto il *"><Input type="date" value={f.letto_il} onChange={(e) => setF({ ...f, letto_il: e.target.value })} /></Campo>
      <Button variant="outline" disabled={occupato} onClick={async () => (await sezione("osservazione", f, "Osservazione aggiunta")) && setF(vuoto)}><Plus className="h-4 w-4 mr-1" /> Aggiungi</Button>
    </div>
  );
}

function FormAnalisi({ s, casi, occupato, sezione, passo }: { s: Scheda; casi: Caso[]; occupato: boolean; sezione: Sez; passo: Pas }) {
  const [difetto, setDifetto] = useState(s.difetto ?? "");
  const [soluzione, setSoluzione] = useState(s.soluzione ?? "");
  const [dr, setDr] = useState(s.difettoRisoltoId ?? "");
  const [c, setC] = useState({ nome: "", voto: "", recensioni: "", fonte: "", letto_il: oggiIso() });
  const opzioni = casi.flatMap((k) => k.difettiRisolti.filter((d) => d.attivo).map((d) => ({ ...d, caso: k.titolo })));
  return (
    <div className="space-y-2 border-t pt-2">
      <Campo etichetta="Difetto principale (una frase, specifico)"><Textarea rows={2} value={difetto} onChange={(e) => setDifetto(e.target.value)} /></Campo>
      <Campo etichetta="Soluzione: cosa cambiare nel suo sito"><Textarea rows={2} value={soluzione} onChange={(e) => setSoluzione(e.target.value)} /></Campo>
      <Campo etichetta="Già risolto da">
        <Select value={dr} onChange={(e) => setDr(e.target.value)}>
          <option value="">— scegli un difetto risolto —</option>
          {opzioni.map((d) => <option key={d.id} value={d.id}>{d.caso} · {nomeVoce(d.voce)} · {d.difetto.slice(0, 60)}</option>)}
        </Select>
      </Campo>
      {opzioni.length === 0 && <p className="text-xs text-amber-600 dark:text-amber-400">Nessun caso studio ha ancora difetti risolti: aggiungili nella pagina delle schede.</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <Campo etichetta="Concorrente (facoltativo)"><Input value={c.nome} onChange={(e) => setC({ ...c, nome: e.target.value })} /></Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo etichetta="Voto"><Input inputMode="decimal" value={c.voto} onChange={(e) => setC({ ...c, voto: e.target.value })} /></Campo>
          <Campo etichetta="Recensioni"><Input inputMode="numeric" value={c.recensioni} onChange={(e) => setC({ ...c, recensioni: e.target.value })} /></Campo>
        </div>
        <Campo etichetta="Fonte del concorrente"><Input value={c.fonte} onChange={(e) => setC({ ...c, fonte: e.target.value })} placeholder="https://…" /></Campo>
        <Campo etichetta="Letto il"><Input type="date" value={c.letto_il} onChange={(e) => setC({ ...c, letto_il: e.target.value })} /></Campo>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={occupato} onClick={() => sezione("analisi", { difetto, soluzione, difetto_risolto_id: dr || null, ...(c.nome.trim() ? { concorrente: { ...c, voto: c.voto ? Number(c.voto.replace(",", ".")) : null } } : {}) }, "Analisi salvata")}>Salva l&apos;analisi</Button>
        <Button disabled={occupato} onClick={() => passo({ tipo: "ANALIZZATA" }, "Problema trovato")}><Check className="h-4 w-4 mr-1" /> Segna problema trovato</Button>
      </div>
      {s.difetto !== difetto && <p className="text-xs text-muted-foreground">Salva l&apos;analisi prima di segnarla analizzata.</p>}
    </div>
  );
}

function FormTitolare({ s, occupato, sezione, passo }: { s: Scheda; occupato: boolean; sezione: Sez; passo: Pas }) {
  const [nome, setNome] = useState(s.titolareNome ?? "");
  const [ruolo, setRuolo] = useState(s.titolareRuolo ?? "");
  const [fonti, setFonti] = useState<Fonte[]>(s.titolareFonti.length ? s.titolareFonti.map((f) => ({ ...f, letto_il: f.letto_il?.slice(0, 10) ?? oggiIso() })) : [{ url: "", cosa: "", letto_il: oggiIso() }]);
  const [social, setSocial] = useState<Social[]>(s.titolareSocial.map((x) => ({ ...x, ultimo_post: x.ultimo_post?.slice(0, 10) ?? "", letto_il: x.letto_il?.slice(0, 10) ?? oggiIso() })));
  const salva = () =>
    sezione("titolare", { nome, ruolo, fonti: fonti.filter((f) => f.url.trim()), social: social.filter((x) => x.url.trim()).map((x) => ({ ...x, ultimo_post: x.ultimo_post || null })) }, "Titolare salvato");
  const ancoraPrima = ["TROVATA", "DA_VERIFICARE"].includes(s.stato.codice);
  return (
    <div className="space-y-2 border-t pt-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <Campo etichetta="Nome e cognome"><Input value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
        <Campo etichetta="Ruolo"><Input value={ruolo} onChange={(e) => setRuolo(e.target.value)} placeholder="titolare, legale rappresentante…" /></Campo>
      </div>
      <div className="text-xs text-muted-foreground">Fonti che lo confermano (mai dedotto dall&apos;email o dal nome dell&apos;azienda)</div>
      {fonti.map((f, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[2fr_1fr_auto_auto] items-end">
          <Input value={f.url} placeholder="https://… (pagina)" onChange={(e) => setFonti(fonti.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
          <Input value={f.cosa ?? ""} placeholder="es. Registro Imprese" onChange={(e) => setFonti(fonti.map((x, j) => (j === i ? { ...x, cosa: e.target.value } : x)))} />
          <Input type="date" value={f.letto_il ?? ""} onChange={(e) => setFonti(fonti.map((x, j) => (j === i ? { ...x, letto_il: e.target.value } : x)))} />
          <Button variant="ghost" size="icon" aria-label="Togli" onClick={() => setFonti(fonti.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="ghost" size="sm" onClick={() => setFonti([...fonti, { url: "", cosa: "", letto_il: oggiIso() }])}><Plus className="h-3.5 w-3.5 mr-1" /> Fonte</Button>
      <div className="text-xs text-muted-foreground">Social del titolare (profili personali) e data dell&apos;ultimo post</div>
      {social.map((x, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_1fr_auto] items-end">
          <Select value={x.social} onChange={(e) => setSocial(social.map((y, j) => (j === i ? { ...y, social: e.target.value } : y)))}>
            <option value="linkedin">LinkedIn</option><option value="instagram">Instagram</option><option value="facebook">Facebook</option>
          </Select>
          <Input value={x.url} placeholder="https://…" onChange={(e) => setSocial(social.map((y, j) => (j === i ? { ...y, url: e.target.value } : y)))} />
          <Input type="date" title="Ultimo post" value={x.ultimo_post ?? ""} onChange={(e) => setSocial(social.map((y, j) => (j === i ? { ...y, ultimo_post: e.target.value } : y)))} />
          <Button variant="ghost" size="icon" aria-label="Togli" onClick={() => setSocial(social.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
        </div>
      ))}
      <Button variant="ghost" size="sm" onClick={() => setSocial([...social, { social: "linkedin", url: "", ultimo_post: "", letto_il: oggiIso() }])}><Plus className="h-3.5 w-3.5 mr-1" /> Social</Button>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={occupato} onClick={salva}>Salva il titolare</Button>
        {ancoraPrima && <Button disabled={occupato} onClick={() => passo({ tipo: "TITOLARE_DUE_FONTI" }, "Titolare trovato")}><Check className="h-4 w-4 mr-1" /> Due fonti: trovato</Button>}
        {s.stato.codice === "TROVATA" && <Button variant="outline" disabled={occupato} onClick={() => passo({ tipo: "TITOLARE_UNA_FONTE" }, "Da verificare")}>Una fonte: da verificare</Button>}
      </div>
    </div>
  );
}

/** Sì / no / conferma del titolare / scarto: i passi che toccano ad Alessio. */
function Decisioni({ s, occupato, passo }: { s: Scheda; occupato: boolean; passo: Pas }) {
  const [scarto, setScarto] = useState(false);
  const [motivo, setMotivo] = useState<string>(s.stato.codice === "TROVATA" ? "FUORI_PROFILO" : s.stato.codice === "DA_VERIFICARE" ? "TITOLARE_SBAGLIATO" : "ALESSIO");
  const [nota, setNota] = useState("");
  if (!PRIMA.includes(s.stato.codice)) return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {s.stato.codice === "ANALIZZATA" && <Button disabled={occupato} onClick={() => passo({ decisione: "si" }, "Sì")}><Check className="h-4 w-4 mr-1" /> Sì</Button>}
        {s.stato.codice === "DA_VERIFICARE" && <Button disabled={occupato} onClick={() => passo({ decisione: "conferma_titolare" }, "Titolare confermato")}><Check className="h-4 w-4 mr-1" /> Ho visto il profilo: è lui</Button>}
        <Button variant={s.stato.codice === "ANALIZZATA" ? "outline" : "ghost"} onClick={() => setScarto(!scarto)}><X className="h-4 w-4 mr-1" /> {s.stato.codice === "ANALIZZATA" ? "No" : "Scarta"}</Button>
      </div>
      {scarto && (
        <div className="space-y-2 rounded-md border p-2">
          <Campo etichetta="Perché"><Select value={motivo} onChange={(e) => setMotivo(e.target.value)}>{MOTIVI_SCARTO.map((m) => <option key={m} value={m}>{NOMI_MOTIVO_SCHEDA[m]}</option>)}</Select></Campo>
          <Textarea rows={2} placeholder="Due parole (obbligatorie se la scarti tu)" value={nota} onChange={(e) => setNota(e.target.value)} />
          <Button variant="destructive" disabled={occupato} onClick={() => passo(s.stato.codice === "ANALIZZATA" ? { decisione: "no", motivo, nota } : { tipo: "SCARTATA", motivo, nota }, "Scartata (resta con il motivo)")}>Scarta</Button>
        </div>
      )}
    </div>
  );
}

const MOSSE: { tipo: string; etichetta: string; esito?: string }[] = [
  { tipo: "MI_PIACE", etichetta: "Ho messo mi piace" },
  { tipo: "COMMENTO", etichetta: "Ho commentato" },
  { tipo: "SEGUITO", etichetta: "Lo seguo" },
  { tipo: "COLLEGAMENTO_CHIESTO", etichetta: "Ho chiesto il collegamento" },
];
const SEGNI: { tipo: string; etichetta: string; esito?: string }[] = [
  { tipo: "RISPOSTA_A_COMMENTO", etichetta: "Mi ha risposto" },
  { tipo: "MI_PIACE_RICEVUTO", etichetta: "Mi ha messo mi piace" },
  { tipo: "COLLEGAMENTO_ACCETTATO", etichetta: "Ha accettato il collegamento" },
];
const ESITI_CONTATTO: { tipo: string; etichetta: string; esito?: string }[] = [
  { tipo: "RICHIESTA_CALL", etichetta: "Messaggio mandato" },
  { tipo: "CALL_PRENOTATA", etichetta: "Call fissata" },
  { tipo: "RIFIUTO", etichetta: "Ha rifiutato" },
];
const NOMI_INTERAZIONE: Record<string, string> = Object.fromEntries([...MOSSE, ...SEGNI, ...ESITI_CONTATTO].map((m) => [m.tipo, m.etichetta]));

type Fai = (url: string, metodo: "POST" | "PUT", corpo: unknown, ok?: string) => Promise<boolean>;

/** v3.155: i pulsanti della fase di oggi, e basta (Alessio: "troppe informazioni"). */
function AzioniTitolare({ s, occupato, fai }: { s: Scheda; occupato: boolean; fai: Fai }) {
  const [post, setPost] = useState("");
  const segna = (tipo: string) => fai("/api/acquisizione/fatto", "POST", { personaId: s.persona!.id, tipo, postUrl: post.trim() || null }, "Segnato").then((ok) => ok && setPost(""));
  const pulsante = (m: { tipo: string; etichetta: string }, primario = false) => <Button key={m.tipo} size="sm" variant={primario ? "default" : "outline"} disabled={occupato} onClick={() => segna(m.tipo)}>{m.etichetta}</Button>;
  const c = s.stato.codice;
  if (c === "PRONTA_CONTATTO") return <div className="flex flex-wrap gap-2">{pulsante(ESITI_CONTATTO[0], true)}</div>;
  if (c === "CONTATTATA") return <div className="flex flex-wrap gap-2">{pulsante(ESITI_CONTATTO[1], true)}{pulsante(ESITI_CONTATTO[2])}</div>;
  if (c !== "IN_RISCALDAMENTO") return null;
  return (
    <div className="space-y-2">
      <Input value={post} onChange={(e) => setPost(e.target.value)} placeholder="Link del post" />
      <div className="text-xs text-muted-foreground">Cosa hai fatto</div>
      <div className="flex flex-wrap gap-2">{MOSSE.filter((m) => m.tipo !== "COLLEGAMENTO_CHIESTO").map((m) => pulsante(m))}</div>
      <div className="text-xs text-muted-foreground">Un suo segno (basta il primo)</div>
      <div className="flex flex-wrap gap-2">{SEGNI.map((m) => pulsante(m))}</div>
      {s.stato.silenzioDal && <p className="text-xs text-muted-foreground">Senza un suo segno esce il {giorno(new Date(new Date(s.stato.silenzioDal).getTime() + 28 * 86_400_000))}.</p>}
    </div>
  );
}

/** Lo storico del riscaldamento: sta in «Tutto il resto». */
function StoricoTitolare({ s }: { s: Scheda }) {
  const interazioni = s.persona?.interazioni ?? [];
  if (!interazioni.length) return null;
  return (
    <Sezione id="scheda-riscaldamento" titolo="Riscaldamento del titolare" conteggio={interazioni.length}>
      {interazioni.map((i, k) => (
        <div key={k} className="text-sm flex flex-wrap gap-x-2">
          <span className="text-muted-foreground">{giorno(i.quando)}</span>
          <span>{NOMI_INTERAZIONE[i.tipo] ?? i.tipo}</span>
          {i.postUrl && <a href={i.postUrl} target="_blank" rel="noreferrer" className="underline">post</a>}
        </div>
      ))}
    </Sezione>
  );
}

function Contatto({ s, aperta, occupato, sezione }: { s: Scheda; aperta: boolean; occupato: boolean; sezione: Sez }) {
  const [testo, setTesto] = useState(s.bozzaMessaggio ?? "");
  return (
    <Card className="py-0"><CardContent className="p-3 space-y-2">
      <div className="font-medium">{s.stato.codice === "CONTATTATA" ? "Il messaggio mandato" : s.bozzaMessaggio ? "Il messaggio" : "Il messaggio: il CRM lo scrive entro un'ora"}</div>
      <Textarea rows={8} value={testo} onChange={(e) => setTesto(e.target.value)} disabled={!aperta} />
      <div className="flex flex-wrap gap-2">
        {aperta && <Button variant="outline" disabled={occupato} onClick={() => sezione("contatto", { bozza_messaggio: testo }, "Bozza salvata")}>Salva la bozza</Button>}
        <Button variant="outline" onClick={() => navigator.clipboard.writeText(testo).then(() => toast.success("Copiato"))}><Copy className="h-4 w-4 mr-1" /> Copia</Button>
      </div>
    </CardContent></Card>
  );
}
