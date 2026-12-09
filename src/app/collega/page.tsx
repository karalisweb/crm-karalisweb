/**
 * v3.141 — La pagina del permesso: Claude (claude.ai) chiede di usare il CRM, Alessio preme «Consenti».
 * Si arriva qui già dentro (il middleware manda al login e poi riporta qui). Il codice torna solo a Claude.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { applicazione, creaCodice } from "@/lib/connettore/chiavi";
import { conParametri, leggiRichiesta } from "@/lib/connettore/regole";
import { baseDi } from "@/lib/connettore/risposte";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

type Parametri = Record<string, string | string[] | undefined>;

async function base(): Promise<string> {
  const h = await headers();
  return baseDi(new Request("http://localhost/", { headers: Object.fromEntries(h.entries()) }));
}

async function decidi(formData: FormData) {
  "use server";
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) redirect("/login");
  const p = Object.fromEntries([...formData.entries()].map(([k, v]) => [k, String(v)]));
  const esito = leggiRichiesta(p, await base());
  if (!esito.ok) redirect("/");
  const app = await applicazione(esito.richiesta.clientId);
  if (!app || !app.ritorni.includes(esito.richiesta.redirectUri)) redirect("/");
  const { redirectUri, state, codeChallenge } = esito.richiesta;
  if (p.scelta !== "consenti") redirect(conParametri(redirectUri, { error: "access_denied", state }));
  const codice = await creaCodice({ appId: app.id, userId, ritorno: redirectUri, sfida: codeChallenge });
  redirect(conParametri(redirectUri, { code: codice, state }));
}

export default async function CollegaPage({ searchParams }: { searchParams: Promise<Parametri> }) {
  const p = await searchParams;
  const esito = leggiRichiesta(p, await base());
  const app = esito.ok ? await applicazione(esito.richiesta.clientId) : null;
  const errore = !esito.ok ? esito.motivo : !app ? "Chi chiede l'accesso non si è presentato: riprova da claude.ai." : !app.ritorni.includes(esito.richiesta.redirectUri) ? "L'indirizzo di ritorno non è quello registrato." : null;
  const campi = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "state", "resource"];

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border bg-card p-6 space-y-4">
        <h1 className="text-xl font-semibold">Collegare Claude al CRM</h1>
        {errore ? (
          <p className="text-sm text-destructive">{errore}</p>
        ) : (
          <>
            <p className="text-sm">
              <strong>{app!.nome}</strong> chiede di usare il CRM con il tuo accesso.
            </p>
            <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
              <li>legge le persone del flusso fuori BNI, la coda di oggi e i conteggi;</li>
              <li>scrive quello che legge sui social (risposte, collegamenti, iscrizioni) e le bozze dei commenti;</li>
              <li>non clicca mai sui social al posto tuo.</li>
            </ul>
            <p className="text-xs text-muted-foreground">Puoi scollegarlo quando vuoi da Sviluppo LinkedIn → Collegamento con Claude.</p>
            <form action={decidi} className="flex gap-2 pt-2">
              {campi.map((k) => {
                const v = p[k];
                const valore = typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
                return valore !== undefined ? <input key={k} type="hidden" name={k} value={valore} /> : null;
              })}
              <Button type="submit" name="scelta" value="consenti" className="flex-1">
                Consenti
              </Button>
              <Button type="submit" name="scelta" value="annulla" variant="outline" className="flex-1">
                Annulla
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
