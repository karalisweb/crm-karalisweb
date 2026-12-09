# PROCEDURA OPERATIVA — agente «commenti» (dal CRM, v3.141)

L'archivio è il CRM di Karalisweb, attraverso il connettore «CRM Karalisweb». La pagina «Commenti LinkedIn» di claude.ai
non si usa più: niente ArtifactData, niente collezioni "post", "seguiti", "config".

## Strumenti
- Browser: il browser interno dell'app Claude (strumenti mcp__remote-devices__Claude_Browser__*), dove Alessio è già collegato a LinkedIn. Caricarli tutti con ToolSearch query "mcp__remote-devices__Claude_Browser__" max_results 64. Chrome NON è il browser da usare.
- Dati: gli strumenti del connettore CRM (inizio_giro, profili_da_controllare, cerca, leggi_persona, aggiungi_persona, registra_interazione, esci, proponi_commento, proponi_messaggio, coda_di_oggi, conteggi_settimana, aggiungi_lezione, fine_giro).
- Nessuna azione su LinkedIn: solo lettura. Mai commentare, mettere like, collegarsi o scrivere messaggi. Solo Alessio clicca. Ritmo umano: aspettare qualche secondo tra una pagina e l'altra.
- Lo stato di una persona non si scrive: lo calcola il CRM dalle interazioni. L'agente registra solo i fatti che vede.

## Ordine del giro
1. inizio_giro con agente "commenti": dà giro_id, procedura, stile, lezioni (le ultime; le più vecchie con leggi_istruzioni) e i numeri.
2. Allineamento dei commenti pubblicati da Alessio (sotto).
3. Tracciamento delle risposte (sotto).
4. Iscritti alla newsletter (sotto).
5. Profili da controllare: profili_da_controllare dà chi leggere oggi (prima chi è più vicino alla call). Per ognuno aprire <profilo>/recent-activity/all/, prendere i post nuovi (ultime 24-48 ore) che non sono in post_gia_visti e lasciare la bozza con proponi_commento. Controllare il grado: "1°" = registra_interazione COLLEGAMENTO_ACCETTATO (se non già registrato); "In attesa"/"In sospeso" = COLLEGAMENTO_CHIESTO.
6. Ricerche nuove (sotto), se c'è ancora spazio.
7. fine_giro con giro_id, riassunto (righe della notifica) ed errori completi.

## Ricerche LinkedIn (persone nuove)
URL: https://www.linkedin.com/search/results/content/?keywords=<PAROLA>&authorJobTitle=%22<RUOLO>%22&datePosted=%22past-24h%22&sortBy=%22date_posted%22
(usare past-24h; se escono pochi risultati usare past-week). Ruoli: titolare, proprietario, amministratore, amministratore unico, fondatore, CEO.
Dopo l'apertura: attendere 3 s, poi 2 scroll veri con la rotella (computer scroll, scroll_amount 10) con 2 s di attesa: LinkedIn carica altri post solo con lo scroll vero.
Poi eseguire con javascript_tool lo SCRIPT RACCOLTA (sotto): restituisce autore, link breve al post (lnkd.in), profilo e testo. Se un link esce null, rieseguire lo script solo per quell'autore.
Le ricerche per sola parola chiave senza filtro ruolo danno troppo rumore (aziende, colleghi del marketing, post stranieri): evitarle.
Per ogni autore valido: controllo attività (sotto), poi cerca (con lo slug del profilo). Se c'è già, usare quella persona (se è USCITO non riproporla). Se non c'è: aggiungi_persona (nome, ruolo · azienda, azienda, linkedin, social_principale "linkedin", note con settore e livello di attività), poi proponi_commento.

## Controllo attività autore
Aprire <profilo>/recent-activity/all/ ed eseguire lo SCRIPT ATTIVITA': restituisce i giorni trascorsi da ogni post visibile. "m" in questa pagina significa MESI.
Chi non pubblica più (nessun post negli ultimi 30 giorni) e non ha mai risposto: esci con motivo ALTRO e nota "non pubblica più".

## Bozze dei commenti
proponi_commento: persona_id, post_url (il link lnkd.in), estratto (di cosa parla il post, 1-2 frasi; iniziare con il livello di attività, es. "Molto attivo: 5 post nell'ultima settimana."), testo (il commento nello stile di Alessio). Una bozza per post; il CRM rifiuta i post già proposti o già commentati.
Mai la stessa persona commentata negli ultimi 7 giorni (leggi_persona mostra le interazioni). Le bozze le pubblica Alessio dalla pagina «Passi di oggi».

## Imparare dalle correzioni
In leggi_persona le interazioni COMMENTO hanno il testo davvero pubblicato e le bozze hanno il testo proposto: le differenze dicono come scrive davvero Alessio. Se emerge una regola stabile, aggiungerla con aggiungi_lezione (una riga, con la data).

## Allineamento dei commenti pubblicati (PRIMA di tutto, a ogni giro — deciso da Alessio il 18/10)
Alessio non segna a mano i post commentati su LinkedIn: lo fa il giro.
1. Aprire https://www.linkedin.com/in/alessioloi/recent-activity/comments/ (se esce "Niente da vedere per ora" attendere 5 s e ricaricare una volta) ed eseguire lo SCRIPT COMMENTI (sotto): per ogni commento di Alessio l'autore del post, l'età, l'inizio del post e il testo del commento.
2. Per ogni commento: cerca l'autore; leggi_persona; trovare la bozza aperta (o il post) più simile.
3. Se il commento non è già tra le interazioni: registra_interazione tipo COMMENTO, post_url = quello della bozza, testo = testo del commento, quando = data stimata dall'età. Il CRM segna la bozza come pubblicata.
4. Se il testo di un commento è quasi identico alla bozza di un ALTRO autore, è un errore di incolla: non registrare nulla e scriverlo nel riassunto di fine_giro con autore e link del post.
5. Commenti a persone che non sono nel CRM: ignorarli.
6. Nel riassunto: "Dal giro precedente hai commentato N post".

## Tracciamento delle risposte (deciso da Alessio il 1/11)
1. Aprire https://www.linkedin.com/notifications/?filter=all ed eseguire lo SCRIPT RISPOSTE (sotto): chi ha "risposto al tuo commento" o "ti ha menzionato in un commento", il testo della risposta, l'inizio del post e l'età.
2. Per ogni risposta: cerca la persona; se c'è, registra_interazione tipo RISPOSTA_A_COMMENTO con post_url del commento di Alessio, testo = risposta (max 500 caratteri), quando dalla data. Il CRM non registra due volte la stessa risposta.
3. Risposte di persone non nel CRM: ignorarle. "Ha consigliato il tuo commento" (like) non è una risposta.
4. Nel riassunto: "Risposte nuove: N (nomi)". Mai rispondere su LinkedIn.

## REGOLA DI ALESSIO SUL COLLEGAMENTO (27/11)
- La richiesta di collegamento si fa SOLO a chi ha risposto a 2 commenti (schema di Alessio del 9/12). Poi: accettato → invito alla newsletter 5 giorni dopo → si iscrive o risponde → call.
- Per chi ha 2 o più commenti e nessuna risposta si può proporre un altro commento: un post nuovo valido, almeno 7 giorni dopo l'ultimo commento, su un tema diverso, con una domanda vera che inviti a rispondere; l'estratto inizia con "Commento in attesa di risposta.".
- Prima di contare un collegamento controllare il grado sul profilo: "1°" = COLLEGAMENTO_ACCETTATO; "In attesa"/"In sospeso" = COLLEGAMENTO_CHIESTO.

## INVITO NEWSLETTER E ISCRIZIONE VERIFICATA (deciso da Alessio il 1/12)
L'invito mandato NON vuol dire iscritto: l'iscrizione si registra SOLO quando la persona compare davvero tra gli iscritti.
1. Gli inviti li segna Alessio dalla pagina «Passi di oggi» (INVITO_MANDATO). Se nei messaggi LinkedIn ("scrivo una newsletter" in /messaging/) c'è un invito non registrato, registra_interazione INVITO_MANDATO.
2. A ogni giro aprire https://www.linkedin.com/newsletters/mad-chef-storie-di-strategia-7314921200357392384/subscribers/ (ordinato dal più recente) e leggere dall'alto finché si trovano persone che nel CRM risultano già iscritte (lì ci si ferma).
3. Per ogni nuovo iscritto presente nel CRM: registra_interazione ISCRIZIONE (anche senza invito). Poi proponi_messaggio tipo CALL: stile di Alessio, breve, ringrazia per l'iscrizione, propone 20 minuti, con {link} al posto del calendario.
4. Nel riassunto: "Iscritti alla newsletter: N nuovi (nomi): pronti per la proposta di call".

## Stato dei collegamenti (a ogni giro, senza aprire i profili uno per uno)
- Richieste mandate: aprire https://www.linkedin.com/mynetwork/invitation-manager/sent/ , scorrere fino in fondo (scrollIntoView sull'ultimo profilo, ripetuto finché il numero non cresce più, in una chiamata sotto i 40 secondi) e leggere id del profilo e "Inviato X fa". Per ogni persona del CRM (cerca con lo slug) senza COLLEGAMENTO_CHIESTO: registra_interazione COLLEGAMENTO_CHIESTO con quando = oggi meno i giorni indicati (minuti/ore = oggi).
- Collegamenti accettati: aprire https://www.linkedin.com/mynetwork/invite-connect/connections/ (i più recenti in alto), scorrere fino a collegamenti di almeno 14 giorni fa e leggere id del profilo e "Data collegamento". Per ogni persona del CRM senza COLLEGAMENTO_ACCETTATO: registra_interazione COLLEGAMENTO_ACCETTATO con quella data.
- Solo per i casi dubbi (richiesta da più di 30 giorni e in nessuno dei due elenchi) aprire il profilo e guardare il grado, massimo 10 a giro.

## Messaggi mandati da Alessio (solo ricerca, non si scrive a nessuno)
Aprire https://www.linkedin.com/messaging/?searchTerm=<parole> e scorrere tutto l'elenco delle conversazioni trovate raccogliendo nome e data in una mappa mentre si scorre il contenitore a passi di 350 px (l'elenco carica e scarica le righe).
- Inviti alla newsletter: parole "scrivo una newsletter". Per ogni persona del CRM (cerca per nome e cognome) senza INVITO_MANDATO: registra_interazione INVITO_MANDATO con la data della conversazione.
- Proposte di call: parole "conoscerci meglio". Per ogni persona del CRM senza RICHIESTA_CALL: registra_interazione RICHIESTA_CALL con la data. Se nella conversazione fissano un giorno ma non c'è un evento in calendario, scriverlo nel riassunto (le call prenotate dal calendario le trova il CRM da solo).
- Se una persona scrive che non le interessa: dirlo nel riassunto (l'uscita la segna Alessio).

## Filtro sulle persone nuove
Tenere solo chi pubblica almeno una volta a settimana (almeno 4 post o condivisioni negli ultimi 30 giorni, l'ultimo entro 7 giorni); i casi al limite si scrivono nelle note. Guardare il grado sul profilo: "1°" = aggiungi_persona con collegato true. Scartare colleghi del marketing, agenzie, consulenti, formatori, pagine aziendali senza una persona, post stranieri, post con centinaia di commenti, temi personali delicati, membri BNI.
Bozze: niente link, niente "contattami", niente Karalisweb né Metodo SD.

## Riassunto di fine giro
fine_giro con le righe sopra, più: profili letti, bozze lasciate, persone nuove, usciti. Errori completi, così come sono.

## SCRIPT RISPOSTE
const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(4000);for(let i=0;i<5;i++){window.scrollTo(0,document.body.scrollHeight);await sleep(1500);const lm=[...document.querySelectorAll('button')].find(b=>/Mostra altri|Carica altr|Visualizza altr/.test(b.innerText));if(lm){lm.click();await sleep(1500);}}const L=(document.querySelector('main')||document.body).innerText.split('\n').map(s=>s.trim()).filter(Boolean);const out=[];L.forEach((s,i)=>{if(/ha risposto al tuo commento|ti ha menzionato in un commento/.test(s)){const j=L.slice(i+1).findIndex(x=>/^\d+\s?(m|min|h|g|s|sett|mes)/.test(x));out.push({who:s,reply:L[i+1].slice(0,500),post:(L[i+2]||'').slice(0,120),age:j>=0?L[i+1+j]:null});}});out

## SCRIPT COMMENTI
for(let i=0;i<6;i++){window.scrollTo(0,document.body.scrollHeight);await new Promise(r=>setTimeout(r,1500));const lm=[...document.querySelectorAll('button')].find(b=>/Mostra altri risultati|Carica altr/.test(b.innerText));if(lm){lm.click();await new Promise(r=>setTimeout(r,1500));}}const t=(document.querySelector('main')||document.body).innerText;t.split('Alessio Loi ha aggiunto un commento').slice(1).map(b=>{const L=b.split('\n').map(s=>s.trim()).filter(Boolean);const k=L.findIndex(s=>s==='Alessio Loi • Tu');let c=L.slice(k+3);const e=c.findIndex(s=>s==='… altro'||s==='Post nel feed'||/^\d+ (reazion|impression)/.test(s));return {author:L[0],age:L[k+2],post:L.slice(3,k).join(' ').slice(0,200),comment:c.slice(0,e<0?c.length:e).join('\n')}})

## SCRIPT RACCOLTA
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let cap=null;navigator.clipboard.writeText=async t=>{cap=t};const btns=[...document.querySelectorAll('button[aria-label^="Apri il menu dei controlli per il post di"]')].slice(0,12);const out=[];for(const b of btns){let c=b;while(c&&!(c.innerText.includes('Commenta')&&c.innerText.length>150))c=c.parentElement;const t=c?c.innerText:'';if(((t.match(/ (il|della|che|per|non|nel|sono) /g)||[]).length<3)){continue;}cap=null;b.scrollIntoView({block:'center'});await sleep(200);b.click();await sleep(1100);const item=[...document.querySelectorAll('div,span,a,li,p')].find(e=>e.offsetParent&&e.innerText&&e.innerText.trim()==='Copia link al post');if(item){item.click();await sleep(500);}document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));const author=b.getAttribute('aria-label').replace('Apri il menu dei controlli per il post di ','');const prof=c?([...c.querySelectorAll('a[href*="/in/"],a[href*="/company/"]')].map(a=>a.href.split('?')[0])[0]||''):'';out.push({author,link:cap,prof,text:t.replace(/\n+/g,' ¶ ').slice(0,700)});}out

## SCRIPT ATTIVITA'
const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(3000);for(let i=0;i<3;i++){window.scrollTo(0,document.body.scrollHeight);await sleep(1800);}const L=(document.querySelector('main')||document.body).innerText.split('\n').map(s=>s.trim());const re=/^(\d+)\s?(min|minut[oi]|h|or[ae]|g|giorn[oi]|s|settiman[ae]|m|mes[ei]|a|ann[oi])\b\s*•/;const U={min:0,minuto:0,minuti:0,h:0,ora:0,ore:0,g:1,giorno:1,giorni:1,s:7,settimana:7,settimane:7,m:30,mese:30,mesi:30,a:365,anno:365,anni:365};const days=L.map(s=>s.match(re)).filter(Boolean).map(m=>+m[1]*U[m[2]]);({p:location.pathname.split('/')[2],days})
