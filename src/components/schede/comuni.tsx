"use client";

import { toast } from "sonner";
import { Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Un errore come lo manda il CRM: passo, messaggio, dettaglio, stato HTTP, ora. */
export interface Errore {
  passo?: string;
  error: string;
  dettaglio?: string;
  ora?: string;
  stato?: number;
}

export async function chiama<T = Record<string, unknown>>(url: string, metodo: "GET" | "POST" | "PUT", corpo?: unknown): Promise<{ ok: true; dati: T } | { ok: false; errore: Errore }> {
  try {
    const r = await fetch(url, { method: metodo, headers: corpo ? { "Content-Type": "application/json" } : undefined, body: corpo ? JSON.stringify(corpo) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, errore: { ...d, error: d.error ?? `Errore ${r.status}`, stato: r.status } };
    return { ok: true, dati: d as T };
  } catch (e) {
    return { ok: false, errore: { error: "Connessione non riuscita", dettaglio: e instanceof Error ? e.message : String(e), ora: new Date().toISOString() } };
  }
}

/** L'errore intero, con il tasto per copiarlo (regola del progetto). */
export function ErroreBox({ e, chiudi, pagina }: { e: Errore; chiudi: () => void; pagina: string }) {
  const testo = [`Passo: ${e.passo ?? "-"}`, `Errore: ${e.error}`, e.dettaglio && `Dettaglio: ${e.dettaglio}`, e.stato && `HTTP: ${e.stato}`, `Ora: ${e.ora ?? new Date().toISOString()}`, `Pagina: ${pagina}`, `Browser: ${navigator.userAgent}`]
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

/** Oggi in formato AAAA-MM-GG (ora italiana), per i campi data. */
export const oggiIso = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });

export const giorno = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Rome" }) : "—");

/** Colore del distintivo di stato: solo variabili del tema, niente colori scritti a mano tranne verde/rosso/ambra già in uso. */
export function coloreStato(codice: string): string {
  if (codice === "SCARTATA" || codice === "CHIUSA") return "border-red-500/40 text-red-600 dark:text-red-400";
  if (codice === "PRONTA_CONTATTO" || codice === "CONTATTATA" || codice === "CALL_FISSATA") return "border-green-500/40 text-green-600 dark:text-green-400";
  if (codice === "DA_VERIFICARE" || codice === "VIA_BNI") return "border-amber-500/40 text-amber-600 dark:text-amber-400";
  return "";
}
