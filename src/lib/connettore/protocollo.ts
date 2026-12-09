/**
 * v3.141 — Il protocollo dei connettori (MCP), quello che serve e niente di più (come in Orchestra).
 *
 * Claude manda messaggi JSON-RPC in POST e il connettore risponde in JSON, uno per volta: niente sessioni, niente
 * messaggi di sua iniziativa. Senza il pacchetto ufficiale di proposito: quattro metodi in cento righe.
 */
import { taglia, versioneDaUsare } from "./regole";

export interface Messaggio {
  jsonrpc?: unknown;
  id?: string | number | null;
  method?: unknown;
  params?: unknown;
}

export interface Dipendenze {
  elenco: () => unknown[];
  esegui: (nome: string, arg: Record<string, unknown>) => Promise<unknown>;
  /** Vero se l'errore è di chi chiede (va detto così), falso se è un guasto. */
  eDetto: (e: unknown) => boolean;
  guasto: (e: unknown, nome: string) => void;
  versione: string;
}

/** Cosa si dice a Claude appena si presenta. */
export const ISTRUZIONI = `È il CRM di Karalisweb (Alessio Loi): l'archivio delle persone che Alessio scalda sui social fuori da BNI, con tutto quello che è successo con ognuna (commenti, risposte, collegamento, newsletter, richiesta di call, call). È l'unico archivio: prima stava nella pagina «Commenti LinkedIn» di claude.ai, ora sta qui.

Regole che non si toccano:
- Solo Alessio clicca sui social (commenti, collegamenti, messaggi, segui). Gli agenti leggono e scrivono bozze: mai un'azione su LinkedIn, Instagram o Facebook a suo nome.
- Lo stato di una persona non si scrive: lo calcola il CRM dalle interazioni (es. su LinkedIn: 2 risposte ai commenti = pronto per il collegamento, invito alla newsletter 4 giorni dopo il collegamento, iscrizione o risposta all'invito = pronto per la richiesta di call; 4 settimane senza un suo segno = esce).
- Prima di aggiungere una persona si usa «cerca»: i doppioni si riconoscono dal profilo LinkedIn.

Come si lavora:
- Si parte da «inizio_giro» con il nome dell'agente: dà le istruzioni del giro (procedura, stile, lezioni) e il lavoro.
- «profili_da_controllare» dà chi leggere oggi; quello che si vede si registra con «registra_interazione» (risposte ai commenti, collegamenti accettati, iscrizioni); i post nuovi diventano bozze con «proponi_commento».
- Si chiude con «fine_giro» (cosa si è fatto, errori completi).
- Si risponde in italiano, semplice, con i numeri veri. Se un dato manca si dice che manca.`;

type Risposta = Record<string, unknown>;

const errore = (id: Messaggio["id"], code: number, message: string): Risposta => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
const esito = (id: Messaggio["id"], result: unknown): Risposta => ({ jsonrpc: "2.0", id: id ?? null, result });

export async function rispondi(m: Messaggio, d: Dipendenze): Promise<Risposta | null> {
  if (!m || typeof m !== "object" || m.jsonrpc !== "2.0" || typeof m.method !== "string") return errore(m?.id, -32600, "Richiesta non valida.");
  if (m.id === undefined) return null; // notifica
  const p = (m.params && typeof m.params === "object" ? m.params : {}) as Record<string, unknown>;

  switch (m.method) {
    case "initialize":
      return esito(m.id, {
        protocolVersion: versioneDaUsare(p.protocolVersion),
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "crm-karalisweb", title: "CRM Karalisweb", version: d.versione },
        instructions: ISTRUZIONI,
      });
    case "ping":
      return esito(m.id, {});
    case "tools/list":
      return esito(m.id, { tools: d.elenco() });
    case "tools/call": {
      const nome = typeof p.name === "string" ? p.name : "";
      const arg = (p.arguments && typeof p.arguments === "object" ? p.arguments : {}) as Record<string, unknown>;
      try {
        const fuori = await d.esegui(nome, arg);
        return esito(m.id, { content: [{ type: "text", text: taglia(JSON.stringify(fuori, null, 1)) }] });
      } catch (e) {
        if (d.eDetto(e)) return esito(m.id, { isError: true, content: [{ type: "text", text: (e as Error).message }] });
        d.guasto(e, nome);
        return esito(m.id, {
          isError: true,
          content: [{ type: "text", text: `Il CRM ha avuto un guasto: ${e instanceof Error ? e.message : String(e)}. Non è colpa della richiesta: dillo così com'è e riportalo in fine_giro.` }],
        });
      }
    }
    case "resources/list":
      return esito(m.id, { resources: [] });
    case "prompts/list":
      return esito(m.id, { prompts: [] });
    default:
      return errore(m.id, -32601, `Il metodo «${m.method}» non c'è.`);
  }
}

export async function rispondiATutto(corpo: unknown, d: Dipendenze): Promise<unknown> {
  if (Array.isArray(corpo)) {
    if (corpo.length === 0) return errore(null, -32600, "Richiesta vuota.");
    const fuori = (await Promise.all(corpo.map((m) => rispondi(m as Messaggio, d)))).filter(Boolean);
    return fuori.length ? fuori : null;
  }
  return rispondi(corpo as Messaggio, d);
}
