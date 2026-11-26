# Esportare il prototipo "Commenti LinkedIn" per il CRM

Cosa fare (Alessio): apri in claude.ai la chat dove c'è la pagina "Commenti LinkedIn", incolla il messaggio qui sotto
così com'è, e salva il file che ti dà nella cartella `~/Desktop/MSD/`. Poi dimmi "fatto".

---

**Messaggio da incollare:**

```
Esporta tutto l'archivio della pagina "Commenti LinkedIn" in UN file JSON da scaricare, chiamato
commenti-linkedin-export.json. Leggi l'archivio con gli strumenti della pagina (tutti i documenti, tutte le pagine
di risultati: non fermarti ai primi 100). Non riassumere e non inventare: se un dato manca scrivi null.
Se è troppo grande per un file solo, dividilo in più file numerati (-1, -2, …) con la stessa forma.

Forma esatta del file:

{
  "esportatoIl": "2026-11-26T10:00:00Z",
  "conteggi": { "post": 0, "persone": 0, "collegati": 0, "iscritti": 0 },
  "testi": {
    "invitoNewsletter": "testo esatto approvato",
    "richiestaCall": "testo esatto",
    "invitoBlog": "testo esatto oppure null",
    "linkCalendario": "https://calendar.app.google/...",
    "altriLink": { "nome": "url" }
  },
  "persone": [
    {
      "nome": "Mario Rossi",
      "ruolo": "Titolare",
      "azienda": "Rossi Costruzioni srl",
      "sitoAzienda": null,
      "linkedin": "https://www.linkedin.com/in/...",
      "facebook": null,
      "instagram": null,
      "socialPrincipale": "linkedin",
      "collegato": true,
      "collegatoIl": "2026-11-10",
      "richiestaCollegamentoIl": "2026-11-08",
      "iscrittoNewsletter": false,
      "invitoNewsletterIl": null,
      "richiestaCallIl": null,
      "passo": "come lo chiama la pagina",
      "note": null
    }
  ],
  "post": [
    {
      "autore": "Mario Rossi",
      "autoreLinkedin": "https://www.linkedin.com/in/...",
      "link": "https://www.linkedin.com/feed/update/...",
      "data": "2026-11-12",
      "estratto": "le prime righe del post",
      "commento": "il commento di Alessio, esatto",
      "commentatoIl": "2026-11-12",
      "risposte": [ { "da": "Mario Rossi", "il": "2026-11-13", "testo": "la risposta" } ]
    }
  ],
  "collegati": [ { "nome": "…", "linkedin": "https://www.linkedin.com/in/..." } ],
  "iscritti": [ { "nome": "…", "linkedin": "https://www.linkedin.com/in/...", "il": "2026-11-01" } ]
}

Date in formato AAAA-MM-GG (o con l'ora se ce l'hai). Alla fine scrivimi i quattro conteggi.
```

---

Note per l'import (Claude Code): la persona si riconosce dal link LinkedIn (normalizzato, senza `?` e `/` finale),
poi da Instagram/Facebook, poi da nome + azienda. Ogni post commentato diventa una `COMMENTO`, ogni risposta di chi
decide una `RISPOSTA_A_COMMENTO`; `collegati` → `grado_linkedin = 1`; `iscritti` → `ISCRIZIONE`. Prima sulla copia
locale, con i conteggi prima/dopo.
