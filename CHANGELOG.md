# Changelog - KW Sales CRM

Tutte le modifiche rilevanti al progetto sono documentate in questo file.

Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e il
progetto adotta il [Semantic Versioning](https://semver.org/lang/it/).
Categorie: **Security** (sicurezza), **Added** (aggiunte), **Changed** (modifiche),
**Fixed** (correzioni), **Removed** (rimozioni).

> Nota storica: le voci 3.11–3.13 più in basso hanno date e numerazione ereditate
> da una vecchia generazione automatica (incluso un duplicato `3.12.0` e date in
> blocco). Sono conservate come archivio; dalla 3.17.0 in poi si usa il formato qui sopra.

---


## [3.172.0] - 2026-12-18

### Added
- **«Togli dalla lista» sulle aziende già approvate** (Alessio, 18/12: "c'è modo di archiviare alcune aziende?", poi
  "Sì, aggiungilo"). Prima del sì c'era già «No»; dopo il sì (Da scaldare, mail, messaggio privato, Ha risposto,
  Messaggio mandato) non c'era modo di toglierne una. Ora in fondo a «Tocca a te» c'è il pulsante: chiede conferma e,
  se vuoi, il perché. L'azienda diventa «Chiusa · tolta dalla lista», esce da Oggi, il CRM non le prepara più niente e
  resta in «Tutto il resto». Spiegato anche nella Guida.

### Fixed
- **Citazioni corte nelle mail con i difetti** (Alessio, 18/12: "Sì, accorciale", dopo la mail di Cedim con un elenco di
  20 luoghi copiato dal sito). Tra «» al massimo 12 parole: chi scrive la mail riceve i fatti con le citazioni già
  accorciate, una mail con una citazione oltre le 15 parole si rifà, e una bozza così non ancora mandata il giro la
  riscrive. Le 6 mail in attesa il 18/12 erano già sotto il limite. Il codice è uscito insieme a «Togli dalla lista».

## [3.171.0] - 2026-12-18

### Fixed
- **Mail con cose non vere sui lavori** (Alessio, 18/12: "controlla anche le altre 4 email di stamattina", poi "Sì, correggi").
  La mail a CO.M.IN. diceva «nessun cantiere documentato», ma la loro pagina Ristrutturazioni ha una quindicina di foto di
  lavori: il fatto trovato parlava solo di testimonianze. Ora la mail non può dire che mancano lavori, cantieri o
  realizzazioni se il fatto non lo dice (il CRM legge i testi, non guarda le foto).
- **La frase che non c'entrava**: «Chi arriva sul sito non capisce subito se fate il lavoro che cerca» finiva anche sotto
  difetti come due nomi diversi o il personale senza nomi (Deltasegnaletica, SELAS, SAM, Co.Re., Medda), dove il lavoro si
  capisce benissimo. Era la frase di spunto, ricopiata: ora una mail che la ricopia si riscrive, e quello che pensa il
  cliente deve venire da quel fatto (due nomi = «è la stessa azienda?», nessun nome = «con chi parlerò?»).
- La frase di spunto sulle prove non dice più «non vede cosa avete già fatto».
- Riscritte le mail pronte di Deltasegnaletica, SELAS e SAM.

## [3.170.0] - 2026-12-17

### Changed
- **Le aziende non restano più incastrate in «Da scaldare»** (Alessio, 17/12: "queste aziende sono incastrate in un flusso
  ingestibile", "Sì, sbloccale"). In lista ci sono solo quelle con un commento pronto da pubblicare. Chi non pubblica da un
  mese, o non risponde entro 7 giorni dal commento, passa da solo al messaggio: LinkedIn di chi decide, se no mail, se no
  Instagram. Prima restava in lista 28 giorni e poi si chiudeva senza che gli fosse arrivato niente.
- I post li legge il CRM ogni mattina, due profili per volta; «Pubblica» non serve più premerlo.
- «Social fermi» si chiama **Da scrivere in privato**: ci arriva anche chi pubblica ma non ha risposto. A lui il messaggio
  parla del sito, non dei social, e ricorda il commento fatto.

### Fixed
- Contava il giorno in cui si premeva «Pubblica», non la data del post: Wap Style risultava attiva con l'ultimo post del 10 ottobre.
- **Pagine social di altri**: prima di usare una pagina trovata su Google il CRM controlla di chi è (SELAS Srl, segnaletica:
  aveva un'azienda americana su LinkedIn e un'associazione su Facebook).
- **Difetti falsi nelle mail**: «mancano telefono e mail» di una pagina contatti mai aperta (ora si legge sempre), «mancano le
  foto» (il CRM legge solo testi), elenchi «interrotti» dal taglio del CRM, pagine di sole
  foto date per vuote, siti che oggi non si aprono, il tu al posto del voi.
- **Indirizzo sbagliato** (Deltasegnaletica: «Cagliari», ma è a Falconara Marittima): per le aziende trovate su Google si
  salvava la zona cercata. Ora si legge dal sito; quelle già in gioco si correggono da sole.
- **Email non trovate**: sito in .com e mail in .it con lo stesso nome, e mail in fondo alle privacy lunghe.
- Due profili della stessa azienda letti insieme si cancellavano i dati a vicenda.

## [3.169.1] - 2026-12-15

### Fixed
- **Il giro delle aziende era troppo lento** (visto in produzione il 15/12: 40 minuti dopo l'inizio stava ancora cercando i
  titolari delle aziende nuove, e quelle già analizzate e le mail aspettavano). Google stamattina risponde in 15-45 secondi e le
  ricerche andavano una dopo l'altra. Ora le ricerche di un'azienda partono insieme e si lavorano 3 aziende per volta: nella
  prova 6 aziende vere in meno di 3 minuti.
- Se un giro non ha finito quando parte quello dell'ora dopo, il secondo si salta: prima avrebbero fatto lo stesso lavoro.
- Un'azienda rimasta a metà perché il CRM si è riavviato si riprova dopo un'ora; prima restava ferma 30 giorni.

## [3.169.0] - 2026-12-15

### Added
- **Chi decide anche per le aziende già analizzate** (Alessio, 15/12: "Sì, cercalo"): quelle che aspettano il sì o no senza
  un nome si cercano con la ricerca allargata, 5 per giro. Se il nome è sicuro (due fonti, o lo dice il sito o il registro)
  si scrive nella scheda con il suo LinkedIn, così dopo il sì si scrive a lui e non alla pagina dell'azienda.
- **«È lui» / «Non è lui»**: se il nome ha una fonte sola, la scheda lo mostra con il collegamento al profilo e decide
  Alessio. Un nome a cui ha detto di no non si ripropone.

### Fixed
- Il titolare trovato si perdeva quando l'AI scriveva un ruolo generico come «Manager»: ora il ruolo si legge nelle fonti
  (ragione sociale «… di Marco Cannas & C. snc», titolo del profilo LinkedIn «Proprietario»).
- Se Google risponde con un errore, la ricerca si riprova una volta invece di fermarsi.

## [3.168.0] - 2026-12-15

### Added
- **Email e titolari cercati più a fondo** (Alessio, 15/12: "Sì, allargala"). Oltre alla home e a chi siamo/contatti il CRM
  legge le pagine privacy e note legali; prende la partita IVA dal sito e la cerca nei siti della Camera di Commercio; se il
  sito non ha un indirizzo email lo cerca su Google, solo con il dominio dell'azienda (mai un gmail trovato in giro). Prova
  su 5 aziende vere: per Sys Informatica ora si trova il titolare (Marco Cannas, con il profilo LinkedIn); la P.IVA in 3 su 5.
- Le aziende scartate perché chi decide non si trovava, senza email, si riprovano una volta con la nuova ricerca, 3 per giro.

### Fixed
- Le pagine Facebook nuove («facebook.com/p/Nome-123») si salvavano monche come «facebook.com/p» (Edilsud) e su Instagram
  passava «instagram.com/popular» (Rinaldi): ora si prende l'indirizzo intero e le pagine di Instagram che non sono profili
  si scartano. Quelle già salvate male non contano più come pagine dell'azienda.

### Changed
- Il disegno del flusso (`docs/catena-schede.html`) aggiornato: messaggio per i social fermi, mail con 3 difetti, uscite.

## [3.167.2] - 2026-12-14

### Fixed
- Le mail con i difetti, dopo aver letto le prime 5 vere: niente «Buongiorno I.E.,» quando del titolare si sanno solo le
  iniziali; le soluzioni parlano all'azienda con il voi («voi mandate le foto», non «loro mandano»); un indirizzo letto
  attaccato alla parola dopo («…@gmail.comP.IVA») si taglia al punto giusto. Le bozze con questi errori si riscrivono da sole.

## [3.167.1] - 2026-12-14

### Changed
- **Riprese le aziende scartate perché senza titolare o senza social** (Alessio, 14/12: "Sì, riprendile"): quelle con un
  indirizzo email rientrano 3 per giro, si analizzano e arrivano al sì o no. Lo scarto resta scritto nello storico. Quelle
  senza email e quelle scartate da Alessio restano fuori.

## [3.167.0] - 2026-12-14

### Added
- **La mail con 3 difetti e 3 soluzioni** (Alessio, 14/12: "se non trovo nulla né social, perché inesistenti o fermi, né
  LinkedIn, mando mail con 3 difetti e 3 soluzioni"). Dopo il sì, se chi decide non è su LinkedIn e i social non ci sono o
  sono fermi, la scheda va in «Da scrivere per mail»: il CRM trova i difetti, scrive la mail con la scena del cliente e
  come si risolve, e Alessio la corregge, la apre nella sua posta e preme «Mail mandata». Il CRM non manda niente da solo.
- I difetti sono solo quelli che si possono far vedere sul sito: oltre a quelli letti nei testi (con la frase copiata), si
  misurano sito senza lucchetto, non adatto al telefono, testi finti rimasti online, titolo «Home», poche recensioni,
  anno vecchio in fondo alla pagina. Se ne trova meno di 3, la mail ne dice meno e la scheda lo scrive.

### Changed
- Le aziende senza titolare né social ma con un indirizzo email non si scartano più: si analizzano e arrivano al sì o no.
- Chi ha solo Instagram fermo e un indirizzo email riceve la mail al posto del messaggio su Instagram; senza indirizzo resta
  Instagram. In «Via BNI» restano solo le aziende senza nessuna strada; se si scrive un indirizzo a mano, ripartono.
- Prima di scartare un'azienda perché «nessun problema dimostrabile» si guardano anche i difetti misurati.
- Le risposte alle mail mandate da Alessio vengono riconosciute nella sua posta, come quelle del primo giro dell'8/12.

## [3.166.0] - 2026-12-14

### Added
- **Pagina sbagliata e «Non ce l'ha»** nella scheda azienda (Alessio, 14/12: "spesso vedi una pagina sbagliata"). Accanto a
  ogni pagina trovata c'è «Pagina sbagliata»: la toglie, il CRM non la rimette più e si può incollare quella giusta («era
  giusta» torna indietro). Dove non c'è niente, «Non ce l'ha» chiude la questione («annulla» torna indietro). Cambiata la
  pagina, il CRM ricalcola dove sta l'azienda, scarta i commenti pronti su quella pagina e riscrive il messaggio.
- **I problemi in evidenza** (Alessio, 14/12: "vanno accentuati i problemi, resi vividi, e anche come li possiamo
  risolvere"): in «Perché contattarla» ogni problema ha il fatto, cosa succede al cliente che li cerca e come lo
  risolviamo. Con i social fermi ora si vede anche il problema trovato sul sito, che prima restava nascosto.

### Changed
- **Il messaggio ai «Social fermi»** fa vedere la scena del cliente che trova la pagina ferma, dice il problema del sito,
  come si risolve e poi le 3 idee di post. Niente più "capita a molti". Per Instagram resta sotto i 1000 caratteri (oltre
  non si può mandare). Anche il messaggio a chi ha risposto dice cosa succede al cliente e come si risolve.

### Fixed
- Un link incollato nella casella del social sbagliato viene rifiutato; un profilo linkedin.com/in/… incollato a mano vale
  come profilo del titolare (prima come pagina aziendale, e il messaggio su LinkedIn non si poteva mandare).
- Una scheda il cui messaggio è stato tolto ne riceve un altro al giro dopo (prima restava senza per 30 giorni).
- Senza un caso studio collegato, il messaggio a chi ha risposto non può più dire che lo stesso lavoro è già stato fatto per
  un'altra azienda.

## [3.165.1] - 2026-12-14

### Changed
- **La copia dall'artifact «Commenti LinkedIn» al CRM gira anche al mattino, alle 7:30** (Alessio, 14/12: "Sì, anche alle
  7:30"): le risposte che Claude legge in chat alle 6:13 sono in Sviluppo LinkedIn dalle 8, non più solo la sera. La mail
  delle 6 continua a guardare solo la copia della sera per dire quali giri non sono partiti.

## [3.165.0] - 2026-12-14

### Added
- **Claude legge anche le risposte in chat** (Alessio, 14/12: "Sì, aggiungilo"). Ogni mattina il giro dei commenti guarda
  chi ha risposto all'invito alla newsletter o alla proposta di call e lo segna, con le sue parole; la sera la copia lo
  porta in Sviluppo LinkedIn. Non apre mai le conversazioni non lette, così restano da leggere per Alessio, e non scrive a
  nessuno. Le istruzioni stanno nell'artifact «Commenti LinkedIn» (config/regole, «RISPOSTE IN CHAT»).

## [3.164.0] - 2026-12-14

### Fixed
- **Sviluppo LinkedIn: la call si propone solo a chi è tuo collegamento** (Alessio, 14/12: "ci sono persone che non sono
  miei collegamenti"). Chi si iscrive alla newsletter senza essere collegato va prima in «Chiedi il collegamento»; appena
  accetta passa alla call.
- **Riga della persona leggibile**: in «Riscrivi» i pulsanti schiacciavano il nome a una lettera per riga. Ora nome, tappe
  e pulsanti stanno su righe separate e le azioni meno usate sono in «Altro». Le fasi non scorrono più di lato.
- **Call fissate**: si vede il giorno della call, non quello in cui è stata prenotata.
- La copia della sera segna come collegato anche chi era già nel CRM e nel frattempo ha accettato.
- Dati corretti leggendo LinkedIn il 14/12: 3 persone segnate «iscritte» avevano solo ricevuto l'invito; 10 risposte in
  chat non erano mai state segnate.

### Added
- **Chi fa e chi controlla**: ogni gruppo dice cosa fai tu e chi controlla (Claude, il CRM o tu). In alto le fasi sono
  divise in «Tocca a te» e «In attesa».
- **«Ti ha risposto»**: se uno risponde in chat alla proposta di call lo segni in «Altro», con le sue parole e, se vuole,
  il giorno da cui risentirvi. Torna in «Riscrivi» quel giorno, con un messaggio che riprende il discorso, e nel
  frattempo non esce per silenzio.

## [3.163.0] - 2026-12-13

### Added
- **Mail delle 6: «Ieri non è partito»** (Alessio, 13/12: "Sì, avvisami"). In cima alla mail, solo se serve: il giro dei
  commenti LinkedIn della mattina o del pomeriggio che non risulta fatto, la copia della sera non arrivata (Mac spento), i
  lavori del server fermi o sempre in errore (aziende, ricerca, calendario, vendita). Senza dati certi non dice niente.

### Fixed
- La mail del lunedì mostrava a zero i numeri della settimana appena iniziata: ora mostra «La settimana scorsa».

## [3.162.0] - 2026-12-13

### Added
- **Quando sei via** (Alessio, 13/12). Nei giorni di assenza l'orologio delle 4 settimane sta fermo: nessuno esce per
  silenzio, né in Sviluppo LinkedIn né fra i titolari da scaldare in Aziende. Vale anche per i 14 giorni dopo un
  messaggio per la call. Già inserite: 21 dicembre – 10 gennaio e 14 – 25 gennaio. Si cambiano in Sviluppo LinkedIn →
  Tutto il resto → Testi e limiti → «Quando sei via».
- **Riparti da qui**: per 7 giorni dopo il rientro «Tocca a te» mostra solo 10 persone, le più vicine alla call prima;
  «Mostra tutti» apre il resto.
- Un avviso in Sviluppo LinkedIn (da due settimane prima e mentre sei via) e una riga nella mail delle 6.

### Changed
- Mentre sei via il CRM non apre schede azienda nuove se almeno 30 sono già in attesa: al rientro la lista resta corta.

## [3.161.0] - 2026-12-13

### Added
- **Sviluppo LinkedIn: «Riscrivi»** (Alessio, 13/12). Chi ha ricevuto la richiesta di call e dopo **5 giorni** non ha
  prenotato torna in «Tocca a te», ultimo gruppo, con un messaggio pronto da copiare: chiede prima un giorno comodo e
  poi dà il link, così vale anche quando il calendario è pieno. «Ho riscritto» e poi si aspetta: si riscrive **una volta
  sola**. Il testo si cambia in «Testi e limiti». Il messaggio lo manda Alessio. Le aziende delle schede sono escluse.

### Changed
- Chi ha ricevuto un messaggio per la call ha **almeno 14 giorni** per rispondere prima di uscire per silenzio, anche se
  le 4 settimane scadono prima. Per tutti gli altri restano le 4 settimane.

## [3.160.1] - 2026-12-13

### Fixed
- **Mail delle 6: numeri giusti.** «Richieste di call» conta solo quelle mandate da te alle persone con cui hai una
  relazione sui social; i primi messaggi alle aziende hanno la loro riga («Primi messaggi ad aziende», solo se ce ne
  sono) e ciò che è partito in automatico dal CRM (la mail a Imedia dell'8/12) non conta più. «Passi fatti sui social» ora
  comprende anche commenti, collegamenti e inviti segnati nell'artifact «Commenti LinkedIn», che arrivano con la copia
  delle 21:30: prima contava solo quelli segnati nel CRM. Valgono le stesse regole per «conteggi_settimana» nel connettore.

## [3.160.0] - 2026-12-09

### Added
- **Aziende: «Social fermi»** (Alessio, 9/12: "sono veramente pochi quelli che postano"; schermate approvate). Chi non
  pubblica da 3 mesi su nessun social non va più «via BNI»: passa subito a «Social fermi». Il CRM legge il suo sito e
  scrive il primo messaggio: i social sono fermi, **3 idee di post sul suo lavoro**, 20 minuti se gli va (niente caso
  studio, niente link). Lo mandi tu al titolare su LinkedIn (prima il collegamento) o, se non c'è, in privato alla pagina
  Instagram dell'azienda; nella scheda «Copia», «Apri LinkedIn/Instagram», «Un altro» (lo riscrive con idee diverse),
  «Messaggio mandato» (poi «Call fissata» o «Ha rifiutato»). In Aziende ha il suo gruppo in «Oggi tocca a te» e la sua
  colonna nella bacheca. Senza né LinkedIn del titolare né Instagram resta «via BNI».

## [3.159.1] - 2026-12-09

### Fixed
- **Sviluppo BNI in pausa fino a gennaio**: le 110 richieste di 121 già pronte (72 da mandare, 38 da sollecitare) non
  risultano più «tocca a te»; restano da parte, con il loro numero, e tornano a gennaio.

## [3.159.0] - 2026-12-09

### Added
- **Sviluppo BNI, una pagina sola** (diagramma e schermate approvati da Alessio il 9/12: 121 → referenze → call). In alto le
  fasi con i numeri (chiedi il 121, chiesti, fissati, fatti, referenze da segnare, referenze, da contattare, call,
  clienti); sotto «Tocca a te» nei 4 passi: **1. Chiedi il 121** (richieste con «Copia il messaggio», «Apri WhatsApp»,
  «121 chiesto», il follow-up dopo 72 ore e il giorno quando fissate), **2. Fai il 121** («Cosa chiedergli» e «121
  fatto»), **3. Segna le referenze** (nome, azienda, telefono: l'azienda entra nel CRM come opportunità BNI; «Nessuna» o
  «Finito»), **4. Contatta la referenza** (messaggio che dice chi te l'ha passata, «Contattata», «Call fissata», «È
  cliente»). Ogni riga ha le tappe con la data.

### Changed
- **Menu**: SVILUPPO BNI ha una voce sola, «Sviluppo BNI»; Incontri BNI (motore 121, capitoli, calendario) e Rubrica BNI
  si aprono da «Tutto il resto». La barra in basso sul telefono porta a Sviluppo BNI.

## [3.158.1] - 2026-12-09

### Fixed
- **Post di sola foto**: molte aziende pubblicano solo foto, senza testo, e il CRM non scriveva niente. Adesso guarda la
  foto e commenta quello che si vede; un post che condivide quello di un altro usa il testo condiviso. I log della
  lettura non riempiono più quelli del server.

## [3.158.0] - 2026-12-09

### Added
- **Aziende, scheda da scaldare: i commenti li prepara il CRM** (schermate approvate da Alessio il 9/12). Quando segni
  «Pubblica» su un social, il CRM legge gli ultimi post pubblici di quel profilo (ultimo mese, al massimo 3) e scrive un
  commento per ognuno nel tuo stile; nel riquadro «Tocca a te» trovi il post con **Apri**, **Copia** e **Ho
  commentato** (il commento si registra con il social e il post). Lo stesso post uscito su due social si propone una
  volta sola. Aprendo la scheda il CRM rilegge i profili che pubblicano se non l'ha fatto negli ultimi 3 giorni. Il CRM
  non pubblica niente: copi e incolli tu.

### Changed
- **«Pubblica» / «Nessun post da 3 mesi»**: dopo il clic lo stato si vede in grande (verde o grigio), i due pulsanti si
  spengono e «cambia» li riaccende. Sotto ogni profilo che pubblica: quando sono stati letti i post e quanti.
- **Via «Ho messo mi piace», «Lo seguo» e il campo «Link del post»**: seguire e mettere mi piace si fa sempre e non si
  segna; il commento sa già su quale social e su quale post.

## [3.157.0] - 2026-12-09

### Changed
- **Sviluppo LinkedIn rifatto** (schermate approvate da Alessio il 9/12, sul concetto della scheda «Persone» della
  pagina Commenti LinkedIn). In alto le fasi in fila con i numeri: da commentare, chiedi il collegamento, collegamento
  chiesto, collegati, invita alla newsletter, invitati, proponi la call, call proposte, call fissate, call fatte; in oro
  quelle dove tocca a te. La vista che si apre è «Tocca a te», nell'ordine: **1. collegamento, 2. newsletter, 3. call**.
  Ogni persona: quante volte ha risposto (e quanti commenti), e tre tappe con la data — collegamento (chiesto,
  accettato), newsletter (invitato, iscritto), call (proposta, fissata, fatta) — più il pulsante del passo dopo
  («Collegamento chiesto», «Copia l'invito» + «Invito mandato», «Copia il messaggio» + «Proposta mandata»). Nelle altre
  fasi i pulsanti per segnare a mano quello che il giro della sera non ha ancora visto. Aggiungi una persona, testi e
  limiti, collegamento con Claude in «Tutto il resto». I titolari delle schede azienda stanno in «Aziende».
- **L'invito alla newsletter 5 giorni dopo il collegamento accettato** (prima 4).

## [3.156.0] - 2026-12-09

### Changed
- **Aziende: da 2-3 a circa 10 aziende al giorno su cui dire sì o no** (Alessio: «almeno 10»).
  - Il CRM crea fino a **70 schede al giorno** (prima 60 a settimana, finite il primo giorno) e lavora fino a 10
    titolari e 10 siti a giro (prima 6).
  - La ricerca di aziende nuove cerca fino a **80 aziende al giorno** in 5 turni (6, 9, 12, 15, 18; prima 20 in 2 turni).
    Si ferma da sola quando ci sono già 150 aziende in attesa di diventare una scheda.
  - Spesa stimata: circa 2 centesimi per azienda, sotto 1,50 € al giorno.

### Fixed
- **La ricerca di aziende nuove si bloccava**: quando una ricerca falliva (errore di Google), il turno si fermava e il
  turno dopo ripartiva dalla stessa ricerca, che falliva di nuovo (dal 3/12 quasi tutti i turni del mattino a zero).
  Ora la zona che fallisce si salta e si passa alla ricerca dopo; il turno si ferma solo dopo 3 errori.

### Added
- **I tre social sempre: Facebook, Instagram e LinkedIn.** Il CRM non si ferma più ai link del sito: i profili
  dell'azienda che mancano li cerca su Google (vale solo un profilo con il nome dell'azienda). Nella scheda, in «Prima
  guarda se pubblica», ci sono sempre le tre righe: per ognuna «Pubblica» / «Nessun post da 3 mesi», oppure «Non
  trovato» con il link per cercarlo e un campo per incollarlo. Le schede già fatte sono state completate.

## [3.155.0] - 2026-12-09

### Changed
- **Aziende: in vista solo quello che fai oggi** (schermate approvate da Alessio il 9/12, «troppe informazioni»).
  - La pagina principale apre con «Oggi tocca a te: N aziende», una riga per azienda, divise per cosa devi fare
    (sì o no, conferma il titolare, scaldalo, manda il messaggio). Una riga dice su cosa sta lavorando il CRM.
    La fila delle colonne, le scartate, i motivi, la scheda a mano e i casi studio stanno in «Tutto il resto», chiuso.
  - La pagina di un'azienda mostra solo il passo di oggi: il perché contattarla (con il link «Controlla sul sito»),
    i profili da guardare, il messaggio, e un riquadro «Tocca a te» con i soli pulsanti di quella fase
    (dopo la risposta solo «Messaggio mandato»; dopo il messaggio solo «Call fissata» e «Ha rifiutato»).
    Dati dell'azienda, osservazioni, titolare con le fonti, storico dei passi e del riscaldamento in «Tutto il resto».
  - Sul computer il perché sta a sinistra e il riquadro «Tocca a te» a destra; sul telefono uno sotto l'altro.

## [3.154.0] - 2026-12-09

### Changed
- **Sviluppo LinkedIn segue lo schema di Alessio** (diagramma del 9/12): commenti finché la persona risponde **2 volte**
  (prima ne bastava 1) → richiesta di collegamento → quando accetta, **l'invito alla newsletter 4 giorni dopo** (prima
  subito) → se si iscrive o risponde al messaggio → richiesta di call. Su LinkedIn le 2 risposte ai commenti non portano
  più direttamente alla call. Nuovo stato «Collegato: l'invito fra qualche giorno», tra quelli in attesa, con la data.
  Chi era già più avanti con la regola di prima non torna indietro. Facebook e Instagram restano come prima.
  Effetto sui dati di oggi: dei 41 «pronti per la richiesta di call», 25 restano (si sono iscritti o hanno risposto
  all'invito); 12 aspettano la risposta all'invito già mandato, 2 vanno invitati alla newsletter, 2 aspettano che
  accettino il collegamento; 2 persone già collegate con 2 risposte passano all'invito.
- **«Percorso» tolto dal menu**: era il vecchio sistema automatico, non serve più (la pagina c'è ancora a `/percorso`).

## [3.153.0] - 2026-12-09

### Changed
- **Il menu è diviso per tattica** (scelta di Alessio):
  - **Sviluppo BNI**: Incontri BNI, Rubrica BNI, Percorso;
  - **Outreach a freddo**: **Sviluppo LinkedIn** (ex «Passi di oggi» / «Relazioni», ora su `/sviluppo-linkedin`; i vecchi
    indirizzi portano lì) e **Aziende** (ex «Schede azienda»);
  - **Vendita**, come prima;
  - **Agenzia**: Casi studio (servono a tutte le tattiche), Agenti, Archivio, Impostazioni.
- Sul telefono, la barra in basso porta a Oggi, LinkedIn, Aziende, BNI e Menu.

## [3.152.2] - 2026-12-09

### Changed
- **«Passi di oggi» si chiama «Relazioni».** Nome scelto da Alessio: la pagina è il percorso delle persone dei social
  (fuori BNI) fino alla call. Nuovo indirizzo `/relazioni`; il vecchio `/passi` porta lì da solo. Cambiati anche il menu,
  la guida, la pagina di collegamento con Claude e i testi del connettore.

## [3.152.1] - 2026-12-08

### Fixed
- **«Sul sito non c'è il nome di nessuno» non vale più se il sito nomina il titolare.** Ceramiche Orbana era «Problema
  trovato» con quel problema, ma il sito scrive «Massimo e gli altri» e «I fratelli Orbana». Ora il CRM cerca il nome e il
  cognome del titolare nelle pagine lette (il cognome dentro il nome dell'azienda non conta) e, se ci sono, quel problema
  non regge. Ceramiche Orbana è stata rianalizzata con la regola nuova.

## [3.152.0] - 2026-12-08

### Added
- **Segnare se il titolare (o la sua azienda) pubblica.** Nella scheda, sotto ogni profilo social, due pulsanti:
  «Pubblica» e «Nessun post da 3 mesi». Se nessun profilo pubblica e non l'hai ancora scaldato, la scheda va da sola
  «via BNI». Prima questo passo del diagramma non lo faceva nessuno.

### Changed
- **Una regola sola per i titolari delle schede, anche in «Passi di oggi».** Prima lì seguivano le regole delle altre
  persone (collegamento, invito alla newsletter, 2 risposte prima della call), diverse da quelle della scheda. Ora:
  si commenta; al primo suo segno (anche un mi piace) tocca al messaggio, e il messaggio che il CRM prepara per la
  scheda compare anche in «Passi di oggi» come richiesta di call.

## [3.151.0] - 2026-12-08

### Added
- **Se il titolare non si trova, si scalda l'azienda** (decisione di Alessio). Nel primo giro col nuovo ordine 6 aziende
  su 6 non avevano il titolare online: per le SRL il nome dell'amministratore sta solo nella visura a pagamento. Ora, se
  l'azienda ha una pagina Facebook o Instagram, la scheda va avanti (passo nuovo `SOLO_AZIENDA`): con il sì, nella
  lista delle persone da commentare entra «Pagina di …» con i suoi profili, si commentano i post della pagina, e il
  messaggio va alla pagina («Buongiorno,» e la richiesta di girarlo al titolare). Si scarta solo se manca anche la pagina.

### Operativo
- Le 10 schede scartate l'8/12 per «chi decide non si trova» rimesse in giro con la regola nuova.

## [3.150.0] - 2026-12-08

### Changed
- **Prima il titolare, poi il problema** (Alessio: "1 su 100 in call non regge"). Il CRM cerca chi decide subito dopo
  aver trovato l'azienda; il sito si analizza solo se il titolare c'è ed è sui social (lui o l'azienda). Senza titolare
  o senza social l'azienda esce subito, senza spendere per l'analisi.
- **Il problema non scarta più.** Se nessun caso studio ha lo stesso problema, l'Analista prende il problema più
  concreto del sito (sempre con la frase del sito come prova); il caso studio dello stesso settore resta come esempio
  nel messaggio. Un sito bucato (pagine di casinò) diventa il problema.
- **Più fonti per il titolare:** una ricerca in più (legale rappresentante, amministratore unico, socio) e i siti che
  riportano i dati della Camera di Commercio valgono come il sito dell'azienda; si cerca il suo LinkedIn anche quando
  le fonti sono già due.
- **I titolari delle schede stanno nella stessa lista delle altre persone da commentare** (niente separazione), con le
  pagine social della loro azienda.
- **Bacheca in fila** in Schede azienda: 8 colonne nell'ordine del giro (Trovata, Titolare da verificare, Titolare
  trovato, Problema trovato, Da scaldare, Ha risposto, Messaggio mandato, Call fissata). Un'azienda sta in una sola
  colonna e va solo avanti; dove tocca a te c'è scritto. Le uscite (via BNI, scartate, chiuse) stanno sotto, fuori dalla fila.
- Il sì o no si dà quando ci sono titolare e problema (stato «Problema trovato»). Motivo di scarto nuovo: «né lui né
  l'azienda sono sui social».

## [3.149.0] - 2026-12-08

### Added
- **Il giro dei 6 punti si chiude in ogni caso** (provati i 4 casi con `scripts/prova-scenari-schede.ts`):
  - **titolare che non si trova** (sito, Google, LinkedIn): la scheda è scartata con il motivo nuovo «chi decide non
    si trova» e non torna;
  - **titolare poco presente** sui social: i profili si segnano con l'ultimo post (sezione `social`, anche dopo il sì);
    se né lui né l'azienda hanno post negli ultimi 90 giorni la scheda va da sola «via BNI»;
  - **post dell'azienda**: l'Investigatore prende dal sito le pagine Facebook, Instagram e LinkedIn dell'azienda; i giri
    dei commenti le ricevono insieme ai profili del titolare, e si scalda anche commentando l'azienda;
  - **la call prenotata** dal calendario si riconosce anche per i titolari delle schede.
- Nei giri dei commenti (`profili_da_controllare`) ogni titolare da scaldare arriva con la scheda, le pagine
  dell'azienda e le istruzioni per segnare l'ultimo post.

### Fixed
- Un errore momentaneo (es. Google in errore) bloccava la scheda per 30 giorni: ora si riprova dopo 6 ore.

## [3.148.0] - 2026-12-08

### Changed
- **La catena torna sui 6 punti, niente invio automatico.** Alessio: "fare tutto in autonomia" era lo sviluppo, non
  l'invio. Il 8/12 alle 16:40 il CRM aveva mandato da solo una mail (a Imedia, azienda di un amico, forse chiusa):
  invio fermato alle 16:47 e tolto. Ora il CRM fa da solo solo i punti 1-3 (aziende simili, problema già risolto,
  titolare); **decide Alessio** (sì o no, nella lista del mattino), **scalda Alessio** (i titolari approvati entrano nei
  giri dei commenti: `profili_da_controllare`), e al primo segno del titolare il CRM **prepara la bozza** del messaggio,
  che **manda Alessio**.
- Un titolare con un profilo social di cui non si sa ancora l'ultimo post si scalda (lo legge il giro dei commenti);
  prima finiva sempre «via BNI».

### Removed
- Approvazione automatica, invio automatico della mail e il riepilogo degli invii (v3.146-3.147); il passo
  `SENZA_TITOLARE` (scrivere all'azienda senza titolare) non si usa più.

## [3.147.0] - 2026-12-08

### Added
- **Si scrive anche quando il titolare non si trova.** Nel primo giro vero 3 aziende su 5 con un problema valido si
  fermavano perché chi decide non compare né sul sito né su Google. Se il sito ha un indirizzo email, ora la scheda
  passa (passo nuovo `SENZA_TITOLARE`) e la mail va all'azienda con "Buongiorno," e la richiesta di girarla al titolare.

### Changed
- Analista più severo sui problemi "più definizioni di sé" e "nomi diversi": un elenco di servizi, la ragione sociale
  accanto al marchio o una negazione non contano. La mail riscrive in "lei" i testi che danno del "voi".

### Operativo
- Primo giro vero (8/12, 16:40): **prima mail mandata a Imedia s.r.l.** (Giulio Lai), problema delle definizioni
  diverse, caso Epsilon Software. Crontab VPS `20 8-18 * * 1-5` acceso.

## [3.146.2] - 2026-12-08

### Fixed
- Dal giro di prova: una frase che dice che qualcosa manca ("non compare nessun nome") vale solo se lo dimostra, anche
  quando l'AI aggiunge una citazione; i link di Google si seguono fino alla pagina vera (due link allo stesso profilo
  sono una fonte sola, non due); la mail dà sempre del lei, è a paragrafi, non usa parole interne ("Documento
  Strategico") né i piani dei clienti; le bozze di prova non bloccano l'invio vero.

## [3.146.1] - 2026-12-08

### Fixed
- Primo giro vero: 3 siti su 4 non si leggevano. Ora un sito fatto col JavaScript si apre con il browser del server;
  un sito che non esiste più o resta illeggibile viene scartato con il motivo (non torna). Più schede per giro (6
  analisi e 6 ricerche del titolare) e fino a 60 schede nuove a settimana.

## [3.146.0] - 2026-12-08

### Added
- **La catena delle schede gira da sola** (Alessio: "non coinvolgermi nelle decisioni, devi contattarla in autonomia").
  Ogni ora nei feriali, dalle 8 alle 18, il CRM:
  1. prende le aziende che la ricerca quotidiana ha trovato con le chiavi dei casi studio (con sito, non clienti, non
     scartate, non già seguite da un'altra tattica), fino a 60 schede nuove a settimana;
  2. legge il sito e trova un problema già risolto da un caso studio, con la soluzione su misura;
  3. trova il titolare: due pagine diverse che lo nominano, o il sito dell'azienda che lo dice con il ruolo;
  4. approva la scheda da solo (il titolare diventa una persona del CRM, fuori da Passi di oggi);
  5. manda la prima mail al titolare, all'indirizzo trovato sul sito: il problema, il caso simile, la soluzione, il
     link al calendario. Feriali 9-18, al massimo 5 al giorno, mai a chi si è disiscritto; la copia va in Posta inviata;
  6. legge le risposte: le segna sulla scheda e manda una mail ad Alessio.
  A ogni giro in cui scrive a qualcuno, Alessio riceve l'elenco con il motivo di ogni contatto.
- Nella scheda di ogni azienda, in alto: **«Perché contattarla»** (problema, caso simile, soluzione, a chi, la mail
  mandata e le risposte).
- Interazione nuova `RISPOSTA_MAIL` (il titolare ha risposto alla mail).

## [3.145.2] - 2026-12-08

### Fixed
- Analista: un sito bucato (pagine di casinò) non si giudica più. Prima abbinava un problema ai testi del casinò; ora
  la scheda resta «Trovata» con l'avviso, e la guarda Alessio.

## [3.145.1] - 2026-12-08

### Fixed
- Analista: un problema con le parole del sito tra «» nella frase vale anche se il campo citazione è vuoto, purché
  quelle parole siano davvero nel sito (prima si perdevano problemi veri, es. «Oltre 500 lavori eseguiti»).

## [3.145.0] - 2026-12-08

### Added
- **Soluzioni.** Accanto a ogni problema risolto da un caso studio c'è ora la soluzione: cosa cambiare nel sito
  (es. «nomi e volti delle persone nella pagina Chi siamo»). Si scrive e si corregge nella pagina Schede azienda; la
  scheda di un'azienda ha la sua soluzione su misura.
- **L'Analista (in prova, non ancora automatico).** Legge il sito di un'azienda (home e fino a 6 pagine su chi sono,
  cosa fanno, cosa hanno fatto) e per ogni problema risolto dai casi studio dice se l'azienda ha lo stesso problema,
  con la frase copiata dal sito e la soluzione adattata. Vale solo se la frase si ritrova davvero nella pagina; tra
  più problemi vince il caso studio dello stesso settore. Riconosce anche i siti bucati (pagine di casinò).
  Prova in sola lettura: `scripts/prova-analista.ts`.

### Operativo
- Problemi risolti dai casi studio: da 5 a 14 (AD Solution 4, Epsilon 3, Tecno Signal 3, IEM 2, Zeta 2), tutti con la
  soluzione, ricavati dai PDF e confermati da Alessio. Prima prova su 10 aziende: 3 frasi giudicate giuste da Alessio.

## [3.144.0] - 2026-12-08

### Operativo (casi studio, decisione di Alessio)
- **Liliana Mitroi spenta** ("sta facendo solo casino"): caso e chiavi di ricerca spenti, niente cancellato.
- **Due casi nuovi caricati e attivati** con la lettura del PDF della pagina Casi studio: Epsilon Software (software
  house) e Zeta Piscine (Piscine Arcobaleno). Frase "cosa è cambiato" riscritta fedele al PDF (decisioni, non risultati
  già ottenuti). Per ognuno un problema risolto proposto, ancora da confermare.

### Added
- **Nuova voce nella lista di controllo: «Prove visibili»** (opere, cantieri, casi raccontati, testimonianze). Decisa da
  Alessio: è il difetto che 3 casi studio su 4 hanno risolto, e la specifica non lo aveva.

### Operativo
- Proposta per **Liliana Mitroi** sulla voce nuova (poche prove: 2 testimonianze, nessun caso), e **AD Solution**
  spostata dalla voce "Cosa vendono e a chi" a "Prove visibili". Tutte e 4 le proposte restano spente finché Alessio
  non le accende.

## [3.143.1] - 2026-12-08

### Added
- **Difetti risolti: tasto «Correggi».** Il testo di un difetto risolto si corregge dalla pagina Schede azienda; resta
  acceso o spento com'era.

### Fixed
- La fonte di un difetto risolto che non è un link (es. "PDF caso studio") si mostra come testo, non come link rotto.

### Operativo
- **Proposte dai PDF dei casi studio**, salvate in produzione **spente** (l'Analista non le usa finché Alessio non le
  accende): Tecno Signal, IEM Piscine, AD Solution, tutte sulla voce "Cosa vendono e a chi". Nessun PDF riporta un
  numero misurato dopo il lavoro: i risultati dicono cosa è stato deciso o fatto. Liliana Mitroi non ha una proposta:
  il suo difetto (poche prove: 2 testimonianze, nessun caso) non corrisponde a nessuna voce della lista di controllo.

## [3.143.0] - 2026-12-08

### Added
- **Schede azienda** (menu FUORI BNI), Fase 1 della catena di agenti della specifica dell'8/12. Una scheda per azienda,
  con lo stato calcolato dal CRM: Trovata, Analizzata, Titolare da verificare, Titolare trovato, In riscaldamento,
  Via BNI, Pronta per il contatto, Contattata, Call fissata; Scartata e Chiusa restano con il motivo e si contano.
- **Ogni dato con fonte e data**: osservazioni, dimensione, concorrente, fonti e social del titolare. Senza l'indirizzo
  della pagina il CRM non li accetta.
- **Un difetto vale solo se un caso studio l'ha risolto**: nella pagina delle schede, "Cosa hanno risolto i casi studio",
  per ogni caso i difetti risolti con il risultato documentato. Senza, la scheda non passa ad "Analizzata".
- **Titolare con due fonti**: con una sola fonte la scheda è "da verificare" finché non confermi tu.
- **Approvazione**: con il sì il titolare diventa una persona del CRM (conteggi separati, non entra in Passi di oggi).
  Riscaldamento: segni "mi piace", commenti, risposte; basta il primo segno suo per il messaggio.
- **Primo contatto**: la bozza con un'offerta gratuita viene rifiutata.
- **Lista del mattino** delle schede, dentro 15 minuti; **8 strumenti nuovi nel connettore** per gli agenti.

### Changed
- Le aziende nate da una scheda non entrano più nell'analisi Gemini del vecchio giro.

## [3.142.1] - 2026-12-03

### Fixed
- **Copia dall'artifact: niente commenti doppi.** La prova senza scrittura ha mostrato che i passi "1° e 2° commento"
  sarebbero diventati 348 commenti doppi (quelli vecchi sono già nel CRM dall'import del 2/12). Ora i commenti si
  copiano solo dai post commentati dell'artifact.

### Operativo (2026-12-04)
- **Copia della sera accesa.** Prima copia vera fatta il 4/12 (nessun doppione: 1 commento nuovo, gli altri 9 li aveva
  già registrati il giro del mattino). Task locale `copia-artifact-crm` ogni sera alle 21:30: legge dall'artifact i post
  commentati e le persone degli ultimi 4 giorni, scrive `~/.karalisweb/copia-artifact.json` e lo manda con
  `crm-agenti.sh specchio`.

## [3.142.0] - 2026-12-03

### Changed
- **Si torna all'artifact «Commenti LinkedIn».** Decisione di Alessio: il sistema di prima funzionava (15 commenti al
  giorno), il passaggio dei giri al connettore CRM no (nei giri di claude.ai il connettore non arrivava mai: 0 bozze).
  L'artifact è di nuovo quello del 2/12 e i due giri scrivono lì. Il CRM ne riceve solo una copia.
- **Passi di oggi**: commenti, collegamenti, inviti e "segui" non si vedono più (si lavorano nell'artifact); restano le
  richieste di call.

### Added
- **Copia della sera dall'artifact al CRM** (`POST /api/agenti/browser/specchio`, chiave degli agenti di browser):
  persone, commenti pubblicati, risposte, collegamenti, inviti, iscrizioni, call chieste e prenotate. Sola lettura
  sull'artifact, niente bozze, niente uscite, niente cancellazioni; si può rilanciare senza doppioni. Con `fai: false`
  dice solo cosa entrerebbe. Sul Mac: `scripts/specchio-prepara.py` + `crm-agenti.sh specchio FILE`.

## [3.141.1] - 2026-12-02

### Fixed
- **Passi di oggi: i commenti tornano ogni giorno.** Le bozze dei commenti preparate dagli agenti (mattina e pomeriggio)
  entrano sempre nella coda, anche quando le richieste di call riempiono i 30 minuti. Prima le 38 persone pronte per la
  call spingevano tutti i commenti a domani e Alessio non aveva più commenti da fare.

## [3.141.0] - 2026-12-02

### Added
- **Il connettore del CRM per Claude** (`https://crm.karalisdemo.it/api/mcp`). In claude.ai lo aggiungi una volta (Impostazioni → Connettori → personalizzato), entri con il tuo accesso del CRM e premi **Consenti**. Da lì l'agente «Commenti LinkedIn» legge e scrive nel CRM: chi controllare oggi, risposte, collegamenti, iscrizioni, bozze dei commenti e dei messaggi. Non clicca mai sui social al posto tuo. Lo scolleghi da **Passi di oggi → Collegamento con Claude**.
- **Import dal prototipo** (`scripts/import-prototipo.ts`): porta nel CRM persone, post commentati, risposte, collegamenti, inviti, iscrizioni e bozze della pagina «Commenti LinkedIn», senza doppioni (si può rilanciare). Prova sulla copia: 328 persone, 1.123 interazioni, 0 problemi.
- **Messaggi scritti dall'agente**: la richiesta di call o l'invito scritti per una persona prendono il posto del testo fisso nella coda (con `{nome}` e `{link}`).
- **Istruzioni dell'agente nel CRM**: procedura, stile e lezioni stanno nel CRM; la procedura per il connettore è in `docs/agenti/procedura-commenti.md`.

### Changed
- **Collegamento LinkedIn solo dopo una risposta** (tua regola del 27/11): chi ha 2 commenti e nessuna risposta resta da commentare, non passa a "pronto per il collegamento".
- In Passi di oggi l'azienda non si ripete se è già nel ruolo.

## [3.140.0] - 2026-12-02

### Fixed
- **Mail delle 6: "cose approvate" contava anche quelle del CRM.** Le 16 del 1° dicembre erano aziende che il CRM aveva mandato avanti da solo nel vecchio Percorso, non decisioni tue. Ora contano solo le tue.

### Changed
- **Mail delle 6 più corta e chiara.** Sempre i due motori: "121 fatti" e "Fuori BNI: passi fatti sui social" (i tuoi Fatto in Passi di oggi). Presentazioni, call fissate e approvazioni in Cassetta compaiono solo se ce ne sono. Tolta la riga "Il CRM da solo": dal 26 novembre non commenta e non scrive più.

## [3.139.0] - 2026-12-02

### Added
- **Passi di oggi** (menu FUORI BNI): la coda di quello che devi cliccare oggi sui social per le persone fuori da BNI, prima chi è più vicino alla call: richieste di call, inviti, collegamenti, commenti, persone nuove da seguire. Ogni voce ha il link al profilo o al post, il testo da copiare e il tasto **Fatto**. Si ferma a 30 minuti al giorno: il resto passa a domani, con il conteggio.
- **Il contatore della settimana**: richieste di call su 10, risposte, call fissate, call fatte. C'è in cima alla pagina e nella mail delle 6.
- **Aspettano una sua risposta**: chi ha il collegamento in attesa, l'invito mandato, la call richiesta o fissata, con i tasti per segnare cosa è successo. La call fatta con un bisogno apre da sola la trattativa (origine "Fuori BNI").
- Le call prenotate nel tuo calendario si segnano da sole per chi aveva la call richiesta (stesso nome).
- In fondo alla pagina: **Aggiungi una persona** (finché non c'è l'agente Ricerca) e **Testi e limiti** (invito newsletter, invito blog, richiesta di call, link al calendario, minuti al giorno, obiettivo).
- Esce da sola dopo 4 settimane senza un segno suo; ogni voce ha anche **Esci** con il motivo.

### Note
- Le persone del Motore 121 e i membri BNI non entrano nella coda. La home "Oggi" non cambia: diventerà questa pagina il giorno del passaggio dall'archivio «Commenti LinkedIn».

## [3.138.0] - 2026-11-26

### Added
- **Le fondamenta del nuovo flusso "acquisizione fuori BNI".** Il CRM ora può tenere, per ogni persona, i profili Facebook e Instagram oltre a LinkedIn, il social dove pubblica e se è già collegata a te. Ogni fatto (un tuo commento, una sua risposta, un collegamento, un invito, una call, un'uscita) diventa una riga nel suo storico, e i doppioni vengono rifiutati. Ci sono anche il posto per le bozze dei commenti e per i testi fissi (invito alla newsletter, richiesta di call).
- **La regola degli stati.** Da quello storico il CRM calcola da solo a che punto è ogni persona: da commentare, pronta per il collegamento, collegamento in attesa, pronta per l'invito, in attesa di risposta, pronta per la richiesta di call, call richiesta, call fissata, pronta per la call di vendita, uscita (con il motivo) o cliente. Chi è già collegato non finisce mai tra i "pronti per il collegamento"; dopo 4 settimane senza un suo segno la persona esce da sola.
- Per ora non si vede niente di nuovo nelle schermate: la coda "Passi di oggi" e il contatore arrivano il giorno del passaggio, insieme all'import dal prototipo.

## [3.137.0] - 2026-11-26

### Changed
- **Il CRM non agisce più sui social al posto tuo.** Commenti, richieste di collegamento, "segui" e messaggi su LinkedIn e Instagram li fai solo tu, come chiede il brief "CRM acquisizione fuori BNI". L'agente sul server non riceve più questi lavori e il CRM non li prepara più. Gli agenti che leggono (social, chi decide, mappa e rete BNI) continuano come prima. Nella home, "Da scaldare" ora dice che è in pausa: al suo posto arriva la coda "Passi di oggi" (progetto in `PROGETTO-ACQUISIZIONE-FUORI-BNI.md`).

## [3.136.0] - 2026-11-19

### Fixed
- **Un errore di Google non fa più mollare un'azienda.** Se la ricerca del profilo LinkedIn o Instagram di chi decide va in errore, il CRM ora la riprova (fino a 3 volte) invece di pensare che il profilo non ci sia. Con il recupero di oggi 23 delle 50 aziende mollate per errore sono tornate al passo 2 (Collegamento).
- **Niente omonimi stranieri.** Quando il nome di chi decide è nel nome dell'azienda, il CRM non prende più un profilo LinkedIn di un altro paese: prima aveva preso un Sergio Meloni ceco per il titolare di un'impresa edile sarda. Prima si sceglie sempre il profilo che parla dell'azienda.

## [3.135.0] - 2026-11-19

### Fixed
- **Il CRM non trovava più nessun profilo LinkedIn o Instagram di chi decide, e mollava le aziende.** Dall'8 novembre Google, nei risultati che ci arrivano, scrive i link come "google.com/goto?…" invece dell'indirizzo vero (per esempio `linkedin.com/in/…`). Il CRM non li riconosceva: in 10 giorni 48 aziende con chi decide trovato sono state mollate per "nessun profilo dove scaldarlo", e per questo i passi 1 e 2 del Percorso restavano vuoti. Ora il CRM segue il link fino all'indirizzo vero. Lo stesso guasto toccava anche la ricerca del sito di un'azienda e il controllo "cercando il nome il sito esce?": sistemati insieme.
- **La ricerca dei profili di chi decide si fa con due ricerche separate** (LinkedIn e Instagram) sul nome della persona: quella unica "LinkedIn o Instagram" faceva rispondere Google con un errore.

## [3.134.0] - 2026-11-19

### Changed
- **L'agente che commenta, si collega e scrive su LinkedIn e Instagram lavora sul server, non più sul Mac.** Fino a ieri girava sul Chrome del tuo Mac: se il Mac dormiva, se l'estensione era scollegata o se Chrome chiedeva il permesso per un sito, si fermava tutto (il 18/11: 0 commenti, 0 messaggi; quasi tutti i lavori falliti per "permesso Chrome senza risposta"). Ora ha un suo Chrome sul server, con i tuoi accessi, e gira **ogni ora, giorno e notte**, anche a Mac spento.
- **Di notte (dalle 22 alle 8) legge soltanto**: cerca chi decide, guarda i profili e i post. Commenti, richieste di collegamento e messaggi li fa solo di giorno, come una persona.
- Per entrare in LinkedIn, Instagram e Facebook sul server (la prima volta, o se un giorno chiedono di nuovo l'accesso): `./scripts/agente-server-vista.sh` dal Mac apre lo schermo del Chrome del server.

## [3.133.0] - 2026-11-16

### Fixed
- **Capitoli BNI doppi.** Stamattina la lettura dei capitoli dal sito BNI ha creato una seconda copia dei capitoli sardi ("BNI Atlantide" accanto ad "Atlantide", e così Karalis, Saint Remy, Maestrale, Posidonia, Golfo degli Angeli, I Visionari, KARIM Porto Cervo, Olbia Costa Smeralda), con i membri tutti doppi e "0 conosciuti". Ora ogni capitolo è uno solo: i membri uguali sono stati uniti (restano i tuoi 121 e i "conosciuto"), quelli nuovi davvero sono finiti nel capitolo giusto. Il CRM ora riconosce "BNI Atlantide" e "Atlantide" come lo stesso capitolo, quindi non succede più.
- Gli avvisi "aziende dei tuoi settori" nati dai doppioni sono stati tolti da Oggi (non contano nei tuoi 5 al giorno).
- Tu non compari più come membro da incontrare nella lista di Atlantide.
- Il capitolo nuovo di Oristano si chiama "Eleonora D'Arborea", senza "BNI" davanti come gli altri sardi.

## [3.132.0] - 2026-11-14

### Changed
- **Richieste di 121 divise in due.** "Da mandare" ha chi ha il cellulare (parte su WhatsApp); accanto c'è **Senza cellulare**, con chi non ha numero o ha solo il fisso: aggiungi il numero e passa in Da mandare, oppure copia il testo. L'agente prepara prima le richieste per chi ha il cellulare e non chiude più quelle senza (supera la regola della 3.131).

## [3.131.0] - 2026-11-14

### Changed
- **"Da mandare" solo con il cellulare.** Le richieste di 121 partono su WhatsApp: chi non ha un cellulare (nessun numero, o solo il fisso) non sta più nella lista. L'agente non prepara più richieste per loro e chiude quelle automatiche già pronte. Gli inviti fatti da te restano nella scheda del membro: aggiungi il numero e tornano in lista.

## [3.130.0] - 2026-11-14

### Added
- **Scheda del membro BNI: "A che punto siete".** Dice se gli hai già scritto (e quando, col follow-up) e se vi siete già incontrati (quanti 121, l'ultimo). Se gli hai scritto fuori dal CRM premi **Gli ho già scritto**; se l'hai incontrato senza registrarlo premi **L'ho già incontrato**. Tutti e due si annullano. In "Chi è" c'è anche il link al sito.

### Changed
- **Niente bottoni inutili.** "Invitalo a un 121" sparisce se gli hai già scritto, se l'incontro è fissato o se vi conoscete. "Registra il 121" sparisce se vi siete già incontrati (torna se fissi un nuovo incontro); per aggiungere cosa vi siete detti resta il link in "La vostra storia".

## [3.129.0] - 2026-11-11

### Added
- **Setaccio del Percorso** (`POST /api/internal/setaccio-percorso`, con CRON_SECRET): ripassa subito tutte le aziende con le regole nuove e dice, azienda per azienda, cosa è cambiato.

### Changed
- **Niente follow-up a freddo.** A chi ha ricevuto un WhatsApp, una mail o un messaggio alla pagina senza conoscerti (come Sergio), il CRM non manda il follow-up sullo stesso canale: se non risponde lo molla. Se ti risponde, segna "Mi ha risposto" e si va avanti col caso studio.

## [3.128.0] - 2026-11-11

### Changed
- **Senza relazione il CRM molla e va avanti.** "Il web è pieno di aziende: prima la relazione, se non c'è molla." Chi decide introvabile, nessun LinkedIn né Instagram dove scaldarlo, collegamento non accettato in 14 giorni, nessuna risposta né al messaggio né al follow-up: l'azienda esce dal Percorso per sempre e il posto va a un'altra. Prima andava in pausa 3 mesi e poi il CRM ci riprovava.
- Le aziende già in pausa per questi motivi vengono mollate al primo giro. Restano nel CRM, solo fuori dal Percorso.

## [3.127.0] - 2026-11-11

### Changed
- **Niente più WhatsApp o mail a chi non ti conosce.** Dopo la risposta di Sergio ("Scusami ma non mi ricordo di te"): WhatsApp e mail partono solo verso chi ti conosce già (membro BNI, "lo conosco", presentato) o **ti ha già risposto**. Agli altri il primo messaggio arriva su LinkedIn, lo manda il CRM quando accetta il collegamento; senza LinkedIn glielo scrivi tu in privato su Instagram. Il testo dice "Non ci conosciamo ancora". WhatsApp e mail restano da parte e tornano nel messaggio col caso studio quando segni "Mi ha risposto".
- Chi non ha né LinkedIn né Instagram dove scaldarlo va in pausa 3 mesi (prima si cercano i suoi profili). Se non accetta il collegamento in 14 giorni: pausa.
- Mail e telefono aggiunti a mano per chi non ti conosce si salvano per dopo la risposta, non fanno partire un messaggio.

### Removed
- Le scorciatoie della v3.123: messaggio subito se chi decide non pubblica o non ha profili, subito a info@, e comunque dopo 48 ore.

### Fixed
- Il solo invito LinkedIn non chiude più il messaggio a chi decide: prima l'azienda finiva in "Aspetti la risposta" senza aver ricevuto niente. Il CRM riprova ogni 2 giorni finché il collegamento è accettato.
- I messaggi WhatsApp/mail già pronti in Da contattare per chi non ti conosce vengono spostati su LinkedIn/Instagram (o ritirati se non c'è dove scrivergli).

## [3.126.1] - 2026-11-11

### Fixed
- Anche i **follow-up** e i messaggi **"ti mando il caso studio"** già pronti per un collega vengono riscritti con la proposta di collaborazione (prima si riscrivevano solo i primi messaggi di contatto).

## [3.126.0] - 2026-11-10

### Changed
- **I colleghi trovati dal caso studio di Liliana restano e ricevono una proposta di collaborazione.** Consulenti, coach e chi fa marketing o comunicazione arrivati da un caso di consulenza non vengono più tolti come concorrenti. Il messaggio non gli vende il caso come a un cliente: racconta cosa hai fatto per una professionista come lui, dice cosa puoi aggiungere ai suoi clienti (rendere dimostrabile la promessa, sito, campagne, marketing che si misura) e propone di collaborare; il caso studio serve a fargli vedere come lavori. Anche il follow-up, il messaggio sul nuovo canale e l'invio del caso parlano di collaborazione. In Da contattare la scheda dice "è un collega, proponigli di collaborare".
- I colleghi già tolti in automatico (es. Maria Letizia Russo) tornano in gioco con le loro voci riaperte, una volta sola. Fuori dai casi di consulenza i concorrenti restano fuori come prima.

## [3.125.1] - 2026-11-09

### Changed
- **Mail e telefono si vedono e si scrivono direttamente nella pagina dell'azienda**: sotto il nome c'è sempre il riquadro "Mail e telefono di…", con quello che il CRM ha già e i campi per scrivere, senza dover aprire niente. Il pulsante sulle schede del Percorso ora c'è a tutti i passi.

## [3.125.0] - 2026-11-09

### Added
- **Mail e telefono trovati dopo si possono aggiungere**: su ogni scheda del Percorso (dal passo 2) e nella pagina dell'azienda c'è **Aggiungi mail o telefono**. Il CRM li usa subito: se c'è un messaggio pronto, il nuovo canale si aggiunge a quel messaggio; se il collegamento o il riscaldamento sono in corso, l'azienda passa a **Da contattare** senza aspettare; se le hai già scritto e non ha risposto, trovi un nuovo messaggio solo sul nuovo canale, che dice dove le avevi scritto prima. Non parte niente da solo: scrivi tu. Un cellulare vale per WhatsApp; un numero fisso si salva per chiamare e non cambia il percorso.

## [3.124.0] - 2026-11-08

### Added
- **Il CRM legge le risposte alle mail del Percorso** (ogni 10 minuti, sola lettura: non segna niente come letto). Chi risponde passa in **"Ti ha risposto"** con il testo della risposta e i pulsanti "Vuole il caso studio", "La seguo io", "Non è interessato"; il follow-up si chiude e i conti alla rovescia si fermano. Se chiede chiaramente il caso studio, il messaggio col caso studio si prepara da solo. Fuori ufficio e mancati recapiti non contano. L'AI non mette mai in pausa un'azienda da sola.

## [3.123.0] - 2026-11-08

### Changed
- **Riscaldamento solo quando serve** (Alessio: "quando serve il riscaldamento?"). Si scalda solo se chi decide pubblica (o non si sa ancora), il messaggio arriva a lui (WhatsApp o mail sua) e non ti conosce già. Messaggio subito se: lo conosci o è di BNI, non pubblica o non ha profili, il contatto è info@. Solo LinkedIn: collegamento. **Dopo 48 ore il messaggio parte comunque.** Sostituisce "con WhatsApp o mail subito".
- Le richieste di collegamento del Mac partono sempre **senza nota**: via la nota "Abbiamo in comune…".

## [3.122.0] - 2026-11-08

### Added
- **Percorso veloce** (Alessio: "in 30-40 minuti... VELOCITÀ prima di tutto"). Chi decide lo cerca il **server**, dal sito e da Google (`chi-decide-server.ts`): niente Chrome, niente permessi, niente account LinkedIn. Un nome passa solo se la citazione c'è davvero nelle fonti e la fonte parla di quell'azienda.
- **Giro veloce ogni 10 minuti** dentro il server (`instrumentation.ts`, `turno-veloce.ts`): analisi delle nuove, chi decide, telefono e mail mancanti da Google, e avanti.

### Changed
- **Con WhatsApp o mail l'azienda va subito in Da contattare**, senza riscaldamento (scelta di Alessio). Il messaggio non dice più "ci siamo collegati da poco" se non è vero.
- Il pulsante per forzare "chi decide" lavora dal server.

## [3.121.0] - 2026-11-08

### Changed
- **Percorso: anche "Follow-up da mandare" è diviso per canale** (via mail, via WhatsApp, via LinkedIn, messaggio alla pagina, segnato a mano), come "Aspetti la risposta".

## [3.120.0] - 2026-11-08

### Added
- **Le mail del Percorso finiscono anche in Posta inviata** (Alessio: "se usiamo il CRM per scrivere via mail non vedo la mail: mi crea un problema di controllo"). Dopo l'invio il CRM mette la stessa mail (stesso Message-ID) nella cartella Inviata di alessio@karalisweb.net via IMAP: la vedi nella tua posta e la risposta del cliente si attacca alla conversazione. Se la copia non riesce la mail parte lo stesso e l'attività dell'azienda dice "copia in Posta inviata NON salvata". Casella: `IMAP_HOST/IMAP_PORT/IMAP_USER/IMAP_PASSWORD/IMAP_SENT_FOLDER` se impostate, altrimenti le credenziali SMTP principali. Controllo: `GET /api/percorso/posta-inviata` (si collega e trova la cartella, non scrive niente).
- **"Aspetti la risposta" diviso per canale**: via mail, via WhatsApp, via LinkedIn, messaggio alla pagina, segnato a mano. Sai subito dove andare a cercare la risposta.

### Changed
- `scripts/deploy-rapido.sh`: se cambia `package-lock.json` fa `npm ci` + `prisma generate` prima della build.

## [3.119.0] - 2026-11-08

### Fixed
- **Percorso: le aziende "contattate" solo con l'invito LinkedIn ripartono dal collegamento** (Alessio: "Sì, rimettile"). Col giro vecchio il Mac mandava a chi decide solo la richiesta di collegamento (con la nota "Abbiamo in comune…" o senza nota) e l'azienda finiva in "Aspetti la risposta" senza aver mai ricevuto il messaggio col caso studio: erano 9 (Macciocco & Partners, A.I.T Segnaletica, Studio Oggiano, Logudoro Servizi, Smeralda Consulting, Studio Floris, Studio Legale Ibba Invidiato, Imprenditoriamo, Sub Service). Il giro del CRM le riporta al passo 2 (collegamento, poi commenti, poi il messaggio col caso studio) e chiude il follow-up che diceva "ti riscrivo per il messaggio di qualche giorno fa".
- Il messaggio LinkedIn del passo 4 non viene più bloccato da un invito fatto in passato per una voce vecchia.

### Added
- `scripts/leggi-prod.sh`: lettura del database di produzione in sola lettura (sessione Postgres read-only), per rispondere sui numeri veri.

## [3.118.0] - 2026-11-07

### Fixed
- **Percorso, "Aspetti la risposta": il canale mostrato è quello vero** (Alessio: "molti sono indicati che abbiamo inviato la mail ma non è vero"). La scheda prendeva il canale *consigliato* quando il messaggio era stato preparato (spesso la mail) anche se il messaggio era stato segnato a mano o mandato dal Mac su LinkedIn. Ora: WhatsApp/email/LinkedIn/pagina solo se registrati all'invio, LinkedIn quando l'ha mandato il Mac, altrimenti "segnato a mano, canale non registrato".

## [3.117.0] - 2026-11-06

### Changed
- **Relazione diretta con chi decide** (decisione di Alessio: "chi me la presenta di fatto non serve"). I 4 passi del Percorso ora sono **Trovate → Collegamento → In riscaldamento → Contatto**:
  1. il CRM trova **chi decide**, con il suo LinkedIn e il suo Instagram personali e se pubblica. I contatti in comune non si cercano più e non decidono più niente: un'azienda va avanti se si sa chi decide;
  2. il CRM gli **chiede il collegamento su LinkedIn** (senza nota) e **lo segue su Instagram** (nuovo lavoro del Mac "Collegamento con chi decide", massimo 10 al giorno);
  3. il CRM **commenta i suoi post** (prima Instagram, poi LinkedIn; Facebook no), 3 sulla stessa piattaforma. Non più la pagina dell'azienda. Se chi decide non pubblica, si passa subito al contatto;
  4. **WhatsApp o mail col caso studio**; LinkedIn solo se non c'è altro. Poi il follow-up come prima.
- Chi decide introvabile: l'azienda va **in pausa per 3 mesi** e poi il CRM lo ricerca. Non si scrive più all'azienda o alla sua pagina.
- **Le aziende già nel Percorso sono state riallineate**: messaggi al ponte, promemoria, "scrivi all'azienda" e contatti non ancora mandati sono stati chiusi; le aziende ferme sul ponte o sui commenti alla pagina ripartono dal collegamento; quelle senza chi decide vanno in pausa. Quelle già contattate (si aspetta la risposta, follow-up, caso studio) restano come sono. Chi decide cercato con le istruzioni vecchie, senza link ai profili, viene ricercato una volta.
- Se conosci tu chi decide (cerchia), il messaggio diretto resta e si salta al Contatto.
- Oggi: il collegamento (passo 2) sta insieme ai commenti in "Da scaldare": lo fa il CRM.

## [3.116.0] - 2026-11-06

### Added
- Percorso, Aspetti la risposta: pulsante **"Mi ha risposto: vuole il caso studio"**. Resta nelle attività dell'azienda, ferma il follow-up automatico e prepara il messaggio col caso studio sugli stessi canali del primo contatto ("Caso studio da mandare"). Con la mail il CRM **allega il PDF**; su WhatsApp o LinkedIn lo alleghi tu (c'è il link per scaricarlo). Dopo l'invio si torna ad aspettare la risposta, col follow-up fra 5 giorni.

### Changed
- WhatsApp, LinkedIn e pagina: il pulsante ora **apre soltanto** ("Apri WhatsApp col testo"). Subito dopo compare **"L'hai mandato? Sì, mandato / No, non ancora"**: solo il "Sì" lo registra. La domanda resta anche se ricarichi la pagina. La mail invece parte dal CRM e si registra da sola.

## [3.115.0] - 2026-11-06

### Changed
- **Punti di contatto in ordine di preferenza: WhatsApp, mail, LinkedIn della persona, pagina Instagram, pagina Facebook, pagina LinkedIn.** Nel Percorso il primo canale disponibile è il pulsante principale, gli altri sono "in alternativa".
- Chi decide non si sa: il CRM scrive prima **all'azienda su WhatsApp** (anche il cellulare aziendale scritto sul sito), poi **alla mail del sito**, e solo dopo alla pagina (Instagram, poi Facebook, poi LinkedIn). I messaggi già pronti sono stati aggiornati. Il testo non dice più "seguo la pagina", che su WhatsApp suonava strano. La sottosezione si chiama "Da scrivere all'azienda".
- Un'azienda senza chi decide e senza pagine social ma con WhatsApp o mail non viene più scartata.

### Fixed
- Le mail lette dal sito non si portano più dietro pezzi di codice (es. "…it\&quot;").

## [3.114.0] - 2026-11-06

### Added
- Rubrica BNI: per ogni capitolo anche **quanti ne hai scritti** (richiesta di 121 mandata, incontro non ancora fissato), in arancione anche nella barra; "ne mancano" non li conta più. Sul membro l'etichetta **"scritto il 5 nov"**.

## [3.113.0] - 2026-11-06

### Fixed
- BNI: **prima tutta la Sardegna, poi il Lazio.** Finché in Sardegna c'è anche un solo membro da conoscere, il CRM non prepara richieste di 121 per altre regioni (prima, se i sardi erano tutti in attesa di risposta, ripiegava sul Lazio). Le 5 richieste per il Lazio ancora da mandare sono state tolte.

### Changed
- Percorso, Contatto: si vede **su che canale** va il messaggio (WhatsApp al numero, email all'indirizzo, LinkedIn, messaggio alla pagina Facebook/Instagram/LinkedIn) e **quale caso studio** cita. I pulsanti "Copia il testo" e "Mandato" compaiono solo se non c'è nessun canale: con un canale l'invio si registra da solo. Tolto "Non serve" da "Da scrivere alla pagina".
- Percorso, Aspetti la risposta: **quando** hai scritto, **a chi**, **su che canale**, **cosa** (si apre), il caso studio citato, e **dove è stato cercato chi decide** (LinkedIn, Facebook, Instagram, BNI). Pulsante **"Manda il follow-up adesso"** senza aspettare i 5 giorni.
- Il messaggio alla pagina conta come contatto: dopo l'invio l'azienda va in "Aspetti la risposta" (prima tornava a scaldare) e il follow-up va sulla stessa pagina.

## [3.112.0] - 2026-11-06

### Added
- Percorso: si vede **cosa aspetta il Mac**. Accanto ad "Analizza adesso" c'è "N in coda per il Mac" (o "tutte"), le righe dei passi dicono "N in coda", e ogni azienda ha l'etichetta **"in coda per il Mac dalle 10:32"** o **"il Mac ci sta lavorando"**. Quando il Mac finisce, l'etichetta sparisce.

## [3.111.0] - 2026-11-06

### Added
- Percorso: pulsante **"Analizza adesso"** su ogni sottosezione dove lavora il CRM (In analisi, Chi decide: da trovare, Il CRM cerca chi te la presenta…). Mette in coda subito il controllo di chi decide per tutte le aziende della sottosezione, senza il limite di 3 alla volta, e fa partire il giro della rete. Se LinkedIn ha bloccato da poco, aspetta le 48 ore per non rischiare l'account.

### Changed
- Il Mac fa i lavori di browser **ogni ora** (prima ogni 2 ore) e ne prende **10 alla volta** (prima 5). Tolto il vecchio tetto di 20 aziende LinkedIn al giorno scritto nelle istruzioni del Mac: il limite lo decide il CRM (70 letture).

## [3.110.0] - 2026-11-06

### Changed
- Agenti di browser: in Chrome si aprono **solo LinkedIn, Facebook, Instagram e i siti BNI**. Mai più il sito dell'azienda o Google (li legge già il server): erano loro a far chiedere a Chrome un permesso nuovo per ogni sito. "Chi decide" non apre più la pagina "chi siamo" del sito.

## [3.109.0] - 2026-11-06

### Added
- Percorso: su ogni passo si vede **quante aziende ci sono in ogni sottosezione** (Da decidere, In analisi, Aspetti la risposta…), prima ancora di aprirlo. Tocchi una sottosezione e ci vai dritto, aperta.
- Percorso: **ogni sottosezione si chiude e si apre** toccando il titolo, e il CRM si ricorda come l'hai lasciata.

## [3.108.0] - 2026-11-06

### Changed
- **Più veloci dal ritrovamento al passo 2 o 3 (obiettivo: massimo 48 ore).** Il controllo di "chi decide" su LinkedIn parte prima per le aziende che aspettano da più tempo (prima passavano avanti le nuove e le vecchie restavano "In analisi" per settimane).
- LinkedIn: da 35 a **70 letture al giorno** (circa 27 controlli di "chi decide" invece di 10). Se LinkedIn blocca, lo stop di 48 ore resta.

### Fixed
- Le aziende approfondite ferme perché i social non arrivavano non restano più bloccate: dopo 48 ore il CRM decide con quello che ha (avanti se c'è chi decide o una pagina, altrimenti scartata).

## [3.107.0] - 2026-11-06

### Fixed
- Percorso: **"Da scrivere alla pagina"** (chi decide non si sa) ora sta nel passo **4 Contatto**, non più nel 3 In riscaldamento. È un messaggio, non un commento: era già fra i "Da contattare" in Oggi, adesso Percorso e Oggi dicono la stessa cosa.

## [3.106.0] - 2026-11-05

### Added
- Richieste di 121: **"Follow-up già fatto"** per segnare chi l'ha già ricevuto fuori dal pulsante (prima di oggi o scritto da WhatsApp), senza mandare niente. Chi ha avuto il follow-up ha l'etichetta verde **"Follow-up fatto …"**.

## [3.105.0] - 2026-11-05

### Changed
- Richieste di 121: **"Manda il follow-up" si registra al tocco**. La richiesta torna in "Aspetto risposta" e la riga dice "Follow-up già mandato …" (il pulsante non c'è più, così non lo mandi due volte).
- **72 ore** per passare in "Non hanno risposto" (prima 7 giorni), contate dall'ultimo messaggio: la richiesta o il follow-up.

## [3.104.0] - 2026-11-05

### Changed
- Oggi, "Aziende sarde dei tuoi settori": **5 al giorno in tutto**, qualunque risposta (sì, no, lo conosco già). Prima ogni scelta faceva entrare la successiva all'infinito. Fatte le 5 compare "Per oggi hai finito: domani altre 5"; il titolo dice quante ne hai fatte (es. "2 di 5 oggi").

## [3.103.0] - 2026-11-05

### Added
- **Follow-up in Da contattare**: se chi decide non risponde in 5 giorni, il CRM prepara il follow-up ("Ciao …, ti riscrivo per il messaggio di qualche giorno fa…") sugli stessi canali del primo messaggio. Dopo altri 5 giorni senza risposta l'azienda va in pausa (torna fra 3 mesi).
- **Messaggi tracciati**: l'email parte dal CRM (pulsante "Manda email a …"), non più dal client di posta; WhatsApp e "Copia e apri LinkedIn" si segnano come mandati al tocco. Ogni invio resta nelle attività dell'azienda (canale, data) e fa avanzare il percorso.

### Fixed
- "Lo conosci tu": dopo "Mandato" l'azienda restava al passo prima; ora passa ad "aspetti la risposta" (e quindi al follow-up).

## [3.102.0] - 2026-11-05

### Changed
- Oggi: il titolo di ogni blocco ora si vede che si apre e si chiude (sfondo, freccia a sinistra, numero a destra). Anche "Le aziende di oggi" si chiude tutta.

## [3.101.0] - 2026-11-05

### Changed
- **Richiesta di 121 più corta e confidenziale**, da collega a collega: "Ciao …! Sono Alessio di Karalisweb (siti e marketing), Capitolo Atlantide…", una frase sul perché, il link, "A presto, Alessio". Massimo 300 caratteri. Le richieste ancora da mandare si riscrivono da sole col nuovo stile.
- **Follow-up più corto**: "Ciao …, ti riscrivo per quel 121: un caffè o una videochiamata, come preferisci. Scegli tu quando: link. A presto, Alessio".

## [3.100.0] - 2026-11-05

### Added
- Richieste di 121 mandate: dove manca il cellulare del membro c'è **Aggiungi il numero** (anche fra quelle da mandare). Salvato una volta, compare il pulsante WhatsApp.
- **Follow-up del 121**: a chi non ha ancora risposto il pulsante (prima "Riscrivi") ora si chiama **Manda il follow-up** e apre WhatsApp con un promemoria breve e il link per scegliere giorno e ora, non con la stessa richiesta di prima.

## [3.99.0] - 2026-11-05

### Added
- **Elimina**: il cestino accanto a ogni azienda in Oggi (e il pulsante Elimina nel Percorso) la toglie per sempre, a qualunque passo (contattare, scaldare, approfondire). L'azienda va in Non target, le voci in attesa si chiudono e i lavori in coda per lei non partono.
- **Oggi a fisarmonica**: ogni blocco si chiude toccando il titolo e resta come l'hai lasciato.

### Changed
- **Scaldare lo fa solo il CRM**: i commenti li pubblica l'agente; se non ci riesce riprova al giro dopo, non diventano un tuo compito. "Scrivi alla pagina" (quando chi decide non si sa) è un messaggio, quindi sta in Da contattare.
- **Membro BNI e azienda legati**: al "Sì, scrivimi il messaggio" il membro si collega alla sua azienda nel CRM; l'azienda passa dal 121 (pausa nel percorso, niente messaggi LinkedIn né commenti). La richiesta di 121 mostra l'azienda.
- I concorrenti escono anche quando apri Oggi. Tolti gli avvisi "autorizza Chrome": il motivo dei lavori falliti è in Agenti.

## [3.98.0] - 2026-11-05

### Changed
- Il **Cartografo BNI** mappa solo la **Sardegna** (ogni 30 giorni): non mette più in coda Lazio, Lombardia e le altre regioni, nemmeno se ci sono capitoli di fuori senza membri. Deciso da Alessio.

## [3.98.0] - 2026-11-05

### Changed
- Le cose da fare stanno solo in **Oggi**. La mail delle 6 dice solo com'è andata ieri (e i soldi), con il pulsante per aprire Oggi. La mail delle 7 con le aziende da decidere non parte più: le aziende sono in Oggi. Alle 7 il CRM toglie comunque i concorrenti.

## [3.97.0] - 2026-11-05

### Fixed
- I **concorrenti** non arrivano più fra le aziende da decidere: chi fa marketing, siti web, social, SEO/campagne, comunicazione o insegna LinkedIn viene riconosciuto da nome, categoria e sito. All'ingresso entra già fuori target; quelli già dentro (es. Carlo Piras, Maria Letizia Russo) vanno in Non target e le loro voci in attesa si chiudono, prima della ricerca e prima della mail delle 7. Anche il filtro AI dei "simili a un tuo cliente" li scarta sempre.

### Changed
- Gli agenti di browser girano ogni 2 ore (8-20) invece che ogni mezz'ora.

## [3.96.0] - 2026-11-05

### Changed
- Messaggi LinkedIn a chi decide: se LinkedIn dice che le note personalizzate gratuite sono finite, la richiesta di collegamento parte **senza nota** (niente Premium). Nella scheda dell'azienda l'attività lo dice.
- I fallimenti di prima di oggi non contano più per l'archivio: chi era finito in "Non riusciti" per le note finite torna in coda e riprova senza nota.

## [3.95.0] - 2026-11-05

### Fixed
- Messaggi LinkedIn a chi decide: il CRM li rimetteva in coda all'infinito dopo ogni fallimento (ieri le stesse 3 persone, ogni mezz'ora). Ora dopo **2 tentativi falliti** la voce si chiude da sola, senza avvisi in Oggi né nel report, e finisce in **Archivio → Non riusciti** con il motivo dell'ultimo tentativo.

## [3.94.0] - 2026-11-04

### Changed
- Mail delle 7 (aziende da decidere): per ogni azienda ora dice **Da dove arriva** (Google, Google Maps, LinkedIn, Facebook, Instagram, e cercando cosa: aziende come un tuo cliente, titolari simili, la rete di un membro BNI), **Cosa fanno** (la sintesi letta dal sito; senza sito la descrizione della scheda Google o la pagina LinkedIn), **Perché sentirli** (fanno lo stesso lavoro di un tuo cliente, o sono nella rete di un membro BNI), **Chi decide** con il link al profilo LinkedIn e **Chiedi il contatto a** (i primi contatti in comune). Sotto restano le cose viste dal CRM.

## [3.93.0] - 2026-11-03

### Added
- Vendita, la fila dalla richiesta di info: **Nuova richiesta** (in Oggi e in Trattative) segna chi ti ha chiesto informazioni e da dove arriva (BNI in sede, 121, evento, LinkedIn, WhatsApp, telefono, email, sito…). La trattativa segue la fila Richiesta di info → Call fissata → Call fatta → Preventivo mandato → Accettato, con il pulsante per il passo dopo nella sua scheda.
- Promemoria: se una trattativa resta ferma nel suo passo (1 giorno senza call, la call passata senza esito, 2 giorni senza preventivo, 3 senza risposta) compare in cima a Oggi in **Da non dimenticare** e nel report del mattino.
- **Impostazioni → Vendita** (anche dall'ingranaggio in Trattative): i passi si trascinano, si rinominano, se ne aggiungono; per ognuno i giorni e il testo del promemoria; la lista delle origini.

### Changed
- "Lettera inviata" si chiama "Preventivo mandato"; i richiami dopo il preventivo partono a 3 e 7 giorni (prima 7 e 14).

## [3.92.0] - 2026-11-03

### Changed
- Report del mattino (06:00): riscritto in HTML leggibile da telefono, in tre blocchi. **Oggi** (121 e call con orario, messaggi da mandare, membri BNI da contattare con il tetto di 5, fogli dei 121, aziende da decidere: gli stessi numeri della pagina Oggi), **Ieri** (cosa hai approvato, 121 fatti, presentazioni, e cosa ha fatto il CRM da solo: commenti pubblicati e messaggi LinkedIn), **Soldi** (trattative aperte con il valore in euro, clienti chiusi nel mese). "Da sistemare" compare solo se serve. L'oggetto dice quante cose ci sono da fare oggi; il totale della Cassetta scende in fondo, piccolo.

## [3.91.0] - 2026-11-02

### Changed
- Contatto: i messaggi a chi decide (WhatsApp, email, LinkedIn, pagina social) non chiedono più "20 minuti": partono dal problema che aveva un'azienda come la loro (gancio scritto dall'AI dal caso studio, senza nominare il cliente), offrono il caso studio e chiedono il permesso di mandarlo ("Posso mandarglielo?").
- I messaggi ancora da mandare si riscrivono da soli al turno della rete.
- Ricerca dei contatti più a fondo: oltre a home e contatti si guardano chi siamo/team; prima l'email della persona (nome.cognome@) poi quella dell'azienda; WhatsApp anche dai cellulari scritti sul sito o dal telefono BNI di chi decide.

### Added
- Pulsante "Caso studio (PDF)" nella scheda di Contatto, da mandare quando dicono sì; oggetto email "Un caso studio per …".

## [3.90.0] - 2026-11-02

### Changed
- Oggi: dopo 5 "Sì, scrivimi il messaggio" nello stesso giorno le altre schede dei membri BNI spariscono e tornano domani (prima ne arrivavano di continuo).

## [3.89.0] - 2026-11-01

### Fixed
- Il messaggio a chi decide su LinkedIn (agente `contatta_persona`) non aspetta più le letture lasciate dalle
  ricerche di "chi decide": parte sempre, fino a 5 al giorno, e si ferma solo con un blocco di LinkedIn.
  Prima, a budget consumato, il messaggio a Macciocco restava fermo.

## [3.88.0] - 2026-11-01

Decisione di Alessio: **il CRM fa tutto da solo**, anche quando lui non c'è. Tolta la regola "niente parte a nome di Alessio senza la sua approvazione".

### Changed
- **I commenti li pubblica il CRM.** Il lavoro "Commenti alle pagine" non propone più: scrive il commento sotto il post della pagina dell'azienda, mette "mi piace" a quel post, e il commento conta subito. Al 3° commento parte il contatto con chi decide.
- **Il messaggio a chi decide lo manda il CRM su LinkedIn.** Nuovo lavoro "Messaggio a chi decide": se siete collegati manda il messaggio, altrimenti la richiesta di collegamento con una nota breve (la persona in comune, oppure i commenti fatti). Parte solo quando c'è una relazione: la persona in comune vera o i commenti. Scrive alla persona, mai a info@ dell'azienda.
- Si vede tutto nel Percorso: le voci fatte dal CRM risultano già mandate, e l'azienda passa ad "aspetti la risposta".

---

## [3.87.0] - 2026-11-01

### Changed
- **Le pagine ferme non si buttano: si cerca chi te le presenta.** Un'azienda che esce dal riscaldamento perché non pubblica, se non esce in prima pagina su Google e non fa pubblicità (né Google né Meta), entra fra le aziende da chiedere ai membri BNI della sua zona, prima delle altre, con il perché ("social fermi, non esce in prima pagina su Google, nessuna pubblicità attiva"). Se invece si fa trovare su Google o fa pubblicità, resta solo in pausa come prima.

---

## [3.87.0] - 2026-11-01

### Changed
- **"Da contattare" vuol dire scrivere a chi decide.** Prima il CRM preparava un messaggio al ponte ("conosci X? ce lo presenti?") e il contatto vero dipendeva dalla sua risposta. Ora, quando sa chi decide, prepara il messaggio **direttamente a lui**: chi sei, la persona che avete in comune (solo se lo conosce davvero) e il caso studio. Il ponte resta un aiuto, non un passaggio obbligato.
- **Il canale è già pronto:** il CRM cerca sul sito dell'azienda il WhatsApp e la mail, più il LinkedIn di chi decide. Nel Percorso, accanto al messaggio, ci sono i pulsanti **WhatsApp**, **Email** e **LinkedIn**, col testo già dentro.
- Le richieste ai ponti non ancora mandate diventano messaggi diretti al prossimo giro.
- **Il caso studio in prima persona** ("Ho aiutato un'azienda che…", non "Alessio Loi ha aiutato"), e se l'azienda non arriva da una ricerca si usa il caso attivo dello stesso settore.

---

## [3.86.0] - 2026-11-01

### Changed
- **Niente più "da validare" per le aziende sarde collegate a te:** vanno avanti da sole nel Percorso (al passo 2 se c'è chi te le presenta, altrimenti a scaldare). Ti arrivano solo quando c'è da contattare o commentare.
- **Il giro del server ogni 30 minuti** (7:15–20:45), così il Mac trova sempre lavoro in coda.

---

## [3.85.0] - 2026-11-01

### Fixed
- **Non più solo piscine.** La ricerca metteva sempre davanti le "nicchie" dei casi studio, e quella di IEM Piscine porta più risultati: le ricerche per settore (ristrutturazioni, segnaletica, consulenza B2B) non erano mai partite. Ora casi studio e settori vanno a turno, e una sola ricerca porta al massimo 4 aziende nuove.

---

## [3.84.0] - 2026-11-01

Le correzioni ai rischi del piano "5 contatti al giorno, 10 da scaldare".

### Changed
- **Contatto dopo 3 commenti** (prima 5): con 10 aziende da scaldare e un commento al giorno ne arrivano circa 3 al giorno al contatto, più quelle presentate da un ponte.
- **La ricerca non salta più la provincia del cliente del caso studio:** le aziende dello stesso settore dei tuoi clienti sono proprio quelle a cui il caso studio parla.
- **Visite LinkedIn spalmate nella giornata:** al massimo 3 controlli "chi decide" in coda alla volta (il giro è ogni 2 ore), invece di raffiche da 10.

### Fixed
- **Le pagine ferme non occupano più i posti:** se in 10 giorni il CRM ha letto la pagina 3 volte senza trovare un post da commentare, l'azienda va in pausa 45 giorni e il posto passa a un'altra.
- **Se LinkedIn è fermo per il Chrome del Mac, te lo dice la mail delle 7** (anche se non ci sono aziende da decidere), oltre a Oggi.
- **La ricerca di aziende nuove gira tutti i giorni** (6:30 e 14:30, anche nel weekend).
- **Tolte 6 aziende non sarde** riprese per errore dal primo giro (Rossatogroup, Abruzzo Piscine, L'Arte della Piscina, Piscine Luna, Digital360, Ibluepiscine).
- **Avvisi:** un'azienda eliminata conta come sarda solo con una prova vera (sigla, CAP, prefisso o nome), non con la sola città della ricerca.

---

## [3.83.0] - 2026-11-01

Obiettivo di Alessio: **ogni giorno 5 aziende da contattare, e sempre 10 da scaldare**, con il minimo intervento suo.

### Changed
- **Nessuna azienda sarda buttata.** Se chi decide non è collegato a te, prima l'azienda finiva "Senza collegamento" e usciva. Ora va da sola nel Percorso: con un ponte al passo 2, altrimenti al passo 3 a scaldare con i commenti. Non devi validarla tu.
- **"Sarda" vuol dire davvero sarda:** sigla o CAP sardo nell'indirizzo, prefisso fisso sardo, o "Sardegna" nel nome. Una città sarda da sola non basta (spesso è solo dove la ricerca l'ha trovata).
- **Sempre almeno 10 da scaldare.** Se in riscaldamento sono meno di 10, il CRM riprende le aziende sarde messe da parte "senza collegamento", prima le più vecchie.
- **Più aziende in entrata:** la ricerca porta fino a 20 aziende nuove al giorno (prima 5), **solo in Sardegna**, tutti i giorni.
- **Giro del server ogni 2 ore** (6:45–20:45, tutti i giorni) invece di 3 volte nei feriali.

---

## [3.82.0] - 2026-11-01

### Changed
- **Più veloce, come chiesto da Alessio.** Fino a 10 controlli "chi decide" su LinkedIn per giro (prima 6) e 35 letture LinkedIn al giorno (prima 25, di cui 25 fuori BNI invece di 15). Tre giri di commenti al giorno (6:45, 14:45, 18:15) invece di due; resta un commento al giorno per azienda.

---

## [3.81.0] - 2026-11-01

### Fixed
- **La coda non si svuota più per un permesso di Chrome.** I controlli falliti perché Chrome chiedeva il permesso (nessuna pagina aperta) consumavano il limite giornaliero di LinkedIn: dopo 7 fallimenti il CRM non metteva in coda altro fino al giorno dopo, e il Mac diceva "nessun lavoro". Ora non contano.

---

## [3.80.0] - 2026-11-01

### Changed
- **Il Percorso non si ferma nel weekend.** Il giro che manda avanti le aziende (controllo di chi decide, ponti, commenti) gira tutti i giorni alle 6:45, 14:45 e 18:15, anche sabato e domenica.
- **Commenti proposti due volte al giorno** (giro del mattino e del pomeriggio), anche nel weekend. Se segni "Commentato" dopo il mattino, il commento successivo arriva il pomeriggio, non il giorno dopo. Resta un commento al giorno per azienda.

---

## [3.79.0] - 2026-11-01

### Changed
- **Oggi dice perché una lista è vuota.** Sotto ogni lista c'è quante aziende sono in attesa e di cosa (es. "41 in attesa: 35 in analisi, 6 chi decide da trovare"): i numeri tornano con il Percorso. Se il controllo su LinkedIn è fermo perché Chrome chiede il permesso, lo scrive lì.

---

## [3.78.0] - 2026-11-01

### Changed
- **Oggi è il riassunto del Percorso, senza pulsanti.** Le tre liste (Da contattare, Da scaldare, Da validare) dicono per ogni azienda da quale passo viene e cosa c'è da fare. Si decide in un posto solo, il Percorso: tocchi l'azienda e si apre il Percorso su quel passo, con l'azienda evidenziata.
- **"Da validare" diviso in due**, perché sono due domande diverse: "Decidi se approfondirle (passo 1)" e "Dimmi se conosci queste persone (passo 2)".

---

## [3.77.0] - 2026-11-01

### Added
- **Rubrica BNI, pagina Lazio.** La Rubrica apre sulla Sardegna (9 capitoli). In alto c'è il link "Capitoli Lazio →": ci clicchi e vedi i 52 capitoli del Lazio, con "← Torna alla Sardegna" per tornare. Il lavoro sul Lazio resta, ma non si mischia più.

---

## [3.76.0] - 2026-11-01

### Fixed
- **Rubrica BNI: tornati i capitoli della Sardegna.** La lista si fermava a 1000 persone e i capitoli del Lazio ("BNI …") venivano prima: i sardi sparivano. Ora la Rubrica mostra solo la Sardegna (il Lazio per ora non serve), tutti i 9 capitoli.
- **Oggi: solo aziende sarde.** Gli avvisi dei tuoi settori erano 49, di cui 30 persone del Lazio. Ora solo Sardegna (membri dei capitoli sardi, persone e aziende sarde viste su LinkedIn o fra le eliminate), e se ne vedono 5 alla volta.

### Changed
- Ogni avviso dice **perché** e **come**: in BNI la relazione parte da un 121; un'azienda vista su LinkedIn entra nel Percorso, dove il CRM cerca chi c'è dietro e chi te la presenta, altrimenti la scaldi con i commenti.

---

## [3.75.0] - 2026-11-01

### Fixed
- **Percorso: le aziende non restano più ferme al passo 1.** Il controllo "chi decide" su LinkedIn partiva una volta sola, a fine analisi: se quel giorno LinkedIn era al limite o Chrome chiedeva un permesso, l'azienda restava "In analisi" per sempre (erano 35). Ora a ogni giro (alle 7 e alle 14) il CRM le riprende, dalle più vecchie, dopo quelle che hai già approfondito.
- **Falso blocco LinkedIn.** Quando Chrome chiedeva il permesso, l'errore diceva "nessun blocco da LinkedIn": il CRM leggeva "blocco" e fermava tutto LinkedIn per 48 ore. Un permesso di Chrome non conta più come blocco.

---

## [3.74.0] - 2026-11-01

### Fixed
- **Rubrica BNI divisa per regione.** Prima i capitoli erano tutti in una lista, Lazio e Sardegna mischiati. Ora c'è un blocco per regione: prima la Sardegna (con il tuo capitolo in cima, segnato "il tuo"), poi le altre regioni, per nome; in fondo i capitoli senza regione.

---

## [3.73.0] - 2026-11-01

### Fixed
- **Oggi non propone più un 121 con chi conosci già.** Fuori: chi è nel tuo capitolo (Atlantide), chi ha già fatto un 121, chi è segnato conosciuto o cliente, chi ha già una richiesta pronta o fissata, chi è nella tua cerchia o ti è stato presentato. Gli avvisi già in Oggi per queste persone spariscono da soli.

### Changed
- **Il pulsante dice cosa succede.** Non più "Chiedi il 121 a…", ma "Sì, scrivimi il messaggio": il CRM scrive il messaggio WhatsApp per chiedere l'incontro, non parte niente da solo, lo trovi in Oggi fra le richieste BNI e lo mandi tu.
- **Nuovo pulsante "Lo conosco già"** sugli avvisi BNI: la persona viene segnata come conosciuta e non te la propone più.

---

## [3.72.0] - 2026-10-31

### Changed
- **Gli avvisi dicono le cose chiare.** Titolo: "Aziende dei tuoi settori trovate in BNI e su LinkedIn". Ogni scheda dice **quale settore**, per nome: "piscine, come il caso IEM Piscine", oppure "casa (edilizia, impianti, infissi…)".
- **Il pulsante del sì dice cosa fa, e lo fa davvero:**
  - membro BNI → **"Chiedi il 121 a [nome]"**: il CRM scrive la richiesta di 121, la trovi in Oggi fra le richieste BNI da mandare;
  - azienda vista su LinkedIn o fra le eliminate → **"Sì, contattala"**: entra fra "Le aziende di oggi", dove il CRM ti dice a chi scrivere o se prima scaldarla.
  - **"No, non mi interessa"**: sparisce e non torna.
- Gli avvisi già arrivati si riscrivono con le parole nuove; in Oggi prima i membri BNI, poi LinkedIn, poi le eliminate.

### Fixed
- Se il sì non riesce (per esempio il messaggio del 121 non si scrive), l'avviso resta lì da decidere invece di sparire.

## [3.71.0] - 2026-10-31

### Changed
- **Gli avvisi "nei tuoi settori" stanno in un posto solo: Oggi.** Prima erano in cima a Oggi (5) e in Cassetta (tutti): due posti, confusione. Ora sono tutti in Oggi, ognuno con i pulsanti **"Me ne occupo"** e **"Non mi interessa"**: tocchi e sparisce. In Cassetta non ci sono più.

## [3.70.0] - 2026-10-31

### Added
- **I tuoi settori caldi, in un elenco solo.** Oltre ai casi studio, il CRM conosce i settori che per te contano anche senza un caso: **casa** (edilizia, arredi, infissi, impianti, giardini, piscine, movimento terra, piattaforme aeree, elettromeccanica e affini), **turismo** (piccole strutture, eventi, catering), **bellezza e benessere** (centri estetici, osteopati, fisioterapisti…). Valgono per gli avvisi, per le aziende da farti presentare e per le persone da incontrare.

### Changed
- **Con chi parlare prima, sempre nello stesso ordine:** colleghi di mestiere, poi acceleratori (commercialisti, avvocati, finanza agevolata…), poi chi lavora nei settori dei casi studio, poi nei settori caldi. Vale per i membri del capitolo da farti presentare, per chi ti presenta un'azienda e per le richieste di 121 dentro ogni capitolo (dopo colleghi e dirigenza).
- **Avvisi "nei tuoi settori":** prima le persone BNI (ci si relaziona), poi LinkedIn, poi le eliminate; i casi studio prima dei settori caldi, la Sardegna prima. Gli acceleratori non finiscono fra gli avvisi di settore: si incontrano comunque, prima degli altri.

### Fixed
- Un settore si riconosce solo a inizio parola: "mobili" non trova più "immobiliare".

---

## [3.69.0] - 2026-10-31

### Added
- **Nei tuoi settori: te lo devo dire.** Se un'azienda dei tuoi casi studio (o dei tuoi settori) compare fra i **membri BNI**, fra i **contatti LinkedIn** o fra le **aziende eliminate**, il CRM te lo scrive in **Cassetta** e in cima a **Oggi**: un avviso per azienda, con tutti i posti dove l'ha vista e cosa fare. Nasce da Piscine Arcobaleno: il titolare, Claudio Conti, è membro BNI del capitolo Maestrale (lo stesso di Laura Uleri), l'azienda era fra i contatti LinkedIn ed era finita fra le eliminate. Il CRM l'aveva vista tre volte e non te l'ha mai detto. Con "Me ne occupo" un'azienda eliminata torna in gioco. Il controllo gira nei turni BNI delle 7 e delle 14.

### Changed
- Nei **membri del capitolo da farti presentare** vengono prima quelli che lavorano nel settore di un caso studio, poi commercialisti, avvocati e simili.

---

## [3.68.0] - 2026-10-31

### Added
- **Le presentazioni da chiedere, per nome.** Nasce dal 121 con Laura Uleri (Maestrale): ti ha segnalato Piscine Arcobaleno di sua iniziativa, ma il CRM doveva dirtelo prima. Ora per ogni persona trovi **due liste separate**: i **membri del suo capitolo** che non hai ancora sentito (diventano nuovi 121, prima commercialisti, avvocati e simili, che conoscono tante aziende) e le **aziende da farti presentare**. L'ordine delle aziende è questo: prima quelle viste fra i suoi collegamenti LinkedIn, poi i suoi rapporti stretti, poi quelle della sua zona nei settori dei tuoi casi studio, prima quelle della sua stessa città. Per ognuna c'è la frase pronta con il nome di chi decide ("Conosci Piermario Testoni di Piscine 2000? Me lo presenti?") e, in cima, **le 3 da chiedere questa volta**.
- **Chi te la presenta, dal territorio.** Nella scheda di un'azienda compaiono anche i membri BNI della sua zona (prima quelli che hai già incontrato). Se un membro che hai già incontrato è nella zona dell'azienda e si sa chi decide, il CRM lo usa come ponte e prepara il messaggio "me lo presenti?" in Cassetta. Lo fa dopo LinkedIn e la tua cerchia, e sempre un favore alla volta.
- **Il vocale dopo il 121 salva anche chi conosce.** I clienti, i fornitori e gli amici imprenditori di cui ti parla diventano aziende da chiedergli la volta dopo. Le aziende che ti segnala entrano **subito** nel CRM (o si collegano a quella che c'è già) e si segna se sono nel settore di un caso studio.
- In **Oggi**, accanto a ogni incontro BNI di oggi e domani: quante presentazioni chiedere, con il link al foglio del 121.

---

## [3.67.0] - 2026-10-29

### Changed
- **Oggi mostra tutte le aziende, non più 2 / 3 / 5.** Da contattare, da scaldare e da validare: si vedono tutte quelle dove tocca a te, prima le più vicine al contatto (lì ci sono i soldi), a parità le più vecchie. Accanto a ogni gruppo: quante da fare e quante fatte oggi.

---

## [3.66.2] - 2026-10-29

### Fixed
- **I commenti alle pagine non si fermano più per LinkedIn.** Quando LinkedIn era fermo (limite di letture o pausa di 48 ore dopo un avviso), bastava una sola azienda da commentare su LinkedIn per bloccare il lavoro di tutte, anche quelle su Facebook e Instagram: dal 28 ottobre non arrivava nessun commento. Ora, con LinkedIn fermo, le aziende si commentano su Facebook o Instagram; quelle che hanno solo LinkedIn (o hanno già iniziato lì) aspettano che LinkedIn riparta.

---

## [3.66.1] - 2026-10-28

### Added
- **Telefono di un membro BNI modificabile.** Nella scheda del membro (BNI → membro → "Chi è") accanto al numero c'è la matita: la tocchi, scrivi il numero nuovo e Salva. Se il numero manca compare "Nessun telefono" con la stessa matita per aggiungerlo.

---

## [3.66.0] - 2026-10-28

### Changed
- **Senza strade si scarta da sola.** Alessio: "se non ho chi decide, chi me la presenta né pagine social si scarta e via". Un'azienda approfondita che, finiti i controlli di chi decide e dei social, non ha nessuna di queste tre strade esce dal Percorso da sola. Non conta nelle tue "da validare" di oggi.

---

## [3.65.0] - 2026-10-28

### Changed
- **Aziende in ordine di stato.** Alessio: "voglio che siano ordinate per stato". In ogni passo del Percorso le aziende sono raggruppate (da decidere, chi decide da trovare, in analisi, controllo del collegamento…), prima quelle dove tocca a te.
- **Più aziende da scaldare.** Ogni passo tiene 20 aziende invece di 10 (60 in lavorazione).
- **Si scalda prima.** Il contatto parte al 5° commento invece che al 7°; chi aveva già 5 o 6 commenti riceve il messaggio di contatto al prossimo giro.

### Added
- **Il foglio "Cosa dirgli"** al passo Contatto: la frase per aprire, i 3 ganci con le prove, la scheda tecnica (il sito, se si fa trovare su Google, cosa comunica, pubblicità), le tue note e i commenti che hai fatto. I ganci ora leggono i commenti e si rifanno quando è ora del contatto, così la frase per aprire parte da lì.

---

## [3.64.0] - 2026-10-28

### Changed
- **Poche aziende al giorno, in Oggi.** Alessio: "lo strumento mi deve semplificare la vita, poche cose giornaliere". Al posto del "passo di oggi" (5 aziende mischiate) ci sono tre righe: **2 da contattare** (scrivi a chi decide o a chi te la presenta), **3 da scaldare** (commento sulla pagina, solo se nessuno te la presenta), **5 da validare** (sì o no). Ogni riga dice "N di M fatte"; quello che fai oggi scala dal conto e domani ne arrivano altre.

---

## [3.63.0] - 2026-10-28

### Changed
- **Una pagina sola per le aziende.** Alessio: "hai aggiunto una sezione anziché migliorare quello che c'era". Il Percorso prende il posto di **Aziende trovate** e **In lavorazione**, che escono dal menu (i vecchi indirizzi portano al Percorso; la scheda dell'azienda resta). Nel passo 1 ci sono "Cerca adesso" e "Parti da qui", nel passo 2 la tua cerchia stretta; su ogni azienda in lavorazione c'è "Pausa 3 mesi".
- **Il passo di oggi va in Oggi**, sotto "Da fare adesso", con quanti passi hai fatto oggi. Sostituisce la riga "Decidi su N aziende trovate". Il Percorso mostra solo i 4 passi.

### Removed
- I filtri per segnale e le liste "messe da parte" (senza collegamento, scartate, eliminate) della vecchia pagina Aziende trovate.

---

## [3.62.1] - 2026-10-28

### Changed
- **Niente richieste di 121 ad Atlantide e I Visionari** (scelta di Alessio). Il Pianificatore non li sceglie più, la scheda del capitolo non mostra "prossimi da chiedere" e le richieste automatiche già in Cassetta per quei due capitoli si scartano al turno successivo. Gli inviti fatti da Alessio di sua iniziativa restano possibili. Lista in `CAPITOLI_SENZA_121` (`src/lib/agents/bni-regole.ts`).

## [3.62.0] - 2026-10-27

### Added
- **Il Percorso** (menu → Percorso, la prima voce; anche nella barra in basso del telefono). Alessio: "ogni giorno ci deve essere un passo avanti". Una pagina sola con 4 passi: **Trovate → Chi me la presenta → In riscaldamento → Contatto**. Ogni azienda sta in un passo e mostra una cosa sola da fare, con il suo pulsante (Approfondisci/Scarta, Lo conosco/No, Mandato con il testo da copiare, Commentato con il link al post, Me l'ha presentata, Incontro fissato). Se conosci tu la proprietà si salta al Contatto.
- **Il passo di oggi**, in cima: fino a 5 aziende dove tocca a te, prima quelle più vicine al contatto, e quanti passi hai fatto oggi.

### Changed
- **I 7 commenti si contano sulla stessa piattaforma** (Facebook, Instagram o LinkedIn), non più sommati. I commenti proposti restano sulla piattaforma dove hai cominciato.
- Aziende trovate e In lavorazione passano nel menu sotto "Altro".

## [3.61.0] - 2026-10-27

### Changed
- **La mail del mattino (06:00) parla del Motore 121, non più del drip a freddo** (spento dal 20/10). In cima la Cassetta: quante cose aspettano te e di che tipo. Poi: 121 fatti ieri, presentazioni chieste e ottenute ieri, quelle chieste da più di 7 giorni senza risposta (da richiamare), segnalazioni da dare ai membri, aziende nuove con chi decide collegato a te, trattative aperte (e quante con la call fissata). Il link porta dritto alla Cassetta.

### Removed
- Dalla mail del mattino: opt-in e follow-up inviati, risposte, video visti, nuovi lead, arretrato warm/hot, avvisi su pausa master e settori in pausa.

## [3.60.0] - 2026-10-26

### Added
- **Il seguito del 121 con il Metodo Strategico Digitale™** (Alessio: "nessuno ha mai ricevuto una proposta reale"). Quando registri un 121 con il vocale o la trascrizione, l'agente Dopo-121 capisce anche che interesse c'è (per sé, per segnalarti qualcuno, nessuno), se l'azienda è nel perimetro MSD (PMI 500 mila-5 milioni, 10-15 persone) e cosa ha chiesto con le sue parole.
  - Interessato per sé e nel perimetro → **la proposta MSD scritta va in Cassetta**: parte da quello che ha detto, prezzo in chiaro (2.000€ + IVA), una sola chiamata all'azione "candidati per parlarne". La rileggi sempre e la mandi tu (WhatsApp, mail o copia).
  - Interessato ma fuori perimetro o non si sa → **avviso in Cassetta**: "Fai la proposta lo stesso" o "Solo relazione".
  - Proposta mandata → il membro passa a "Offerta inviata"; **dopo una settimana senza risposta, un solo richiamo** con un contenuto nuovo dal 121; poi resta in attesa.
- **Ogni testo è controllato** contro le regole della Carta MSD: parole vietate (audit, prenota, brevettato…), ® invece di ™, elenchi puntati, promesse di numeri, prezzo e "candidati" mancanti. Se qualcosa non va, l'AI riscrive una volta; se resta, lo vedi segnalato sopra il testo.
- La scheda MSD per il CRM (`src/lib/agents/msd/scheda-msd.md`, derivata dalla Carta Fondativa MSD v1.3) è nel progetto; la Carta resta fuori dal repository.

## [3.59.0] - 2026-10-25

### Added
- **Entrare in relazione** (nuova sezione 7 della scheda azienda, decisa con Alessio il 2026-10-25): per Facebook, Instagram e LinkedIn la pagina dell'azienda con ogni quanto pubblica e l'ultimo post; scegli dove commentare ("Commenta qui", altrimenti propone la pagina viva che pubblica di più). Chi decide con nome, ruolo e i suoi profili LinkedIn, Facebook e Instagram, più gli amici in comune su Facebook.
- **Conto dei commenti fino a 7**: ogni commento segnato "Commentato" (dalla Cassetta o dalla scheda, anche "Ho commentato" per quelli fatti da te) conta; **al 7° il contatto diretto va in Cassetta** con il messaggio pronto e i pulsanti WhatsApp, Mail, Chiama e i profili di chi decide.
- **Chi decide non si trova → l'azienda non si scarta**: entra lo stesso in lavorazione se ha una pagina social, e in Cassetta arriva il messaggio privato da scrivere alla pagina per arrivare al titolare.

### Changed
- **I commenti si fanno sulla pagina dell'azienda** (la leggono anche i concorrenti), su Facebook, Instagram o LinkedIn, non più sul profilo LinkedIn personale di chi decide. L'agente sul Mac legge l'ultimo post della pagina scelta e propone il commento.
- **Chi decide** (agente sul Mac) cerca anche i profili personali su Facebook e Instagram e gli amici in comune su Facebook; se su LinkedIn non c'è, guarda anche la pagina Facebook dell'azienda. Gli amici in comune contano per trovare chi ti presenta (membri BNI compresi).
- **LinkedIn azienda** annota anche quanti post negli ultimi 3 mesi.

## [3.58.0] - 2026-10-23

### Added
- **Le tue impressioni nella scheda azienda**: in fondo a ogni sezione (Si fa trovare?, Il sito, Come la vedono i clienti, I concorrenti, Social e pubblicità, LinkedIn e chi decide, Cosa dirgli al telefono) c'è "Aggiungi le tue impressioni". Quello che scrivi lo leggono per primo i 3 ganci: vale più degli agenti e li corregge (es. "il sito non è il loro"). Salvando, i ganci si rifanno.
- **I social che trovi tu**: nella sezione Social incolli il link di Facebook, Instagram o LinkedIn. Valgono sopra quelli degli agenti; ripartono subito Facebook e le inserzioni Meta (poi i ganci) e, sul tuo Mac, Instagram e LinkedIn se li hai cambiati.

### Fixed
- **Scheda azienda sul telefono**: alcuni blocchi con link lunghi uscivano a destra dallo schermo.

## [3.57.3] - 2026-10-23

### Changed
- **Aziende trovate in fila**: le liste seguono il lavoro (In verifica → Da decidere → Approfondite → Da contattare) e ogni azienda sta in un blocco solo, anche fra quelle messe da parte. Chi è "da contattare" non compare più anche in "Approfondite"; chi è "senza collegamento" non compare più anche in "In verifica".

## [3.57.2] - 2026-10-23

### Fixed
- **Il giro dei commenti ("scalda") non partiva mai**: le 15 letture LinkedIn al giorno per il lavoro non BNI le consumavano prima "Chi decide" e la ricerca, e "scalda" (che viene per ultimo nel turno) non trovava posto: dal 21 ottobre zero lavori accodati. Ora nei giorni feriali 5 letture sono tenute da parte per scaldare chi decide finché il lavoro del giorno non è partito.

### Changed
- **Piscine 2000 (Testoni)** tolto dalla cerchia: è solo un collegamento LinkedIn, non un contatto vero. L'azienda torna fra quelle da scaldare (correzione sui dati, su indicazione di Alessio).

## [3.57.1] - 2026-10-23

### Changed
- **Tutti i contatti in comune con chi decide**: l'agente "Chi decide" apre la lista completa dei collegamenti in comune su LinkedIn e li salva tutti (fino a 50, i membri BNI per primi), non più solo i primi 5 visibili. Più nomi = più possibilità di trovare qualcuno della tua cerchia che te lo presenta.
- **Scheda azienda**: nella sezione "LinkedIn e chi decide" i contatti in comune si vedono come elenco di nomi, con il totale di LinkedIn ("19 contatti in comune con te"). Se l'app conosce meno nomi del totale (analisi fatte prima di oggi), lo dice: basta premere "Rifai" su "Chi decide".

## [3.57.0] - 2026-10-23

### Added
- **La sequenza di Alessio per l'approfondimento** (scritta in `PROGETTO-AGENTI.md`): Google Maps, il sito (se c'è, è attivo?), si vede?, senza sito subito i social, i 3 social e se sono coerenti, LinkedIn e il titolare, inserzioni Meta se c'è la pagina, Google Ads se c'è il sito. Nella scheda la sezione 5 ora segue quest'ordine ("Social e pubblicità").
- **La scheda Google** (nuovo agente `scheda_google`, sezione 3): rivendicata o no, quante foto, descrizione, data dell'ultimo aggiornamento pubblicato e i testi degli ultimi. Leve: scheda non rivendicata, nessun aggiornamento o fermo da più di 6 mesi, meno di 10 foto, senza descrizione.
- **Instagram e coerenza** (nuovo agente sul Mac `instagram`): ultimo post, quanti negli ultimi 3 mesi, di cosa parlano, e se Instagram e Facebook raccontano la stessa azienda. Serve il tuo Chrome con Instagram aperto.
- **Il sito è attivo?**: "Il sito visto" legge anche l'anno nel piè di pagina (© 2019) e l'ultima data scritta nella pagina. Leve: © vecchio di 2 anni o più, nessun contenuto datato nell'ultimo anno.

### Changed
- **I social si cercano anche per nome**: se il sito non c'è o non ha i link, "Facebook e Instagram" cerca su Google le pagine Facebook, Instagram e LinkedIn dell'azienda (tiene solo quelle con il nome nel titolo). È la strada di chi non ha il sito. Leve nuove: pagina Facebook che dal sito non si raggiunge, nessun Instagram, nessuna presenza online. La pagina LinkedIn trovata passa all'agente LinkedIn.
- **Inserzioni Meta** riusano la pagina trovata dall'agente Social; se la pagina non si legge senza accesso il risultato è "da guardare a mano" invece di "non riuscita".

## [3.56.0] - 2026-10-23

### Changed
- **Approfondisci lancia tutti gli agenti**: tutte le ricerche dell'analisi veloce e di quella completa, anche quelle impostate "a mano" (LinkedIn dell'azienda, Chi decide), dentro il budget LinkedIn del giorno. Prima partivano solo quelle automatiche.
- **Anche senza sito**: prima un'azienda approfondita senza sito restava ferma ("Analisi completa avviata" ma 0 ricerche). Ora partono recensioni, concorrenti, Facebook e Instagram, inserzioni e LinkedIn; restano ferme solo le ricerche che leggono il sito, e la scheda lo dice ("Serve il sito: aggiungilo e parte da sola").

## [3.55.0] - 2026-10-23

### Added
- **Da contattare**: nuova lista in **Aziende trovate** (prima delle altre) e un'etichetta sull'azienda. Ci entrano da sole le aziende approfondite in cui chi decide è collegato a te (o con un ponte BNI). Nella scheda azienda il bottone **Da contattare** ne aggiunge altre a mano, **Togli** ne toglie una, **Torna automatico** rimette la scelta alla regola. La scelta è una voce `DA_CONTATTARE` (niente colonne nuove).

### Fixed
- La nota delle aziende messe da parte dal controllo diceva "chi decide non trovato" anche quando chi decide c'era ma non era collegato: ora dice "non è collegato a te, o non si è trovato".

## [3.54.0] - 2026-10-23

### Added
- **Il perché dello scarto**: in una scheda azienda, **Scarta** ed **Elimina** aprono un riquadro "Scrivi perché" (es. "è un libero professionista", "è una catena", "non è in Sardegna"). Il motivo resta nella scheda e la ricerca lo impara: il filtro dei "simili" legge gli ultimi 40 motivi e scarta le aziende con lo stesso problema. Con **Ripensaci** il motivo si cancella e non insegna più.

### Fixed
- **"Libero professionista", "Studio di architettura e progettazione" fra le aziende**: dalle reti LinkedIn dei membri BNI il mestiere della persona finiva salvato come nome dell'azienda. Ora un nome fatto solo di parole generiche non crea l'azienda (la persona resta salvata); "Studio Legale Dedoni" sì.
- **Siti finti**: i domini parcheggiati (`parking.nidoma.com` e simili) e gli elenchi di imprese (`telefono.click`, `welinkbuilders`, `overplace`…) non valgono più come sito di un'azienda; Piscine Laghetto è riconosciuta come catena.
- **Il filtro dei "simili"** scarta anche catene, negozi online nazionali e aziende che non lavorano nella zona cercata (per i risultati di Google, che non danno l'indirizzo).
- **Aziende ferme "In verifica"**: quando Chrome chiedeva il permesso di aprire LinkedIn e nessuno rispondeva, il controllo di "chi decide" falliva e dopo due volte l'azienda era considerata "senza collegamento" ma restava in verifica per sempre. Ora i fallimenti tecnici (permesso, Chrome, sessione) non contano e il controllo si rifà al turno dopo; un'azienda davvero senza chi decide va in "Messe da parte → senza collegamento". Le aziende già in attesa del controllo non occupano più i posti del giro veloce, così anche le più vecchie vanno avanti.

## [3.53.1] - 2026-10-23

### Fixed
- **"Il sito visto" falliva in produzione** con `Cannot find module …/playwright-core/browsers.json`: Next copiava nello standalone solo parte di playwright-core (il file `browsers.json` è letto da disco, il tracing non lo vede). Ora `outputFileTracingIncludes` copia playwright-core intero; il fotografo riparte.

## [3.53.0] - 2026-10-20

### Added
- **La rete al centro** (confermata da Alessio il 2026-10-20): "quello che convince sono i casi studio e la relazione". La tua rete vince sempre, BNI è un potenziatore. Nuova pagina **In lavorazione** (`/lavorazione`, nel menu).
- **Aziende in lavorazione**: 15 il primo mese, 30 dal secondo. Entrano da sole fra quelle che approfondisci, prima quelle con il ponte più forte; quando una arriva all'incontro (o va in pausa) entra la prossima. Fasi: mappata → ponte scelto → presentazione chiesta → incontro → proposta → cliente, oppure in pausa.
- **La cerchia stretta**: i membri BNI con cui hai fatto un 121 ne fanno parte da soli; gli altri li aggiungi con un tocco su "Lo conosco" accanto ai contatti in comune (o a mano). Un ponte vale solo se è nella cerchia.
- **Le strade verso un'azienda**, in ordine: un membro BNI della cerchia, un altro contatto della cerchia, chi decide è già nella cerchia, chi decide ha risposto ai tuoi commenti ("contatto scaldato"). Senza strade non si contatta: l'azienda aspetta.
- **I messaggi in Cassetta** (li mandi tu, su WhatsApp o LinkedIn): "me lo presenti?" al ponte, il messaggio diretto a chi decide, con il motivo preso dal caso studio senza nominare il cliente. Per i ponti BNI, accanto c'è cosa portargli prima di chiedere.
- **Il seguito da solo**: promemoria gentile al ponte dopo 5 giorni, il ponte successivo dopo 10 (senza dirlo al primo), pausa di 3 mesi dopo 3 tentativi. "Non ora" in Cassetta passa subito al ponte successivo. Un favore alla volta: un ponte che sta già presentando un'azienda non viene usato per un'altra.
- **Scaldare chi decide**: ogni giorno feriale l'agente sul Mac legge gli ultimi post di chi decide e mette in Cassetta 1-2 commenti da incollare; se chi decide ha già messo un like o commentato, l'azienda diventa "scaldata".
- **Cruscotto**: due numeri in più, "Aziende in lavorazione" e "Ponti chiesti" (con le presentazioni ottenute dalla rete).

### Changed
- **Agenda**: 8 121 BNI a settimana più **2 posti per gli incontri con i presentati** (prima il tetto era 12). Il tetto si guarda **in avanti**: con l'agenda piena per due settimane le richieste continuano e i 121 si fissano fra due settimane; si fermano solo se le tre settimane davanti sono piene.

## [3.52.0] - 2026-10-20

### Added
- **Motore 121** (il flusso BNI-first deciso con Alessio il 2026-10-20; schema in `docs/motore-121.html`). Il 121 è il centro: i membri sono partner, al primo 121 non si vende, si vende solo ai contatti che i membri presentano. Niente contatto a freddo.
- **20 richieste di 121 a settimana**, preparate alle 14 dei giorni feriali (da mandare su WhatsApp fra le 15 e le 18), con un **tetto di 12 incontri** a settimana: oltre il tetto le richieste nuove si fermano.
- **Il permesso del collega di mestiere** nella scheda del capitolo ("Ha detto sì / no"): con un no i 121 in quel capitolo si fermano. Il messaggio al collega informa e propone di fare i partner; se non risponde in 7 giorni si passa alla dirigenza e la richiesta al presidente lo ricorda.
- **Collegamenti LinkedIn**: 12 inviti al giorno nei feriali, 100 a settimana, con i contatori; poi l'invito alle **newsletter** LinkedIn e Substack (pulsante "Invitato").
- **Studio del membro prima del 121**: l'azienda del membro passa dall'analisi (agenti di server, anche la ricerca del sito); nasce come azienda "fuori target", mai contattata a freddo.
- **L'incrocio**: leggendo la rete LinkedIn del membro l'agente cerca chi decide nelle aziende del serbatoio e ne pesa i **punti di contatto** (stessa azienda, città, gruppo, scuola, commenti, membro BNI); nasce la presentazione da chiedere.
- **Contatti da segnalare**: il giorno prima del 121 l'agente sceglie 1-3 aziende del CRM utili al mestiere del membro (non "referenze" finché il bisogno non è verificato).
- **Pagina del 121** (`/bni/121/[id]`), sempre aggiornata: chi è, la sua azienda vista da fuori, cosa dargli, cosa chiedergli con i punti di contatto, la storia da raccontare, le domande.
- **Dopo il 121**: promemoria in Cassetta se il vocale non è registrato; dal vocale le presentazioni confermate ("lo conosco bene") vanno in Cassetta con il messaggio "me lo presenti?" già scritto; i contatti segnalati si segnano da soli.
- **Il seguito** (pagina Incontri BNI e scheda del membro): presentazione chiesta → presentato (l'azienda entra nel CRM come opportunità BNI e parte l'analisi completa) → incontro → proposta → cliente.
- **Cruscotto** (`/cruscotto`, nel menu): gli 11 numeri della settimana con obiettivo, allarme e cosa fare; il venerdì alle 17 per mail.

### Changed
- **Aziende trovate**: dopo il giro veloce si controlla se chi decide è collegato ad Alessio (contatto diretto o almeno un contatto in comune). In "Da decidere" e nella mail delle 7 arrivano solo le aziende collegate; le altre vanno in "senza collegamento" e si ricontrollano da sole dopo i nuovi 121 (al più una volta al mese). Nuova lista "In verifica".
- **LinkedIn**: un budget comune di 25 letture al giorno fra tutti gli agenti di browser (i lavori BNI hanno la precedenza); dopo un CAPTCHA o una verifica di sicurezza tutto si ferma 48 ore.
- La ricerca su Google Maps si ferma quando 40 aziende aspettano il controllo (il serbatoio resta piccolo).
- Agente "Chi decide": legge il grado del collegamento e quanti contatti in comune; un dipendente collegato non basta.

### Fixed
- Le aziende trovate dalla ricerca e quelle legate a BNI non possono più entrare nel drip email a freddo (opt-in), nemmeno se la pausa generale viene tolta.

## [3.51.0] - 2026-10-18

### Changed
- **Aziende trovate**: in alto solo **Da decidere** e **Approfondite**; scartate ed eliminate "messe da parte" in un link; tolta "Tutte". Su ogni azienda le etichette che contano (chi decide noto / da trovare, fa pubblicità, sito vecchio, sito che non comunica, non si fa trovare) e gli stessi segnali come filtri.

## [3.50.1] - 2026-10-18

### Changed
- **Le aziende non si cercano più su LinkedIn**: tolta "Aziende su LinkedIn" dalla casella Parti da qui e spenta la ricerca automatica di pagine aziendali (per "costruzione piscine" in Sardegna erano solo 5). Le aziende si trovano con Google Maps, Google e Meta; LinkedIn serve dopo, per trovare chi decide (da rifare dopo la prova con Alessio).

## [3.50.0] - 2026-10-18

### Changed
- **LinkedIn: prima l'azienda.** Il Cercatore LinkedIn cerca le pagine aziendali del settore dei casi studio (nicchia, poi settore, prima la Sardegna) e ne prende nome, sito, città e dipendenti; la pagina resta nella scheda e Chi decide parte da lì. Non si cercano più persone "simili al titolare".
- Ricerca lanciata a mano (Cerca adesso, Un settore + città) che parte subito, oltre la quota del giorno, e avvia l'analisi veloce.
- Scheda azienda larga, a fisarmonica, con "Cambia sito" ed **Elimina / Ripristina**; elenco con la scheda "Eliminate".
- Tolta dal menu "Persone trovate": le persone si vedono nella scheda dell'azienda e del membro BNI.

### Fixed
- Siti che chiudono la connessione agli header "da browser": si riprova con una richiesta semplice.
- Il sito della scheda Google non viene sostituito da un indirizzo indovinato.

## [3.49.0] - 2026-10-18

### Added
- **Pagina Agenti** nel menu: ogni agente dell'analisi con dove lavora (server o Mac), quando parte, cosa ha fatto nelle ultime 24 ore e l'ultimo errore; per ognuno scegli **automatico** o **a mano**.
- **Scheda azienda in crescendo** (si fa trovare? → il sito → come la vedono i clienti → concorrenti → pubblicità e social → LinkedIn e chi decide → cosa dirgli al telefono), con su ogni blocco il pulsante **Lancia / Rifai / Riprova** e lo stato.
- Facebook e inserzioni Meta lette **dal server** (browser invisibile, senza account): il Mac serve solo per LinkedIn.
- Agente sul Mac ogni mezz'ora dalle 8 alle 20, con un solo comando permesso (`~/.karalisweb/crm-agenti.sh`).
- Chi decide con la via corta: azienda su LinkedIn → dipendenti → CEO/titolare → contatti in comune; un membro BNI in comune diventa chi lo presenta.

## [3.48.0] - 2026-10-18

### Added
- **Fase 2 Arricchimento**: giro veloce automatico su ogni azienda trovata (trova sito, posizioni, sito visto con le foto, dal cliente al contatto, lettore, recensioni) e giro completo solo con "Approfondisci" (concorrenti su Maps, Google Ads, tracciamenti, agenti di browser), con **i 3 ganci** da dire al telefono.
- **Mail delle 7** con le aziende da decidere; in Oggi e in Aziende trovate ("Da decidere", "Da approfondire", "Scartate").
- **Casella "Parti da qui"**: scrivi un'azienda, un settore o una persona.
- Casi studio: **nicchia** prima del settore, provincia del cliente esclusa per la nicchia, ricerche larghe del settore.

### Changed
- Il Lettore del sito legge più pagine e dice a quali domande del cliente il sito risponde; niente consigli generici.
- Google Ads: con Tag Manager non dice più che mancano le conversioni (da fuori non si vede); passato e tag senza annunci detti come fatti.
- Meta Ad Library: se la pagina non è sicuramente la loro, nessuna leva.

## [3.47.1] - 2026-10-17

### Changed
- **Home = "Oggi"**: solo quello che serve adesso — cosa fare (richieste di incontro da mandare, fogli per gli incontri, casi da confermare), gli incontri e le call di oggi e domani, e tre numeri che partono dalla nuova procedura: incontri BNI della settimana (su 10), aziende nuove di oggi (su 5), membri BNI sardi conosciuti. Avviso se gli agenti sul Mac sono fermi.
- **Menu con i nomi del processo**: "Oggi", "Da approvare" (era Cassetta), sezione "1 · Ricerca" con Incontri BNI, Rubrica BNI, Casi studio, Aziende trovate (nuova pagina), Persone trovate; "Agenti al lavoro" (era Squadra) in fondo. Il menu Analisi esce dal menu (le pagine restano). Barra del telefono: Oggi, Approva, Incontri, Rubrica.
- Pulsanti "Cerca adesso" e "Prepara le richieste adesso".
- La ricerca tiene solo aziende nella zona cercata.
- L'analisi notturna della vecchia squadra è in pausa finché non si definisce la fase di analisi.

### Fixed
- In produzione le pagine uscivano senza grafica: `deploy.sh` ora copia i file statici nello standalone e verifica il CSS dopo il deploy.

## [3.47.0] - 2026-10-17

### Added
- **Fase 1 — Ricerca**, definita con Alessio (vedi `PROGETTO-AGENTI.md`). Nuova sezione di menu **RICERCA**.
- **121 BNI** (`/bni`): obiettivo **10 121 a settimana**. Il Pianificatore tiene 15 richieste aperte, 2 capitoli alla volta, con l'ordine di Alessio in ogni capitolo: **prima chi fa il suo mestiere** (per rispetto), poi **presidente e responsabile formazione/eventi**, poi **tutti gli altri**; senza un collega si parte dal **presidente** e chi lui indica sale in cima. Contatore della settimana, 121 in calendario, richieste aperte con "Fissato", capitoli con quanti membri conosci.
- **Scheda del capitolo**: nome, zona, formato, giorno, ora, sede, avanzamento, l'ordine dei membri, "Già conosciuto" per i 121 del passato. **Visita al capitolo** proposta quando ne conosci un terzo.
- **Scheda del membro** in 7 parti: chi è, cosa fa, **referenze che cerca**, **referenze che può dare**, persone da farsi presentare, la vostra storia, prossimo passo. **Ricerca per bisogno** ("commercialista a Cagliari") in **Membri BNI**.
- **Dopo-121**: incolli la trascrizione di Meet (online) o detti un vocale (di persona) e la scheda si compila da sola.
- **Prima del 121**: l'agente legge la **rete LinkedIn** del membro e prepara 3-5 persone da farsi presentare; il giorno prima, in Cassetta, il foglio del 121.
- **Casi studio** (`/casi-studio`): carichi il PDF, l'AI scrive la storia da 30 secondi e le chiavi (settore, aziende simili, persone simili), tu confermi; valgono 6 mesi.
- **Ricerca clienti guidata dalle chiavi**: 5 aziende nuove al giorno da Google Maps e Google (server), Facebook e Instagram (browser); persone simili e reti BNI su LinkedIn (browser, max 2 lavori al giorno). Prima la Sardegna, poi l'Italia. Un filtro AI tiene solo chi fa lo stesso mestiere del cliente del caso.
- **Persone LinkedIn** (`/persone`): il contenitore LinkedIn, persona sempre collegata alla sua azienda; i membri BNI trovati restano relazione.
- Agenti nuovi: Pianificatore 121, Rete del membro, Dopo-121, Lettore casi studio, Cercatore Meta, Cercatore LinkedIn.

### Changed
- La Squadra BNI non propone più "un'azione per capitolo" (collaborazione/visita/121 con la dirigenza): le vecchie voci `AZIONE_BNI` in attesa si chiudono da sole.
- Il Cartografo rilegge la Sardegna ogni 30 giorni (i ruoli cambiano) e porta anche la sede.
- I lavori di browser BNI passano davanti a tutti gli altri.
- L'Esploratore usa le chiavi dei casi studio; senza chiavi torna a categorie × città.
- Menu: "Rete BNI" esce dal menu (la pagina resta), "Opportunità" passa in VENDITA.

### Note
- Prove sulla copia di produzione: dopo-121 da trascrizione 0,1 centesimi; caso studio da PDF letto bene; una ricerca "costruzione piscine Cagliari" con filtro 0,2 centesimi (5 ditte di piscine salvate, 10 scartate perché fuori mestiere, 5 rimandate).

## [3.46.0] - 2026-10-16

### Added
- **La pipeline di vendita: Trattative** (nuova voce di menu, al posto di "Call fissate" e "In trattativa"). Una sola pipeline per tutte le origini (squadra, BNI, opportunità, passaparola, sito, cliente esistente): **call fissata → call fatta → follow-up o lettera strategica → recall o incarico → exit o nurturing**. Passaggi controllati, motivo obbligatorio per l'exit, diario di ogni trattativa.
- **Si apre una trattativa quando fissi una call:** pulsante "Call fissata" nella scheda di un'azienda e nelle schede pronte in Cassetta, "Nuova trattativa" per il passaparola. Una prenotazione su Google Calendar abbinata a un'azienda apre la trattativa da sola.
- **La squadra di vendita (V1-V4):**
  - **V1 Preparatore call** — il giorno prima: obiettivo, cosa sappiamo, apertura, domande in ordine, leve con prova, obiezioni, il ponte verso il Metodo SD, come chiudere.
  - **V2 Dopo-call** — incolli la trascrizione di Google Meet (o gli appunti di Gemini): sintesi, i problemi con le parole del cliente (citazioni verificate), obiezioni, temperatura e la **lettera strategica** in prima persona che propone il **Metodo SD come primo incarico**. Il prezzo non lo inventa mai: lascia **[INVESTIMENTO]** evidenziato da completare.
  - **V3 Recall** — se la risposta non arriva entro la data, il richiamo che riparte dalle obiezioni; dopo 2 recall senza risposta propone il nurturing.
  - **V4 Nurturing** — ogni 45 giorni un messaggio di valore per chi non ha detto un no definitivo.
- In Cassetta le voci di vendita (filtro "Vendita") con lettera e messaggi da copiare: approvare fa avanzare la trattativa (lettera mandata → si aspetta 7 giorni; recall fatto → altri 7; nurturing mandato → 45). Le voci superate da un cambio di stadio si chiudono da sole.
- Incarico → l'azienda diventa Cliente; exit → Persa con il motivo.

### Fixed
- Gli agenti firmano sempre "Alessio Loi — Karalisweb": in prova l'AI aveva inventato un cognome.

### Note
- Prova completa su copia di produzione (call fissata → preparazione → dopo-call → lettera → 2 recall → nurturing): **1,6 centesimi** con Gemini.

## [3.45.0] - 2026-10-16

### Added
- **La squadra è completa: tutti i 19 agenti previsti lavorano.** Oltre ai 4 del passo 1:
  - **1 Esploratore** — cerca aziende nuove su Google per le categorie e città delle Ricerche, scarta portali, directory, catene e chi è già nel CRM.
  - **2 Lettore del sito** — cosa dice il sito e come lo dice; ogni problema cita il sito alla lettera, e le citazioni che non si ritrovano vengono scartate.
  - **3 Posizioni su Google** — dove compare l'azienda cercando "categoria + città".
  - **4 Google Ads** — annunci su Google Ads Transparency con le date: dice se fanno pubblicità **adesso**, e lo incrocia con il tracciamento delle conversioni.
  - **6 Social, 7 Meta Ad Library, 8 LinkedIn azienda, 9 Decision maker** — li esegue Claude sul tuo Mac, con il tuo browser (LinkedIn al massimo 20 aziende al giorno, solo lettura).
  - **11 Coerenza, 13 Regista del video, 12 Scheda leve, 10 Aggancio** — la catena di sintesi: incoerenze fra canali, scaletta del video, leve con prova, apertura della chiamata, domande, obiezione, e il messaggio al decision maker.
  - **Squadra BNI: B1 Cartografo** (capitoli, formato, membri e dirigenza da BNI Connect), **B2 Stratega** (Sardegna → copertura; altrove → collaborazione con il collega, visita se online/ibrido, 121 con la dirigenza se in presenza), **B3 Preparatore 121** (messaggi WhatsApp pronti), **B4 Copertura Sardegna**.
- **L'imbuto completo:** raccolta base su tutte le aziende → in cassetta quelle con almeno 3 leve → tu dici "Approfondisci" → agenti a pagamento e di browser → sintesi → **scheda contatto in cassetta** con messaggio da copiare.
- **Cassetta per tipo:** schede contatto (temperatura, servizio da proporre, apertura, domande, obiezione, chi decide, messaggio, scaletta video), azioni BNI per capitolo, messaggi BNI con "Apri WhatsApp". Filtri Aziende / BNI.
- **Tetto di spesa:** ogni lavoro registra il suo costo reale; gli agenti a pagamento si fermano quando il mese arriva al tetto (70 € di default, `AGENTI_BUDGET_EUR`). La pagina Squadra mostra la spesa del mese, agente per agente.
- **Il cervello degli agenti:** Claude (Opus 5.5) appena si aggiunge `ANTHROPIC_API_KEY`; fino ad allora Gemini, già configurato.
- **Membri BNI:** "conosciuto" (conta per la copertura) e ruolo nella dirigenza; un messaggio BNI segnato "Mandato" sposta il membro a "richiesta 121".
- Nuovi indirizzi per l'orologio: `/api/cron/squadra-bni`, `/api/cron/esploratore`; coda per il browser `/api/agenti/browser/*` (chiave `AGENTI_BROWSER_KEY`).

### Fixed
- **Deploy:** una sola connessione SSH per tutto il rilascio (fail2ban non blocca più a metà); se pm2 perde il processo lo ricrea invece di lasciare il sito spento; la configurazione di pm2 nel repository è quella vera del server.
- Rimossi i duplicati creati da iCloud ("file 2.ts") dentro il progetto.

### Note
- Prova su dati reali (copia di produzione): approfondimento + sintesi su un'azienda ≈ **2 centesimi** con Gemini; una ricerca dell'Esploratore ≈ 0,5 centesimi (8 aziende nuove su 30 risultati).

## [3.44.0] - 2026-10-15

### Added
- **La Squadra di agenti, passo 1.** Il CRM comincia a diventare una squadra di agenti che lavorano al posto tuo (progetto completo in `PROGETTO-AGENTI.md`). Quattro agenti sono già al lavoro: **Tecnico** (con che cosa è fatto il sito, PHP, da quando è fermo), **SEO** (la pagina è ottimizzata?), **Blog** (esiste? ultimo articolo? letto da WordPress o dal feed, con data certa) e **Tracciamenti** (Analytics, Tag Manager, pixel, tag Google Ads).
- **Ogni agente consegna un referto con le prove**: per ogni leva commerciale ("il blog è fermo da 7 anni") c'è la prova ("ultimo articolo del 27/03/2019: …"). Niente dati inventati: se un agente non può leggere un sito, lo scrive.
- **Cassetta** (nuova voce di menu): di notte la squadra analizza le aziende; quelle con almeno 3 leve arrivano qui. Tu decidi: **Approfondisci** o **Scarta**. Niente parte da solo.
- **Squadra** (nuova voce di menu): tutti gli agenti previsti, quali lavorano già e quali sono da costruire, cosa hanno fatto in settimana, perché qualche lavoro non è riuscito. Pulsante "Lavora su 5 aziende" per un turno a mano.
- **Fascicolo della squadra** nella scheda di ogni azienda: l'ultimo referto di ogni agente, con leve e prove.
- Nuovo indirizzo per l'orologio del server: `POST /api/cron/squadra` (protetto da `CRON_SECRET`).

### Fixed
- **Il rilevatore di tecnologia vedeva "Magento" quasi ovunque**: cercava "mage", che compare in ogni "image". Ora servono segni veri di Magento, e il primo CMS riconosciuto vince (un sito WordPress che nomina Shopify resta WordPress). Corregge anche l'audit storico.
- I due test del blog che fallivano da tempo: il problema era nel test (non simulava la difesa SSRF), non nel codice.
- La versione mostrata nel menu era ferma a 3.33.0: ora la legge da `package.json`.

### Changed
- Lo schema del database ora descrive anche la tabella dei moduli e le colonne di conoscenza dei progetti che esistono in produzione ma non erano nello schema: così un `db push` non le può più cancellare.

### Note
- Prova su 20 aziende reali: 13 analizzate, 10 arrivate in cassetta, **7 siti hanno rifiutato la lettura** (403/503, protezioni anti-programma). Saranno il lavoro degli agenti di browser.
- Gli agenti del passo 1 non costano nulla: leggono solo pagine pubbliche, senza servizi a pagamento.

## [3.43.0] - 2026-08-11

### Added
- **Scheda soggetto: i quattro moduli in una pagina sola.** Da "Registro soggetti" si apre ora ogni azienda e si vede, in un colpo solo, cosa ne sanno tutti e quattro i moduli: investito e conversioni dal rendimento pubblicitario, keyword e posizione media dalla visibilità organica, articoli pubblicati dalla produzione contenuti, e le identità nel CRM.
- **Adapter di sola lettura** verso gli altri tre moduli (piano, criticità 2, soluzione di riserva). I dati **restano dove sono**: qui vengono letti, mai copiati e mai modificati. I file SQLite si aprono con `readOnly: true`, sul database del modulo di rendimento si eseguono solo `SELECT`.
- Ogni modulo è **opzionale e indipendente**: se non è configurato la scheda lo dice, se è irraggiungibile riporta l'errore accanto a quel modulo. Un modulo rotto non fa cadere la pagina né gli altri tre.

### Security
- La scheda passa dal client filtrato: un soggetto fuori dal proprio ambito **non si apre nemmeno conoscendone l'indirizzo esatto**.

### Note
- L'aggancio al modulo di rendimento avviene per ragione sociale, ed è dichiaratamente debole: `google_ads_accounts` non contiene né identificativo Google Maps né dominio (`docs/inventory/gads.md`, S-05). Gli altri due si agganciano per dominio, che è la loro chiave naturale.

## [3.42.0] - 2026-08-11

### Added
- **Accesso unico ai quattro moduli (OrchestraAI, Fase 3).** Il CRM diventa il fornitore d'identità della piattaforma: da qui si entra negli altri tre moduli senza reinserire le credenziali.
  - Nuova pagina **Moduli** (menu "Piattaforma"): i quattro moduli in un posto solo, ognuno con un pulsante che porta dentro già autenticati.
  - `POST /api/sso/issue` emette un token firmato **HMAC-SHA256**, valido **120 secondi**, **a uso singolo** e **legato a una sola applicazione di destinazione**: un token per SEOI non funziona su HUB.
  - Nessuna password viaggia e **nessuna sessione è condivisa**: ogni applicazione verifica il token e apre una sessione propria, con il proprio meccanismo.
  - Nessun valore di riserva per il segreto: se `ORCHESTRA_SSO_SECRET` manca o è più corta di 32 caratteri, l'emissione fallisce invece di degradare.

### Security
- Il collegamento avviene **per indirizzo di posta su utenze già esistenti**. L'accesso unico non crea utenti nelle altre applicazioni: se l'utenza non c'è o è disattivata, l'ingresso viene rifiutato con un messaggio esplicito. Creare utenti a distanza sarebbe una scelta con conseguenze, e non la prende il codice.
- Token già usati tenuti in memoria fino alla scadenza: un collegamento intercettato non è riutilizzabile.
- Confronto della firma a tempo costante.

## [3.41.0] - 2026-08-11

### Added
- **Struttura commerciale e isolamento fra clienti (OrchestraAI, Fase 1).** Il CRM ha ora la catena **Organizzazione → Azienda → Progetto**, la licenza e i sette ruoli previsti dal piano. È la parte che rende la piattaforma vendibile a terzi.
  - Cinque tabelle nuove, tutte additive: `organizations`, `companies`, `projects_core`, `licences`, `memberships`. Più una colonna `company_id` su `subjects`, **nullable**: nessun dato preesistente è stato toccato.
  - **Sette ruoli** (`PLATFORM_ADMIN`, `PLATFORM_OPERATOR`, `ORG_OWNER`, `COMPANY_OWNER`, `COMPANY_MEMBER`, `PROJECT_MEMBER`, `GUEST_LINK`). Il permesso è sempre `(ruolo, scope)`, mai ruolo da solo.
  - **Licenza per Azienda** con i limiti come colonne, non come costanti nel codice: due Progetti e tre utenti inclusi, entrambi estendibili.
  - **Conoscenza condivisa a livello Progetto** (proposta di valore, tono di voce, contatto di riferimento): si scrive una volta sola, nessun modulo ne possiede copia.
  - **Isolamento imposto dal database, non dalla disciplina.** `tenantScoped()` restituisce un client Prisma già filtrato: leggere fuori dal proprio ambito non è possibile nemmeno dimenticandosene. Le scritture verso un'azienda fuori ambito falliscono.
  - I dati commerciali e di licenza sono **invisibili** a `PROJECT_MEMBER` e `GUEST_LINK`.
  - Comandi: `npm run tenancy:bootstrap` (avvio idempotente), `npm run test:isolation`.

### Testing
- **Dieci test di isolamento**, che sono il criterio di completamento della Fase 1 scritto nel piano: *«un `PROJECT_MEMBER` non riesce, in nessun modo, a leggere dati di un'altra Company»*. Coprono lettura diretta, conteggio, creazione, modifica e cancellazione oltre confine.
- `vitest.config.ts` esclude `.claude/worktrees/`: le copie di lavoro contenevano un duplicato di ogni test e ogni esecuzione contava il doppio (302 test invece di 156).

### Changed
- La pagina **Registro soggetti** usa il client filtrato: quello che vedi dipende da chi sei.
- La migrazione `20260811120000_add_tenancy` è versionata e con `rollback.sql` scritto prima dell'esecuzione (regola 0.8). Nessun `DROP`, nessuna colonna rimossa, nessun `SET NOT NULL` su tabella popolata.

### Note
- `subjects.company_id` resta **nullable** per scelta: renderla obbligatoria su una tabella già popolata è un secondo passo, non questo.
- Un `PROJECT_MEMBER` oggi non vede alcun soggetto, nemmeno della propria azienda: i soggetti stanno a livello di Azienda e risalire dal Progetto sarebbe una scalata di privilegi. Legarli al Progetto è lavoro successivo.

## [3.40.0] - 2026-08-11

### Added
- **Registro unico dei soggetti (OrchestraAI, Fase 1).** Il CRM ospita ora l'anagrafica canonica della piattaforma: una stessa azienda che compare come lead nel CRM, cliente in SEOI, progetto in HUB e account in GADS diventa **un solo soggetto**, con tante identità quante sono le applicazioni in cui appare.
  - Tre tabelle nuove, tutte additive: `subjects`, `subject_identities`, `reconciliation_candidates`. **Nessun modello esistente è stato modificato.**
  - Nuova pagina **Registro soggetti** (menu "Piattaforma"): quante identità, quanti soggetti distinti, quali aziende compaiono in più applicazioni, e la coda dei casi dubbi.
  - Importazione in **sola lettura**: legge le sei anagrafiche da copie dei database e non scrive mai sulle origini. Il registro è ricostruibile da zero in qualunque momento.
  - Deduplicazione conservativa: uniscono **solo** lo stesso `google_place_id` e lo stesso dominio normalizzato (schema, `www.`, porta, percorso e maiuscole ignorati; i domini di hosting condiviso non uniscono mai). Tutto il resto finisce in una coda di riconciliazione manuale e **non viene unito**.
  - Comandi: `npm run registry:seed` (dati finti di sviluppo), `npm run registry:import`, `npm run registry:report`.
  - Rapporto delle sovrapposizioni in `docs/inventory/sovrapposizioni.md`.

### Changed
- La migrazione `20260811090000_add_subject_registry` è **versionata e con rollback scritto prima dell'esecuzione** (`rollback.sql`), come impone la regola 0.8 del piano. È puramente additiva: nessun `DROP`, nessuna colonna rimossa, nessuna perdita di dati possibile.

### Note
- Il registro è in **sola aggiunta**: in questa fase nessuna applicazione ci scrive sopra e nessuna ci legge. È un osservatorio, non ancora una sorgente di verità.
- Tre decisioni restano aperte e sono a registro in `docs/decisions/`: composizione dei campi di `Subject` (OPEN-01), assenza della partita IVA come terza chiave (OPEN-02), cosa fare dei doppioni una volta riconosciuti (OPEN-03).

## [3.39.2] - 2026-07-28

### Added
- **Data del 121 in programma.** Nelle tappe "121 richiesto" e "Preparo referenze" il Memo 121 mostra il campo **"121 in programma il"** (`BniMembro.next121At`): la data dell'incontro imminente (es. "con Giampaolo giovedì"). Compare anche sulla card della Pipeline. Prima un 121 richiesto/in procinto non aveva una data.

## [3.39.1] - 2026-07-28

### Changed
- **Coda 121 ripensata: non è più un calderone.** Metteva sullo stesso piano chi non ti conosce, chi hai già incontrato e i clienti. Ora la coda è solo "chi devi ancora conoscere o risentire", divisa in gruppi chiari:
  - **⏰ Recall a scadenza** · **👋 Da conoscere** (mai fatto un 121) · **🔁 Da ricoltivare** (121 fatto ma da oltre 4 mesi).
  - **Esclusi dalla coda**: i clienti acquisiti (`isCustomer`) — con loro non si fa un 121 di conoscenza — e chi ha un 121 **recente** (è relazione in corso, sta nella Pipeline, non fra le cose "da fare").

## [3.39.0] - 2026-07-28

### Added
- **Opportunità extra-BNI** (nuova sezione + menu "Opportunità"). Gestisce i clienti caldi che arrivano da **fuori BNI** e non sono lead freddi: un collega per una collaborazione, un preventivo da lavorare, un referral che arriva da chiunque. Modello `Opportunita` a sé (nessun inquinamento delle liste Hot/Warm/Cold, nessun audit/video ereditato).
  - Campi: nome, **fonte** (collega / referral / evento / ex-cliente / BNI / altro), contatti, di cosa si tratta, **stadio** (Da sentire → In corso → Preventivo → Vinto/Perso), valore stimato, e soprattutto il **promemoria** (`nextFollowupAt`) per non dimenticarle.
  - Pagina `/opportunita`: aggiunta rapida (solo il nome è obbligatorio), lista ordinata per promemoria (le scadute in cima, evidenziate), filtro per stadio, avanzamento stadio e data promemoria modificabili al volo. KPI: aperte, da risentire ora, preventivi in corso.
  - Badge "Opportunità" nella sidebar col numero di promemoria a scadenza (via `/api/dashboard/mission`).

## [3.38.1] - 2026-07-28

### Added
- **Filtro per capitolo in Rete BNI.** Con più capitoli le liste piatte erano illeggibili: una barra "Capitolo: Tutti · Atlantide · Posidonia · …" ora filtra insieme Coda 121, Pipeline e Membri. (Compare da 2 capitoli in su.)

## [3.38.0] - 2026-07-28

### Added
- **Cliente acquisito** (`BniMembro.isCustomer`). Distinto dal "cliente potenziale" (il ruolo): marca i membri che sono **già clienti** di Karalisweb. Toggle "È già un mio cliente" nel Memo 121, badge 🏆 cliente nella lista.
- **Tracciamento dei 121 già fatti.** Portare un membro allo stadio "121 fatto" (o oltre) registra automaticamente che il 121 c'è stato (esce da "mai fatto un 121" nella coda). La data dell'ultimo 121 è modificabile dal Memo 121 — utile per i tanti 121 fatti in passato, senza doverli registrare uno a uno.

### Changed
- **Partner pieni nel proprio capitolo.** Il "peso moderato" dei partner trasversali (rischio che girino i contatti ai colleghi di capitolo) **non si applica nel capitolo di Alessio**: lì il collega di riferimento è lui, quindi i partner valgono pieno (+30, cap 100). La classificazione ora tiene conto di `BniChapter.isMine` in tutti i punti (creazione, import, riclassifica, dettaglio).

## [3.37.0] - 2026-07-28

### Changed
- **Ripensata la classificazione dei membri BNI (regole di Alessio).** Il modello a "concorrenti" era sbagliato. Nuove regole:
  1. **Marketing / comunicazione / pubblicità / web / social** → **PARTNER** (non concorrenti: con loro si collabora e si scambia lavoro). Il ruolo `CONCORRENTE` non viene più assegnato.
  2. **Business trasversali a ogni categoria** (commercialista, consulente del lavoro, finanza agevolata, formazione, sicurezza sul lavoro, avvocato, assicurazioni, credito, notaio, privacy) → **PARTNER con peso moderato** (45-65): utili ma incerti, perché possono girare i contatti ai colleghi del loro capitolo.
  3. **Casa / Persona / Turismo** (infissi, edilizia, impianti, arredo, immobiliare, architetto, geometra, hotel, estetica, medico…) → **CLIENTE** (gli vendo io).
  4. Tutto il resto → **NEUTRO**.
- Conseguenze pratiche: le agenzie immobiliari e gli architetti passano da partner a **clienti**; i punteggi dei partner trasversali scendono da 90-100 a un range moderato; il concetto di concorrente sparisce. Premere **Riclassifica** per riallineare i membri già in archivio (i ruoli decisi a mano restano).

## [3.36.0] - 2026-07-28

### Added
- **Import membri per incolla-da-pagina.** L'importatore ora riconosce la tabella dei membri copiata direttamente dalla pagina di un capitolo sul sito BNI (colonne Nome/Società/Professione/Telefono separate da tab). La professione BNI (`Categoria > Sotto > Foglia`) viene ridotta alla foglia; l'ordine società/professione è dedotto dalla colonna che contiene ">", quindi non serve riordinare nulla. Rende l'import **self-service** senza scraping: il browser dell'utente rende già il JavaScript, basta copiare e incollare.
  - _Perché non "importa da URL":_ le pagine BNI caricano i membri via JS chiamando un endpoint interno (`/bnicms/v3/...`) che pretende la sessione del browser — replicarlo lato server sarebbe fragile, e un browser headless sul server è sproporzionato per pochi capitoli.

### Changed
- **Concorrenti: riconosciute le agenzie pubblicitarie.** `COMPETITOR_KEYWORDS` ora include "agenzia pubblicitaria", "pubblicitaria", "personal branding" — nella tassonomia BNI molti "Pubblicità & Marketing" sono di fatto concorrenti di Karalisweb. Fotografo/tipografo restano partner (match sulla foglia, non sul prefisso di categoria). Emerso dal capitolo Posidonia, saturo di marketing.
- **Parser telefoni**: riconosce i numeri coi gruppi separati da spazi (es. "+39 392 711 2294").

## [3.35.0] - 2026-07-28

### Added
- **Pitch dedicato per capitolo** ("Come giocartela qui"). Nel dossier di ogni capitolo un blocco che trasforma la composizione in strategia operativa: tema d'apertura dettato dalla persona dominante (Casa / Microturismo / Persona), i 2-3 nomi su cui puntare con il perché, e l'avviso se ci sono concorrenti in aula. Logica in `src/lib/bni/chapter-pitch.ts`, esposta da `/api/bni/chapters`.
- **Pipeline di vendita BNI sul membro.** Pipeline parallela a quella dei lead freddi, con le tappe dettate dal processo reale: `Da avvicinare → 121 richiesto → Preparo referenze → 121 fatto → Offerta inviata → Recall programmato → Consolidato` (`src/lib/bni/bni-stages.ts`). Campi `bniStage` + `nextRecallAt` su `BniMembro`.
  - Nuova tab **Pipeline** in Rete BNI: i membri in colonne per stadio, cliccabili per aprire il Memo 121.
  - Lo stadio si avanza dal **Memo 121** (dove già si lavora sul membro), con data di recall quando si entra nella tappa Recall.
  - **I recall a scadenza risalgono in cima alla Coda 121** (boost di priorità) con la ragione esplicita, e compaiono come KPI "Recall da fare oggi". Nuovo KPI anche per le offerte BNI aperte.

## [3.34.1] - 2026-07-28

### Changed
- **Classificatore BNI: riconosce la finanza agevolata come partner di potere.** Nuova categoria "Finanza agevolata / Bandi e incentivi" (peso 85, tutte e tre le personas): chi fa finanza agevolata sa quali aziende stanno per investire (bandi, incentivi, fondo perduto, credito d'imposta) → intercetta il cliente nel momento in cui ha budget. Segnalato da Alessio su un membro reale (Financial Domina).
- **Consulenza aziendale ora riconosciuta** anche nella forma sostantivo ("consulenza aziendale"), non solo "consulente aziendale": prima questi partner finivano in NEUTRO. Peso alzato 60 → 70. Al primo import di Atlantide questi due tipi erano stati corretti a mano; da ora il riconoscimento è automatico anche per gli altri capitoli.

## [3.34.0] - 2026-07-28

### Added
- **Import massivo dei membri di un capitolo** (`POST /api/bni/membri/import`, dialog "Importa" in Rete BNI). Il collo di bottiglia del modulo BNI non era il matching ma l'anagrafica: in produzione c'era **1 solo membro** e 0 capitoli, quindi coda 121, capitoli e matcher restavano schermate vuote. Ora si incolla la lista e il CRM la interpreta.
  - **Parser tollerante** (`src/lib/bni/member-parser.ts`): riconosce tabulazioni (copia-incolla da Excel), `|`, `;`, trattini lunghi e corti, e il formato `Nome (Professione)`. Estrae da solo telefono ed email dalla riga, scarta intestazioni e titoli, deduplica per nome.
  - **Anteprima obbligatoria**: prima di scrivere sul database mostra cosa ha capito, con la classificazione sui due assi già applicata (partner / clienti / concorrenti) e i duplicati evidenziati. Le righe fuori formato vengono segnalate, non scartate in silenzio.
  - I duplicati vengono **saltati, non sovrascritti**: un import non può cancellare il "chi cerca" raccolto in un 121.
  - Il capitolo viene censito automaticamente come `ANALIZZATO`, così compare subito nella scheda Capitoli.

## [3.33.1] - 2026-07-28

### Fixed
- **Ripristinata la mail di nurturing social (T6).** Il deploy della 3.33.0 ha portato in produzione un rewrite più vecchio di `opt-in-mailer.ts` che non conteneva la mail LinkedIn/Substack introdotta in 3.32.0 → la feature era di fatto sparita. Reinserito il blocco T6 (una tantum, ~30gg dal follow-up, dedup via activity `[Opt-in-NURTURE]`, env `OPTIN_NURTURE_SOCIAL_DAYS`), adattato alla cadenza a follow-up singolo. Verificato: la pausa master resta a monte e continua a gatare anche questo tocco; quota T1 riservata invariata.

## [3.33.0] - 2026-07-27

> **Svolta strategica.** Il cold outreach non porta fatturato: i soldi arrivano dal
> passaparola BNI e dalla riattivazione degli ex-clienti. Questa release sposta il
> baricentro del CRM sul primo dei due motori. Piani: `STRATEGIA-REVENUE-FIRST.md`
> e `PIANO-BNI-ESTREMO.md`.

### Added
- **Buyer persona come fonte unica** (`src/lib/buyer-personas.ts`). Prima la definizione di target viveva in tre tassonomie che si contraddicevano (15 micro-segmenti, cluster Casa/Microturismo/Persona, high/low ticket): un ristorante era segmento attivo nella prima, assente nella seconda e low-ticket nella terza. Ora i 3 cluster **Casa · Microturismo · Persona** sono le personas ufficiali, i micro-segmenti stanno sotto come dettaglio e il tier resta attributo di valore. Campo `buyerPersona` su `Lead` e `BniMembro`.
- **Classificazione dei membri BNI sui due assi** (`src/lib/bni/member-classifier.ts`). Il CRM sapeva fare una domanda sola ("gli vendo?"), che nel BNI copre metà del valore. Ora ogni membro riceve due punteggi indipendenti: `clientScore` (è una mia buyer persona → gli vendo) e `partnerScore` (serve le mie personas → mi porta clienti). Riconosce anche i **concorrenti** (web agency, SMM, SEO) per non fare gaffe in capitolo. Ogni punteggio è accompagnato dalla spiegazione del perché.
- **Coda 121 prioritizzata** (`GET /api/bni/queue`). Ordina chi incontrare adesso combinando il valore del membro (il partner pesa il doppio) con il tempo dall'ultimo incontro: un partner forte che non senti da 8 mesi torna in cima. Nel proprio capitolo chi non ha mai fatto un 121 ha una spinta costante.
- **Memo 121 con matcher di reciprocità** (`src/components/bni/membro-121-panel.tsx`, `GET /api/bni/match`). Campo "chi cerca" su ogni membro; il CRM scorre lead e membri taggati e propone chi regalargli, spiegando su quale campo ha fatto match. Da usare al tavolo, mobile-first.
- **Referenze DATE** (`ReferralGiven`, `/api/bni/referral-given`). Il CRM tracciava solo quelle ricevute: senza misurare cosa si dà non si sa con chi si è in credito. Bilancio dato/ricevuto per membro e complessivo.
- **Dossier capitoli** (`BniChapter`, `GET /api/bni/chapters`). Per ogni capitolo: punteggio di attrattività (partner ×2 + clienti), composizione per persona (detta il pitch), top 5 da intercettare nel libero networking, conteggio concorrenti, modalità e stato visita. Regola: in Sardegna di persona, fuori solo se ibrido.
- **Riclassificazione retroattiva** (`POST /api/bni/classify`). Assegna i due assi ai membri già in archivio. I membri con ruolo deciso a mano (`roleLocked`) non vengono mai sovrascritti.

### Changed
- **Pagina Rete BNI riorganizzata** in quattro viste: Coda 121 (default), Capitoli, Membri, Ultimi 121. Le metriche in alto ora mostrano partner di potere, clienti potenziali, bilancio della reciprocità e "mai fatto un 121".
- **`/api/bni/membri`**: i nuovi membri vengono classificati automaticamente alla creazione, così nascono già prioritizzati.

## [3.32.0] - 2026-07-19

### Added
- **Mail di nurturing social (una tantum).** ~30 giorni dopo il follow-up, ai lead freddi usciti in NURTURING (non disiscritti, non hanno risposto) parte una mail che invita a seguire Alessio su LinkedIn e Substack ("strategie di marketing"). Trasforma i lead persi in pubblico. Dedup via activity `[Opt-in-NURTURE]` (una sola volta per lead), conta nel tetto giornaliero → deliverability invariata. Env `OPTIN_NURTURE_SOCIAL_DAYS` (default 30).

### Fixed
- **Contatore "Approvazione" allineato alla pagina.** Il badge sidebar scartava per errore i lead HOT senza settore (`segment` null): la semantica SQL di `notIn` esclude i NULL. Ora inclusi → il badge combacia col numero della pagina (era 39 vs 40).

## [3.31.0] - 2026-07-19

### Fixed
- **Dashboard "Missione di Oggi" ripristinata.** L'API `/api/dashboard/mission` non restituiva più le liste `videoDaFare` e `followUpPrioritari` (rimosse in un refactoring) → le due sezioni principali erano sempre vuote. Ora vengono ricalcolate (FARE_VIDEO pronti per il video; VIDEO_INVIATO senza risposta).
- **KPI dashboard corretti.** 3 dei 5 riquadri leggevano chiavi inesistenti (`daRegistrare`, `inviati`, `appuntamenti`) → mostravano vuoto. Ora usano le chiavi reali (`fareVideoReady`, `emailInviate`, `callFissate`).
- **Badge "Approvazione" nella sidebar.** Era sempre 0/nascosto (chiave `daApprovare` mai restituita dall'API). Ora l'API la calcola con la STESSA logica della pagina /approvazione (HOT non contattati/approvati, sopra soglia, settore attivo).

### Added
- **Etichette chiare sui contatori.** Sotto ogni numero di Da Analizzare/Hot/Warm/Cold ora compare cosa conta ("non contattati · X con email"), e ogni KPI dashboard ha una descrizione. Chiarisce perché viste diverse mostrano numeri diversi (sono tappe diverse dell'imbuto). Nuovo campo `withEmail` in `/api/leads`.
- **Menu mobile completo.** Nuovo drawer (`mobile-menu.tsx`) con TUTTE le sezioni della sidebar (prima da mobile erano raggiungibili solo 5 voci su ~25): si apre dal pulsante "Menu" della bottom-nav. Config di navigazione ora condivisa (`nav-items.ts`) tra sidebar desktop e menu mobile.

### Changed
- Filtri lead canonici centralizzati in `src/lib/lead-filters.ts` (coda approvazione + "azionabili"), unica fonte di verità per contatori e liste.

## [3.30.0] - 2026-07-19

### Fixed
- **outreach: le mail di primo contatto (T1) non partivano più.** Break-up e follow-up girano prima del T1 e condividono lo stesso tetto giornaliero: il drenaggio dei lead già toccati saturava il cap ogni giorno, lasciando **0 nuovi contatti dal 10 luglio** (venerdì 17: 50 mail inviate, tutte follow-up/break-up, 0 nuove). Diagnosi confermata su DB e log di produzione.

### Added
- **outreach: quota giornaliera riservata ai nuovi contatti.** Il tetto giornaliero (invariato, es. 50) viene ora ripartito: `newReserve` slot sono garantiti alle prime mail (T1), il resto (`maintDailyCap`) va a break-up + follow-up. La manutenzione è plafonata a livello giornaliero così non può più affamare l'acquisizione. La riserva non supera i nuovi lead realmente in coda: se non ci sono nuovi da contattare, la manutenzione riprende l'intero tetto (nessuno spreco di deliverability). Il volume totale/giorno resta invariato.
- Nuova env `OPTIN_NEW_RESERVE_FRAC` (default `0.5` = metà tetto ai nuovi; es. `0.6` = 60% ai nuovi). Log diagnostico `[opt-in] budget=… maintBudget=… newReserve=… pendingNew=…` a ogni run.

## [3.29.0] - 2026-07-18

- feat(outreach): riduce il gap trovati/contattati e collega la verifica ads manuale al testo mail HOT

## [3.28.4] - 2026-06-30

- feat(franchise): esclude anche i domini-piattaforma a sottodomini (krossbooking.com) — match sul website oltre che sul nome

## [3.28.3] - 2026-06-30

- fix(approvazione): contatore mostra il cap impostato (non quello ridotto dal warmup) + warmup esplicitato + nuovo chip 'in coda' (HOT approvati in attesa di invio)

## [3.28.2] - 2026-06-30

- chore(franchise): aggiunge Iperceramica alla lista franchising

## [3.28.1] - 2026-06-30

- feat(outreach): priorità invio — prima gli HOT approvati da Alessio (FIFO), poi i WARM in autonomia riempiono il budget rimasto

## [3.28.0] - 2026-06-30

- feat(outreach): drip per temperatura — HOT (score>=80) richiedono approvazione poi vanno in coda e il sistema li invia diluiti su 07-19 (pacing del cap); WARM (50-79) inviati in autonomia; master-pause + cap come manopola giornaliera; approvazione mette in coda invece di inviare subito

## [3.27.0] - 2026-06-29

- feat(outreach): pausa per settore — escludi settori (es. immobiliare) da coda di approvazione e invii automatici (mail 1/follow-up/break-up) senza scartare i lead; toggle a chip in Impostazioni→Outreach, nota nella coda

## [3.26.0] - 2026-06-29

- feat(outreach): contatore email inviate oggi (T1+follow-up+break-up vs cap, con warmup) nella pagina Approvazione; recover-emails con cooldown anti-ritenta (campo emailCheckedAt) così ogni notte avanza su lead nuovi

## [3.25.0] - 2026-06-29

- feat(target): esclusione automatica franchising/catene — lista marchi deterministica (franchise-brands.ts), blocco all'import in NON_TARGET (no audit), giro retroattivo /api/internal/flag-franchises (con dryRun), rete di sicurezza nella coda Approvazione

## [3.24.2] - 2026-06-29

- feat(approvazione): gestione email mancante — badge 'manca email', pulsante 'Cerca email' on-demand (home+/contatti+varianti) e inserimento manuale; 'Approva e invia' bloccato finché manca un'email valida

## [3.24.1] - 2026-06-29

- fix(approvazione): verifica ads per-piattaforma (confermare Google non marca più Meta) + link 'Verifica' sempre visibile su riga propria (non più nascosto dal badge su mobile)

## [3.24.0] - 2026-06-29

- outreach: mail 1 con fatti verificati dall'audit, niente tono da venditore; video promesso e garantito a chiunque compila il questionario; pulsante Rigenera in Approvazione

## [3.23.1] - 2026-06-29

- feat(approvazione): link diretti a Google Ads Transparency e Meta Ad Library nel Verdetto Ads; fix deploy.sh range diff su ROLLBACK_COMMIT..HEAD

## [3.23.0] - 2026-06-29

- feat(outreach): pipeline v2 — sequenza fredda verso questionario, schermata approvazione, webhook self-assessment a punteggio, filtro Carta, SMTP outreach dedicato

## [3.22.2] - 2026-06-27

- fix(badge): numeretto Follow-up allineato ai richiami email

## [3.22.1] - 2026-06-27

- fix(outreach): scheda Disiscritti in Email Inviate + Follow-up coi richiami email (4gg)

## [3.22.0] - 2026-06-27

### Removed
- **Secondo motore email `workflow-engine` (Step 1/2/3)**: in produzione aveva 0 esecuzioni di sempre pur essendo schedulato. Rimossi libreria, cron, route `/api/leads/[id]/workflow-*`, `/api/settings/workflow-steps`, seed, modelli `WorkflowStep`/`WorkflowExecution` e UI degli step. L'unico motore di outreach resta **opt-in-mailer** (intatto).
- **18 campi `Settings` morti** (mai letti a runtime): `workflowEnabled`, `bookingUrl`, `signatureFrancesca`, `caseStudiesBlock`, `scoreThreshold`, `ghostOfferDays`, `maxCallAttempts`, `followUpDaysLetter`, `emailSubjectFirst/Followup` e gli 8 template `tplFirst*/tplFollowup*`. Rimossi da schema, API e UI; colonne e tabelle droppate dal DB.
- Pagina orfana `/video-da-fare` e documentazione obsoleta `manuale-tecnico-v2-chain.md`.

### Changed
- Scheda Impostazioni **"Workflow" → "Invio Mail"**: ora configura solo l'invio automatico opt-in (nuovo endpoint `/api/settings/outreach-mail`).
- Corretta la copy fuorviante nel flusso video (niente più promesse di "msg 1/2/3 automatici"): il video si segna come inviato e l'invio del link è manuale.

### Added
- `docs/FLUSSO-OUTREACH.md`: descrizione dell'unico flusso outreach + tabella dei cron reali (fonte di verità).

## [3.21.0] - 2026-06-22

### Added
- **Rete BNI**: nuovo modulo per tracciare i 121 (incontri uno-a-uno) con i membri dei capitoli e le opportunità che ne derivano — interesse diretto del membro e referenze ricevute.
- Modelli `BniMembro` e `OneToOne`; nuovo stato pipeline `BNI_DA_LAVORARE` e campi `Lead` (`bniOriginType`, `referralNeed`, `referredByMembroId`, `oneToOneId`, `source="bni"`).
- Registrazione 121 (`POST /api/bni/one-to-one`): genera in automatico i lead in pipeline (referenze + eventuale interesse del membro), con creazione membro al volo e referenze multiple, in transazione.
- Pagina **Rete BNI** con metriche (121 del mese/totali, referenze ricevute, membri interessati, clienti da BNI, opportunità aperte, membri da ricoltivare), lista membri con valore generato e timeline degli ultimi 121.
- Voce "Rete BNI" in sidebar, command palette e header mobile; badge "opportunità BNI da lavorare". Lo stato `BNI_DA_LAVORARE` resta fuori dai cron di outreach a freddo.

## [3.20.3] - 2026-06-21

- chore(lead): pulizia codice morto messaging-hub dopo rimozione composer

## [3.20.2] - 2026-06-21

- feat(lead): rimosso blocco 'Componi Messaggio' dalla tab Messaggi (vecchio sistema; primo contatto ora automatico via opt-in)

## [3.20.1] - 2026-06-21

- feat(analisi): i lead già contattati via mail escono da Da Analizzare/Hot/Warm/Cold (viste + contatori)

## [3.20.0] - 2026-06-21

- feat(workflow): menu allineato al flusso (Email Inviate→Follow-up→Fare Video→Video Inviati→Video Visti→Telefonate), pagina Video Visti, azioni cambio stato nel registro, rimosso LinkedIn

## [3.19.1] - 2026-06-21

- feat(registro): mostra oggetto + testo completo realmente inviato per ogni mail opt-in

## [3.19.0] - 2026-06-21

- feat(registro): registro email outreach (inviate/follow-up/risposte/archiviati) + uscita automatica dopo X giorni dal follow-up senza risposta

## [3.18.2] - 2026-06-21

- fix(opt-in-mailer): invio in background (202) per non bloccare la richiesta su batch lunghi

## [3.18.1] - 2026-06-21

- feat(deliverability): List-Unsubscribe one-click (RFC 8058) + endpoint POST + fix URL landing redirect

## [3.18.0] - 2026-06-21

### 🤖 Added — Automazione Outreach Opt-in

- **Email AI personalizzata** (`opt-in-mailer.ts` + `gemini-outreach-email.ts`): invia una mail di primo contatto scritta da Gemini con un "gancio" concreto e VERO estratto dai dati reali dell'azienda (recensioni Google, rating, testo del sito). Niente testo generico.
- **Raccolta email automatica** (`email-finder.ts`): durante l'audit il sistema cerca l'indirizzo di contatto nella homepage e, come fallback, nella pagina `/contatti`; preferisce email sullo stesso dominio.
- **Follow-up automatico**: se il prospect non risponde entro N giorni (default 4), invia un promemoria gentile con oggetto `Re: <oggetto-originale>`.
- **Oggetti a rotazione**: lista configurabile in Impostazioni → Workflow (un oggetto per riga, `{azienda}` come placeholder); il sistema li ruota ad ogni invio per migliorare la deliverability.
- **Istruzioni AI modificabili**: il prompt che genera il testo è editabile da Impostazioni senza toccare il codice.
- **Partenza morbida del dominio (warmup)**: nei primi 14 giorni il tetto giornaliero si alza automaticamente (5 → 10 → 20 → cap configurato) per proteggere la reputazione del dominio.
- **Report giornaliero** (`daily-report.ts` + `/api/cron/daily-report`): ogni mattina alle 6:00 arriva via email un riepilogo — opt-in inviati, follow-up, risposte, visualizzazioni video, nuovi lead, lead caldi da sentire subito.
- **Scheduler online via GitHub Actions** (`.github/workflows/cron.yml`): nessun SSH necessario per eseguire i cron job; include dispatch manuali (`manual:all`, `manual:<nome>`) per forzare l'esecuzione dalla GitHub UI.

### 🔧 Changed

- `prisma` + `@prisma/client` allineati a `7.8.0` (fix mismatch file wasm che rompeva `prisma generate` in deploy).
- Remote GitHub passato a SSH con chiave dedicata (`id_ed25519_crm_karalisweb`) per push dei file `.github/workflows/` senza richiedere scope `workflow` nel PAT.

### 📚 Docs

- GUIDA_UTENTE.md: aggiunta sezione 19 "Automazione email opt-in e report mattutino".
- TECHNICAL-DOCS.md: nuovi cron routes, lib files, schema fields, sezione GitHub Actions scheduler.

## [3.17.0] - 2026-06-16

Release di **stabilizzazione e sicurezza pre-lancio** (branch `fix/pre-lancio-sicurezza-ux`).
Consolida l'hardening di sicurezza, le correzioni mobile/UX, il deploy resiliente
e la documentazione.

### 🔐 Security
- **SSRF — difesa centralizzata**: nuovo helper `safeFetch` (`src/lib/safe-fetch.ts`)
  che valida l'URL con risoluzione DNS (`assertPublicUrl`) e segue i redirect in modo
  manuale **rivalidando ogni hop**, chiudendo il bypass "sito pubblico → 301 → IP interno".
  Applicato a tutti i 12 punti che scaricano URL esterni (audit, blog, sitemap/robots,
  landing ads, estrazione pagine, analisi Gemini, import manuale, batch).
- **2FA server-side non aggirabile**: OTP verificato dentro `authorize()`; codici a 6 cifre
  hashati a riposo, monouso, con scadenza e limite tentativi.
- **Anti-brute-force** sul login (rate limit per IP) e **anti-enumeration** degli utenti.
- **Autorizzazione in profondità**: nuovi `requireSession`/`requireAdmin` (`src/lib/api-auth.ts`)
  come seconda barriera oltre al middleware, con **rate limit per-utente** su ricerche,
  audit e analisi Gemini (anti cost-DoS).
- **Lockdown endpoint cron/internal**: fail-closed su `CRON_SECRET` con confronto a tempo costante.
- **Content-Security-Policy** aggiunta in `next.config.ts`; `images.remotePatterns` ristretto
  a un'allowlist (rimosso `hostname: "**"`, che era un open-proxy).
- **Anti-relay email** e **CORS** del tracking video-view corretti.
- **Dipendenze aggiornate**: Next.js `16.1.1 → 16.2.9` (advisory middleware / SSRF /
  request smuggling), `jspdf 4.2.1`, `undici 7.28.0`, `form-data 4.0.6`. `npm audit`
  runtime: **0 critical, 0 high** (9 moderate residue, build-time).
- **Bonifica segreti**: rimossa la password root VPS in chiaro dai documenti; aggiunto
  il runbook `SICUREZZA-ROTAZIONE-SEGRETI.md`.

### 🚀 Changed
- **Deploy a prova di errore**: rollback automatico, health-check post-deploy, gate sulle
  variabili d'ambiente obbligatorie, backup DB pre-migrazione, pipeline CI.

### 📱 Fixed (Mobile / UX)
- `viewport-fit=cover` per le safe-area del notch.
- Liste di tab scrollabili in orizzontale su schermi stretti.
- Dialog/modali con altezza massima e scroll interno (pulsanti sempre raggiungibili).
- Griglie KPI della dashboard responsive (niente più colonne compresse su mobile).
- Barra dei filtri di stato a scorrimento orizzontale su mobile.
- Tap-target adeguati al tocco nella navigazione mobile.

### 📚 Docs
- Manuale utente consolidato in un'unica fonte (guida in-app allineata a `GUIDA_UTENTE.md`).
- Referenza tecnica (`TECHNICAL-DOCS.md`) aggiornata con la nuova architettura di sicurezza.
- Documenti tecnici/guide obsolete marcate come tali.

## [3.16.0] - 2026-04-14

- Workflow follow-up email automatico (msg 1/2/3A/3B) + script di lettura Tella in batch + fix stop su `respondedAt`

## [3.15.0] - 2026-04-14

- Rimosse le approvazioni manuali + compattati i 5 atti + spostato il punto di dolore nello Step 2

## [3.14.0] - 2026-04-14

- Auto-generazione dello script video in background all'ingresso in `FARE_VIDEO`

## [3.13.0] - 2026-04-14

- feat: notifiche "video visto" configurabili (multi-destinatario per Francesca)

## [3.12.1] - 2026-04-14

- feat(scriptwriter): prompt a atti + canovaccio Tella (intro Cagliari, recensioni, spreco ads, soluzione MSD, chiusura 7 min)

## [3.12.0] - 2026-04-14

- feat(lead): briefing card con recensioni, ads, tracking, errore strategico e tier settore

## [3.13.2] - 2026-04-14

### Bottone "Risincronizza Landing" per landing legacy
Per i lead con landing creata prima della v3.13.1 (senza wpPostId salvato), il sync automatico non funziona. Ora c'e' un bottone per fixarli on-demand.

- Nuova funzione `findLandingPageBySlug(slug)` in `lib/wordpress.ts` (recupera l'ID WP dal slug)
- Nuovo endpoint `POST /api/leads/[id]/resync-landing`: backfill `videoWpPostId` se mancante + push dei dati attuali (video YouTube, punto di dolore, nome) sulla landing
- Nuovo bottone **"Risincronizza"** nella tab Video Outreach → Step 4 (Landing) accanto a "Copia URL"
- `router.refresh()` aggiunto anche dopo `createLanding` per coerenza

**Uso:** se la landing mostra il video sbagliato/vecchio, vai su Video Outreach → Step 4 → clicca "Risincronizza" — pubblichera il video YouTube attualmente impostato nel CRM.

## [3.13.1] - 2026-04-14

### Fix critico: sync video YouTube → landing page WordPress
Problema: modificando il video YouTube nella tab "Video Outreach" la landing page su WordPress continuava a mostrare il vecchio video, e la tab "Informazioni" non si aggiornava.

- Nuovo campo `videoWpPostId` nel modello Lead per tracciare il post WP
- Nuova funzione `updateLandingPage(wpPostId, fields)` in `lib/wordpress.ts` (POST a `/wp/v2/prospect/{id}` con campi ACF)
- `POST /api/leads/[id]/create-landing` ora salva il `wpPostId` restituito da WordPress
- `PATCH /api/leads/[id]` propaga automaticamente le modifiche di `videoYoutubeUrl` e `landingPuntoDolore` al post WordPress (se la landing esiste)
- Errori WordPress non bloccano la PATCH (logged, non throw)
- Step3Content ora chiama `router.refresh()` dopo save/remove → la tab "Informazioni" si aggiorna immediatamente

**Migrazione DB:** I lead con landing gia create prima di questa versione non hanno `videoWpPostId` salvato, quindi il sync automatico non funzionera per loro. Soluzione manuale: ricreare la landing dopo aver eliminato quella vecchia da WordPress.

File modificati:
- `prisma/schema.prisma`
- `src/lib/wordpress.ts`
- `src/app/api/leads/[id]/create-landing/route.ts`
- `src/app/api/leads/[id]/route.ts`
- `src/components/leads/video-outreach-stepper.tsx`

## [3.12.0] - 2026-04-14

### Notifiche video views configurabili (multi-destinatario)
- Le email di notifica "il prospect ha guardato il video" ora supportano piu destinatari
- Nuovo campo `notificationEmails` nel modello `Settings` (CSV di email)
- Nuova sezione "Notifiche Video Views" nelle Impostazioni → Email & Messaggi
- Default: la notifica va sia ad Alessio (`SMTP_USER`) che a Francesca (`consulenza@karalisweb.net`) — configurabile da admin
- File modificati: `prisma/schema.prisma`, `src/lib/email.ts`, `src/app/api/settings/email-messaging/route.ts`, `src/components/settings/email-messaging-config-tab.tsx`

## [3.11.0] - 2026-04-14

### Visibilita risposte WhatsApp per Francesca
- Nuova voce **"Ha Risposto"** nel sidebar (sezione VENDITA) con badge count
- Bottone **"Segna come Ha risposto"** nella pagina dettaglio lead (tab Messaggi) con 3 canali: WhatsApp, Email, Telefono
- Fix pagina `/risposto` che filtrava per uno stage inesistente (`RISPOSTO`), ora usa filtro `respondedAt IS NOT NULL`
- Nuova action `RESPONSE_RECEIVED` nel quick-log API che setta `respondedAt` e `respondedVia` + crea Activity
- Nuovo filtro `responded=true` nella API leads
- Badge count "risposto" aggiunto alla dashboard mission API

### Sync Google Calendar → CRM
- Nuovo lib `src/lib/google-calendar.ts`: client leggero (fetch HTTP, no SDK googleapis) per leggere eventi dal calendario primario
- Nuovo cron endpoint `POST /api/cron/sync-calendar`: ogni 15 min cerca appuntamenti prenotati via appointment scheduling, li matcha con lead nel DB (per email, nome, telefono) e aggiorna lo stage a `CALL_FISSATA`
- Protezione duplicati: skip eventi gia sincronizzati (check eventId nelle notes Activity)
- Richiede configurazione env vars: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`

### File modificati
- `src/app/api/leads/[id]/quick-log/route.ts` — nuova action RESPONSE_RECEIVED
- `src/app/api/leads/route.ts` — filtro `responded=true`
- `src/app/api/dashboard/mission/route.ts` — badge count risposto
- `src/app/(dashboard)/risposto/page.tsx` — fix fetch
- `src/components/layout/sidebar.tsx` — voce "Ha Risposto"
- `src/components/leads/messaging-hub.tsx` — componente ResponseTracker
- `src/lib/google-calendar.ts` — NUOVO: client Google Calendar
- `src/app/api/cron/sync-calendar/route.ts` — NUOVO: cron sync

## [3.10.0] - 2026-04-13

- v3.9.4: nuovo prompt Tella 4 atti + fix messaggi landing + docs

## [3.9.4] - 2026-04-13

### Nuovo prompt Script Tella a 4 atti
- Riscritto completamente il prompt per la generazione dello script video Tella
- Struttura obbligatoria in 4 atti: Rottura del ghiaccio, Scena del crimine, I soldi, La soluzione
- Rimossi: metafore, "mi concede 60 secondi", "siete caduti in una trappola", toni da guru
- Apertura fissa: "Mi chiamo Alessio Loi, sono il fondatore di Karalisweb."
- Durata target: 80-90 secondi di parlato
- I dati del prompt ora vengono da campi CRM specifici: sindrome ego, brand score, cliche trovato, debolezza, pain points high, stato Google/Meta Ads
- Route `reading-script` riscritta per alimentare i nuovi placeholder
- File modificati: `src/lib/prompts.ts`, `src/app/api/leads/[id]/reading-script/route.ts`

### Fix aggiornamento messaggi dopo creazione landing page
- I messaggi nella tab Messaggi (Email e WhatsApp) ora si aggiornano automaticamente quando viene creata la landing page
- Prima del fix, il placeholder `[link analisi]` rimaneva anche dopo la creazione della landing
- Aggiunto `landingUrl` come dependency nell'useEffect del MessagingHub
- File modificato: `src/components/leads/messaging-hub.tsx`

## [3.9.3] - 2026-04-11
- Fix flusso pipeline + rimozione Calendly, task LinkedIn/Telefono auto post-workflow

## [3.9.2] - 2026-04-11
- MessagingHub ora usa template da Workflow invece che vecchi template hardcoded

## [3.9.1] - 2026-04-11
- Badge segmento visibile nella scheda lead e nella card lista

## [3.9.0] - 2026-04-11
- Workflow Engine + Micro-segmenti: automazione email/WA 3 step con copy Francesca, toggle auto/manual, segmentazione lead per settore

## [3.8.8] - 2026-03-27
- feat: script video 5 atti - intro, scena crimine, soldi, soluzione, chiusura+contatto

## [3.8.7] - 2026-03-27
- fix: fallback HTTP quando HTTPS va in timeout nell'audit

## [3.8.6] - 2026-03-27
- feat: gestione contatti editabile nella scheda lead

## [3.8.5] - 2026-03-26
- Fare Video: badge stato Script Tella nella lista

## [3.8.4] - 2026-03-26
- Step 2: badge stato separati per 4 Atti e Script Tella

## [3.8.3] - 2026-03-26
- Script Tella: testi reali sito + atti editabili + fix salvataggio

## [3.8.2] - 2026-03-25
- feat: sync ricerche sequenziale — subcluster priority, category order, location order

## [3.8.1] - 2026-03-25
- feat: location con regione dal DB, sync ricerche programmate auto, pulizia CITY_DATA

## [3.8.0] - 2026-03-25
- feat: unifica tab Ricerca con sotto-sezioni Categorie/Location/Programmate

## [3.7.0] - 2026-03-24

### Catena 2 Prompt con Gate Manuali (Major Feature)

Il sistema di analisi AI e generazione script video e stato completamente ridisegnato. Il vecchio prompt singolo (che analizzava il sito E generava lo script, spesso inventando dati) e stato sostituito da una catena a 2 prompt con validazione manuale obbligatoria tra ogni passaggio.

#### Nuovo Flusso (5 Step con Gate)

```
Step 1: Analisi Sito (Prompt 1 "Analista") -> Approva/Modifica/Rigenera
Step 2: Script Video (Prompt 2 "Sceneggiatore") -> Approva/Modifica/Rigenera
Step 3: YouTube URL
Step 4: Landing Page
Step 5: Invio WhatsApp/Email
```

Ogni step **blocca** il successivo finche non completato. Nessuna scorciatoia.

#### Prompt 1 "Analista"
- Ri-scrapa il sito (HTML fresco, non dati cache)
- Analizza brand positioning, cliche, pain points con citazioni ESATTE
- Genera automaticamente **punto di dolore breve** (per WA) e **lungo** (per landing page)
- Output strutturato con severity per ogni pain point

#### Prompt 2 "Sceneggiatore"
- Riceve SOLO l'output approvato del Prompt 1 (non inventa nulla)
- Genera script video a 4 atti (Ghiaccio, Crimine, Soldi, Soluzione)
- Alimenta il problema con metafora, toglie le colpe, presenta la soluzione

#### Editor Prompt nelle Impostazioni
- **Impostazioni > AI**: 2 nuovi editor per Prompt 1 e Prompt 2
- **Pill cliccabili**: inseriscono placeholder (`{{home_text}}`, `{{analyst_output}}`, ecc.) alla posizione del cursore
- **Ripristina Default**: per tornare al prompt originale
- I prompt vecchi (Legacy v3.1) restano disponibili per backward compatibility

#### Stepper Video Outreach (Lead Detail)
- **Nuovo tab "Video Outreach"** nella pagina dettaglio lead
- Stepper verticale a 5 step con stati: bloccato (grigio + lucchetto), attivo (blu + ring), completato (verde + check)
- Ogni step espandibile con contenuto specifico e azioni
- Step 1-2: bottoni Approva / Modifica / Rigenera + Note
- Step 3: input YouTube URL
- Step 4: anteprima punto di dolore + creazione landing
- Step 5: selezione canale WA/Email + invio

#### Pagina Fare Video Rinnovata
- Ogni lead mostra **5 pallini di progresso** (step 1-5)
- Badge "X/5" con step corrente
- Ordinamento: lead con meno step completati in cima
- Click su card apre direttamente il tab Video Outreach

### Nuovi Campi Database (Lead)
- `analystOutput` (Json) — output Prompt 1
- `analystApprovedAt` / `analystApprovedBy` — approvazione Step 1
- `scriptApprovedAt` / `scriptApprovedBy` — approvazione Step 2
- `puntoDoloreBreve` (Text) — versione breve per WhatsApp
- `puntoDoloreLungo` (Text) — versione lunga per landing page

### Nuovi Campi Database (Settings)
- `analystPrompt` (Text) — prompt personalizzato Analista
- `scriptwriterPrompt` (Text) — prompt personalizzato Sceneggiatore

### Nuove API Routes
- `POST /api/leads/[id]/run-analyst` — esegue Prompt 1
- `POST /api/leads/[id]/approve-analyst` — approva/modifica output Prompt 1
- `POST /api/leads/[id]/run-scriptwriter` — esegue Prompt 2 (gate: Step 1 approvato)
- `POST /api/leads/[id]/approve-script` — approva/modifica script (gate: Step 1 approvato)

### Modifiche a Route Esistenti
- `POST /api/leads/[id]/create-landing` — gate check: richiede `scriptApprovedAt`, usa `puntoDoloreLungo`
- `GET/PUT /api/settings/crm` — supporta `analystPrompt` e `scriptwriterPrompt`

### Nuovi File
- `src/lib/prompts-v2.ts` — prompt default + placeholder definitions
- `src/lib/gemini-analyst.ts` — funzione Prompt 1
- `src/lib/gemini-scriptwriter.ts` — funzione Prompt 2
- `src/components/settings/prompt-editor.tsx` — editor con pill cliccabili
- `src/components/leads/video-outreach-stepper.tsx` — stepper a 5 step
- `src/components/leads/video-outreach-stepper-wrapper.tsx` — wrapper client-side

### Backward Compatibility
- Lead gia processati con il vecchio flusso continuano a funzionare
- Tab "Analisi Strategica" resta visibile per reference
- Il campo `geminiAnalysis` e riusato dal Prompt 2 (stesso formato)
- I prompt Legacy v3.1 sono ancora configurabili nelle impostazioni

---

## [3.29.0] - 2026-07-03

- feat(outreach): riduce il gap trovati/contattati e collega la verifica ads manuale al testo mail HOT

- opt-in-mailer: coda WARM ordinata dal lead piu' vecchio (prima non garantiva
  di smaltire l'arretrato cronologicamente, rischio lead mai contattati)
- gemini-outreach-email: la mail HOT approvata ora usa il verdetto ads
  verificato manualmente da Alessio in /approvazione (Google Ads Transparency
  / Meta Ad Library) al posto del solo tag rilevato sul sito, con tono piu'
  assertivo; i WARM restano su rilevamento automatico, senza verifica
  manuale, come richiesto
- approvazione: confermare Google/Meta Ads rigenera subito la bozza cosi'
  il testo riflette davvero la verifica appena fatta
- daily-report: aggiunta riga arretrato mai contattato (warm pronti + hot da
  approvare) per rendere visibile il gap invece di due numeri scollegati
