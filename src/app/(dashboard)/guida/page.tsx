"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  ChevronDown,
  ChevronUp,
  BookOpen,
  Search,
  Video,
  Send,
  BarChart3,
  MessageCircle,
  Zap,
  AlertTriangle,
  CalendarCheck,
  Handshake,
  Bot,
  ListChecks,
} from "lucide-react";

function Section({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <Card>
      <button
        className="w-full p-4 flex items-center justify-between text-left"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <span className="font-semibold">{title}</span>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
      {open && (
        <CardContent className="pt-0 pb-4 px-4">
          <div className="space-y-4 text-sm leading-relaxed">{children}</div>
        </CardContent>
      )}
    </Card>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
        {n}
      </div>
      <div className="flex-1 pt-0.5">{children}</div>
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex gap-2">
      <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
      <div className="text-sm">{children}</div>
    </div>
  );
}

export default function GuidaPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Guida</h1>
        <p className="text-sm text-muted-foreground">
          Workflow quotidiano e come usare il CRM
        </p>
      </div>

      <div className="space-y-3">
        {/* v3.139: acquisizione fuori BNI */}
        <Section title="Sviluppo BNI: 121 → referenze → call" icon={Handshake}>
          <p className="text-sm text-muted-foreground">
            Una pagina sola, <strong>Sviluppo BNI</strong> nel menu. In alto le fasi con i numeri (in oro dove tocca a te), sotto i 4 passi.
          </p>
          <Step n={1}><strong>Chiedi il 121</strong>: i membri di altri capitoli che il CRM ha trovato, con il messaggio pronto. «Copia il messaggio» o «Apri WhatsApp», poi «121 chiesto». Chi non risponde in 72 ore: «Copia il follow-up» e «Follow-up mandato». Quando fissate il giorno lo scrivi in «Aspetto risposta» (o arriva dal calendario). I nuovi 121 ripartono a gennaio.</Step>
          <Step n={2}><strong>Fai il 121</strong>: quelli in programma, dal più vicino. «Cosa chiedergli» ti ricorda chi chiedere, in ordine: chi lavora nel digitale, chi lavora con tante aziende, aziende come i tuoi casi studio, aziende di casa, turismo e benessere. Dopo: «121 fatto».</Step>
          <Step n={3}><strong>Segna le referenze</strong>: per ogni 121 fatto, «Aggiungi referenza» con nome, azienda e telefono (l&apos;azienda entra nel CRM come opportunità BNI). «Nessuna» se non ti ha passato niente, «Finito» quando le hai segnate tutte.</Step>
          <Step n={4}><strong>Contatta la referenza</strong>: «Copia il messaggio» (dice chi te l&apos;ha passata), «Contattata», poi «Call fissata» e «È cliente» (o «Non interessata»). Motore 121, capitoli e rubrica sono in «Tutto il resto».</Step>
        </Section>

        <Section title="Outreach a freddo: Sviluppo LinkedIn" icon={ListChecks} defaultOpen={true}>
          <p>
            Fuori da BNI il CRM ti accompagna da una persona trovata fino alla call. <strong>Sui social clicchi solo tu</strong>
            (commenti, segui, collegamenti, messaggi); il CRM conta, ricorda e ti dice cosa fare. La pagina è <strong>Sviluppo
            LinkedIn</strong>, nel menu OUTREACH A FREDDO. Le persone BNI restano nelle loro pagine.
          </p>
          <Step n={1}><strong>Il percorso di ogni persona su LinkedIn</strong> (il tuo schema del 9/12): la pagina Commenti LinkedIn ti dice chi commentare → commenti finché risponde 2 volte → chiedi il collegamento (senza nota) → quando accetta, 5 giorni dopo lo inviti alla newsletter Mad Chef → se si iscrive o risponde al messaggio, richiesta di call con il link al calendario → call conoscitiva. Su Facebook e Instagram: 2 commenti → invito al blog → 2 risposte o risposta all&apos;invito → call.</Step>
          <Step n={2}><strong>La pagina</strong> (v3.157): in alto le fasi con i numeri; si apre su «Tocca a te», nell&apos;ordine collegamento, newsletter, call. Ogni persona mostra quante volte ti ha risposto e le tre tappe con la data (collegamento chiesto e accettato, newsletter invitato e iscritto, call proposta e fissata). Sotto ci sono i pulsanti: copi il testo, lo mandi tu su LinkedIn, premi il pulsante. In ogni gruppo leggi <strong>cosa fai tu</strong> e <strong>chi controlla</strong>.</Step>
          <Step n={3}><strong>Aspettano una sua risposta</strong>: quando accetta, si iscrive, risponde, prenota o fai la call, lo segni in <strong>Altro</strong>. Risposte ai commenti, collegamenti accettati, iscritti e risposte in chat li legge Claude ogni mattina; nel CRM arrivano con le copie delle 7:30 e delle 21:30. Le call prenotate dal calendario le trova il CRM da solo. Call fatta con un bisogno: si apre la trattativa. 4 settimane senza nessun segno suo: esce da solo. Ogni voce ha <strong>Esci</strong> con il motivo.</Step>
          <Step n={4}><strong>Riscrivi</strong>: chi non prenota entro 5 giorni dalla richiesta di call torna in «Tocca a te» con un messaggio pronto. Copialo, mandalo e premi «Ho riscritto». Si fa una volta sola; poi ha 14 giorni per rispondere. Se invece ti risponde in chat, in <strong>Altro</strong> scrivi cosa ha detto e, se vuole, da quando risentirvi: torna qui quel giorno.</Step>
          <Step n={5}><strong>Quando sei via</strong>: scrivi le date in «Tutto il resto → Testi e limiti». In quei giorni nessuno esce per silenzio. Al rientro, per una settimana, trovi 10 persone da cui ripartire; «Mostra tutti» apre le altre.</Step>
          <Step n={6}><strong>Il contatore</strong> in alto: richieste di call della settimana su 10, risposte, call fissate, call fatte. Lo trovi anche nella mail delle 6, dove i primi messaggi alle aziende hanno una riga a parte e i passi di ieri comprendono i commenti fatti nell&apos;artifact Commenti LinkedIn. Se un giro automatico ieri non è partito, la mail lo dice in cima.</Step>
          <Tip>I testi fissi (invito newsletter, richiesta di call, link al calendario) e i minuti al giorno si cambiano in fondo alla pagina, in <strong>Testi e limiti</strong>. Le persone nuove, finché l&apos;agente Ricerca non è acceso, le aggiungi tu in <strong>Aggiungi una persona</strong>.</Tip>
          <Tip>Su LinkedIn: commenti finché risponde 2 volte, poi chiedi il collegamento; quando accetta, 5 giorni dopo lo inviti alla newsletter; se si iscrive o risponde al messaggio, lo inviti a una call. Chi è già collegato salta il collegamento; chi si iscrive ma non è collegato va prima in «Chiedi il collegamento». L&apos;agente di claude.ai lavora nel CRM con il <strong>connettore</strong> (Collegamento con Claude, in fondo a Sviluppo LinkedIn): legge, scrive bozze e risposte, ma non clicca mai al posto tuo.</Tip>
        </Section>

        {/* v3.143: schede azienda */}
        <Section title="Outreach a freddo: Aziende" icon={ListChecks}>
          <p>
            Una scheda per ogni azienda simile ai tuoi casi studio. Gli agenti la riempiono (dalla Fase 2), tu approvi, clicchi
            e mandi. Lo stato lo calcola il CRM: non si scrive mai a mano. La pagina è <strong>Aziende</strong>, nel menu OUTREACH A FREDDO.
          </p>
          <Step n={1}><strong>Prima di tutto</strong>: in fondo alla pagina, «Cosa hanno risolto i casi studio». Per ogni caso scrivi i difetti che hai risolto, la soluzione (cosa cambiare nel sito) e il risultato con il numero. Un difetto vale solo se è lì.</Step>
          <Step n={2}><strong>Trovata → Analizzata</strong>: osservazioni con la pagina da cui vengono e la data, il difetto in una frase, abbinato a un difetto risolto, e la soluzione su misura per il suo sito. Nessun difetto valido: si scarta con il motivo. L&apos;Analista (in prova) legge il sito e propone tutto questo con la frase copiata dal sito.</Step>
          <Step n={3}><strong>Il titolare</strong>: nome e fonti. Due pagine diverse che dicono lo stesso nome → trovato; una sola → «da verificare», guardi tu il profilo e confermi. Il CRM lo cerca sul sito (anche nelle pagine privacy e note legali), su Google, su LinkedIn e nei siti della Camera di Commercio partendo dalla partita IVA scritta sul sito. Nello stesso giro prende l&apos;indirizzo email: dal sito, se no da Google, ma solo uno con il dominio dell&apos;azienda. Le aziende scartate prima perché chi decide non si trovava, senza email, si riprovano una volta con questa ricerca. Anche per le aziende che aspettano il tuo sì senza un nome il CRM cerca chi decide: se ha una fonte sola trovi <strong>È lui</strong> e <strong>Non è lui</strong> sopra il sì, guardi il profilo e scegli.</Step>
          <Step n={4}><strong>Sì o no</strong>: con il sì il titolare entra nel CRM. Il CRM legge da solo i suoi post ogni mattina e toglie le pagine che non sono sue. Se ha pubblicato nell&apos;ultimo mese trovi i <strong>commenti pronti</strong>; se non c&apos;è niente da commentare l&apos;azienda non sta nella tua lista. Se non pubblica da un mese, o se dopo 7 giorni dal tuo commento non ha risposto, si passa al messaggio. Con il titolare su LinkedIn va in <strong>Da scrivere in privato</strong>: il messaggio lo scrive il CRM (il problema, come si risolve e, se i social sono fermi, 3 idee di post), lo mandi tu (prima il collegamento) e premi <strong>Messaggio mandato</strong>. «Un altro» lo fa riscrivere. Se chi decide non è su LinkedIn va in <strong>Da scrivere per mail</strong>: il CRM ti scrive una mail con i difetti provati (fino a 3) e come si risolvono, tu la correggi, premi <strong>Apri nella posta</strong>, la mandi e premi <strong>Mail mandata</strong>. Senza un indirizzo email resta il messaggio in privato su Instagram; senza neanche quello va «via BNI». Se la pagina trovata non è la loro premi <strong>Pagina sbagliata</strong> e incolla quella giusta; se su quel social non ci sono, <strong>Non ce l&apos;ha</strong>. In <strong>Perché contattarla</strong> ogni problema dice cosa succede al cliente e come lo risolviamo. Ogni commento pronto ha <strong>Apri</strong> (il post) e <strong>Copia</strong> (il commento); lo incolli tu e premi <strong>Ho commentato</strong>. Seguirlo e mettere mi piace lo fai sempre, non si segna. Al primo suo segno: il messaggio con il difetto, il caso simile e il link al calendario. Niente offerte gratuite.</Step>
          <Tip>Cosa fa il CRM da solo, ogni ora nei feriali: trova le aziende simili ai casi studio (1), il titolare (2: se non si trova ma l&apos;azienda è su Facebook o Instagram si scalda la pagina dell&apos;azienda; se manca anche quella, l&apos;azienda esce) e il problema più concreto del sito (3). Tu dici sì o no (4), lo scaldi con mi piace e commenti, suoi o dell&apos;azienda (5: è nella stessa lista delle altre persone da commentare) e mandi il messaggio (6: il CRM te lo prepara al suo primo segno). Il CRM non approva e non manda niente da solo. La bacheca in Aziende mostra ogni azienda in una sola colonna.</Tip>
          <Tip>Le schede scartate non si cancellano: restano con il motivo, così non tornano e i motivi si contano.</Tip>
          <Tip>Un&apos;azienda che non vuoi più seguire: prima del sì premi <strong>No</strong>; dopo il sì (da scaldare, mail, messaggio privato, ha risposto, messaggio mandato) premi <strong>Togli dalla lista</strong> in fondo a «Tocca a te». Esce da Oggi, il CRM non le prepara più niente e la ritrovi in «Tutto il resto», tra le chiuse.</Tip>
        </Section>

        {/* SEZIONE 0: Squadra di agenti (v3.44) */}
        <Section title="Il motore 121 (come si lavora da ottobre 2026)" icon={Handshake}>
          <p>
            Il 121 è il centro di tutto. I membri BNI sono <strong>partner, non clienti</strong>: al primo 121 non si
            vende, si dà (contatti da segnalare) e si chiede (presentazioni). Si vende solo ai contatti che i membri ti
            presentano. <strong>Niente contatto a freddo</strong>: un&apos;azienda va avanti solo se qualcuno della tua
            rete fa da ponte.
          </p>
          <Step n={1}><strong>Si apre un capitolo.</strong> Prima il collega che fa il tuo mestiere (lo informi e gli proponi di fare i partner); se non risponde in 7 giorni si passa alla dirigenza. Se dice di no, nella scheda del capitolo premi &quot;Ha detto no&quot;: i 121 lì si fermano.</Step>
          <Step n={2}><strong>Collegati su LinkedIn con tutti i membri</strong> (Incontri BNI): 12 inviti al giorno nei feriali, 100 a settimana. Poi invitali alle newsletter LinkedIn e Substack e segna &quot;Invitato&quot;.</Step>
          <Step n={3}><strong>20 richieste di 121 a settimana</strong>: arrivano in Cassetta alle 14, le mandi su WhatsApp fra le 15 e le 18. Si fermano solo quando le prossime tre settimane hanno già 8 121 ciascuna.</Step>
          <Step n={4}><strong>Prima del 121</strong> gli agenti studiano l&apos;azienda del membro, leggono la sua rete LinkedIn cercando chi decide nelle aziende che hai nel serbatoio, e scelgono 1-3 contatti da segnalargli. Il giorno prima trovi la <strong>Pagina del 121</strong> (dalla scheda del membro).</Step>
          <Step n={5}><strong>Dopo il 121</strong> detta un vocale di 2 minuti (o incolla Meet) entro 24 ore. Le persone che il membro conosce bene vanno in Cassetta con il messaggio &quot;me lo presenti?&quot; già scritto.</Step>
          <Step n={6}><strong>Il seguito</strong>: quando te lo presenta segna &quot;Presentato&quot; (parte l&apos;analisi completa della sua azienda), poi Incontro, Proposta, Cliente. Le condizioni economiche le decidi tu.</Step>
          <Step n={7}><strong>Il cruscotto</strong> (menu Motore 121): 13 numeri ogni settimana con cosa fare quando sono fuori. Il venerdì alle 17 arriva anche per mail.</Step>
          <Step n={8}><strong>Il Percorso</strong> (primo nel menu): ogni azienda sta in uno dei 4 passi, <strong>Trovate → Collegamento → In riscaldamento → Contatto</strong>, e mostra una cosa sola da fare con il suo pulsante. Sotto ogni passo vedi quante aziende ci sono in ogni sottosezione; tocchi la sottosezione e ci vai. Ogni sottosezione si chiude toccando il titolo. Dove lavora il CRM c&apos;è il pulsante <strong>Analizza adesso</strong>: mette subito in coda tutte le aziende di quella sottosezione (il Mac le fa al suo giro, ogni ora, 10 alla volta). Quelle in attesa hanno l&apos;etichetta <strong>in coda per il Mac</strong> con l&apos;ora: quando sparisce, il Mac ha finito. È l&apos;unica pagina delle aziende (ha preso il posto di Aziende trovate e In lavorazione). <strong>Le aziende di oggi</strong> sono nella pagina Oggi: è il riassunto del Percorso, senza pulsanti. Da contattare (passo 4), da scaldare (passo 3, lo fa il CRM), da validare (passo 1: le approfondisci?). Tocchi un&apos;azienda e si apre il Percorso proprio su di lei: si decide lì. <strong>Dalla v3.117 la relazione si fa direttamente con chi decide</strong>, senza contatti in comune né presentazioni: il CRM trova chi decide (LinkedIn e Instagram personali), gli chiede il collegamento su LinkedIn (senza nota) e lo segue su Instagram (passo 2), poi commenta i suoi post, 3 sulla stessa piattaforma (passo 3, prima Instagram, poi LinkedIn; Facebook no). Fa tutto il CRM da solo, tu non fai niente. Se chi decide non pubblica, si passa subito al Contatto. Se conosci tu chi decide si salta al Contatto. <strong>Dalla v3.127 niente WhatsApp né mail a chi non ti conosce</strong>: il primo messaggio glielo manda il CRM su LinkedIn quando accetta il collegamento (senza LinkedIn glielo scrivi tu in privato su Instagram), e dice che non vi conoscete ancora. WhatsApp e mail solo dopo che ti ha risposto, o se è di BNI, lo conosci o te l&apos;hanno presentato. Chi non ha né LinkedIn né Instagram, chi non accetta il collegamento in 14 giorni e chi non risponde né al messaggio né al follow-up: il CRM li molla e va avanti con altre aziende (il web è pieno di aziende: prima la relazione, se non c&apos;è si molla). Restano nel CRM, solo fuori dal Percorso. Se chi decide non si trova da nessuna parte, il CRM molla l&apos;azienda e passa a un&apos;altra (v3.128): non si scrive più alla pagina dell&apos;azienda. Il messaggio di Contatto (WhatsApp, email, LinkedIn) non chiede una call: racconta il problema che aveva un&apos;azienda come la loro, offre il caso studio e chiede solo il permesso di mandarlo; quando dicono sì, il pulsante <strong>Caso studio (PDF)</strong> ti dà il file da mandare. Il CRM cerca l&apos;email della persona (nome.cognome@) prima di quella dell&apos;azienda, e il WhatsApp anche fra i cellulari scritti sul sito. Le cose da fare stanno solo in <strong>Oggi</strong>: per mail arriva alle 6 solo il riepilogo di ieri. I messaggi si mandano dai pulsanti e si registrano da soli: <strong>WhatsApp</strong>, <strong>LinkedIn</strong> e la pagina si aprono col testo pronto e poi ti chiedono <strong>L&apos;hai mandato?</strong>: solo il Sì lo registra. <strong>Manda email</strong> la manda il CRM. Se ti risponde che vuole il caso studio, premi <strong>Mi ha risposto: vuole il caso studio</strong>: il CRM prepara il messaggio e con la mail allega il PDF. Se chi decide non risponde in 5 giorni, in Da contattare trovi il <strong>follow-up</strong> (ma non a chi hai scritto su WhatsApp o mail senza che ti conoscesse: lì il CRM molla e va avanti); dopo altri 5 senza risposta il CRM la molla e va avanti. Ogni blocco di Oggi si chiude toccando il titolo. Il cestino accanto a un&apos;azienda (o <strong>Elimina</strong> nel Percorso) la toglie per sempre, a qualunque passo. Se l&apos;azienda è di un membro BNI e premi &quot;Sì, scrivimi il messaggio&quot;, il CRM lega il membro alla sua azienda: da lì passa dal 121, niente messaggi né commenti su LinkedIn. Se trovi la mail o il telefono di chi decide (per esempio dopo la richiesta di collegamento), scrivili nel riquadro <strong>Mail e telefono</strong> della pagina dell&apos;azienda, o premi <strong>Aggiungi mail o telefono</strong> sulla scheda del Percorso: se ti conosce l&apos;azienda passa a Da contattare con quel canale, e se le avevi già scritto trovi un nuovo messaggio pronto; se non ti conosce ancora, il CRM li tiene per quando ti avrà risposto. Un numero fisso si salva solo per chiamare. Prima di scrivere premi <strong>Cosa dirgli</strong>: frase per aprire, ganci, scheda tecnica e i commenti che hai fatto. Se le note gratuite di LinkedIn sono finite, l&apos;invito parte senza nota. Se un messaggio LinkedIn non parte per 2 volte, il CRM smette di riprovare senza avvisarti: lo trovi in <strong>Archivio → Non riusciti</strong>, con il motivo.</Step>
          <Step n={9}><strong>Il caso studio</strong> dice chi cercare (le aziende simili) ed è il motivo del messaggio di Contatto. Il messaggio va su WhatsApp o mail; LinkedIn solo se non c&apos;è altro. Agenda: 8 121 BNI + 2 incontri con le aziende contattate.</Step>
          <Tip>
            Le aziende trovate dalla ricerca passano dal giro veloce e poi dalla <strong>ricerca di chi decide</strong>:
            vanno avanti solo quelle in cui si sa chi decide (i contatti in comune non contano più). LinkedIn si usa al
            massimo 70 letture al giorno; se chiede una verifica o blocca, tutto si ferma per 48 ore.
          </Tip>
        </Section>

        <Section title="La Squadra di agenti e la Cassetta" icon={Bot}>
          <p>
            Il CRM sta diventando una <strong>squadra di agenti</strong> che lavorano al posto tuo. Ogni agente
            fa un mestiere solo e consegna un <strong>referto</strong>: cosa ha trovato, su cosa fare leva in una
            chiamata e la <strong>prova</strong> di ogni cosa che dice.
          </p>
          <div className="space-y-3">
            <Step n={1}>
              <p><strong>Di notte</strong> la squadra analizza da sola le aziende (anche quelle nuove trovate dall&apos;Esploratore su Google).</p>
            </Step>
            <Step n={2}>
              <p>In <strong>Cassetta</strong> trovi le aziende con almeno 3 leve: <strong>Approfondisci</strong> o <strong>Scarta</strong>.</p>
            </Step>
            <Step n={3}>
              <p>Su quelle approfondite lavorano gli agenti a pagamento (pochi centesimi) e quelli di browser sul tuo Mac; poi la sintesi.</p>
            </Step>
            <Step n={4}>
              <p>In Cassetta arriva la <strong>scheda pronta per il contatto</strong>: leve con prova, come aprire la chiamata, il messaggio da copiare e la scaletta del video. Il messaggio lo mandi tu.</p>
            </Step>
          </div>
          <h4 className="font-semibold mt-4 mb-1">La ricerca: BNI per primo (menu RICERCA)</h4>
          <div className="space-y-3">
            <Step n={1}>
              <p><strong>121 BNI</strong>: obiettivo 8 a settimana. Ogni mattina in Cassetta trovi le richieste di 121 con &quot;Apri WhatsApp&quot;: in ogni capitolo prima chi fa il tuo mestiere, poi presidente e formazione/eventi, poi tutti gli altri. Quando ti rispondono premi &quot;Fissato&quot; e metti la data.</p>
            </Step>
            <Step n={2}>
              <p>Fissato il 121, il foglio del 121 ti dice cosa chiedere, in due liste: i <strong>membri del suo capitolo</strong> che non hai ancora sentito e le <strong>aziende da farti presentare</strong> (dai suoi collegamenti LinkedIn, dai suoi rapporti stretti, dalle aziende dei tuoi casi studio nella sua zona), sempre con il nome di chi decide. In cima trovi le 3 da chiedere questa volta. Il giorno prima il foglio arriva anche in Cassetta, e in Oggi accanto all&apos;incontro.</p>
            </Step>
            <Step n={3}>
              <p>Dopo il 121: nella scheda del membro <strong>Registra il 121</strong> (trascrizione di Meet o vocale dettato). La scheda si compila da sola: cosa fa, referenze che cerca, referenze che può dare. In cima alla scheda, <strong>A che punto siete</strong> dice se gli hai già scritto e se vi siete incontrati: se gli hai scritto fuori dal CRM premi <strong>Gli ho già scritto</strong>, se l&apos;hai già incontrato premi <strong>L&apos;ho già incontrato</strong>. Così spariscono i bottoni che non servono più (Invitalo a un 121, Registra il 121). In <strong>Da mandare</strong> ci sono i membri con il cellulare; chi non ce l&apos;ha (o ha solo il fisso) sta in <strong>Senza cellulare</strong>: aggiungi il numero e passa in Da mandare. Racconta anche <strong>chi conosce bene</strong> (clienti, fornitori): la volta dopo il CRM te li propone. Le aziende che ti segnala entrano subito nel CRM.</p>
            </Step>
            <Step n={4}>
              <p><strong>Aziende dei tuoi settori trovate in BNI e su LinkedIn</strong>: stanno in cima a Oggi, e solo lì. Ogni scheda dice il settore (il caso studio per nome, o il settore caldo) e ha un pulsante che dice cosa fa: &quot;Sì, scrivimi il messaggio&quot; per un membro BNI che non conosci ancora (il CRM scrive il messaggio WhatsApp per chiedere il 121, lo trovi in Oggi e lo mandi tu; &quot;Lo conosco già&quot; lo toglie e lo segna come conosciuto), &quot;Sì, contattala&quot; per un&apos;azienda (entra fra Le aziende di oggi). Dopo 5 &quot;Sì, scrivimi il messaggio&quot; in un giorno, gli altri membri BNI tornano il giorno dopo. &quot;No&quot; la toglie per sempre.</p>
            </Step>
            <Step n={5}>
              <p>Qualcuno ti chiede una referenza? In <strong>Membri BNI</strong> scrivi il bisogno e trovi a chi girarla.</p>
            </Step>
            <Step n={5}>
              <p><strong>Ti chiedono informazioni?</strong> In Oggi (o in Trattative) premi <strong>Nuova richiesta</strong>: nome, da dove arriva (BNI in sede, 121, evento, LinkedIn…) e due righe. Da lì la trattativa segue la fila <strong>Richiesta di info → Call fissata → Call fatta → Preventivo mandato → Accettato</strong>: nella sua scheda il pulsante giallo la porta al passo dopo. Se resta ferma troppo (1 giorno senza call, 2 senza preventivo, 3 senza risposta) la trovi in cima a Oggi sotto <strong>Da non dimenticare</strong>. Passi, giorni, testi dei promemoria e origini si cambiano in <strong>Impostazioni → Vendita</strong> (o con l&apos;ingranaggio in Trattative): i passi si trascinano, se ne aggiungono di nuovi; quelli fissi si rinominano ma non si spengono.</p>
            </Step>
            <Step n={5}>
              <p><strong>Casi studio</strong>: carica il PDF di un cliente e conferma. Per 6 mesi la ricerca di aziende (5 al giorno, prima la Sardegna) parte da lì: stesso settore, aziende simili, persone simili al titolare su LinkedIn. I concorrenti (marketing, siti, social, SEO, chi insegna LinkedIn) restano fuori da soli. Eccezione: dal caso di una consulente (come Liliana) arrivano i tuoi <strong>colleghi</strong> (consulenti, coach, chi fa marketing): restano dentro e il messaggio non vende il caso, propone di <strong>collaborare</strong> e dice cosa puoi portare in più ai loro clienti. In Da contattare li riconosci da &quot;è un collega, proponigli di collaborare&quot;.</p>
            </Step>
          </div>
          <Tip>
            Se un sito blocca i programmi automatici, l&apos;agente lo scrive e non inventa niente. Nella pagina
            <strong> Squadra</strong> vedi chi lavora già, chi è ancora da costruire, e puoi far lavorare la squadra subito su 5 aziende.
          </Tip>
        </Section>

        {/* SEZIONE 1: Routine mattutina */}
        <Section title="Routine mattutina (5 video/giorno)" icon={Video}>
          <p>
            Ogni mattina il CRM ha gi&agrave; pronto il lavoro: i nuovi lead sono stati analizzati
            durante la notte da Gemini AI. Ecco i passaggi:
          </p>

          <div className="space-y-3">
            <Step n={1}>
              <p>
                <strong>Apri &quot;Hot Leads&quot;</strong> dalla sidebar. Qui trovi i lead con
                score &ge;80 e analisi Gemini completa: i pi&ugrave; promettenti.
              </p>
            </Step>

            <Step n={2}>
              <p>
                <strong>Verifica le Ads</strong>: per ogni lead apri i link a Google Ads Transparency
                e Meta Ad Library, poi torna nel CRM e clicca S&Igrave; o NO per ogni canale.
              </p>
            </Step>

            <Step n={3}>
              <p>
                <strong>Porta il lead alla fase video</strong> (possibile solo dopo aver verificato
                entrambe le Ads). Il lead compare in &quot;Fare Video&quot;.
              </p>
            </Step>

            <Step n={4}>
              <p>
                <strong>Apri il lead da &quot;Fare Video&quot;</strong>: si apre direttamente sulla
                scheda <strong>Video Outreach</strong>, con i 5 step da seguire in ordine.
              </p>
            </Step>

            <Step n={5}>
              <p>
                <strong>Segui i 5 step</strong>: analizza il sito, genera lo script (e lo
                &quot;Script per Tella&quot;), registra il video, crea la landing page.
              </p>
            </Step>

            <Step n={6}>
              <p>
                <strong>Invia il messaggio</strong> con il link della landing (Step 5). Da qui parte
                il follow-up e il sistema traccia se il prospect apre il video.
              </p>
            </Step>
          </div>

          <Tip>
            Obiettivo: 5 video al giorno. I badge nella sidebar si aggiornano in tempo reale
            ad ogni azione — non serve ricaricare la pagina.
          </Tip>
        </Section>

        {/* SEZIONE 1b: Video Outreach (5 step) */}
        <Section title="Video Outreach: i 5 step del video" icon={Video}>
          <p>
            &Egrave; <strong>l&apos;unico modo corretto</strong> per produrre e inviare il video
            personalizzato. Lo trovi nella scheda <strong>Video Outreach</strong> del lead.
            Gli step si sbloccano in ordine: finch&eacute; non completi quello prima, il successivo
            resta chiuso (lucchetto). Puoi sempre tornare indietro a modificare uno step gi&agrave; fatto.
          </p>
          <p className="text-muted-foreground">
            Strumenti usati: <strong>Tella</strong> (registri il video), <strong>YouTube</strong>
            {" "}(lo ospiti, in modalit&agrave; non in elenco), <strong>WordPress</strong> (dove vive
            la landing page). Sono gi&agrave; configurati dall&apos;amministratore.
          </p>

          <div className="space-y-3">
            <Step n={1}>
              <p>
                <strong>Analisi Sito</strong> — Clicca &quot;Analizza Sito&quot;. Il sistema legge il
                sito e trova i punti deboli concreti (con frasi prese dal sito). Poi
                <strong> Approva</strong>, <strong>Modifica</strong> o <strong>Rigenera</strong> con una nota.
              </p>
            </Step>
            <Step n={2}>
              <p>
                <strong>Script &amp; Punto di Dolore</strong> — Clicca &quot;Genera Script&quot;: l&apos;AI
                scrive il copione in 5 atti. Sotto, genera lo <strong>&quot;Script per Tella&quot;</strong>
                {" "}(il testo fluido da leggere) e copialo col pulsante arancione.
              </p>
            </Step>
            <Step n={3}>
              <p>
                <strong>Video YouTube</strong> — Registra il video su <strong>Tella</strong> leggendo
                lo Script per Tella, caricalo su <strong>YouTube come &quot;non in elenco&quot;</strong>,
                poi <strong>incolla qui il link YouTube</strong> e salva.
              </p>
            </Step>
            <Step n={4}>
              <p>
                <strong>Landing Page</strong> — Clicca &quot;Crea Landing Page&quot;: il CRM genera una
                pagina (su WordPress) col tuo video e il punto di dolore. <strong>Copia l&apos;URL</strong>:
                &egrave; quello che invierai al prospect.
              </p>
            </Step>
            <Step n={5}>
              <p>
                <strong>Invia Messaggio</strong> — Clicca &quot;Avvia Follow-up Email&quot; per la
                sequenza automatica (msg 1 subito, msg 2 a +3 giorni, msg 3 a +6), oppure usa
                &quot;Apri WhatsApp&quot; per inviare il link a mano.
              </p>
            </Step>
          </div>

          <Tip>
            Nella pagina <strong>Fare Video</strong> ogni lead mostra 5 pallini e un&apos;etichetta
            &quot;X/5&quot;: i lead pi&ugrave; indietro stanno in cima, cos&igrave; sai da dove ripartire.
            Il follow-up automatico via email richiede che il lead abbia un&apos;email; altrimenti usa WhatsApp.
          </Tip>
        </Section>

        {/* SEZIONE 2: Pipeline */}
        <Section title="Come funziona la Pipeline" icon={BarChart3}>
          <p>
            La pipeline ha 21 stadi, ma per la maggior parte del lavoro ne usi pochi.
            Ogni lead sta sempre in <strong>uno solo</strong> stadio e si muove in questo ordine:
          </p>

          <div className="space-y-2 text-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="p-2 rounded bg-muted/50">
                <strong>DA_ANALIZZARE</strong>
                <p className="text-xs text-muted-foreground">Lead appena importati, in attesa di analisi Gemini</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>HOT / WARM / COLD LEAD</strong>
                <p className="text-xs text-muted-foreground">Classificati in base allo score: Hot &ge;80, Warm 50-79, Cold &lt;50</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>FARE_VIDEO</strong>
                <p className="text-xs text-muted-foreground">Pronti per registrare il video personalizzato</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>VIDEO_INVIATO</strong>
                <p className="text-xs text-muted-foreground">Video inviato, in attesa di reazione</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>FOLLOW_UP 1/2/3</strong>
                <p className="text-xs text-muted-foreground">Follow-up progressivi se non rispondono</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>LINKEDIN</strong>
                <p className="text-xs text-muted-foreground">Contatto via LinkedIn</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>TELEFONATA 1/2/3</strong>
                <p className="text-xs text-muted-foreground">Chiamate progressive</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>CALL_FISSATA</strong>
                <p className="text-xs text-muted-foreground">Appuntamento confermato</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>IN_TRATTATIVA</strong>
                <p className="text-xs text-muted-foreground">Trattativa commerciale in corso</p>
              </div>
              <div className="p-2 rounded bg-muted/50">
                <strong>CLIENTE</strong>
                <p className="text-xs text-muted-foreground">Deal chiuso, cliente acquisito</p>
              </div>
            </div>

            <p className="text-muted-foreground mt-2">
              <strong>Stage di uscita:</strong> PERSO (non interessato), ARCHIVIATO (ricontattare dopo),
              NON_TARGET (nessun segnale commerciale), SENZA_SITO (niente da analizzare)
            </p>
          </div>

          <Tip>
            Il flusso &egrave;: Analisi Gemini → Score → HOT/WARM/COLD → Verifica Ads manuale →
            Fare Video (5 step: analisi, script, video, landing, invio) → Video Inviato →
            Follow-up → Cliente.
          </Tip>
        </Section>

        {/* SEZIONE 3: Nuova ricerca */}
        <Section title="Come avviare una nuova ricerca" icon={Search}>
          <div className="space-y-3">
            <Step n={1}>
              <p>
                Vai su <strong>&quot;Nuova Ricerca&quot;</strong> dalla sidebar.
              </p>
            </Step>
            <Step n={2}>
              <p>
                Inserisci <strong>categoria</strong> (es. &quot;Ristoranti&quot;, &quot;Dentisti&quot;,
                &quot;Imprese edili&quot;) e <strong>zona</strong> (es. &quot;Milano centro&quot;,
                &quot;Roma EUR&quot;).
              </p>
            </Step>
            <Step n={3}>
              <p>
                Clicca <strong>&quot;Cerca&quot;</strong>. Il sistema usa Apify per cercare su Google Maps
                e importa automaticamente i lead trovati.
              </p>
            </Step>
            <Step n={4}>
              <p>
                I lead con sito web vengono analizzati automaticamente: estrazione dati strategici,
                WhatsApp, e poi analisi Gemini AI. Il tutto avviene in background.
              </p>
            </Step>
          </div>
        </Section>

        {/* SEZIONE 4: Analisi Gemini */}
        <Section title="Analisi Gemini AI" icon={Zap}>
          <p>
            Gemini analizza ogni lead e produce uno <strong>script video personalizzato</strong> (teleprompter).
            L&apos;analisi si basa su dati reali estratti dal sito:
          </p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1">
            <li>Testo homepage, pagina &quot;chi siamo&quot;, pagina servizi</li>
            <li>Coerenza tra cosa dice il sito e cosa fa l&apos;azienda</li>
            <li>Presenza/assenza di Google Ads e Meta Ads</li>
            <li>Problemi specifici e concreti (non generici)</li>
          </ul>

          <p className="mt-2">
            L&apos;analisi viene eseguita automaticamente di notte sui nuovi lead con sito.
            Puoi anche rilanciarla a mano dallo <strong>Step 1 del Video Outreach</strong>
            {" "}(&quot;Analizza Sito&quot;) nella scheda del lead.
          </p>

          <Tip>
            L&apos;analisi batch gira ogni notte. La mattina trovi tutto pronto. Se ti serve
            analizzare un lead subito, usa &quot;Analizza Sito&quot; nello Step 1 del Video Outreach.
          </Tip>
        </Section>

        {/* SEZIONE 5: WhatsApp e Video Tracking */}
        <Section title="WhatsApp e Video Tracking" icon={MessageCircle}>
          <div>
            <h4 className="font-semibold mb-2">WhatsApp</h4>
            <p className="text-muted-foreground">
              Il sistema cerca attivamente il numero WhatsApp dell&apos;azienda in due modi:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 mt-1">
              <li><strong>Dal sito web</strong>: link wa.me o api.whatsapp.com (badge verde &quot;dal sito&quot;)</li>
              <li><strong>Da Google Maps</strong>: usa il telefono trovato su Google Maps (badge giallo &quot;da Google Maps&quot;)</li>
            </ul>
            <p className="text-muted-foreground mt-2">
              Se nessun WhatsApp viene trovato ma c&apos;&egrave; un telefono, viene mostrato con badge grigio
              &quot;da verificare&quot;.
            </p>
          </div>

          <div className="mt-4">
            <h4 className="font-semibold mb-2">Video Tracking</h4>
            <p className="text-muted-foreground">
              Quando invii al prospect il link della landing page con il video, il sistema traccia
              se lo apre. Nella scheda del lead vedrai:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-1 mt-1">
              <li>Quante volte il video &egrave; stato visto</li>
              <li>Quando &egrave; stato visto l&apos;ultima volta e la percentuale guardata</li>
              <li>Il badge &quot;VISTO&quot; che appare automaticamente</li>
              <li>Una notifica in tempo reale quando il prospect apre il video</li>
            </ul>
          </div>

          <Tip>
            Il tracking funziona tramite un piccolo codice (snippet JavaScript) gi&agrave; inserito
            nella landing page: non devi configurarlo tu. Se un lead ha il badge &quot;VISTO&quot;,
            &egrave; il momento giusto per il follow-up!
          </Tip>
        </Section>

        {/* SEZIONE 6: Servizi esterni */}
        <Section title="Servizi esterni" icon={BookOpen}>
          <p>Il CRM usa due servizi esterni:</p>

          <div className="space-y-3 mt-2">
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <h4 className="font-semibold">Apify</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Scraping Google Maps per trovare aziende + Meta Ad Library per verificare ads attive.
                  Configurabile in Impostazioni.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <h4 className="font-semibold">Gemini AI</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Analisi strategica delle aziende e generazione script video personalizzati.
                  Configurabile in Impostazioni.
                </p>
              </CardContent>
            </Card>
          </div>

          <p className="text-muted-foreground mt-2">
            Vai in <strong>Impostazioni</strong> per verificare lo stato di connessione di ogni servizio
            e per aggiornare le API key.
          </p>
        </Section>

        {/* SEZIONE 7: Verifica Ads Manuale */}
        <Section title="Verifica Ads (Solo Manuale)" icon={Send}>
          <p>
            La verifica delle Ads &egrave; <strong>100% manuale</strong>: solo tu puoi stabilire
            con certezza se un lead ha Google Ads o Meta Ads attive.
          </p>

          <div className="space-y-3 mt-2">
            <Step n={1}>
              <p>
                Nella scheda del lead trovi i pulsanti <strong>S&Igrave; / NO</strong> separati
                per Google Ads e Meta Ads. Di partenza sono &quot;da verificare&quot;.
              </p>
            </Step>
            <Step n={2}>
              <p>
                Apri il link <strong>Google Ads Transparency</strong> o <strong>Meta Ad Library</strong>
                per controllare se l&apos;azienda ha campagne attive.
              </p>
            </Step>
            <Step n={3}>
              <p>
                Torna nel CRM e clicca <strong>S&Igrave;</strong> o <strong>NO</strong>.
                Lo score si ricalcola da solo (+20 se almeno un canale &egrave; attivo).
              </p>
            </Step>
          </div>

          <Tip>
            Per portare il lead alla fase video devi aver verificato <strong>entrambi</strong> i
            canali (Google Ads E Meta Ads). Non serve che siano attive: basta che tu abbia
            controllato e cliccato S&Igrave; o NO. Nel dubbio, lascia &quot;da verificare&quot; e
            scrivi una nota nella scheda Informazioni.
          </Tip>
        </Section>

        {/* SEZIONE 8: Scheda lead, Messaggi e Note */}
        <Section title="Scheda lead: Messaggi, Note e Risposte" icon={MessageCircle}>
          <p>
            Aprendo un lead trovi quattro schede: <strong>Informazioni</strong>, <strong>Messaggi</strong>,
            {" "}<strong>Video Outreach</strong> e <strong>Attivit&agrave;</strong>.
          </p>

          <div>
            <h4 className="font-semibold mb-1">Scrivere una nota</h4>
            <p className="text-muted-foreground">
              Nella scheda <strong>Informazioni</strong>, in fondo, c&apos;&egrave; il campo
              <strong> Note</strong>. Usalo per annotare ci&ograve; che il sistema non pu&ograve; sapere
              (es. &quot;sito in manutenzione&quot;, &quot;numero diverso da Google&quot;). Le note
              sono il tuo strumento pi&ugrave; prezioso.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Inviare un messaggio</h4>
            <p className="text-muted-foreground">
              Nella scheda <strong>Messaggi</strong>: scegli il canale (WhatsApp o Email) e il tipo
              di messaggio. Il testo &egrave; gi&agrave; precompilato e personalizzato. Con
              <strong> &quot;Apri WhatsApp&quot;</strong> apri la chat col testo pronto; con
              <strong> &quot;Invia Email&quot;</strong> l&apos;email parte dal CRM. Ogni invio finisce
              da solo nello storico.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Registrare una risposta</h4>
            <p className="text-muted-foreground">
              Quando il prospect risponde, usa il riquadro verde
              <strong> &quot;Segna come Ha risposto&quot;</strong> indicando il canale
              (WhatsApp / Email / Telefono). Il lead passa in <strong>Ha Risposto</strong> e si
              ferma il follow-up automatico.
            </p>
          </div>

          <Tip>
            La scheda <strong>Attivit&agrave;</strong> &egrave; lo storico automatico del lead
            (messaggi, video visti, cambi di stage): non devi scrivere nulla a mano, si compila da sola.
          </Tip>
        </Section>

        {/* SEZIONE 9: Follow-up automatico */}
        <Section title="Follow-up automatico via email" icon={Send}>
          <p>
            Il CRM pu&ograve; mandare da solo i messaggi di richiamo, cos&igrave; non devi ricordarti
            tu le scadenze.
          </p>
          <ul className="list-disc list-inside text-muted-foreground space-y-1">
            <li>&Egrave; una sequenza di 3 step: msg 1 (subito), msg 2 (+3 giorni), msg 3 (+6 giorni).</li>
            <li>
              Il msg 3 ha due versioni scelte in automatico: <strong>3A</strong> se il prospect ha
              guardato il video, <strong>3B</strong> se non lo ha guardato.
            </li>
            <li>La sequenza si ferma da sola appena il prospect risponde o prenota la call.</li>
          </ul>
          <p className="text-muted-foreground mt-2">
            Tu lo fai partire dallo <strong>Step 5 del Video Outreach</strong>
            {" "}(&quot;Avvia Follow-up Email&quot;). La configurazione dei testi &egrave; in
            <strong> Impostazioni → Workflow</strong> (solo admin).
          </p>
        </Section>

        {/* SEZIONE 10: Appuntamenti e Profilo/2FA */}
        <Section title="Appuntamenti, Profilo e Sicurezza" icon={CalendarCheck}>
          <div>
            <h4 className="font-semibold mb-1">Call Fissate e calendario</h4>
            <p className="text-muted-foreground">
              Quando fissi una call, porta il lead nello stage <strong>Call Fissata</strong>. Nella
              pagina <strong>Call Fissate</strong> puoi vederle in vista <strong>Calendario</strong>
              {" "}(settimanale) o <strong>Lista</strong>, con i pulsanti in alto a destra.
            </p>
          </div>
          <div className="mt-3">
            <h4 className="font-semibold mb-1">Profilo e 2FA</h4>
            <p className="text-muted-foreground">
              Alla voce <strong>Profilo</strong> (in basso nella sidebar) cambi la password (min. 8
              caratteri) e attivi la <strong>verifica in due passaggi (2FA)</strong>: a ogni accesso
              ti verr&agrave; chiesto un codice usa-e-getta inviato via email. Consigliato tenerla attiva.
            </p>
          </div>
        </Section>

        {/* SEZIONE 11: Rete BNI */}
        <Section title="Rete BNI — 121, partner e reciprocità" icon={Handshake}>
          <p className="text-muted-foreground">
            <strong>Dalla v3.47 il lavoro BNI si fa nel menu RICERCA</strong> (121 BNI, Membri BNI): la pagina
            Rete BNI descritta qui sotto resta raggiungibile ma non è più nel menu.
          </p>
          <p className="text-muted-foreground">
            Il BNI e il passaparola sono il canale che porta pi&ugrave; fatturato. Questa sezione
            serve a renderlo <strong>sistematico</strong> invece che mnemonico.
          </p>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Le due domande su ogni membro</h4>
            <p className="text-muted-foreground">
              Ogni membro viene letto su <strong>due assi indipendenti</strong>:
            </p>
            <ul className="space-y-1 text-muted-foreground mt-2">
              <li>
                🎯 <strong className="text-foreground">Cliente potenziale</strong> — il membro
                <em> &egrave;</em> una delle tue buyer personas (infissi, property manager, centro
                estetico). Gli vendi: vale <strong>1 cliente</strong>.
              </li>
              <li>
                🔑 <strong className="text-foreground">Partner di potere</strong> — il membro
                <em> serve</em> le tue personas (commercialista, architetto, geometra, agenzia
                immobiliare). Parla ogni giorno con i tuoi clienti ideali: vale
                {" "}<strong>10 clienti</strong>.
              </li>
              <li>
                ⚔️ <strong className="text-foreground">Concorrente</strong> — web agency, social
                media manager, SEO. Segnalato per evitarti figuracce: in quel capitolo la tua
                categoria &egrave; gi&agrave; occupata.
              </li>
            </ul>
            <p className="text-muted-foreground mt-2">
              I punteggi si assegnano da soli quando aggiungi un membro. Per quelli gi&agrave; in
              archivio premi <strong>Riclassifica</strong> nella scheda Coda 121. Se cambi il ruolo
              a mano, il CRM non lo sovrascrive pi&ugrave;.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Popolare un capitolo in un colpo solo</h4>
            <p className="text-muted-foreground">
              Tutto il modulo vive dell&apos;anagrafica: senza membri, Coda 121, Capitoli e Memo
              restano vuoti. Premi <strong>Importa</strong>, scrivi il capitolo e
              {" "}<strong>incolla la lista</strong> (una riga per persona). Funziona con
              trattini, punto e virgola, copia-incolla da <strong>Excel</strong> e con il formato
              {" "}<code>Nome (Professione)</code>; telefoni ed email li riconosce da solo.
              L&apos;<strong>anteprima</strong> ti mostra cosa ha capito, gi&agrave; classificato
              partner/cliente/concorrente, prima di salvare.
            </p>
            <p className="text-muted-foreground mt-2">
              I duplicati vengono <strong>saltati, mai sovrascritti</strong>: un import non pu&ograve;
              cancellarti il &quot;chi cerca&quot; raccolto in un 121. Le righe che non tornano
              vengono segnalate, non buttate via in silenzio.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">La pipeline di vendita BNI</h4>
            <p className="text-muted-foreground">
              Il BNI ha la sua pipeline. Nella tab <strong>Pipeline</strong> vedi ogni membro nella
              sua colonna: <strong>Da avvicinare → 121 richiesto → Preparo referenze → 121 fatto →
              Offerta inviata → Recall programmato → Consolidato</strong>. Lo stadio si cambia dal
              {" "}<strong>Memo 121</strong> del membro, con un clic.
            </p>
            <p className="text-muted-foreground mt-2">
              Quando metti un membro in <strong>Recall</strong> imposti la data di ricontatto: al
              momento giusto risale <strong>automaticamente in cima alla Coda 121</strong> e compare
              nel riquadro &quot;Recall da fare oggi&quot;. Nessun ricontatto ti sfugge.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Il pitch dedicato al capitolo</h4>
            <p className="text-muted-foreground">
              Nel dossier di ogni capitolo trovi <strong>&quot;Come giocartela qui&quot;</strong>: su
              che tema aprire (Casa, Microturismo o Persona a seconda di chi c&apos;è dentro), i 2-3
              nomi su cui puntare, e l&apos;avviso se ci sono concorrenti in aula.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Coda 121: chi incontrare adesso</h4>
            <p className="text-muted-foreground">
              Ordina i membri per priorit&agrave; reale: valore del membro (il partner pesa il
              doppio) combinato col tempo dall&apos;ultimo incontro. Un partner forte che non senti
              da 8 mesi torna in cima. Nel <strong>tuo capitolo</strong> chi non ha mai fatto un 121
              ha una spinta costante, perch&eacute; l&igrave; l&apos;obiettivo &egrave; farlo con tutti.
              Sotto ogni nome trovi scritto <strong>perch&eacute;</strong> &egrave; in coda.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Memo 121: cosa dargli</h4>
            <p className="text-muted-foreground">
              Premi <strong>Memo 121</strong> su un membro: &egrave; la schermata da tenere aperta
              al tavolo, pensata per il telefono.
            </p>
            <ol className="space-y-1 text-muted-foreground mt-2 list-decimal list-inside">
              <li>
                <strong className="text-foreground">Chi cerca</strong> — scrivi il suo cliente
                ideale a parole sue (&quot;sindaci di piccoli comuni&quot;).
              </li>
              <li>
                <strong className="text-foreground">Salva e cerca match</strong> — il CRM scorre i
                tuoi contatti e propone chi puoi regalargli, dicendoti su quale campo ha fatto match.
              </li>
              <li>
                <strong className="text-foreground">Segnala</strong> — il contatto che gli dai resta
                registrato come referenza data.
              </li>
              <li>
                In alto vedi il <strong>bilancio</strong>: se sei in credito o in debito con lui.
              </li>
            </ol>
            <p className="text-muted-foreground mt-2">
              ⚠️ Il matcher vale quanto i tuoi contatti taggati: se i lead non hanno categoria,
              professione o zona, escono pochi suggerimenti. Non sbaglia il matcher, mancano i dati.
            </p>
          </div>

          <div className="mt-3">
            <h4 className="font-semibold mb-1">Capitoli: analizzali prima di visitarli</h4>
            <p className="text-muted-foreground">
              La scheda <strong>Capitoli</strong> ti dice se vale la pena visitarlo e con chi
              parlare: <strong>attrattivit&agrave;</strong> (partner &times;2 + clienti),
              {" "}<strong>composizione per persona</strong> (detta il pitch da usare),
              {" "}<strong>top 5 da intercettare</strong> nel libero networking, quanti concorrenti
              ci sono gi&agrave; dentro, e modalit&agrave;/stato visita. Regola: in Sardegna di
              persona, fuori dalla Sardegna solo se il capitolo &egrave; ibrido.
            </p>
          </div>
        </Section>

        {/* SEZIONE 12: Glossario */}
        <Section title="Mini-glossario" icon={BookOpen}>
          <ul className="space-y-2 text-muted-foreground">
            <li><strong className="text-foreground">Lead</strong> — un&apos;azienda potenziale cliente, con i suoi dati.</li>
            <li><strong className="text-foreground">Score (Opportunity Score)</strong> — voto 0-100: pi&ugrave; &egrave; alto, pi&ugrave; vale la pena lavorarlo.</li>
            <li><strong className="text-foreground">Pipeline / Stage</strong> — il percorso di vendita e il singolo gradino in cui sta il lead.</li>
            <li><strong className="text-foreground">Audit</strong> — analisi automatica del sito (SEO, tracciamenti, social, sicurezza).</li>
            <li><strong className="text-foreground">Follow-up</strong> — i messaggi di richiamo quando il lead non risponde subito.</li>
            <li><strong className="text-foreground">Hot / Warm / Cold</strong> — la &quot;temperatura&quot; dal voto: Hot &ge;80, Warm 50-79, Cold &lt;50.</li>
            <li><strong className="text-foreground">Punto di dolore</strong> — il problema concreto che usi come gancio nella chiamata e nel video.</li>
            <li><strong className="text-foreground">Landing page</strong> — la pagina web dove il prospect guarda il tuo video.</li>
            <li><strong className="text-foreground">UTM</strong> — etichetta in fondo al link (es. <code>?utm=client</code>) che ci dice che il prospect arriva dal nostro messaggio. &Egrave; aggiunta in automatico.</li>
            <li><strong className="text-foreground">121</strong> — incontro uno-a-uno con un membro BNI: l&apos;evento in cui si costruisce la fiducia e si scambiano referenze.</li>
            <li><strong className="text-foreground">Buyer persona</strong> — i tre tipi di cliente su cui puntiamo: 🏠 Casa, 🏡 Microturismo, 👤 Persona.</li>
            <li><strong className="text-foreground">Partner di potere</strong> — un membro che <em>serve</em> le nostre buyer personas (commercialista, architetto&hellip;): non ci compra, ci porta clienti.</li>
            <li><strong className="text-foreground">Givers Gain</strong> — il principio BNI: si riceve perch&eacute; si d&agrave;. Il CRM misura il bilancio tra referenze date e ricevute.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}
