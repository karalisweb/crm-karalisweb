# Progetto — Catena di agenti per la ricerca aziende (scheda azienda)

> **Dal 2026-12-09 (v3.153) il menu è per tattica**: «Passi di oggi» si chiama **Sviluppo LinkedIn** (pagina `/sviluppo-linkedin`; `/passi` e `/relazioni` rimandano lì) e «Schede azienda» si chiama **Aziende** (`/schede`), tutte e due sotto OUTREACH A FREDDO; BNI sotto SVILUPPO BNI; Casi studio sotto AGENZIA. Nel testo qui sotto i vecchi nomi sono storici.

> **v3.156 (9/12)**: 70 schede al giorno (limiti in `LIMITI_CATENA`), ricerca aziende 80 al giorno in 5 turni con serbatoio di 150 aziende libere (`src/lib/schede/serbatoio.ts`); i tre social dell'azienda cercati su Google se il sito non li linka (`profiloDaRisultati`, `completaSocial`).

> Nasce dalla "Specifica tecnica — Catena di agenti per la ricerca aziende" di Alessio (PDF, 2026-12-08).
> **Stato (2026-12-08): proposte su C1-C6 approvate da Alessio ("Sì, parti"). Fase 1 costruita (v3.143.0)**: tabelle,
> regola degli stati con test, 8 strumenti nel connettore, pagine `/schede` e `/schede/[id]`. Criterio provato sulla copia
> locale: una scheda creata a mano attraversa tutti gli stati, scarti e chiusure restano col motivo.
> **Prossimo: Fase 2 (Analista)**, che parte quando i 4 casi studio hanno i difetti risolti con il risultato.
> **2026-12-08, difetti dai PDF:** 3 proposte salvate spente (Tecno Signal, IEM, AD Solution, voce "Cosa vendono e a
> chi"). Nessun PDF ha un numero misurato dopo il lavoro. 3 casi su 4 hanno risolto "prove non visibili" (opere,
> cantieri, testimonianze), che nella lista di controllo della specifica non c'era: **aggiunta da Alessio (v3.144.0)**
> come voce `prove_visibili`. Ora 4 proposte spente: IEM e Tecno Signal su "Cosa vendono e a chi", AD Solution e
> Liliana Mitroi su "Prove visibili".
> **Poi (8/12):** Liliana spenta; aggiunti e attivati Epsilon Software e Zeta Piscine (Piscine Arcobaleno), con un problema
> risolto proposto ciascuno. Casi attivi: IEM, Tecno Signal, AD Solution, Epsilon, Zeta. Tutte le proposte da confermare.

> **2026-12-08 sera — catena automatica sui 6 punti (v3.148).** Cron VPS `20 8-18 * * 1-5` → `/api/cron/schede`:
> il CRM fa da solo 1 aziende simili (60/settimana), 2 problema già risolto (14 con soluzione), 3 titolare (2 fonti o
> sito col ruolo). **4 decide Alessio, 5 scalda Alessio (titolari nei giri dei commenti), 6 il CRM prepara la bozza e la
> manda Alessio.** Il v3.146 mandava anche le mail da solo: Alessio non lo voleva ("in autonomia" era lo sviluppo),
> partita una sola mail (Imedia, 8/12 16:40), invio tolto in v3.148.

> **v3.150 (8/12 sera):** ordine nuovo — 1 azienda, 2 titolare (senza titolare o senza social esce), 3 problema (non
> scarta più: il caso studio è solo l'esempio), 4 sì/no, 5 scaldare (stessa lista delle altre persone), 6 messaggio.
> Bacheca a colonne in fila in `/schede`. Diagramma aggiornato (artifact «Catena delle schede azienda»).

**Obiettivo:** trovare aziende simili ai casi studio, vedere un difetto che Karalisweb ha già risolto per un cliente,
trovare il titolare, scaldarlo sui social e preparare il primo messaggio. Alessio approva, clicca e manda: **15 minuti al giorno**.

---

## 1. Cosa c'è già nel CRM e si riusa

Gran parte del lavoro "di ricerca e analisi" esiste già (v3.47–v3.48). Manca la cosa che la specifica chiede davvero:
**regole fisse** (difetto valido solo se un caso studio l'ha risolto, due fonti per il titolare, ogni dato con fonte e data)
e **una scheda con uno stato calcolato**.

| Pezzo della specifica | Cosa c'è oggi | Cosa si fa |
|---|---|---|
| Casi studio con profilo di ricerca | `casi_studio` (4 attivi: Tecno Signal, AD Solution, IEM Piscine, Liliana Mitroi) con settore, termini di ricerca, provincia | Riuso. **Manca il risultato documentato e l'elenco dei difetti risolti**: tabella nuova (cap. 3) |
| Ricercatore: Google Maps con servizio autorizzato | `src/lib/ricerca/cercatore.ts`: Google Maps e Google via **DataForSEO** (servizio a pagamento autorizzato), doppioni per `placeId` | Riuso + filtro "fuori profilo", quota settimanale, doppioni anche per P.IVA e sito |
| Dimensione (fatturato, dipendenti) | **Non c'è** (rimandata il 18/10: Creditsafe "se il prezzo sta nel tetto") | Nuovo, serve un servizio di visure (domanda aperta) |
| Analista: lista di controllo | Il giro veloce/completo (`arricchimento.ts`, `catalogo.ts`) fa già quasi tutto: sito visto sul telefono, cosa dice il sito, dal cliente al contatto, recensioni, concorrenti su Maps, social, Libreria inserzioni Meta, Google Ads (DataForSEO) | Riuso dei referti. Nuovo: le osservazioni con **fonte e data** e la **regola dell'abbinamento** al caso studio |
| Investigatore: titolare da fonti pubbliche | `chi-decide-server.ts`: ricerche Google `site:linkedin.com/in` e `site:instagram.com` via DataForSEO (nessuna lettura dei profili) | Riuso + pagina "chi siamo" + Registro Imprese + regola delle **due fonti concordi** |
| Persone, interazioni, stato calcolato | `persone`, `interazioni`, `statoPersona()` in `src/lib/acquisizione/stato.ts` | Riuso: il titolare approvato diventa una persona (fonte nuova `scheda`) |
| Istruzioni degli agenti (procedura, stile, lezioni) | `acquisizione_config.istruzioni`, una voce per agente, arrivano con `inizio_giro` | Riuso: 6 voci nuove |
| Connettore MCP | `/api/mcp`, 14 strumenti (`src/lib/connettore/strumenti.ts`) | 6 strumenti nuovi sullo stesso modello |
| Lista del mattino | `/passi` ("Passi di oggi"), oggi con le sole richieste di call | Sezioni nuove nella stessa schermata |
| Rapporto del mattino | `/api/cron/daily-report` alle 06:00 | Una riga in più per questa tattica |
| Carta MSD | `src/lib/agents/msd/scheda-msd.md` (dalla Carta v1.3) | Riuso per il Primo contatto |

---

## 2. Conflitti tra specifica e CRM (da decidere prima di costruire)

**C1 — Dove leggono i post del titolare (Riscaldatore).** Il vincolo 2 vieta la lettura automatica di LinkedIn. Ma per
preparare un commento qualcuno deve vedere il post. Oggi i giri dei commenti (artifact "Commenti LinkedIn", giri cloud
6:13 e 14:28) leggono già i profili LinkedIn col browser, max 20 al giorno.
- (a) **I titolari entrano nei giri dell'artifact**, che leggono come oggi (max 20 profili, mai liste): funziona già, ~15 bozze al giorno.
  Il vincolo 2 vale per trovare il titolare (Investigatore), non per leggere i post di chi sta già scaldando.
- (b) Vincolo 2 alla lettera: nella lista del mattino Alessio apre il profilo e incolla il link del post nuovo; il CRM scrive la bozza. Più minuti suoi.
- **Proposta: (a)** solo per LinkedIn; per Instagram e Facebook vale la stessa regola.

**C2 — Dove vive il riscaldamento.** La specifica dice che il CRM è l'archivio unico delle persone scaldate. Il 4/12 la
scelta è stata il contrario: **i commenti LinkedIn solo nell'artifact, niente nel CRM** (il connettore non arrivava mai nei
giri cloud: 0 bozze per un giorno e mezzo).
- **Proposta:** la scheda azienda vive nel CRM (è nuova, nessun giro ci scrive oggi). Le bozze di riscaldamento dei titolari
  vanno nell'artifact insieme alle altre; ogni sera il CRM sa solo "fatto / ha risposto" del titolare, letto **dal CRM**
  sull'artifact con la stessa chiave contro i doppioni (non da un task locale, che è spento e resta spento).
  Se preferisci, si tiene tutto fuori dal CRM fino allo stato "approvata" e il CRM chiede ad Alessio il "ha risposto" nella lista del mattino.

**C3 — Quando un titolare è pronto per il messaggio.** La specifica dice due cose diverse: "segue le regole già esistenti
per le persone" (oggi: 2 risposte ai commenti, collegamento LinkedIn solo dopo almeno 1 risposta, poi newsletter) e
"pronta per il contatto al primo segno di ritorno (risposta, like, collegamento accettato)".
- **Proposta:** per i titolari delle schede vale la regola della specifica (basta un segno), perché il messaggio ha un
  gancio concreto (il difetto e il caso studio). Diventa una variante di `statoPersona()` per la fonte `scheda`, con i suoi test.
  Un "mi piace" del titolare a un post di Alessio conta come segno solo se Alessio lo segna.

**C4 — "Via BNI" contro "senza relazione si molla" (11/11) e BNI in pausa fino a gennaio.**
- **Proposta:** lo stato "via BNI" resta come dice la specifica (scheda parcheggiata con la domanda "conosci qualcuno in
  questa azienda?"), nessun messaggio a freddo. Fino a gennaio le schede si accumulano senza chiedere nulla; da gennaio
  entrano nella preparazione dei 121.

**C5 — Quindici minuti dentro "Passi di oggi".** `/passi` ha già un tetto di 30 minuti per le richieste di call.
- **Proposta:** una sola schermata (`/passi`), con una sezione "Schede azienda" che ha il suo tetto di 15 minuti, separato.
  I conteggi restano separati per fonte (vincolo "separazione delle tattiche").

**C6 — L'analisi del CRM finora non ha portato clienti** (dato del 25/10) ed era stata giudicata "troppo debole" (18/10).
Non è un conflitto di codice, ma è il rischio vero: per questo la Fase 2 (Analista) viene prima e si giudica su 10 aziende scelte da te.

---

## 3. Dati nel CRM

Migrazioni solo aggiuntive, SQL che si può rieseguire. **Nessuna colonna nuova su `leads`.**
Ragione sociale, sito, indirizzo, settore, scheda Maps, voto e recensioni restano su `leads` (li scrive già il cercatore);
la scheda punta al lead.

**`schede_azienda`** — una per azienda per tattica.
| Campo | Cosa |
|---|---|
| lead_id (unico) | l'azienda (anagrafica su `leads`) |
| caso_studio_id, profilo (JSON: settore, zona, fatturato min/max, dipendenti min/max, parole chiave) | origine |
| partita_iva, fatturato, dipendenti, dimensione_fonte, dimensione_letta_il | dimensione; vuoti = "mancante" |
| difetto (una frase), difetto_risolto_id, concorrente (nome, voto, recensioni, fonte) | analisi |
| titolare_nome, titolare_ruolo, titolare_fonti (JSON: url + data, almeno 2), titolare_social (JSON: social, url, ultimo post, letto il), persona_id | titolare |
| bozza_messaggio, messaggio_social | primo contatto |

Lo **stato non è una colonna**: si calcola (cap. 4).

**`scheda_osservazioni`** — una riga per voce controllata.
voce (`sito_telefono`, `chiarezza_offerta`, `modo_contatto`, `ultimo_aggiornamento`, `recensioni`, `social`, `pubblicita`,
`prove_visibili` aggiunta da Alessio l'8/12),
esito (`ok` | `difetto` | `mancante`), dettaglio, **fonte_url NOT NULL**, **letto_il NOT NULL**, agente.
Il vincolo 3 ("un dato senza fonte non entra") lo fa rispettare il database, non la buona volontà dell'agente.

**`scheda_passi`** — il registro dei fatti della scheda: TROVATA, FUORI_PROFILO, ANALIZZATA, NESSUN_DIFETTO,
TITOLARE_DUE_FONTI, TITOLARE_UNA_FONTE, TITOLARE_CONFERMATO (da Alessio), APPROVATA, SCARTATA (con motivo).
Chi (agente / alessio / regola), quando, motivo, chiave contro i doppioni. Le schede scartate non si cancellano mai.

**`difetti_risolti`** — l'elenco che rende possibile l'Analista.
caso_studio_id, voce (stessa lista delle osservazioni), difetto risolto (una frase specifica), **risultato documentato**
(con il numero), fonte del risultato, attivo. Lo riempi tu, oppure lo estraggo io dai PDF dei casi studio e tu confermi.

Riscaldamento e contatto **non hanno tabelle nuove**: sono `interazioni` della persona titolare (tipi nuovi: `MI_PIACE`,
`MESSAGGIO_PRIMO_CONTATTO`; gli altri ci sono già).

---

## 4. La regola degli stati (un posto solo)

Funzione pura `statoScheda(scheda, passi, interazioniTitolare, oggi)` in `src/lib/schede/stato.ts`, con i test accanto.

| Stato | Quando | Uscita alternativa |
|---|---|---|
| Trovata | passo TROVATA | Scartata: fuori profilo |
| Analizzata | passo ANALIZZATA con un difetto abbinato a un `difetti_risolti` | Scartata: nessun difetto risolvibile |
| Da verificare | una sola fonte per il titolare | → Titolare trovato quando Alessio conferma |
| Titolare trovato | due fonti concordi (o conferma di Alessio) | — |
| Approvata | Alessio dice sì → il titolare diventa persona (prima `cerca`, doppioni dal profilo LinkedIn) | Scartata da Alessio, con motivo |
| In riscaldamento | approvata + titolare attivo su almeno un social | Via BNI: non attivo da nessuna parte |
| Pronta per il contatto | primo segno del titolare (risposta, mi piace segnato, collegamento accettato) | Uscita per silenzio: 28 giorni dalla prima interazione di Alessio senza segni |
| Contattata | interazione MESSAGGIO_PRIMO_CONTATTO | — |
| Call fissata | CALL_PRENOTATA (dal Calendar, c'è già) | Rifiuto: si ringrazia e si chiude |

**Assunzione da confermare:** "attivo su un social" = almeno un post negli ultimi 90 giorni.

---

## 5. Gli agenti: dove girano e cosa fanno

**Proposta (risposta alla domanda "chi esegue gli agenti"): sul server del CRM**, con il crontab come gli altri lavori,
tranne la lettura dei post. Motivo: il 2/12 i giri cloud non vedevano il connettore del CRM (0 bozze). Ricercatore,
Analista, Investigatore, Primo contatto e Regista non hanno bisogno dei tuoi social: usano DataForSEO, il browser del server
(Chromium, c'è già) e l'AI del CRM (`ai.ts`). Chiamano direttamente le stesse funzioni che il connettore espone.

| Agente | Quando | Riusa | Nuovo |
|---|---|---|---|
| **Ricercatore** | lunedì notte | `cercatore.ts` (Maps + Google), `casi_studio`, `trova-sito.ts` | profilo per caso studio; scarto "fuori profilo"; quota settimanale (20); doppioni per P.IVA, sito, nome; dimensione da visure |
| **Analista** | ogni notte sulle "trovate" | referti del giro veloce/completo (sito visto, lettore, contatto, recensioni, concorrenti, social, Meta, Google Ads) | trasforma i referti in osservazioni con fonte e data; regola pura dell'abbinamento: un difetto vale solo se la sua voce ha un `difetti_risolti` con risultato documentato; l'AI scrive solo la frase, l'abbinamento è una regola |
| **Investigatore** | ogni notte sulle "analizzate" | `chi-decide-server.ts` (ricerche Google pubbliche su LinkedIn/Instagram) | Registro Imprese (legale rappresentante), pagina "chi siamo", regola delle due fonti; mai un nome dedotto da mail o nome dell'azienda |
| **Riscaldatore** | vedi C1/C2 | giri dell'artifact (proposta) | per ogni titolare: 3-4 interazioni in 2 settimane, commenti sempre in forma di domanda |
| **Primo contatto** | quando una scheda è "pronta" | `scheda-msd.md`, testi in Impostazioni | bozza: difetto + caso simile col risultato + link al calendario; regola pura che rifiuta parole come "gratis", "analisi gratuita", "regalo" |
| **Regista** | ogni mattina alle 6 | `/passi`, `daily-report` | lista del mattino con stima dei minuti; numeri del lunedì |

---

## 6. Strumenti nuovi del connettore

Sullo stesso modello dei 14 che ci sono: `crea_scheda`, `leggi_scheda`, `aggiorna_scheda` (una sezione per volta; le
osservazioni senza fonte vengono rifiutate), `schede_per_stato`, `decidi_scheda` (sì / no con motivo, solo Alessio),
`lista_del_mattino`. Servono a te da claude.ai per guardare e correggere; gli agenti sul server non ne dipendono.

---

## 7. Lista del mattino e numeri

Nella pagina `/passi`, sezione "Schede azienda", tetto 15 minuti (modificabile), in quest'ordine:
1. messaggi di primo contatto da approvare e mandare (2 min l'uno, stima);
2. interazioni sui post dei titolari, con link e bozza (1 min) — se resta nell'artifact (C2), qui c'è solo il conteggio;
3. schede nuove: sì / no con motivo (1 min);
4. schede "da verificare": controllo veloce del profilo LinkedIn (1 min).

Oltre i 15 minuti la lista rimanda le voci meno urgenti e lo scrive in cima. I messaggi passano sempre prima delle schede nuove.
**Lunedì:** conteggio per stato, passaggi della settimana, motivi di scarto più frequenti: si vede in quale anello la catena si ferma.
Il rapporto delle 6 prende una riga "Schede azienda", separata da commenti LinkedIn e divulgazione.

---

## 8. Fasi, criteri e stima

Un anello alla volta. Ogni fase si chiude solo quando supera il suo criterio su dati reali.

| Fase | Cosa | Criterio (dalla specifica) | Stima |
|---|---|---|---|
| **1** ✅ v3.143 | tabelle, `statoScheda()` con test, strumenti del connettore, pagina della scheda | una scheda creata a mano attraversa tutti gli stati; gli scarti restano col motivo | 2 giorni |
| **2** | Analista + `difetti_risolti` riempito | su 10 aziende scelte da te, almeno 7 difetti specifici e abbinati bene | 2-3 giorni (+ il tuo tempo per i risultati dei casi studio) |
| **3** | Ricercatore + dimensione | su 20 trovate, almeno 16 nel profilo, nessun doppione | 1-2 giorni (+ scelta del servizio visure) |
| **4** | Investigatore | su 10 schede, titolare giusto in almeno 8, nessun nome senza due fonti | 1-2 giorni |
| **5** | Regista, lista del mattino, numeri del lunedì, riga nel rapporto | lista fatta in 15 minuti per 5 giorni di fila | 1-2 giorni |
| **6** | Riscaldatore e Primo contatto | bozze approvate senza modifiche sostanziali in 7 casi su 10 | 2 giorni |

**Totale: 9-13 giorni di lavoro.** È una stima, non una misura. Dal 14 al 25 gennaio sei all'estero: le fasi 2, 4 e 6
hanno bisogno del tuo giudizio, quindi o prima del 14 o dopo il 25.

**Costi (stima da misurare in Fase 3):** DataForSEO ~2 centesimi per azienda analizzata → 20 a settimana ≈ 2 € al mese.
Il costo delle visure non lo so: va chiesto al fornitore prima di sceglierlo. Il tetto resta 100 € al mese.

---

## 9. Le domande aperte della specifica, con la proposta

| Domanda | Proposta |
|---|---|
| Quali casi studio, con quale risultato | I 4 attivi. Per ciascuno: 1-3 difetti risolti con il numero del risultato. Li estraggo dai PDF, tu correggi. **Senza questo la Fase 2 non parte.** |
| Servizio dati Google Maps | DataForSEO, che il CRM usa già (pochi centesimi): nessun fornitore nuovo |
| Visure (dimensione e legale rappresentante) | Da scegliere in Fase 3 tra 2-3 fornitori con il prezzo a consultazione verificato; intanto la dimensione resta "mancante" e non blocca |
| Quota settimanale | 20 a settimana: tiene la lista sotto i 15 minuti (≈3 schede nuove al giorno) |
| Zone | Tutta Italia fuori dalla provincia del cliente del caso studio (regola già in uso per la nicchia) |
| Chi esegue gli agenti | Il server del CRM (cap. 5), tranne la lettura dei post (C1) |
