"use client";

import { use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
import { canaleSocialFermi, ESITI, GIORNI_SOCIAL_ATTIVO, MOTIVI_SCARTO, NOMI_MOTIVO_SCHEDA, NOMI_VOCE, VOCI } from "@/lib/schede/stato";
import { dividiMail, difettiMailDi, linkMail, QUANTI_DIFETTI, unisciMail } from "@/lib/schede/mail-regole";
import { daScaldareOggi, diChiE, GIORNI_BOZZA_VALIDA, NOMI_SOCIAL, problemiDi, ultimoPostDi, vale, vociSocial } from "@/lib/schede/social-regole";
import { titolarePossibileDi, titolariNoDi } from "@/lib/schede/catena-regole";

/**
 * Una scheda azienda (v3.143): ogni sezione con le sue fonti, i passi possibili nello stato in cui è, il riscaldamento
 * del titolare dopo l'approvazione. Se un passo non è ammesso il CRM dice perché (stato.ts → passoAmmesso).
 */

interface Fonte { url: string; cosa?: string | null; letto_il?: string | null }
interface Social {
  social: string;
  url: string;
  di?: string;
  ultimo_post?: string | null;
  controllato?: boolean;
  /** v3.166: i due no di Alessio: la pagina non è la loro; su questo social non ci sono. */
  sbagliato?: boolean;
  /** v3.170: l'ha detto il CRM leggendo i post (SELAS: un'associazione), non Alessio. */
  sbagliato_da?: string;
  sbagliato_perche?: string;
  assente?: boolean;
  letto_il?: string | null;
  /** v3.158: la lettura dei post fatta dal CRM. */
  post_letti_il?: string | null;
  post_trovati?: number | null;
  post_ultimo?: string | null;
  post_errore?: string | null;
}
interface BozzaPost { id: string; piattaforma: string; postUrl: string; estratto: string | null; testo: string; stato: string; createdAt: string; decisaAt: string | null }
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
  profilo: unknown;
  messaggioSocial: string | null;
  createdAt: string;
  lead: { name: string; website: string | null; email: string | null; address: string | null; category: string | null; phone: string | null; googleMapsUrl: string | null; googleRating: number | null; googleReviewsCount: number | null };
  casoStudio: { id: string; titolo: string } | null;
  difettoRisolto: { id: string; voce: string; difetto: string; risultato: string; soluzione: string | null; casoStudio: { titolo: string } } | null;
  persona: { id: string; nome: string; interazioni: { tipo: string; quando: string; esito: string | null; postUrl: string | null; testo: string | null; registrataDa: string }[]; bozze?: BozzaPost[] } | null;
  /** I profili di cui il CRM sta leggendo i post adesso. */
  letture?: string[];
  osservazioni: { id: string; voce: string; esito: string; dettaglio: string | null; fonteUrl: string; lettoIl: string; agente: string }[];
  passi: { id: string; tipo: string; motivo: string | null; nota: string | null; chi: string; quando: string }[];
  stato: { codice: string; nome: string; motivo: string | null; nota: string | null; titolareAttivo: boolean; silenzioDal: string | null; siScriveIl: string | null };
}
interface Caso { id: string; titolo: string; difettiRisolti: { id: string; voce: string; difetto: string; risultato: string; attivo: boolean }[] }

/** Il titolo del riquadro a destra, dove tocca ad Alessio. */
const TOCCA_A_TE: Record<string, string> = {
  DA_VERIFICARE: "Tocca a te: conferma il titolare",
  ANALIZZATA: "Tocca a te: sì o no",
  IN_RISCALDAMENTO: "Tocca a te: commenta",
  SOCIAL_FERMI: "Tocca a te: mandagli il messaggio",
  DA_SCRIVERE: "Tocca a te: manda la mail",
  PRONTA_CONTATTO: "Tocca a te: manda il messaggio",
  CONTATTATA: "Tocca a te: com'è andata?",
};
const PRIMA = ["TROVATA", "DA_VERIFICARE", "TITOLARE_TROVATO", "ANALIZZATA"];
const DOPO = ["IN_RISCALDAMENTO", "SOCIAL_FERMI", "DA_SCRIVERE", "VIA_BNI", "PRONTA_CONTATTO", "CONTATTATA", "CALL_FISSATA"];
const nomeMotivo = (m: string | null) => (m ? NOMI_MOTIVO_SCHEDA[m as keyof typeof NOMI_MOTIVO_SCHEDA] ?? m : "");
const nomeVoce = (v: string) => NOMI_VOCE[v as keyof typeof NOMI_VOCE] ?? v;

/**
 * v3.166 (Alessio, 14/12: "vanno accentuati i problemi, resi vividi, e anche come li possiamo risolvere"): per ogni
 * problema il fatto, cosa succede al cliente che li cerca e come si risolve. Sono gli stessi che finiscono nel messaggio.
 */
function Problemi({ s }: { s: Scheda }) {
  const problemi = problemiDi({ social: s.titolareSocial, difetto: s.difetto, soluzione: s.soluzione ?? s.difettoRisolto?.soluzione ?? null, osservazioni: s.osservazioni, altri: difettiMailDi(s.profilo) }).slice(0, QUANTI_DIFETTI);
  return (
    <div className="space-y-2">
      {problemi.map((p) => (
        <div key={p.fatto} className="space-y-1.5 rounded-md border border-red-500/30 border-l-4 border-l-red-500 bg-red-500/5 p-3">
          <div className="text-base font-semibold leading-snug break-words">{p.fatto}</div>
          <div className="break-words"><span className="font-medium text-red-600 dark:text-red-400">Cosa succede: </span>{p.succede}</div>
          {p.soluzione && <div className="break-words"><span className="font-medium text-emerald-700 dark:text-emerald-400">Come lo risolviamo: </span>{p.soluzione}</div>}
          {p.prova && <div className="text-xs"><Link2 url={p.prova} testo="Guardalo tu" /></div>}
        </div>
      ))}
    </div>
  );
}

/** Il motivo per cui il CRM contatta (o ha contattato) quest'azienda, e cosa le ha scritto. */
function PercheContattarla({ s }: { s: Scheda }) {
  const mandata = s.persona?.interazioni.filter((i) => i.tipo === "RICHIESTA_CALL").at(-1) ?? null;
  const risposte = s.persona?.interazioni.filter((i) => i.tipo === "RISPOSTA_MAIL") ?? [];
  return (
    <Card className="py-0 border-emerald-500/40">
      <CardContent className="p-3 space-y-2 text-sm">
        <div className="font-medium">Perché contattarla</div>
        <Problemi s={s} />
        {s.difettoRisolto && <div className="break-words"><span className="text-muted-foreground">Già risolto per: </span>{s.difettoRisolto.casoStudio.titolo}</div>}
        {!s.titolareNome && s.passi.some((x) => x.tipo === "SOLO_AZIENDA") && <div className="break-words"><span className="text-muted-foreground">A chi: </span>{s.stato.codice === "DA_SCRIVERE" ? <>all&apos;azienda, {s.lead.email} (il titolare non si trova)</> : <>alla pagina dell&apos;azienda (il titolare non si trova), all&apos;attenzione del titolare</>}</div>}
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

const postRecente = (d: Date | null) => !!d && Date.now() - d.getTime() <= GIORNI_SOCIAL_ATTIVO * 86_400_000;

/** v3.170: «Da scaldare» tocca ad Alessio solo se c'è un commento pronto o una pagina che il CRM non riesce a leggere. */
const tocca = (s: Scheda) => s.stato.codice !== "IN_RISCALDAMENTO" || daScaldareOggi(vociSocial(s.titolareSocial), (s.persona?.bozze ?? []).map((b) => ({ stato: b.stato, createdAt: new Date(b.createdAt) })), new Date());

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
      return tocca(s)
        ? "Pubblica i commenti che ti ha preparato il CRM. Se una pagina è «Da guardare», il CRM non riesce a leggerla: guardala tu."
        : "Non devi fare niente: i post li legge il CRM ogni mattina. Se c'è da commentare la ritrovi nella lista di oggi.";
    case "SOCIAL_FERMI":
      return "Non c'è niente da scaldare, o non ha risposto ai tuoi commenti: gli scrivi in privato. Il messaggio lo prepara il CRM, puoi correggerlo.";
    case "DA_SCRIVERE":
      return "Non c'è niente da scaldare, o non ha risposto ai tuoi commenti, e chi decide non è su LinkedIn: gli scrivi una mail con i difetti e come si risolvono. La manda la tua posta, non il CRM.";
    case "VIA_BNI":
      return "Non c'è modo di scrivergli (né LinkedIn, né mail, né Instagram): porta la scheda nei 121 con la domanda «conosci qualcuno in questa azienda?». Se una pagina era sbagliata, incolla quella giusta e riparte. Se trovi un indirizzo email, scrivilo qui sotto: il CRM ti prepara la mail.";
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

  // v3.158: aperta una scheda da scaldare, il CRM rilegge i post dei profili che pubblicano (se non l'ha fatto da
  // qualche giorno); mentre legge, la pagina si aggiorna ogni 5 secondi.
  const avviata = useRef(false);
  const codice = s?.stato.codice;
  useEffect(() => {
    if (codice !== "IN_RISCALDAMENTO" || avviata.current) return;
    avviata.current = true;
    chiama<{ letture: string[] }>(`/api/schede/${id}/post`, "POST", {}).then((r) => {
      if (r.ok && r.dati.letture.length) carica();
    });
  }, [codice, id, carica]);
  const leggendo = s?.letture?.length ?? 0;
  useEffect(() => {
    if (!leggendo) return;
    const t = setTimeout(() => carica(), 5000);
    return () => clearTimeout(t);
  }, [leggendo, s, carica]);
  const leggiPost = async (url: string) => {
    const r = await chiama<{ letture: string[] }>(`/api/schede/${id}/post`, "POST", { url });
    if (!r.ok) setErrore(r.errore);
    await carica();
  };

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
          {s.difetto && ["ANALIZZATA", "IN_RISCALDAMENTO", "DA_SCRIVERE", "PRONTA_CONTATTO", "CONTATTATA"].includes(s.stato.codice) && <PercheContattarla s={s} />}
          {s.stato.codice === "DA_VERIFICARE" && (
            <Card className="py-0"><CardContent className="p-3 space-y-1 text-sm">
              <div><span className="text-muted-foreground">Il titolare sarebbe: </span><span className="font-medium">{s.titolareNome}</span>{s.titolareRuolo && ` · ${s.titolareRuolo}`}</div>
              {s.titolareFonti.map((f) => <div key={f.url}><Link2 url={f.url} testo={`${f.cosa || "fonte"} →`} /></div>)}
            </CardContent></Card>
          )}
          {s.stato.codice === "SOCIAL_FERMI" && <GancioSocial s={s} />}
          {["IN_RISCALDAMENTO", "SOCIAL_FERMI", "DA_SCRIVERE", "VIA_BNI"].includes(s.stato.codice) && (
            <Card className="py-0"><CardContent className="p-3 space-y-2 text-sm">
              <div className="font-medium">Dove pubblica</div>
              <ProfiliSocial s={s} occupato={occupato} sezione={sezione} leggiPost={leggiPost} />
            </CardContent></Card>
          )}
          {(s.stato.codice === "PRONTA_CONTATTO" || (s.bozzaMessaggio && s.stato.codice === "CONTATTATA")) && <Contatto s={s} aperta={aperta} occupato={occupato} sezione={sezione} />}
        </div>
        {prossimo(s) && (
          <Card className="py-0 border-primary/40 md:sticky md:top-4"><CardContent className="p-3 space-y-3 text-sm">
            <div className="font-semibold">{tocca(s) ? TOCCA_A_TE[s.stato.codice] ?? "Prossimo passo" : "Non tocca a te"}</div>
            <p className="text-muted-foreground">{prossimo(s)}</p>
            {s.stato.codice === "ANALIZZATA" && !s.titolareNome && <ChiDecidePossibile s={s} occupato={occupato} sezione={sezione} />}
            <Decisioni s={s} occupato={occupato} passo={passo} />
            {s.stato.codice === "VIA_BNI" && <IndirizzoMail s={s} occupato={occupato} sezione={sezione} />}
            {s.stato.codice === "DA_SCRIVERE" && s.persona && <MailDifetti key={s.bozzaMessaggio ?? ""} s={s} occupato={occupato} fai={fai} sezione={sezione} />}
            {s.persona && <AzioniTitolare s={s} occupato={occupato} fai={fai} />}
            {s.persona && <TogliDallaLista s={s} occupato={occupato} fai={fai} />}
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
        <Riga etichetta="Social"><ProfiliSocial s={s} occupato={occupato} sezione={sezione} leggiPost={leggiPost} /></Riga>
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
function ProfiliSocial({ s, occupato, sezione, leggiPost }: { s: Scheda; occupato: boolean; sezione: Sez; leggiPost: (url: string) => Promise<void> }) {
  const aperta = !["SCARTATA", "CHIUSA"].includes(s.stato.codice);
  const [incolla, setIncolla] = useState<Record<string, string>>({});
  // v3.158: segnato una volta, i due pulsanti si spengono; «cambia» li riaccende.
  const [cambia, setCambia] = useState<Record<string, boolean>>({});
  const segna = async (x: Social, recente: boolean) => {
    const ok = await sezione("social", { social: [{ social: x.social, url: x.url, di: x.di ?? "titolare", ultimo_post: recente ? oggiIso() : "", controllato: true, letto_il: oggiIso() }] }, recente ? "Segnato: pubblica" : "Segnato: nessun post");
    if (!ok) return;
    setCambia((c) => ({ ...c, [x.url]: false }));
    // Pubblica: il CRM entra in quel social, legge gli ultimi post e scrive i commenti.
    if (recente) await leggiPost(x.url);
  };
  // v3.166: la pagina trovata non è la loro (resta scritta, così il CRM non la rimette), o su quel social non ci sono.
  const sbagliata = (x: Social, si: boolean) => sezione("social", { social: [{ social: x.social, url: x.url, di: x.di ?? "titolare", sbagliato: si, letto_il: oggiIso() }] }, si ? "Tolta: pagina sbagliata" : "Rimessa");
  const assente = (social: string, si: boolean) => sezione("social", { social: [{ social, assente: si, letto_il: oggiIso() }] }, si ? "Segnato: non ce l'ha" : "Annullato");
  const aggiungi = (social: string) => {
    const url = (incolla[social] ?? "").trim();
    if (!url) return;
    sezione("social", { social: [{ social, url, di: diChiE(url), letto_il: oggiIso() }] }, "Profilo aggiunto").then((ok) => ok && setIncolla({ ...incolla, [social]: "" }));
  };
  const nomeCerca = s.lead.name.replace(/\s+(s\.?r\.?l\.?s?|s\.?p\.?a\.?|s\.?n\.?c\.?|s\.?a\.?s\.?)\s*$/i, "").trim();
  return (
    <span className="space-y-3 block">
      {TRE_SOCIAL.map((t) => {
        const voci = s.titolareSocial.filter((x) => x.social === t.social);
        const profili = voci.filter(vale);
        const tolte = voci.filter((x) => x.sbagliato);
        const nonCe = voci.some((x) => x.assente);
        return (
          <span key={t.social} className="block space-y-1">
            <span className="block font-medium">{t.nome}</span>
            {profili.map((x) => {
              const post = ultimoPostDi(x as unknown as Record<string, unknown>);
              const segnato = post.guardato;
              const spenti = segnato && !cambia[x.url];
              const legge = s.letture?.includes(x.url);
              return (
                <span key={x.url} className="block">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Link2 url={x.url} testo={x.di === "azienda" ? "pagina dell'azienda" : "profilo del titolare"} />
                    {post.letto ? (
                      <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${postRecente(post.ultimo) ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>{post.ultimo ? `Ultimo post: ${giorno(post.ultimo)}` : "Nessun post visibile"}</span>
                    ) : x.ultimo_post ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><Check className="h-3 w-3" /> Pubblica · segnato il {giorno(x.ultimo_post)}</span>
                    ) : x.controllato ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground"><X className="h-3 w-3" /> Nessun post da 3 mesi{x.letto_il ? ` · segnato il ${giorno(x.letto_il)}` : ""}</span>
                    ) : (
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">Da guardare</span>
                    )}
                  </span>
                  {aperta && (
                    <span className="mt-1 flex flex-wrap items-center gap-1">
                      <Button size="sm" variant="outline" disabled={occupato || spenti} className={spenti && x.ultimo_post ? "disabled:opacity-100 border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : ""} onClick={() => segna(x, true)}>Pubblica</Button>
                      <Button size="sm" variant="outline" disabled={occupato || spenti} className={spenti && x.controllato && !x.ultimo_post ? "disabled:opacity-100 border-foreground/40 bg-muted font-semibold" : ""} onClick={() => segna(x, false)}>Nessun post da 3 mesi</Button>
                      {spenti && <button type="button" className="text-xs text-muted-foreground underline px-1" onClick={() => setCambia((c) => ({ ...c, [x.url]: true }))}>cambia</button>}
                      <Button size="sm" variant="ghost" disabled={occupato} className="text-red-600 dark:text-red-400" onClick={() => sbagliata(x, true)}>Pagina sbagliata</Button>
                    </span>
                  )}
                  {(x.ultimo_post || x.post_letti_il || legge) && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {legge ? (
                        <span className="text-amber-600 dark:text-amber-400">Sto leggendo gli ultimi post…</span>
                      ) : x.post_errore ? (
                        <>Non sono riuscito a leggere i post: {x.post_errore} <button type="button" className="underline" onClick={() => leggiPost(x.url)}>Riprova</button></>
                      ) : x.post_letti_il ? (
                        x.post_trovati ? `Post letti il ${giorno(x.post_letti_il)}: ${x.post_trovati} nell'ultimo mese.` : `Letti il ${giorno(x.post_letti_il)}: nessun post nell'ultimo mese${x.post_ultimo ? ` (l'ultimo è del ${giorno(x.post_ultimo)})` : ""}.`
                      ) : null}
                    </span>
                  )}
                </span>
              );
            })}
            {tolte.map((x) => (
              <span key={x.url} className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <a href={x.url} target="_blank" rel="noreferrer" className="line-through break-all">{x.url.replace(/^https?:\/\/(www\.)?/, "")}</a> pagina sbagliata{x.sbagliato_da === "crm" && ` (l'ha tolta il CRM${x.sbagliato_perche ? `: ${x.sbagliato_perche}` : ""})`}
                {aperta && <button type="button" className="underline" disabled={occupato} onClick={() => sbagliata(x, false)}>era giusta</button>}
              </span>
            ))}
            {!profili.length && (
              <span className="block space-y-1">
                <span className="block text-muted-foreground">
                  {nonCe ? <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-semibold"><X className="h-3 w-3" /> Non ce l&apos;ha {aperta && <button type="button" className="font-normal underline" disabled={occupato} onClick={() => assente(t.social, false)}>annulla</button>}</span> : tolte.length ? "Manca quella giusta" : "Non trovato"} · <a className="underline" href={`https://www.google.com/search?q=${encodeURIComponent(`site:${t.sito} "${nomeCerca}"`)}`} target="_blank" rel="noreferrer">cercalo su Google</a>
                </span>
                {aperta && (
                  <span className="flex flex-wrap gap-1">
                    <Input className="h-8 min-w-40 flex-1" placeholder={`Incolla il link di ${t.nome}`} value={incolla[t.social] ?? ""} onChange={(e) => setIncolla({ ...incolla, [t.social]: e.target.value })} />
                    <Button size="sm" variant="outline" disabled={occupato || !(incolla[t.social] ?? "").trim()} onClick={() => aggiungi(t.social)}>Aggiungi</Button>
                    {!nonCe && <Button size="sm" variant="outline" disabled={occupato} onClick={() => assente(t.social, true)}>Non ce l&apos;ha</Button>}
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
  const [social, setSocial] = useState<Social[]>(s.titolareSocial.filter(vale).map((x) => ({ ...x, ultimo_post: x.ultimo_post?.slice(0, 10) ?? "", letto_il: x.letto_il?.slice(0, 10) ?? oggiIso() })));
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
/** v3.169: un nome con una fonte sola per un'azienda già analizzata. Alessio guarda il profilo e dice se è lui. */
function ChiDecidePossibile({ s, occupato, sezione }: { s: Scheda; occupato: boolean; sezione: (sez: string, dati: unknown, ok?: string) => Promise<boolean> }) {
  const t = titolarePossibileDi(s.profilo);
  if (!t) return null;
  const eLui = async () => {
    if (!(await sezione("titolare", { nome: t.nome, ruolo: t.ruolo, fonti: t.fonti }, t.linkedin ? undefined : "Titolare confermato"))) return;
    if (t.linkedin) await sezione("social", { social: [{ social: "linkedin", url: t.linkedin, di: "titolare", letto_il: oggiIso() }] }, "Titolare confermato, con il suo LinkedIn");
  };
  const nonELui = () => sezione("azienda", { profilo: { titolare_possibile: null, titolare_no: [...titolariNoDi(s.profilo), t.nome] } }, "Tolto: non è lui");
  return (
    <div className="rounded-md border p-2 space-y-2">
      <div className="break-words"><span className="text-muted-foreground">Chi decide potrebbe essere </span><span className="font-medium">{t.nome}</span>{t.ruolo && ` · ${t.ruolo}`}</div>
      {t.fonti.map((f) => <div key={f.url} className="break-words"><Link2 url={f.url} testo={`Guarda: ${f.cosa || "fonte"} →`} /></div>)}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={occupato} onClick={eLui}><Check className="h-4 w-4 mr-1" /> È lui</Button>
        <Button size="sm" variant="outline" disabled={occupato} onClick={nonELui}><X className="h-4 w-4 mr-1" /> Non è lui</Button>
      </div>
    </div>
  );
}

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

/** v3.172 (Alessio, 18/12: "c'è modo di archiviare alcune aziende?"): dopo il sì non c'era modo di toglierne una. */
const SI_TOGLIE = ["IN_RISCALDAMENTO", "SOCIAL_FERMI", "DA_SCRIVERE", "PRONTA_CONTATTO", "CONTATTATA"];

function TogliDallaLista({ s, occupato, fai }: { s: Scheda; occupato: boolean; fai: Fai }) {
  const [apri, setApri] = useState(false);
  const [nota, setNota] = useState("");
  if (!s.persona || !SI_TOGLIE.includes(s.stato.codice)) return null;
  const togli = () => fai("/api/acquisizione/fatto", "POST", { personaId: s.persona!.id, tipo: "USCITA", esito: "ALTRO", testo: nota.trim() || null }, "Tolta dalla lista");
  return (
    <div className="space-y-2 border-t pt-2">
      {!apri && <Button size="sm" variant="ghost" className="text-muted-foreground" disabled={occupato} onClick={() => setApri(true)}><X className="h-4 w-4 mr-1" /> Togli dalla lista</Button>}
      {apri && (
        <div className="space-y-2 rounded-md border p-2">
          <p className="text-xs text-muted-foreground">Esce dalla lista e il CRM non ti prepara più niente. La ritrovi in «Tutto il resto», tra le chiuse.</p>
          <Textarea rows={2} placeholder="Perché (se vuoi)" value={nota} onChange={(e) => setNota(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="destructive" disabled={occupato} onClick={togli}>Togli</Button>
            <Button size="sm" variant="ghost" disabled={occupato} onClick={() => setApri(false)}>Lascia</Button>
          </div>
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
  const segna = (tipo: string) => fai("/api/acquisizione/fatto", "POST", { personaId: s.persona!.id, tipo }, "Segnato");
  const pulsante = (m: { tipo: string; etichetta: string }, primario = false) => <Button key={m.tipo} size="sm" variant={primario ? "default" : "outline"} disabled={occupato} onClick={() => segna(m.tipo)}>{m.etichetta}</Button>;
  const c = s.stato.codice;
  if (c === "PRONTA_CONTATTO") return <div className="flex flex-wrap gap-2">{pulsante(ESITI_CONTATTO[0], true)}</div>;
  if (c === "CONTATTATA") return <div className="flex flex-wrap gap-2">{pulsante(ESITI_CONTATTO[1], true)}{pulsante(ESITI_CONTATTO[2])}</div>;
  if (c === "SOCIAL_FERMI") return <MessaggioSocialFermi s={s} occupato={occupato} fai={fai} />;
  if (c !== "IN_RISCALDAMENTO") return null;
  return (
    <div className="space-y-2">
      {tocca(s) && <p className="rounded-md bg-muted/50 p-2 text-xs text-muted-foreground">Seguilo e metti mi piace ai suoi post: lo fai sempre, non serve segnarlo.</p>}
      <CommentiPronti s={s} occupato={occupato} fai={fai} />
      <div className="border-t pt-2 text-xs text-muted-foreground">Un suo segno (basta il primo)</div>
      <div className="flex flex-wrap gap-2">{SEGNI.map((m) => pulsante(m))}</div>
      {s.stato.siScriveIl && <p className="text-xs text-muted-foreground">Se non risponde, dal {giorno(s.stato.siScriveIl)} il CRM ti prepara il messaggio.</p>}
    </div>
  );
}

const ROMA = (d: string | Date) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });

/**
 * v3.158 (Alessio, 9/12): i suoi ultimi post letti dal CRM, ognuno con il commento pronto: «Apri» il post, «Copia» il
 * commento, lo incolli tu; poi «Ho commentato». Post dell'ultimo mese; quelli commentati oggi restano spuntati.
 */
function CommentiPronti({ s, occupato, fai }: { s: Scheda; occupato: boolean; fai: Fai }) {
  const [copiato, setCopiato] = useState<string | null>(null);
  // L'ora di quando si apre la pagina (non a ogni disegno).
  const [ora] = useState(() => Date.now());
  const oggi = ROMA(new Date(ora));
  const limite = ora - GIORNI_BOZZA_VALIDA * 86_400_000;
  const bozze = (s.persona?.bozze ?? []).filter((b) => (b.stato === "DA_PUBBLICARE" && new Date(b.createdAt).getTime() > limite) || (b.stato === "PUBBLICATA" && b.decisaAt && ROMA(b.decisaAt) === oggi));
  const copia = async (b: BozzaPost) => {
    try {
      await navigator.clipboard.writeText(b.testo);
      setCopiato(b.id);
      toast.success("Commento copiato");
    } catch {
      toast.error("Non riesco a copiare: selezionalo e copialo a mano");
    }
  };
  return (
    <div className="space-y-2">
      <div className="text-xs text-muted-foreground">I suoi ultimi post, con il commento pronto</div>
      {!!s.letture?.length && <p className="text-xs text-amber-600 dark:text-amber-400">Sto leggendo gli ultimi post…</p>}
      {!bozze.length && !s.letture?.length && (
        <p className="text-xs">Nessun post nuovo da commentare: il CRM ricontrolla domani mattina.</p>
      )}
      {bozze.map((b) =>
        b.stato === "PUBBLICATA" ? (
          <div key={b.id} className="rounded-md border p-2 text-xs">
            <span className="font-semibold">{NOMI_SOCIAL[b.piattaforma] ?? b.piattaforma}</span> · post del {giorno(b.createdAt)}
            <div className="mt-1 flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><Check className="h-3 w-3" /> Commentato oggi</div>
          </div>
        ) : (
          <div key={b.id} className="space-y-2 rounded-md border p-2">
            <div className="text-xs"><span className="font-semibold">{NOMI_SOCIAL[b.piattaforma] ?? b.piattaforma}</span> · post del {giorno(b.createdAt)}</div>
            {b.estratto && <p className="line-clamp-2 text-xs text-muted-foreground break-words">{b.estratto}</p>}
            <p className="whitespace-pre-wrap break-words rounded-md border border-emerald-500/40 bg-emerald-500/5 p-2 text-sm">{b.testo}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" asChild><a href={b.postUrl} target="_blank" rel="noreferrer">Apri <ExternalLink className="h-3 w-3" /></a></Button>
              <Button size="sm" variant="outline" onClick={() => copia(b)}>{copiato === b.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copiato === b.id ? "Copiato" : "Copia"}</Button>
              <Button size="sm" disabled={occupato} onClick={() => fai("/api/acquisizione/fatto", "POST", { personaId: s.persona!.id, tipo: "COMMENTO", bozzaId: b.id }, "Segnato: commentato")}>Ho commentato</Button>
            </div>
          </div>
        ),
      )}
    </div>
  );
}

/** v3.160: a chi e dove si manda il messaggio di «Social fermi» (stessa regola del CRM, stato.ts). */
function canaleDi(s: Scheda): { canale: "linkedin" | "instagram"; url: string } | null {
  const social = s.titolareSocial.filter(vale).map((x) => ({ social: x.social, url: x.url, di: x.di === "azienda" ? ("azienda" as const) : ("titolare" as const), ultimoPost: null }));
  const canale = canaleSocialFermi(social);
  if (!canale) return null;
  const p = canale === "linkedin" ? social.find((x) => x.social === "linkedin" && x.di !== "azienda" && /linkedin\.com\/in\//i.test(x.url)) : social.find((x) => x.social === "instagram");
  return p ? { canale, url: p.url } : null;
}

/** Il gancio di chi non pubblica: i social fermi (v3.160, approvato da Alessio il 9/12). */
function GancioSocial({ s }: { s: Scheda }) {
  const dove = canaleDi(s);
  return (
    <Card className="py-0 border-emerald-500/40">
      <CardContent className="p-3 space-y-2 text-sm">
        <div className="font-medium">Perché contattarla</div>
        <Problemi s={s} />
        {s.lead.category && <div className="break-words"><span className="text-muted-foreground">Il loro lavoro: </span>{s.lead.category}{s.lead.website ? <> · <Link2 url={s.lead.website} testo="sito" /></> : null}</div>}
        <div className="break-words"><span className="text-muted-foreground">A chi: </span>{dove?.canale === "linkedin" ? `${s.titolareNome ?? "il titolare"}${s.titolareRuolo ? ` (${s.titolareRuolo})` : ""} · LinkedIn` : `la pagina Instagram dell'azienda${s.titolareNome ? `, all'attenzione di ${s.titolareNome}` : ""}`}</div>
      </CardContent>
    </Card>
  );
}

/**
 * Il messaggio di «Social fermi»: lo scrive il CRM (3 idee di post), Alessio lo corregge, lo copia e lo manda su LinkedIn
 * o Instagram, poi «Messaggio mandato». «Un altro» lo fa riscrivere con idee diverse.
 */
function MessaggioSocialFermi({ s, occupato, fai }: { s: Scheda; occupato: boolean; fai: Fai }) {
  const [testo, setTesto] = useState(s.bozzaMessaggio ?? "");
  const [scrive, setScrive] = useState(false);
  const [visto, setVisto] = useState(s.bozzaMessaggio);
  // Il CRM ha scritto (o riscritto) il messaggio: la casella prende il testo nuovo.
  if (s.bozzaMessaggio !== visto) {
    setVisto(s.bozzaMessaggio);
    setTesto(s.bozzaMessaggio ?? "");
  }
  const dove = canaleDi(s);
  const nome = dove?.canale === "instagram" ? "Instagram" : "LinkedIn";
  const altro = async () => {
    setScrive(true);
    await fai(`/api/schede/${s.id}/messaggio`, "POST", {}, "Messaggio riscritto");
    setScrive(false);
  };
  const salvaSeCambiato = async () => (testo.trim() && testo !== s.bozzaMessaggio ? fai(`/api/schede/${s.id}`, "PUT", { sezione: "contatto", dati: { bozza_messaggio: testo, social: dove?.canale ?? null } }, "Messaggio salvato") : true);
  return (
    <div className="space-y-2">
      {s.bozzaMessaggio || testo ? (
        <Textarea rows={14} value={testo} onChange={(e) => setTesto(e.target.value)} className="text-sm" />
      ) : (
        <p className="rounded-md border p-2 text-xs text-muted-foreground">{scrive ? "Il CRM sta leggendo il sito e scrivendo il messaggio…" : "Il CRM lo scrive entro un'ora. Se lo vuoi subito: «Scrivilo adesso»."}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {testo && <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(testo).then(() => toast.success("Messaggio copiato"), () => toast.error("Non riesco a copiare: selezionalo e copialo a mano"))}><Copy className="h-3 w-3" /> Copia</Button>}
        {dove && <Button size="sm" variant="outline" asChild><a href={dove.url} target="_blank" rel="noreferrer">Apri {nome} <ExternalLink className="h-3 w-3" /></a></Button>}
        <Button size="sm" variant="outline" disabled={occupato || scrive} onClick={altro}>{scrive ? "Scrivo…" : testo ? "Un altro" : "Scrivilo adesso"}</Button>
        {testo && testo !== s.bozzaMessaggio && <Button size="sm" variant="outline" disabled={occupato} onClick={salvaSeCambiato}>Salva</Button>}
      </div>
      <p className="text-xs text-muted-foreground">{dove?.canale === "instagram" ? "Su Instagram: mandalo in privato alla pagina dell'azienda." : "Su LinkedIn: chiedi il collegamento, poi mandalo appena accetta."}</p>
      <Button size="sm" disabled={occupato || !testo.trim()} onClick={async () => {
        if (!(await salvaSeCambiato())) return;
        await fai("/api/acquisizione/fatto", "POST", { personaId: s.persona!.id, tipo: "RICHIESTA_CALL", testo, piattaforma: dove?.canale ?? null }, "Segnato: messaggio mandato");
      }}>Messaggio mandato</Button>
    </div>
  );
}

/** v3.167: l'indirizzo a cui scrivere, trovato dal CRM sul sito; si corregge a mano. */
function IndirizzoMail({ s, occupato, sezione }: { s: Scheda; occupato: boolean; sezione: Sez }) {
  const [email, setEmail] = useState(s.lead.email ?? "");
  const cambiato = email.trim() && email.trim().toLowerCase() !== (s.lead.email ?? "");
  return (
    <div className="flex flex-wrap items-end gap-1">
      <div className="min-w-40 flex-1"><Campo etichetta="A"><Input className="h-8" type="email" placeholder="info@azienda.it" value={email} onChange={(e) => setEmail(e.target.value)} /></Campo></div>
      {cambiato && <Button size="sm" variant="outline" disabled={occupato} onClick={() => sezione("azienda", { email }, "Indirizzo salvato")}>Salva</Button>}
    </div>
  );
}

/**
 * v3.167 (Alessio, 14/12: "se non trovo nulla né social né LinkedIn mando mail con 3 difetti e 3 soluzioni"): la scrive il
 * CRM, Alessio la corregge, la apre nella sua posta e la manda lui, poi «Mail mandata».
 */
function MailDifetti({ s, occupato, fai, sezione }: { s: Scheda; occupato: boolean; fai: Fai; sezione: Sez }) {
  const bozza = s.messaggioSocial === "email" ? s.bozzaMessaggio : null;
  const [m, setM] = useState(() => dividiMail(bozza ?? ""));
  const [scrive, setScrive] = useState(false);
  const pronta = !!m.testo.trim();
  const intera = unisciMail(m);
  const cambiata = pronta && intera !== bozza;
  const quanti = (m.testo.match(/^Come si risolve:/gm) ?? []).length;
  const altra = async () => {
    setScrive(true);
    await fai(`/api/schede/${s.id}/messaggio`, "POST", {}, "Mail scritta");
    setScrive(false);
  };
  const salva = () => sezione("contatto", { bozza_messaggio: intera, social: "email" }, "Mail salvata");
  return (
    <div className="space-y-2">
      <IndirizzoMail key={s.lead.email ?? ""} s={s} occupato={occupato} sezione={sezione} />
      {pronta ? (
        <>
          <Campo etichetta="Oggetto"><Input className="h-8" value={m.oggetto} onChange={(e) => setM({ ...m, oggetto: e.target.value })} /></Campo>
          <Textarea rows={18} value={m.testo} onChange={(e) => setM({ ...m, testo: e.target.value })} className="text-sm" />
          {quanti > 0 && quanti < QUANTI_DIFETTI && <p className="text-xs text-amber-600 dark:text-amber-400">{quanti === 1 ? "C'è un difetto solo" : `Ci sono ${quanti} difetti`}: gli altri non si potevano provare sul sito, e il CRM non li inventa.</p>}
        </>
      ) : (
        <p className="rounded-md border p-2 text-xs text-muted-foreground">{scrive ? "Il CRM sta leggendo il sito e scrivendo la mail…" : "Il CRM la scrive entro un'ora. Se la vuoi subito: «Scrivila adesso»."}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {pronta && s.lead.email && <Button size="sm" variant="outline" asChild><a href={linkMail(s.lead.email, m)}>Apri nella posta <ExternalLink className="h-3 w-3" /></a></Button>}
        {pronta && <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(m.testo).then(() => toast.success("Testo copiato"), () => toast.error("Non riesco a copiare: selezionalo e copialo a mano"))}><Copy className="h-3 w-3" /> Copia</Button>}
        <Button size="sm" variant="outline" disabled={occupato || scrive} onClick={altra}>{scrive ? "Scrivo…" : pronta ? "Un'altra" : "Scrivila adesso"}</Button>
        {cambiata && <Button size="sm" variant="outline" disabled={occupato} onClick={salva}>Salva</Button>}
      </div>
      <Button size="sm" disabled={occupato || !pronta} onClick={() => fai("/api/acquisizione/fatto", "POST", { personaId: s.persona!.id, tipo: "RICHIESTA_CALL", testo: intera, piattaforma: "email" }, "Segnato: mail mandata")}>Mail mandata</Button>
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
