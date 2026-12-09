# Progetto — Acquisizione fuori BNI

> **Dal 2026-12-09 (v3.153) il menu è per tattica**: «Passi di oggi» si chiama **Sviluppo LinkedIn** (pagina `/sviluppo-linkedin`; `/passi` e `/relazioni` rimandano lì) e «Schede azienda» si chiama **Aziende** (`/schede`), tutte e due sotto OUTREACH A FREDDO; BNI sotto SVILUPPO BNI; Casi studio sotto AGENZIA. Nel testo qui sotto i vecchi nomi sono storici.

> Nasce dal brief di Alessio del 2026-11-26 ("Brief per Claude Code — CRM acquisizione fuori BNI") e dalla
> [lavagna del processo](https://claude.ai/artifact/AqEKM1TAvii9KyCTWZZCh3) (letta il 2026-11-26: coincide col brief).
> **Stato (2026-11-26): decisioni D1-D7 approvate da Alessio** ("approvo tutto"). Fase 0 in produzione (v3.137.0).
> D2: GetResponse, più avanti. D7: il file JSON lo esporta Claude in claude.ai con il messaggio in
> `docs/acquisizione-export-prototipo.md` (Alessio lo incolla, non deve saperlo fare).

**Obiettivo:** 10 richieste di call fuori BNI a settimana, con 20-30 minuti di lavoro di Alessio al giorno.
**Regola di fondo:** Alessio fa solo i clic che i social vietano di automatizzare (commentare, seguire, collegarsi,
mandare messaggi). Tutto il resto (cercare, leggere, contare, scrivere i testi, ricordare) lo fanno il CRM e gli agenti.

---

## 1. Cosa c'è oggi nel CRM (risposta al "primo passo" del brief)

| Domanda del brief | Risposta |
|---|---|
| Cosa contiene il CRM | Aziende (`leads`), persone (`persone`, oggi solo con il profilo LinkedIn), il lavoro degli agenti (`agent_runs`, `agent_reports`), la Cassetta delle decisioni (`approval_items`, dove stanno anche i commenti fatti), le aziende in lavorazione (`lavorazioni`), le trattative di vendita (`trattative`), tutto il modulo BNI. Schermate: Oggi (la home), Percorso, Persone, Squadra, Trattative, BNI, Impostazioni. |
| Ha già un'API o un connettore | **Un connettore no.** C'è un accesso con chiave (`AGENTI_BROWSER_KEY`) usato dall'agente di browser per prendere lavori e consegnare referti (`/api/agenti/browser/*`). Claude in claude.ai oggi non può entrare nel CRM. |
| Google Calendar | C'è già un collegamento in **sola lettura** (`src/lib/google-calendar.ts`). |
| Rapporto del mattino | C'è (`/api/cron/daily-report`, ore 06:00). Va aggiunto il contatore della settimana. |

**Cosa del brief c'è già, cosa manca, cosa va cambiato**

| Pezzo del brief | Oggi | Cosa fare |
|---|---|---|
| Aziende (nome, sito, settore, zona, dimensione, fonte) | C'è quasi tutto in `leads` | Riuso. Dimensione dove già c'è, niente colonne nuove su `leads` (regola del progetto). |
| Persone con 3 profili social, social principale, grado LinkedIn, fonte | Solo LinkedIn | **Aggiungere** i campi a `persone`. |
| Interazioni (ogni commento, risposta, iscrizione, messaggio) | Sparse: commenti in Cassetta, passi in `lavorazioni` | **Nuova tabella** `interazioni`, una riga per fatto. |
| Stato della persona calcolato | Esiste un percorso a 4 passi, **per azienda** | **Nuova regola per persona**, 9 stati (sotto). Il percorso per azienda si congela. |
| Coda "Passi di oggi" | La home "Oggi" è per azienda | **Nuova schermata**, diventa la home. |
| Contatore della settimana | C'è un conteggio delle call BNI | **Nuovo** contatore su 10. |
| Testi fissi modificabili | No | **Nuovi**, in Impostazioni. |
| Connettore | No | **Nuovo** (capitolo 5). |
| Nessuna azione automatica sui social | **Oggi è il contrario**: dalla v3.88 e v3.134 il CRM commenta, chiede collegamenti e scrive da solo dal server | **Va spento** (Fase 0). Il brief lo dice non negoziabile. |

---

## 2. Chi fa cosa: CRM, agenti, Alessio

Il principio: **le regole vivono solo nel CRM.** Gli agenti sono mani e occhi: chiedono al CRM cosa fare, lo fanno,
riportano cosa hanno visto. Non decidono stati, non contano, non scelgono chi seguire.

| Passo | Dove succede | Alessio clicca |
|---|---|---|
| Trovare aziende in target e chi decide | **Agente Ricerca** (cloud, di notte) | No |
| Scegliere quante persone nuove servono | **CRM** (dal contatore e dal tasso di risposta) | No |
| Leggere risposte, collegamenti accettati, iscritti | **Agente Lettura social** (Mac mini, 2 giri) | No |
| Scrivere le bozze dei commenti | **Agente Lettura social** (legge il post e scrive la bozza) | Pubblica |
| Seguire il profilo | — | Sì |
| Dire quando chiedere il collegamento, l'invito, la call | **CRM** (stato calcolato) | Manda |
| Segnare le call prenotate | **CRM** da solo, con il Calendar in sola lettura (vedi decisione D4) | No |
| Contare la settimana, far uscire chi tace da 4 settimane | **CRM** | No |
| Rapporto del mattino | **CRM** (c'è già) | No |

---

## 3. Dati nel CRM

Migrazioni solo **aggiuntive**, in SQL che si può rieseguire (regola del progetto: `_prisma_migrations` è vuota in produzione).

**`persone` — campi nuovi:** `facebook_url`, `instagram_url`, `social_principale` (linkedin | facebook | instagram),
`grado_linkedin` (1 = già collegato, 2, 3), `fonte` già c'è (si aggiungono i valori upvizory, bni, altro).

**`interazioni` — tabella nuova**, una riga per ogni fatto:

| Campo | Cosa |
|---|---|
| persona, piattaforma, quando | chi, dove, quando |
| tipo | SEGUITO · COMMENTO · RISPOSTA_A_COMMENTO · COLLEGAMENTO_CHIESTO · COLLEGAMENTO_ACCETTATO · INVITO_MANDATO · ISCRIZIONE · RISPOSTA_INVITO · RICHIESTA_CALL · CALL_PRENOTATA · CALL_FATTA · RIFIUTO · USCITA |
| post (link), testo | il post commentato e il commento, il messaggio mandato |
| chi l'ha registrato | alessio (tasto "fatto") · agente · calendario · import |
| esito / motivo | per le call e le uscite (silenzio, rifiuto, nessun bisogno, non firma, cliente) |

Una chiave contro i doppioni (stessa persona + tipo + post), così un agente che rilegge la stessa risposta non la conta due volte.

**`bozze_commento` — tabella nuova:** persona, post, pezzo del post, testo della bozza, stato (da pubblicare / pubblicato / scartata).

**Call di vendita:** quando una persona arriva a "Pronto per la call di vendita" nasce una **Trattativa** (c'è già, origine
"fuori BNI"). Da lì la vendita segue la fila che c'è già.

**Testi fissi:** invito newsletter Mad Chef (mai personalizzato), invito blog/Substack, richiesta di call con il link al
calendario. In Impostazioni, una pagina "Testi".

---

## 4. La regola degli stati (un posto solo)

> **Dal 2026-12-09 (v3.154) su LinkedIn vale lo schema di Alessio**: commenti finché risponde 2 volte → collegamento → invito alla newsletter 4 giorni dopo l'accettazione (stato `COLLEGATO` nel frattempo) → iscrizione o risposta all'invito → call. Le 2 risposte ai commenti non portano più alla call su LinkedIn. Diagramma: https://claude.ai/artifact/BH1QZ5Ca6bC3R5FbgpeeXb. Facebook e Instagram come sotto.

Una funzione pura `statoPersona(persona, interazioni, oggi)` con i suoi test. Nessuno scrive lo stato a mano.

| # | Stato | Quando |
|---|---|---|
| 1 | Da commentare | meno di 2 commenti di Alessio |
| 2 | Pronto per il collegamento | LinkedIn, almeno 2 commenti, **non collegato** (grado 1 non ci entra mai) |
| 3 | Collegamento in attesa | richiesta mandata, non ancora accettata |
| 4 | Pronto per l'invito | LinkedIn: collegato → newsletter. Facebook/Instagram: 2 commenti → blog o Substack |
| 4b | Invito mandato, si aspetta | invito mandato e nessuna risposta: si continua a commentare (aggiunto nel codice: v3.138) |
| 5 | Pronto per la richiesta di call | 2 risposte ai commenti, oppure risposta all'invito (l'iscrizione conta come risposta) |
| 6 | Call richiesta | messaggio con il link al calendario mandato |
| 7 | Call fissata | prenotazione trovata nel calendario |
| 8 | Pronto per la call di vendita | call conoscitiva fatta con un bisogno |
| 9 | Uscito (con motivo) oppure Cliente | vedi uscite |

**Si continua a commentare** (dalla lavagna: "Non risponde: continui a commentare"): finché la persona non risponde,
anche negli stati 3 e 4, la coda continua a proporre i commenti ai suoi post nuovi.

**Uscite:** 4 settimane senza nessun segno da lui → esce (silenzio). Rifiuta la call → si ringrazia ed esce.
Call conoscitiva senza bisogno → esce come "collaborazione, come in un 121". Call di vendita senza contratto → resta nei canali Karalisweb.

**Assunzione da confermare:** "4 settimane senza comunicazione" = 28 giorni dall'ultimo segno *suo* (risposta, iscrizione,
messaggio); se non ha mai risposto, dal primo commento di Alessio.

---

## 5. Il connettore (la porta degli agenti)

Un server MCP (il formato con cui Claude parla con i programmi esterni) **dentro il CRM**, su
`https://crm.karalisdemo.it/api/mcp`, con accesso protetto come quello di Orchestra, così Claude in claude.ai e
le routine nel cloud lo possono usare.

**Operazioni del brief:** `cerca` · `aggiungi_azienda` · `aggiungi_persona` · `registra_interazione` · `coda_di_oggi` ·
`segna_fatto` · `conteggi_settimana` · `esci`.

**Operazioni in più, per la regia degli agenti:**

| Operazione | A cosa serve |
|---|---|
| `inizio_giro(agente)` | l'agente si presenta: il CRM risponde se può lavorare (o è in pausa), le **istruzioni del giro** e il lavoro da fare |
| `fine_giro(agente, cosa ha fatto, errori)` | chiude il giro: il CRM lo mostra nella Regia |
| `profili_da_controllare` | i profili da leggere oggi, scelti dal CRM (prima chi è più vicino alla call), **massimo 20 al giorno**: il 21° viene rifiutato dal CRM, non dipende dalla buona volontà dell'agente |
| `proponi_commento` | l'agente lascia la bozza per un post |
| `fabbisogno_ricerca` | quante persone nuove servono questa settimana e in quali settori, in ordine (edilizia → … → nautica) |

Le istruzioni di ogni agente **stanno nel CRM** e arrivano con `inizio_giro`: per cambiare cosa fa un agente si cambia
il testo nel CRM, non la routine.

---

## 6. La regia degli agenti nel CRM (lancio e coordinamento)

La pagina **Squadra** prende una sezione nuova, "Agenti esterni", una scheda per agente:

- **Stato**: acceso / in pausa (interruttore). In pausa, `inizio_giro` risponde "fermo" e l'agente chiude subito.
- **Ultimo giro**: quando, quanto è durato, cosa ha fatto (es. "12 aziende, 31 persone, 4 senza social"; "18 profili letti, 3 risposte, 6 bozze").
- **Prossimo giro** e **allarme** se un giro previsto non è arrivato (es. il Mac mini spento): finisce anche nel rapporto del mattino.
- **Errori completi e copiabili** (regola del progetto).
- **Lancia ora**: per le routine nel cloud con il loro avvio a comando (chiave nel `.env` del server); per il Mac mini
  il CRM mette un "giro richiesto" che il Mac mini prende al prossimo controllo.
- **Istruzioni**: il testo che l'agente riceve, modificabile.
- **Limiti**: 20 profili al giorno, persone nuove a settimana; modificabili, fatti rispettare dal CRM.

I giri si registrano in `agent_runs`, che c'è già (agente = "ricerca", "lettura-social"): nessuna tabella nuova per la regia.

---

## 7. Gli agenti (fuori dal CRM)

| Agente | Dove | Quando | Cosa fa | Limiti |
|---|---|---|---|---|
| **Ricerca** | Routine Claude nel cloud | ogni notte | chiede il fabbisogno, cerca aziende dei settori in ordine (PMI, tutta Italia, Sardegna compresa), trova chi decide e su quale social pubblica, usa `cerca` prima di aggiungere | quante persone servono per stare a 10 richieste |
| **Lettura social** | Mac mini, browser integrato | 06:13 e 14:28 (i giri che già esistono, riscritti per il CRM) | legge i profili che il CRM gli dà: risposte ai commenti, collegamenti accettati, iscritti alla newsletter; scrive le bozze dei commenti sui post nuovi | solo lettura, max 20 profili al giorno, mai liste intere |
| ~~Calendario~~ | — | — | lo fa il CRM da solo (D4) | — |

**Sul volume (da tenere d'occhio):** 45 persone nuove a settimana × 2 commenti = circa 18 commenti al giorno, più i "segui",
più gli inviti e le 2 richieste di call. Con le bozze pronte è vicino ai 30 minuti, non sotto. La coda avrà un
**tempo massimo al giorno** in Impostazioni (es. 30 minuti) e riempirà prima i passi più vicini alla call.

---

## 8. La schermata "Passi di oggi"

La coda di Alessio, ordinata per chi è più vicino alla call:

1. **Richieste di call** (almeno 2 al giorno quando ci sono persone pronte)
2. Inviti (newsletter, blog/Substack)
3. Richieste di collegamento
4. Commenti da pubblicare (con la bozza)
5. Persone nuove da seguire

Ogni voce: nome e azienda, link al profilo, testo da copiare con un tasto, tasto **Fatto** (registra l'interazione) e
**Esci** (con il motivo). In alto il **contatore della settimana**: richieste di call X/10, risposte, call fissate, call fatte.
Mobile prima di tutto, voci chiudibili con i conteggi (regole già in uso).

---

## 9. Import dal prototipo e spegnimento

Cosa arriva (file JSON esportato da Claude in claude.ai dalla pagina "Commenti LinkedIn"): circa 1.070 post commentati
(autore, link, data, commento, risposte), le persone del CRM provvisorio con collegamento, newsletter e passi,
i testi fissi e i link, l'elenco dei collegati e degli iscritti.

1. Script di import che usa le stesse funzioni del connettore (niente scritture a mano), doppioni riconosciuti dal profilo.
2. Prova sulla copia locale del DB di produzione: conteggi prima/dopo, elenco di cosa non si è agganciato.
3. **Giorno del passaggio**, tutto insieme: import in produzione → la pagina del prototipo si spegne → i due giri del Mac
   mini puntano al CRM. Due archivi non convivono mai.

**Stato v3.141 (2026-12-02).** Script `scripts/import-prototipo.ts <cartella> [--fai]` (senza `--fai` solo conteggi),
idempotente. La cartella contiene i JSON letti con ArtifactData dalla pagina (collezioni `post`, `persone`, `seguiti`,
`config/{crm,linkedin,regole}`). Prova sulla copia: 328 persone, 1.123 interazioni (722 commenti, 98 risposte, 61
collegamenti accettati, 53 inviti, 28 iscrizioni, 81 uscite per chi non era più seguito), 28 bozze, 0 problemi. Stati
dopo l'import (con la regola del 27/11): 38 pronti per la richiesta di call, 82 da commentare, 9 pronti per l'invito,
13 in attesa di risposta, 6 collegamenti in attesa, 3 call richieste, 1 call fissata, 176 usciti.
La procedura dell'agente è riscritta per il connettore (`docs/agenti/procedura-commenti.md`) e l'import la salva nelle
istruzioni dell'agente «commenti» (stile e lezioni dal prototipo).
**Giorno del passaggio** (serve Alessio): rileggere i JSON il giorno stesso → import in produzione (prima senza `--fai`)
→ Alessio aggiunge il connettore in claude.ai → i giri del Mac mini usano il connettore → pagina del prototipo spenta.

---

## 10. Fasi e stima

| Fase | Cosa | Stima |
|---|---|---|
| **0. Stop agli invii automatici** ✅ v3.137 | Il server smette di commentare, collegare e scrivere da solo (lavori `scalda`, `collega`, `contatta_persona` spenti); i lavori di sola lettura per BNI restano | ½ giornata |
| **1. Dati e regola degli stati** ✅ v3.138 | campi su `persone`, `interazioni`, `bozze_commento`, testi fissi, `statoPersona` con test | 1½ giorni |
| **2. Coda e contatore** ✅ v3.139 | "Passi di oggi" (`/passi`), contatore, rapporto del mattino, uscita dopo 4 settimane (calcolata), call dal Calendar; in più "Aggiungi una persona" e "Testi e limiti" | 2 giorni |
| **3. Connettore** ✅ v3.141 | server MCP con accesso protetto, le 13 operazioni, limiti fatti rispettare dal CRM | 2-3 giorni |
| **4. Regia e agenti** | sezione "Agenti esterni" in Squadra, istruzioni dei due agenti, routine Ricerca nel cloud, giri del Mac mini riscritti | 1½ giorni |
| **5. Import e passaggio** (script e prova ✅ v3.141; passaggio da fare) | script, prova sulla copia, giorno del passaggio | 1 giorno |

**Totale: 8-10 giorni di lavoro.** È una stima, non una misura.

**Ordine.** Coda e contatore si costruiscono per primi, come chiede il brief, ma **vanno in produzione il giorno del
passaggio insieme a connettore e import**: messi prima, la coda sarebbe vuota (i dati stanno ancora nel prototipo) o
nascerebbe un secondo archivio. La Fase 0 invece va subito, perché oggi il CRM fa da solo quello che il brief vieta.
**Cambio del 2026-12-02 (Alessio: "parti"):** la pagina `/passi` è in produzione da subito come voce di menu, ma la home
"Oggi" resta quella di prima fino al giorno del passaggio (D5). È vuota finché non arrivano le persone (agente, import o
"Aggiungi una persona"): attenzione a non tenere la stessa persona sia qui sia nel prototipo.

---

## 11. Decisioni (approvate il 2026-11-26)

| # | Decisione | Proposta |
|---|---|---|
| D1 | Spegnere subito gli invii automatici del server (commenti, collegamenti, messaggi). Cambia la scelta del 2026-11-01 ("deve funzionare anche se io non ci sono") | **Sì, subito** (il brief lo vuole non negoziabile) |
| D2 | Il blog non ha l'iscrizione: con quale strumento (Sendy o GetResponse)? Senza, il percorso Facebook/Instagram si ferma allo stato 4 | **GetResponse, più avanti** (approvato); intanto si parte con LinkedIn |
| D3 | Il CRM serve anche alle call BNI e ai lead Upvizory? | **Stesse persone, stessa tabella** (con la fonte); la coda "Passi di oggi" solo per questo flusso; BNI tiene le sue pagine |
| D4 | Call prenotate: le legge il CRM da solo dal Calendar (c'è già, sola lettura) invece di un terzo agente | **Sì**: un pezzo in meno che si può rompere |
| D5 | Il vecchio percorso per aziende e la home "Oggi" | **Si congelano** il giorno del passaggio; "Passi di oggi" diventa la home |
| D6 | "4 settimane senza comunicazione" = 28 giorni dall'ultimo segno suo (o dal primo commento) | **Sì** |
| D7 | Servono da te: il file JSON esportato da claude.ai (la lavagna è arrivata) | — |
