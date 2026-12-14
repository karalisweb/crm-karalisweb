"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Building2, ChevronRight, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Sezione } from "@/components/ui/sezione";
import { chiama, ErroreBox, type Errore } from "@/components/schede/comuni";
import { NOMI_MOTIVO_SCHEDA, NOMI_VOCE, VOCI } from "@/lib/schede/stato";

/**
 * Schede azienda (v3.143, catena di agenti): le schede per stato, la lista del mattino, la scheda nuova a mano e cosa
 * hanno risolto i casi studio. Lo stato lo calcola il CRM (src/lib/schede/stato.ts): qui non si scrive mai.
 */

interface SchedaRiga {
  id: string;
  azienda: string;
  sito: string | null;
  settore: string | null;
  titolare: string | null;
  difetto: string | null;
  motivo: string | null;
  nota: string | null;
  aggiornata: string;
}
interface VoceLista {
  tipo: string;
  schedaId: string;
  minuti: number;
  nome: string;
  azienda: string;
  titolare: string | null;
  difetto: string | null;
  stato: string;
}
interface DifettoRisolto {
  id: string;
  voce: string;
  difetto: string;
  risultato: string;
  soluzione: string | null;
  fonte: string | null;
  attivo: boolean;
}
interface Caso {
  id: string;
  titolo: string;
  settore: string | null;
  difettiRisolti: DifettoRisolto[];
}
interface Dati {
  totale: number;
  motivi: Record<string, number>;
  gruppi: { codice: string; nome: string; schede: SchedaRiga[] }[];
  lista: { voci: VoceLista[]; minuti: number; massimo: number; rimandate: number; senzaBozza: number };
  casi: Caso[];
}

const nomeMotivo = (m: string | null) => (m ? NOMI_MOTIVO_SCHEDA[m as keyof typeof NOMI_MOTIVO_SCHEDA] ?? m : null);

function NuovaScheda({ casi, fatto, errore }: { casi: Caso[]; fatto: (id: string, nuova: boolean) => void; errore: (e: Errore) => void }) {
  const [f, setF] = useState({ nome: "", sito: "", partitaIva: "", indirizzo: "", settore: "", casoStudioId: "" });
  const [occupato, setOccupato] = useState(false);
  const campo = (k: keyof typeof f, etichetta: string, ph = "") => (
    <label className="block space-y-1">
      <span className="text-xs text-muted-foreground">{etichetta}</span>
      <Input value={f[k]} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </label>
  );
  const salva = async () => {
    setOccupato(true);
    const r = await chiama<{ id: string; nuova: boolean }>("/api/schede", "POST", f);
    setOccupato(false);
    if (!r.ok) return errore(r.errore);
    fatto(r.dati.id, r.dati.nuova);
  };
  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        {campo("nome", "Ragione sociale *")}
        {campo("sito", "Sito", "https://…")}
        {campo("partitaIva", "Partita IVA", "11 cifre (se la sai)")}
        {campo("indirizzo", "Indirizzo e città")}
        {campo("settore", "Settore")}
        <label className="block space-y-1">
          <span className="text-xs text-muted-foreground">Caso studio di riferimento</span>
          <select className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={f.casoStudioId} onChange={(e) => setF({ ...f, casoStudioId: e.target.value })}>
            <option value="">— nessuno —</option>
            {casi.map((c) => <option key={c.id} value={c.id}>{c.titolo}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Prima di crearla il CRM cerca la stessa azienda per partita IVA, scheda Maps, sito e nome: se c&apos;è già, apre quella.</p>
      <Button onClick={salva} disabled={occupato || !f.nome.trim()}><Plus className="h-4 w-4 mr-1" /> Crea la scheda</Button>
    </div>
  );
}

function DifettiDelCaso({ caso, salvato, errore }: { caso: Caso; salvato: () => void; errore: (e: Errore) => void }) {
  const vuoto = { voce: "sito_telefono", difetto: "", soluzione: "", risultato: "", fonte: "" };
  const [f, setF] = useState(vuoto);
  /** Il difetto che si sta correggendo (null = se ne aggiunge uno nuovo). */
  const [inModifica, setInModifica] = useState<DifettoRisolto | null>(null);
  const [occupato, setOccupato] = useState(false);
  const salva = async () => {
    setOccupato(true);
    const r = await chiama("/api/schede/difetti", "POST", { casoStudioId: caso.id, ...f, ...(inModifica ? { id: inModifica.id, attivo: inModifica.attivo } : {}) });
    setOccupato(false);
    if (!r.ok) return errore(r.errore);
    setF(vuoto);
    setInModifica(null);
    toast.success("Salvato");
    salvato();
  };
  const disattiva = async (d: DifettoRisolto) => {
    const r = await chiama("/api/schede/difetti", "POST", { ...d, casoStudioId: caso.id, attivo: !d.attivo });
    if (!r.ok) return errore(r.errore);
    salvato();
  };
  return (
    <div className="space-y-2">
      {caso.difettiRisolti.length > 0 && !caso.difettiRisolti.some((d) => d.attivo) && <p className="text-sm text-amber-600 dark:text-amber-400">Proposte da confermare: correggile e premi «Accendi». Spente, l&apos;Analista non le usa.</p>}
      {caso.difettiRisolti.length === 0 && <p className="text-sm text-amber-600 dark:text-amber-400">Nessun difetto risolto: con questo caso l&apos;Analista non può abbinare niente.</p>}
      {caso.difettiRisolti.map((d) => (
        <div key={d.id} className={`rounded-md border p-2 text-sm space-y-1 ${d.attivo ? "" : "opacity-50"}`}>
          <div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{NOMI_VOCE[d.voce as keyof typeof NOMI_VOCE] ?? d.voce}</Badge>{!d.attivo && <span className="text-xs">spento</span>}</div>
          <div className="break-words">{d.difetto}</div>
          {d.soluzione ? <div className="text-xs break-words"><span className="font-medium">Soluzione:</span> {d.soluzione}</div> : <div className="text-xs text-amber-600 dark:text-amber-400">Manca la soluzione (cosa cambiare nel sito)</div>}
          <div className="text-xs text-muted-foreground break-words">Risultato: {d.risultato}</div>
          {d.fonte && <div className="text-xs text-muted-foreground break-words">Fonte: {/^https?:\/\//i.test(d.fonte) ? <a className="underline" href={d.fonte} target="_blank" rel="noreferrer">{d.fonte}</a> : d.fonte}</div>}
          <div className="flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => { setInModifica(d); setF({ voce: d.voce, difetto: d.difetto, soluzione: d.soluzione ?? "", risultato: d.risultato, fonte: d.fonte ?? "" }); }}>Correggi</Button>
            <Button size="sm" variant="ghost" onClick={() => disattiva(d)}>{d.attivo ? "Spegni" : "Accendi"}</Button>
          </div>
        </div>
      ))}
      <div className="rounded-md border border-dashed p-2 space-y-2">
        <div className="text-xs text-muted-foreground">{inModifica ? "Correggi il difetto (resta acceso o spento com'era)" : "Aggiungi un difetto che questo caso ha risolto"}</div>
        <select className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={f.voce} onChange={(e) => setF({ ...f, voce: e.target.value })}>
          {VOCI.map((v) => <option key={v} value={v}>{NOMI_VOCE[v]}</option>)}
        </select>
        <Textarea rows={2} placeholder="Il difetto, specifico (es. «da telefono il numero non si clicca»)" value={f.difetto} onChange={(e) => setF({ ...f, difetto: e.target.value })} />
        <Textarea rows={2} placeholder="La soluzione: cosa cambiare nel sito (es. «nome e ruolo delle persone nella pagina Chi siamo»)" value={f.soluzione} onChange={(e) => setF({ ...f, soluzione: e.target.value })} />
        <Textarea rows={2} placeholder="Il risultato documentato, con il numero (es. «da 2 a 9 preventivi al mese in 3 mesi»)" value={f.risultato} onChange={(e) => setF({ ...f, risultato: e.target.value })} />
        <Input placeholder="Dove è documentato (link, facoltativo)" value={f.fonte} onChange={(e) => setF({ ...f, fonte: e.target.value })} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => salva()} disabled={occupato || !f.difetto.trim() || !f.risultato.trim()}>{inModifica ? "Salva la correzione" : "Salva"}</Button>
          {inModifica && <Button size="sm" variant="ghost" onClick={() => { setInModifica(null); setF(vuoto); }}>Annulla</Button>}
        </div>
      </div>
    </div>
  );
}

/** Le colonne della bacheca, in fila: un'azienda sta in una sola colonna e va solo avanti (v3.150). */
const FILA = ["TROVATA", "DA_VERIFICARE", "TITOLARE_TROVATO", "ANALIZZATA", "IN_RISCALDAMENTO", "SOCIAL_FERMI", "DA_SCRIVERE", "PRONTA_CONTATTO", "CONTATTATA", "CALL_FISSATA"];
/** Dove tocca ad Alessio fare qualcosa. */
const TOCCA_A_TE: Record<string, string> = {
  DA_VERIFICARE: "verifica il titolare",
  ANALIZZATA: "sì o no",
  IN_RISCALDAMENTO: "scaldalo",
  SOCIAL_FERMI: "manda il messaggio con 3 idee",
  DA_SCRIVERE: "manda la mail",
  PRONTA_CONTATTO: "manda il messaggio",
  CONTATTATA: "segna la call",
};
const USCITE = ["VIA_BNI", "SCARTATA", "CHIUSA"];
/** Le cose di oggi, nell'ordine della lista del mattino, con il verbo di quello che fai. */
const TIPI_OGGI = [
  { tipo: "MESSAGGIO", titolo: "Ti hanno risposto: manda il messaggio" },
  { tipo: "SOCIALE", titolo: "Social fermi: manda il messaggio con 3 idee di post" },
  { tipo: "MAIL", titolo: "Né LinkedIn né social: manda la mail con 3 difetti e 3 soluzioni" },
  { tipo: "SCALDARE", titolo: "Da scaldare: commenta e segna" },
  { tipo: "APPROVARE", titolo: "Problema trovato: dici sì o no" },
  { tipo: "VERIFICARE", titolo: "Titolare da verificare: guarda il profilo" },
];

function Bacheca({ gruppi }: { gruppi: Dati["gruppi"] }) {
  const colonne = FILA.map((c) => gruppi.find((g) => g.codice === c)).filter((g): g is Dati["gruppi"][number] => !!g);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Il giro, in fila</h2>
        <span className="text-xs text-muted-foreground">scorri a destra →</span>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory">
        {colonne.map((g, i) => (
          <div key={g.codice} className="snap-start shrink-0 w-[78vw] sm:w-64 rounded-lg border bg-muted/30 p-2 space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-sm font-semibold">{i + 1}. {g.nome}</span>
              <Badge variant="outline">{g.schede.length}</Badge>
            </div>
            {TOCCA_A_TE[g.codice] && g.schede.length > 0 && <div className="px-1 text-xs text-primary">Tocca a te: {TOCCA_A_TE[g.codice]}</div>}
            {g.schede.length === 0 && <p className="px-1 text-xs text-muted-foreground">Nessuna.</p>}
            {g.schede.map((x) => (
              <Link key={x.id} href={`/schede/${x.id}`} className="block">
                <Card className="hover:bg-muted/40"><CardContent className="p-2 space-y-0.5">
                  <div className="text-sm font-medium break-words">{x.azienda}</div>
                  {x.titolare && <div className="text-xs text-muted-foreground break-words">{x.titolare}</div>}
                  {x.difetto && <div className="text-xs line-clamp-2 break-words">{x.difetto}</div>}
                </CardContent></Card>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SchedePage() {
  const [dati, setDati] = useState<Dati | null>(null);
  const [errore, setErrore] = useState<Errore | null>(null);

  const carica = useCallback(async () => {
    const r = await chiama<Dati>("/api/schede", "GET");
    if (r.ok) setDati(r.dati);
    else setErrore(r.errore);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- primo caricamento
    carica();
  }, [carica]);

  if (!dati && !errore) return <div className="space-y-3 p-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div>;

  const casiSenza = dati?.casi.filter((c) => !c.difettiRisolti.some((d) => d.attivo)).length ?? 0;

  // v3.153 (Alessio: "troppe informazioni"): in vista solo quello che tocca a lui oggi, una riga per azienda.
  // La fila completa, le uscite, i motivi, la scheda a mano e i casi studio stanno in «Tutto il resto», chiuso.
  const voci = dati?.lista.voci ?? [];
  const gruppiOggi = TIPI_OGGI.map((t) => ({ ...t, voci: voci.filter((v) => v.tipo === t.tipo) })).filter((g) => g.voci.length);
  const alLavoro = dati ? FILA.map((c) => dati.gruppi.find((g) => g.codice === c)).filter((g) => g && g.schede.length && !TOCCA_A_TE[g.codice] && g.codice !== "CALL_FISSATA") : [];

  return (
    <div className="min-w-0 space-y-4 p-4 max-w-3xl mx-auto">
      <div className="flex items-center gap-2">
        <Building2 className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold">Aziende</h1>
      </div>
      {errore && <ErroreBox e={errore} chiudi={() => setErrore(null)} pagina="/schede" />}

      {dati && (
        <>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{voci.length ? `Oggi tocca a te: ${voci.length} ${voci.length === 1 ? "azienda" : "aziende"}` : "Oggi qui non c'è niente da fare"}</h2>
            {voci.length > 0 && <p className="text-sm text-muted-foreground">Circa {dati.lista.minuti} minuti. Tocca un&apos;azienda per aprirla.</p>}
          </div>

          {gruppiOggi.map((g) => (
            <div key={g.tipo} className="space-y-2">
              <div className="text-sm font-semibold text-primary">{g.titolo}</div>
              {g.voci.map((v) => (
                <Link key={v.schedaId} href={`/schede/${v.schedaId}`} className="block">
                  <Card className="py-0 hover:bg-muted/40"><CardContent className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium break-words">{v.azienda}</div>
                      {v.titolare && <div className="text-sm text-muted-foreground break-words">{v.titolare}</div>}
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                  </CardContent></Card>
                </Link>
              ))}
            </div>
          ))}
          {dati.lista.rimandate > 0 && <p className="text-sm text-muted-foreground">Altre {dati.lista.rimandate} domani: oggi non ci stanno nei {dati.lista.massimo} minuti.</p>}

          {alLavoro.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Il CRM sta lavorando su: {alLavoro.map((g) => `${g!.schede.length} «${g!.nome.toLowerCase()}»`).join(", ")}. Non devi fare niente.
            </p>
          )}

          <details className="group rounded-lg border">
            <summary className="flex cursor-pointer select-none list-none items-center gap-2 p-3 text-sm text-muted-foreground [&::-webkit-details-marker]:hidden">
              <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" /> Tutto il resto (tutte le aziende, scartate, casi studio)
            </summary>
            <div className="space-y-4 p-3 pt-0">
              <Bacheca gruppi={dati.gruppi} />

              {USCITE.map((codice) => {
                const g = dati.gruppi.find((x) => x.codice === codice);
                if (!g) return null;
                return (
                  <Sezione key={g.codice} id={`schede-${g.codice}`} titolo={`Fuori dal giro: ${g.nome}`} conteggio={g.schede.length}>
                    {g.schede.length === 0 && <p className="text-sm text-muted-foreground">Nessuna.</p>}
                    {g.schede.map((x) => (
                      <Link key={x.id} href={`/schede/${x.id}`} className="block">
                        <Card className="hover:bg-muted/40"><CardContent className="p-3">
                          <div className="font-medium break-words">{x.azienda}</div>
                          {x.motivo && <div className="text-xs text-muted-foreground break-words">{nomeMotivo(x.motivo)}{x.nota ? `: ${x.nota.slice(0, 120)}` : ""}</div>}
                        </CardContent></Card>
                      </Link>
                    ))}
                  </Sezione>
                );
              })}

              {Object.keys(dati.motivi).length > 0 && (
                <Sezione id="schede-motivi" titolo="Motivi di scarto e chiusura" conteggio={Object.values(dati.motivi).reduce((a, b) => a + b, 0)}>
                  {Object.entries(dati.motivi).sort((a, b) => b[1] - a[1]).map(([m, n]) => (
                    <div key={m} className="flex justify-between text-sm"><span>{nomeMotivo(m)}</span><span className="text-muted-foreground">{n}</span></div>
                  ))}
                </Sezione>
              )}

              <Sezione id="schede-nuova" titolo="Nuova scheda a mano" forzaAperta={dati.totale === 0}>
                <NuovaScheda
                  casi={dati.casi}
                  errore={setErrore}
                  fatto={(id, nuova) => {
                    toast.success(nuova ? "Scheda creata" : "C'era già: apro quella");
                    window.location.href = `/schede/${id}`;
                  }}
                />
              </Sezione>

              <Sezione id="schede-casi" titolo="Cosa hanno risolto i casi studio" conteggio={casiSenza ? `${casiSenza} senza` : dati.casi.length}>
                <p className="text-xs text-muted-foreground">I problemi che i casi studio hanno già risolto: quando il sito di un&apos;azienda ha lo stesso problema, il messaggio cita il caso.</p>
                {dati.casi.map((c) => (
                  <Sezione key={c.id} id={`caso-${c.id}`} titolo={c.titolo} conteggio={c.difettiRisolti.filter((d) => d.attivo).length}>
                    <DifettiDelCaso caso={c} salvato={carica} errore={setErrore} />
                  </Sezione>
                ))}
              </Sezione>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
