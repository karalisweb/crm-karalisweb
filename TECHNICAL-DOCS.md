# KW Sales CRM - Documentazione Tecnica

> **Dal 2026-12-09 (v3.153) il menu è per tattica**: «Passi di oggi» si chiama **Sviluppo LinkedIn** (pagina `/sviluppo-linkedin`; `/passi` e `/relazioni` rimandano lì) e «Schede azienda» si chiama **Aziende** (`/schede`), tutte e due sotto OUTREACH A FREDDO; BNI sotto SVILUPPO BNI; Casi studio sotto AGENZIA. Nel testo qui sotto i vecchi nomi sono storici.

Versione: **3.43.0** | Ultimo aggiornamento: 2026-10-23

---

## Indice

1. [Stack Tecnologico](#stack-tecnologico)
2. [Architettura](#architettura)
3. [Database Schema](#database-schema)
4. [API Routes](#api-routes)
5. [Pagine Dashboard](#pagine-dashboard)
6. [Moduli Audit](#moduli-audit)
7. [Analisi AI (Gemini)](#analisi-ai-gemini)
8. [Rete BNI (v3.21.0)](#rete-bni-v3210)
9. [Protezioni e Security](#protezioni-e-security)
   - [Sicurezza — v3.17.0](#sicurezza--v3170)
10. [Componenti UI](#componenti-ui)
11. [Tipi e Interfacce](#tipi-e-interfacce)
12. [Configurazione](#configurazione)
13. [Variabili d'Ambiente](#variabili-dambiente)
14. [Docker e Deploy](#docker-e-deploy)
15. [Troubleshooting](#troubleshooting)

---

## Stack Tecnologico

| Layer | Tecnologia | Versione |
|-------|-----------|----------|
| **Framework** | Next.js (App Router) | 16.2.9 |
| **Runtime** | React | 19.2.3 |
| **Linguaggio** | TypeScript | 5.x |
| **UI** | Shadcn/ui + Radix UI | latest |
| **Styling** | Tailwind CSS | 4.x |
| **Database** | PostgreSQL | 16 |
| **ORM** | Prisma | 7.2.0 |
| **Auth** | NextAuth.js (beta) | 5.0.0-beta.30 |
| **AI** | Google Gemini | 2.5 Flash/Pro |
| **Job Queue** | p-queue (in-process) | — |
| **Scraping** | Apify Client | 2.21.0 |
| **HTML Parsing** | Cheerio | 1.1.2 |
| **Email** | Nodemailer | 7.0.12 |
| **Drag & Drop** | @hello-pangea/dnd | 18.0.1 |
| **Forms** | React Hook Form + Zod | 7.71.0 / 4.3.5 |
| **Toasts** | Sonner | 2.0.7 |
| **Icons** | Lucide React | 0.562.0 |
| **Charts** | Recharts | 2.x |
| **Animations** | Framer Motion | 11.x |
| **Command Palette** | cmdk | 1.0.4 |
| **Date Utils** | date-fns | 4.x |
| **PDF Generation** | jsPDF | 4.2.1 |
| **Process Manager** | PM2 | (server) |

> **Requisito runtime:** Prisma 7 richiede **Node ≥ 20.19**. Sono conformi sia l'immagine Docker `node:20-slim` sia la CI (`node 20`).

---

## Architettura

### Struttura Cartelle

```
sales-app/
├── prisma/
│   ├── schema.prisma          # Schema completo database
│   ├── seed.ts                # Dati iniziali
│   └── prisma.config.ts       # Configurazione Prisma
├── src/
│   ├── app/
│   │   ├── (auth)/            # Pagine auth (login, forgot, reset)
│   │   ├── (dashboard)/       # Pagine app protette (21 viste)
│   │   │   ├── error.tsx      # Error boundary dashboard
│   │   │   ├── da-analizzare/ # Lead da analizzare
│   │   │   ├── hot-leads/     # Lead HOT (score 80+)
│   │   │   ├── warm-leads/    # Lead WARM (score 50-79)
│   │   │   ├── cold-leads/    # Lead COLD (score <50)
│   │   │   ├── fare-video/    # Lead pronti per video
│   │   │   ├── video-inviati/ # Video inviati + tracking
│   │   │   ├── follow-up/     # Follow-up (lettera, LinkedIn)
│   │   │   ├── telefonate/    # Telefonate
│   │   │   ├── call-fissate/  # Call fissate
│   │   │   ├── trattative/    # Trattative/offerte
│   │   │   ├── clienti/       # Clienti acquisiti
│   │   │   ├── linkedin/      # Contatti LinkedIn
│   │   │   ├── leads/         # Lista e dettaglio lead
│   │   │   ├── search/        # Nuova ricerca
│   │   │   ├── searches/      # Storico ricerche
│   │   │   ├── non-target/    # Non in target
│   │   │   ├── senza-sito/    # Senza sito web
│   │   │   ├── persi/         # Lead persi
│   │   │   ├── archivio/      # Archivio
│   │   │   ├── settings/      # Impostazioni
│   │   │   ├── profile/       # Profilo utente
│   │   │   └── guida/         # Guida utente
│   │   ├── api/               # API Routes (vedi sotto)
│   │   ├── error.tsx          # Error boundary globale
│   │   └── layout.tsx         # Root layout
│   ├── components/
│   │   ├── ui/                # Shadcn/ui components
│   │   ├── leads/             # Componenti lead
│   │   ├── layout/            # Sidebar, header, nav
│   │   └── settings/          # Componenti settings
│   ├── lib/
│   │   ├── db.ts              # Prisma client singleton
│   │   ├── apify.ts           # Integrazione Apify
│   │   ├── apify-mock.ts      # Mock data per sviluppo
│   │   ├── gemini-analysis.ts # Integrazione Gemini AI (timeout 30s)
│   │   ├── background-jobs.ts # Job queue con p-queue + recovery
│   │   ├── url-validator.ts   # Protezione SSRF (assertPublicUrl + DNS)
│   │   ├── safe-fetch.ts      # safeFetch(): fetch anti-SSRF con rivalidazione redirect
│   │   ├── api-auth.ts        # requireSession/requireAdmin/enforceUserRateLimit
│   │   ├── rate-limit.ts      # Rate limiter in-memory per-processo
│   │   ├── audit/             # Moduli audit (12 file)
│   │   │   ├── whatsapp-extractor.ts  # Estrazione WhatsApp
│   │   │   ├── strategic-extractor.ts # Analisi strategica (limite 5MB)
│   │   │   └── ...
│   │   └── utils.ts           # Utility condivise
│   └── types/                 # TypeScript interfaces
│       ├── index.ts
│       └── commercial.ts
├── scripts/
│   └── backup-db.sh           # Backup DB con rotazione 30 giorni
├── docker-compose.yml
├── Dockerfile
├── deploy.sh                  # Script deploy automatico (9 step)
├── DEPLOY.md                  # Guida deploy
├── TECHNICAL-DOCS.md          # Questa documentazione
└── CLAUDE.md                  # Istruzioni AI per sviluppo
```

### Pattern Architetturali

- **Server Components**: Next.js App Router con approccio server-first
- **API Routes**: Handler REST in `src/app/api/`
- **Middleware**: Protezione route con NextAuth JWT (`src/middleware.ts`)
- **Background Jobs**: p-queue per concorrenza controllata (max 2 job paralleli)
- **Database Access**: Prisma ORM con singleton pattern (`src/lib/db.ts`)
- **Type Safety**: Full TypeScript, validazione input con Zod
- **State Management**: React useState + server-side data fetching
- **SSRF Protection**: `safeFetch()` centralizzato — valida l'URL via DNS e rivalida ogni redirect prima di seguirlo (vedi [Sicurezza — v3.17.0](#sicurezza--v3170))
- **Auth in profondità**: middleware (1ª barriera, fail-closed) + helper `api-auth` dentro gli handler (2ª barriera)
- **Error Boundaries**: error.tsx globale e per dashboard

---

## Database Schema

### Modelli Principali

#### Lead (tabella centrale)

| Campo | Tipo | Note |
|-------|------|------|
| `id` | UUID | Primary key |
| **Dati Google Maps** | | |
| `name` | String | Nome attivita |
| `address` | String? | Indirizzo |
| `phone` | String? | Telefono |
| `website` | String? | Sito web |
| `category` | String? | Categoria |
| `googleRating` | Decimal? | Rating (es. 4.5) |
| `googleReviewsCount` | Int? | Numero recensioni |
| `googleMapsUrl` | String? | Link Google Maps |
| `placeId` | String? | Unique, per deduplicazione |
| **WhatsApp** | | |
| `whatsappNumber` | String? | Numero WhatsApp estratto |
| `whatsappSource` | String? | "website" / "google_maps" |
| **Audit** | | |
| `auditStatus` | AuditStatus | PENDING/RUNNING/COMPLETED/FAILED/NO_WEBSITE/TIMEOUT |
| `auditCompletedAt` | DateTime? | |
| `opportunityScore` | Int? | 0-100 |
| `auditData` | Json? | Risultati audit completi |
| `talkingPoints` | String[] | Punti commerciali |
| **Gemini AI** | | |
| `geminiAnalysis` | Json? | Analisi strategica AI |
| `videoScriptData` | Json? | Script video generato |
| **Pipeline CRM** | | |
| `pipelineStage` | PipelineStage | Stage corrente |
| **Video Outreach** | | |
| `videoSentAt` | DateTime? | Data invio video |
| `videoViewedAt` | DateTime? | Data visualizzazione |
| `trackingToken` | String? | Token unico per tracking |
| **Follow-up** | | |
| `letterSentAt` | DateTime? | Data invio lettera |
| `linkedinSentAt` | DateTime? | Data contatto LinkedIn |
| `respondedAt` | DateTime? | Data risposta |
| `respondedVia` | String? | Canale risposta |
| **Recontact** | | |
| `recontactAt` | DateTime? | Data programmata recontact |
| **Ads Intelligence** | | |
| `hasActiveGoogleAds` | Boolean? | |
| `hasActiveMetaAds` | Boolean? | |
| `googleAdsCopy` | String? | Testo annuncio Google |
| `metaAdsCopy` | String? | Testo annuncio Meta |
| `adsCheckedAt` | DateTime? | |
| **Outreach Opt-in (v3.18)** | | |
| `email` | String? | Email di contatto estratta dal sito |
| `outreachMailSent` | Json? | `{subject, body, hook, generatedAt}` — mail inviata |
| `optInSentAt` | DateTime? | Data prima mail opt-in |
| `optInFollowupAt` | DateTime? | Data follow-up opt-in |
| `unsubscribed` | Boolean | Ha chiesto di non essere ricontattato |

#### Activity

| Campo | Tipo | Note |
|-------|------|------|
| `id` | UUID | |
| `leadId` | UUID | FK a Lead |
| `type` | ActivityType | CALL, NOTE, EMAIL_SENT, MEETING, PROPOSAL_SENT, STAGE_CHANGE |
| `outcome` | CallOutcome? | Solo per CALL |
| `notes` | String? | |
| `createdAt` | DateTime | |

#### Search

| Campo | Tipo | Note |
|-------|------|------|
| `id` | UUID | |
| `query` | String | Es. "Ristoranti" |
| `location` | String | Es. "Milano centro" |
| `apifyRunId` | String? | ID run Apify |
| `status` | SearchStatus | PENDING/RUNNING/COMPLETED/FAILED |
| `leadsFound` | Int | |
| `leadsWithWebsite` | Int | |

#### User

| Campo | Tipo | Note |
|-------|------|------|
| `id` | UUID | |
| `email` | String | Unique |
| `password` | String | bcrypt hash |
| `name` | String? | |
| `role` | UserRole | ADMIN / USER |
| `twoFactorEnabled` | Boolean | |

#### Settings (singleton — `id = "default"`)

| Campo | Tipo | Note |
|-------|------|------|
| **CRM / Pipeline** | | |
| `emailDailyCap` | Int | Max mail opt-in inviate al giorno |
| `notificationEmails` | String? | Email(s) notifiche (CSV) |
| `signatureAlessio` | String? | Firma per le mail inviate |
| **Outreach Opt-in (v3.18)** | | |
| `emailDailyCap` | Int | Max mail opt-in/giorno (default 20) |
| `optInSubjects` | String? | Oggetti a rotazione, uno per riga (`{azienda}` = placeholder) |
| `emailGenPrompt` | String? | Istruzioni AI per generare il testo della mail |
| `sdLandingUrl` | String? | URL landing Metodo SD (incluso nella mail) |
| `alessioLinkedinUrl` | String? | URL LinkedIn Alessio (incluso nella mail) |

---

## API Routes

### Autenticazione

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST | `/api/auth/[...nextauth]` | NextAuth handler |
| POST | `/api/auth/request-otp` | Richiedi codice OTP |
| POST | `/api/auth/verify-otp` | Verifica codice OTP |
| POST | `/api/auth/forgot-password` | Avvia reset password |
| POST | `/api/auth/reset-password` | Reset con token |
| POST | `/api/auth/check-2fa` | Controlla stato 2FA |

### Utenti

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET/POST | `/api/users` | Lista / crea utenti |
| GET/PATCH/DELETE | `/api/users/[id]` | CRUD utente |
| GET/PATCH | `/api/profile` | Profilo corrente |
| POST | `/api/profile/change-password` | Cambio password |
| POST | `/api/profile/2fa` | Toggle 2FA |

### Lead

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET/POST | `/api/leads` | Lista (pageSize max 200) / crea (Zod validation) |
| GET/PATCH/DELETE | `/api/leads/[id]` | CRUD lead (PATCH con transaction) |
| POST | `/api/leads/[id]/quick-log` | Log rapido chiamata |
| POST | `/api/leads/[id]/verify` | Verifica audit |
| POST | `/api/leads/[id]/gemini-analysis` | Avvia analisi Gemini |
| POST | `/api/leads/[id]/gemini-precision` | Analisi Gemini di precisione |
| POST | `/api/leads/[id]/ads-check` | Check Google Ads + Meta Ads |
| GET | `/api/leads/[id]/tracking-token` | Token tracking video |
| GET | `/api/leads/stats` | Statistiche lead |
| GET | `/api/leads/recalculate-stages` | Ricalcola pipeline |
| POST | `/api/leads/filter-social` | Filtra URL social |
| POST | `/api/leads/[id]/reading-script` | Genera script Tella (Gemini, prompt 4 atti) |
| POST | `/api/leads/[id]/generate-script` | Genera script video (legacy) |
| POST | `/api/leads/[id]/workflow-preview` | Preview messaggio con placeholder renderizzati |
| POST | `/api/leads/[id]/workflow-send` | Invio messaggio via workflow (email/WA) |
| POST | `/api/leads/[id]/send-email` | Invio email diretto |
| POST | `/api/leads/[id]/run-analyst` | Esegue Prompt 1 (Analista) |
| POST | `/api/leads/[id]/approve-analyst` | Approva output Prompt 1 |
| POST | `/api/leads/[id]/run-scriptwriter` | Esegue Prompt 2 (Sceneggiatore) |
| POST | `/api/leads/[id]/approve-script` | Approva script video |
| POST | `/api/leads/[id]/create-landing` | Crea landing page WordPress |
| POST | `/api/leads/[id]/upload-youtube` | Upload video su YouTube |

### Ricerche

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET/POST | `/api/searches` | Gestione ricerche |
| GET/POST | `/api/scheduled-searches` | Ricerche programmate (Zod, max 50) |
| GET/PATCH/DELETE | `/api/scheduled-searches/[id]` | CRUD ricerca programmata |
| POST | `/api/scheduled-searches/seed` | Seed ricerche predefinite |

### Audit

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST | `/api/audit` | Avvia audit sito |
| GET | `/api/audit/status` | Stato audit |

### Cron (protetti con CRON_SECRET)

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST | `/api/cron/scheduled-searches` | Esegui ricerche programmate |
| POST | `/api/cron/batch-gemini-analysis` | Batch analisi Gemini |
| POST | `/api/cron/check-recontact` | Gestione recontact |
| POST | `/api/cron/recover-stuck-jobs` | Recovery job bloccati (30+ min) |
| POST | `/api/cron/opt-in-mailer` | Invia mail opt-in AI + follow-up (v3.18) |
| POST | `/api/cron/daily-report` | Report giornaliero via email (v3.18) |

### Interni (protetti con CRON_SECRET)

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST | `/api/internal/batch-analysis` | Batch analysis |
| POST | `/api/internal/recalc-scores` | Ricalcola score |

### Pubblici

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST | `/api/public/video-view` | Tracking video (rate limit IP: 1/10s) |
| GET | `/api/health` | Health check (DB ping) |

### Dashboard e Altro

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET | `/api/dashboard/mission` | Missione giornaliera |
| POST | `/api/dashboard/regenerate` | Rigenera dashboard |
| GET | `/api/notifications/video-views` | Notifiche video views |
| POST | `/api/ads-canary` | Canary test ads |
| GET | `/api/callable-today` | Lead chiamabili oggi |

### Debug (solo sviluppo)

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| POST/GET | `/api/debug/reset-data` | Reset dati (dev + ADMIN only, 404 in prod) |
| GET | `/api/debug/callable-status` | Debug stato callable |
| * | `/api/test` | Test API (solo dev) |

### Impostazioni

| Metodo | Route | Descrizione |
|--------|-------|-------------|
| GET/POST | `/api/settings/crm` | Configurazione CRM |
| GET/POST | `/api/settings/search-config` | Config ricerche |
| GET/POST | `/api/settings/api-config` | Config API |
| POST | `/api/settings/test-apify` | Test connessione Apify |
| POST | `/api/settings/test-gemini` | Test connessione Gemini |
| POST | `/api/settings/test-meta` | Test Meta Ads |

---

## Pagine Dashboard

| Path | Descrizione |
|------|-------------|
| `/` | Dashboard principale (KPI, pipeline, report) |
| `/da-analizzare` | Lead da analizzare con Gemini |
| `/hot-leads` | Lead HOT (score 80+) |
| `/warm-leads` | Lead WARM (score 50-79) |
| `/cold-leads` | Lead COLD (score <50) |
| `/fare-video` | Lead pronti per video |
| `/video-inviati` | Video inviati + tracking |
| `/follow-up` | Follow-up (lettera, LinkedIn) |
| `/telefonate` | Gestione telefonate |
| `/call-fissate` | Call/meeting fissati |
| `/trattative` | Trattative e offerte |
| `/clienti` | Clienti acquisiti |
| `/linkedin` | Contatti LinkedIn |
| `/leads` | Lista tutti i lead |
| `/leads/[id]` | Dettaglio lead |
| `/search` | Nuova ricerca Google Maps |
| `/searches` | Storico ricerche |
| `/senza-sito` | Lead senza sito web |
| `/non-target` | Non in target |
| `/persi` | Lead persi |
| `/archivio` | Archivio |
| `/settings` | Impostazioni CRM |
| `/profile` | Profilo utente |
| `/guida` | Guida utente interattiva |

---

## Moduli Audit

Tutti in `src/lib/audit/`:

| File | Funzione | Cosa Analizza |
|------|----------|---------------|
| `index.ts` | `runFullAudit()` | Orchestratore: coordina tutti i check |
| `seo-checker.ts` | `checkSEO()` | Meta title/desc, H1, canonical, OG, schema markup, alt img |
| `tracking-detector.ts` | `detectTracking()` | GA, GA4, GTM, FB Pixel, Google Ads, Hotjar, Clarity |
| `social-detector.ts` | `detectSocialLinks()` | Link a Facebook, Instagram, LinkedIn, YouTube, TikTok, X |
| `trust-checker.ts` | `checkTrust()` | Cookie banner, privacy, terms, testimonials, form, WhatsApp |
| `blog-detector.ts` | `checkBlog()` | Blog URL, ultimo post, frequenza, numero articoli |
| `email-detector.ts` | `detectEmailMarketing()` | Newsletter form, popup, lead magnet, provider email |
| `tech-detector.ts` | `detectTech()` | CMS, versione PHP, framework JS, stack obsoleto |
| `score-calculator.ts` | `calculateOpportunityScore()` | Calcola score 0-100 pesato su tutte le aree |
| `talking-points.ts` | `generateTalkingPoints()` | Genera frasi commerciali per area di servizio |
| `strategic-extractor.ts` | `extractStrategicData()` | Estrazione dati strategici (limite 5MB HTML) |
| `whatsapp-extractor.ts` | `extractWhatsAppNumber()` | Estrae numeri WhatsApp da wa.me e api.whatsapp.com |

### Flusso Analisi

```
1. Lead importato da Google Maps
2. Background job avvia analisi (p-queue, max 2 concorrenti)
3. Fetch HTML homepage via `safeFetch` (timeout, anti-SSRF con rivalidazione redirect)
4. Rifiuta HTML > 5MB
5. Esegue check in parallelo (~5-15s)
6. Gemini AI analizza strategicamente il sito (timeout 30s)
7. Calcola Opportunity Score (0-100)
8. Genera script video personalizzato
9. Estrae numero WhatsApp
10. Salva tutto in DB
```

---

## Analisi AI (Gemini)

File: `src/lib/gemini-analysis.ts`

### Caratteristiche

- **Timeout 30s**: `generateContent()` wrappato in `Promise.race` per evitare hang
- **Cost logging**: Ogni chiamata logga token usage (prompt, candidates, total)
- **Modelli supportati**: Gemini 2.5 Flash (default), Pro, Flash Lite
- **Output**: Analisi coerenza marketing, 3 errori principali, script video

### Configurazione

```env
GEMINI_API_KEY="your-key"
GEMINI_MODEL="gemini-2.5-flash"  # o gemini-2.5-pro, gemini-2.5-flash-lite
```

### Script Tella (v3.9.4)

File prompt: `src/lib/prompts.ts` (`DEFAULT_READING_SCRIPT_PROMPT`)
File route: `src/app/api/leads/[id]/reading-script/route.ts`
Componente UI: `src/components/leads/reading-script-card.tsx`

Lo script video Tella segue una struttura obbligatoria a 4 atti:

| Atto | Contenuto | Durata |
|------|-----------|--------|
| 1 - Rottura del ghiaccio | Presentazione + "sono sul vostro sito" | Max 2 frasi |
| 2 - La scena del crimine | Punto di forza + cliche + pattern competitor | 60-70 parole |
| 3 - I soldi | Collegamento al budget ads | 40-50 parole |
| 4 - La soluzione | Metodo Strategico Digitale + presentazione allegata | Max 3 frasi |

**Placeholder disponibili nel prompt:**

| Placeholder | Fonte dati |
|-------------|-----------|
| `{{NOME_AZIENDA}}` | `lead.name` |
| `{{SETTORE}}` | `lead.segment` o `lead.category` |
| `{{CITTA}}` | Estratta da `lead.address` |
| `{{SINDROME_EGO}}` | "si"/"no" da `analystOutput.primary_pattern` |
| `{{BRAND_SCORE}}` | `analystOutput.brand_positioning_score` |
| `{{CLICHE_TROVATO}}` | `analystOutput.cliche_found` |
| `{{DEBOLEZZA}}` | `analystOutput.communication_weakness` |
| `{{PAIN_POINT_1}}` | Primo pain point high severity |
| `{{PAIN_POINT_2}}` | Secondo pain point high severity |
| `{{GOOGLE_ADS}}` | Da `auditData.tracking.hasGoogleAdsTag` |
| `{{META_ADS}}` | Da `auditData.tracking.hasFacebookPixel` |

**Regole di generazione:**
- Niente markup, grassetti, titoli o trattini — testo continuo leggibile
- Durata target: 80-90 secondi
- Mai metafore, mai "mi concede 60 secondi", mai "siete caduti in una trappola"
- Apertura fissa: "Mi chiamo Alessio Loi, sono il fondatore di Karalisweb."
- Il prompt e personalizzabile da Impostazioni > AI (`readingScriptPrompt` nel DB)

### MessagingHub — Aggiornamento automatico messaggi

File: `src/components/leads/messaging-hub.tsx`

Il componente `MessagingHub` (tab Messaggi nella scheda lead) carica i messaggi renderizzati dalla API `workflow-preview`. I messaggi contengono il placeholder `{landingUrl}` che viene sostituito da `renderTemplate()` (`src/lib/workflow-templates.ts`):
- Se `videoLandingUrl` e null: mostra `[link analisi]`
- Se `videoLandingUrl` esiste: mostra URL + `?utm=client`

L'useEffect che carica la preview dipende da `workflowSteps` e `landingUrl`. Quando la landing page viene creata e il parent fa refresh, `landingUrl` cambia e i messaggi si rigenerano automaticamente (sia Email che WhatsApp).

---

## Automazione Outreach Opt-in (v3.18.0)

### Overview

Il sistema invia automaticamente una mail personalizzata (scritta da Gemini) ai prospect caldi (HOT/WARM) con email disponibile, chiedendo se vogliono ricevere un video audit. Non richiede azione manuale.

### File coinvolti

| File | Ruolo |
|------|-------|
| `src/lib/audit/email-finder.ts` | Estrae l'email di contatto dall'HTML del sito |
| `src/lib/gemini-outreach-email.ts` | Genera il testo AI della mail con gancio personalizzato |
| `src/lib/opt-in-mailer.ts` | Motore di invio: warmup, cap, anti-doppione, jitter, follow-up |
| `src/lib/daily-report.ts` | Report mattutino (v3.61): Cassetta per tipo, 121 di ieri, presentazioni (anche ferme >7 giorni), segnalazioni da dare, aziende nuove con chi decide collegato, trattative aperte. Niente più drip |
| `src/app/api/cron/opt-in-mailer/route.ts` | Endpoint POST protetto da CRON_SECRET |
| `src/app/api/cron/daily-report/route.ts` | Endpoint POST protetto da CRON_SECRET |

### Flusso di esecuzione

```
[GitHub Actions ogni ora, lun-ven 7-17]
     ↓
POST /api/cron/opt-in-mailer
     ↓
runOptInMailer()
  1. Legge emailDailyCap da Settings
  2. Calcola warmupCap (5→10→20→full in 14 giorni)
  3. Conta mail già inviate oggi (Activity.type=EMAIL_OUTREACH)
  4. PASS 1: follow-up a chi non ha risposto dopo FOLLOWUP_DAYS (default 4)
  5. PASS 2: prime mail a HOT/WARM con email, optInSentAt NULL
  6. Per ogni prima mail: genera testo AI → pick oggetto → sendOutreachEmail()
  7. Salva outreachMailSent (subject+body+hook) + activity log
  8. Jitter 4-20 secondi tra un invio e l'altro
```

### Variabili d'ambiente opzionali

| Variabile | Default | Descrizione |
|-----------|---------|-------------|
| `OPTIN_PER_RUN_CAP` | `4` | Max mail per singola esecuzione cron |
| `OPTIN_FOLLOWUP_DAYS` | `4` | Giorni di attesa prima del follow-up |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Modello AI per generazione mail |

---

## Scheduler Online — GitHub Actions (v3.18.0)

Il file `.github/workflows/cron.yml` sostituisce la necessità di configurare crontab sul VPS o fare SSH per schedulare i job.

### Schedule configurato

| Schedule (UTC) | Job eseguiti |
|---------------|-------------|
| `0 1 * * *` (notte) | sourcing, recover-stuck-jobs, check-recontact |
| `5 2,6,10,14 * * *` | batch-gemini-analysis, video script batch |
| `0 9-18 * * 1-5` (ore feriali) | opt-in-mailer (unico motore email) |
| `*/30 6-17 * * *` | sync-calendar |
| `0 6 * * *` | daily-report (report mattutino) |

### Dispatch manuale

Dalla GitHub UI (Actions → Workflow CRM Cron → Run workflow):
- `manual:all` → esegue tutti i job
- `manual:opt-in-mailer` → solo opt-in
- `manual:daily-report` → solo report
- `manual:<nome>` → qualsiasi job per nome

### Segreti necessari (GitHub → Settings → Secrets)

| Segreto | Valore |
|---------|--------|
| `CRON_SECRET` | Stesso valore del `.env` sul VPS |
| `CRM_BASE_URL` (variabile) | `https://crm.karalisdemo.it` |

---

## Rete BNI (v3.21.0)

Modulo per tracciare i 121 (incontri uno-a-uno) con i membri dei capitoli BNI e le opportunità che ne derivano. È un canale **warm**, tenuto separato dallo scouting a freddo.

### Modello dati

- **`BniMembro`** (`bni_membri`): anagrafica del membro — `name`, `profession`, `company`, `chapter`, contatti, `status` (`ATTIVO|VISITATORE|EX_MEMBRO`). Campi denormalizzati `oneToOneCount` e `lastOneToOneAt`, aggiornati a ogni 121.
- **`OneToOne`** (`one_to_ones`): l'evento 121 — `membroId`, `date`, `location`, `notes`, `memberInterested`, `interestService`, `referralsCount`.
- **`Lead`** (campi aggiunti): `source = "bni"`, `bniOriginType` (`referral` | `member_interest`), `referralNeed`, `referredByMembroId` (→ `BniMembro`), `oneToOneId` (→ `OneToOne`).
- **`PipelineStage`**: nuovo stato **`BNI_DA_LAVORARE`**, bucket d'ingresso delle opportunità BNI. Non è referenziato da alcun cron "cold" (Gemini/video): le referenze calde restano fuori dall'outreach automatico.

### Flusso

`POST /api/bni/one-to-one` esegue in **transazione**: crea il record `OneToOne`; crea un `Lead` per l'interesse del membro (se presente) e un `Lead` per ogni referenza; aggiunge un'`Activity` di tipo `NOTE` per tracciabilità; incrementa i contatori del membro. I lead nascono in `BNI_DA_LAVORARE` con `auditStatus = NO_WEBSITE` (o `PENDING` se è presente un sito).

### API (tutte protette da `requireSession()`)

| Endpoint | Scopo |
|----------|-------|
| `GET/POST /api/bni/membri` | Lista membri (+ capitoli distinti) / creazione membro |
| `GET/POST /api/bni/one-to-one` | Ultimi 121 / registrazione 121 (genera i lead) |
| `GET /api/bni/stats` | Metriche: 121 mese/totali, referenze, interessati, clienti, opportunità aperte, membri da ricoltivare |

### UI

- Pagina hub `src/app/(dashboard)/rete-bni/page.tsx` (metriche + lista membri + timeline ultimi 121).
- Componenti `src/components/bni/add-membro-dialog.tsx` e `register-121-dialog.tsx` (mobile-first, creazione membro al volo, referenze dinamiche).
- Navigazione: voce "Rete BNI" in `sidebar.tsx`, `command-palette.tsx`, `mobile-header.tsx`; badge `bniDaLavorare` esposto da `/api/dashboard/mission`.

---

## BNI — due assi, reciprocità e capitoli (v3.33.0)

Estensione del modulo BNI decisa con il piano `PIANO-BNI-ESTREMO.md`. Riferimento
strategico: `STRATEGIA-REVENUE-FIRST.md`.

### Buyer persona — fonte unica

`src/lib/buyer-personas.ts` risolve un problema che esisteva da prima: la definizione
di target viveva in **tre tassonomie non riconciliate** (`segments.ts` con 15
micro-segmenti, i cluster `casa|microturismo|persona` della config ricerche, e
`HIGH/LOW_TICKET_KEYWORDS` in `scoring/lead-score.ts`). Un lead "ristorazione" era
segmento attivo nella prima, assente nella seconda e `low_ticket` nella terza.

Gerarchia adottata — **una sola**:

```
PERSONA (cluster)  →  micro-segmenti (dettaglio)  →  tier (valore)
CASA               →  infissi, porte, edilizia, ferramenta, arredo, giardinaggio
MICROTURISMO       →  immobiliare (property manager, agenzie, strutture ricettive)
PERSONA            →  centri estetici/medici, odontoiatri, laboratori, fisioterapia
ALTRO              →  ristorazione, abbigliamento, tecnologia
```

API principali: `resolvePersona({segment, category, profession})` (prima il dato
strutturato, poi il testo libero), `detectPersona(text)`, `personaFromSegment(seg)`,
`isCorePersona(key)`. Ritorna `null` quando non sa: meglio "non so" di una persona sbagliata.

Campo `Lead.buyerPersona` (`buyer_persona`, indicizzato) e `BniMembro.buyerPersona`.

### Classificatore a due assi

`src/lib/bni/member-classifier.ts` — `classifyMembro({profession, company, website, notes})`
restituisce `{buyerPersona, memberRole, clientScore, partnerScore, personasServed, reasons}`.

| Asse | Campo | Significato |
|------|-------|-------------|
| ① Cliente potenziale | `clientScore` 0-100 | Il membro **è** una buyer persona → gli vendo (audit del sito) |
| ② Partner di potere | `partnerScore` 0-100 | Il membro **serve** le mie personas → mi porta clienti |

`memberRole` ∈ `CLIENTE | PARTNER | CONCORRENTE | NEUTRO`. I due punteggi sono
**indipendenti**: un'agenzia immobiliare è insieme cliente e partner.

- `PARTNER_CATEGORIES` è una tabella con `weight` per categoria (commercialista 95,
  agenzia immobiliare 90, architetto 85, …) e `serves` (personas a cui dà accesso).
  Vince la categoria più forte, le altre aggiungono il 15%; bonus +10 se copre tutte
  e tre le personas. **Non è definitiva**: i pesi si affinano con l'esperienza.
- `COMPETITOR_KEYWORDS` intercetta web agency / SMM / SEO → `CONCORRENTE`, valutato
  per primo perché esclude gli altri ruoli.
- `reasons[]` è la spiegazione leggibile mostrata in UI: senza il "perché" il punteggio
  non è azionabile.
- `oneToOnePriority({clientScore, partnerScore, lastOneToOneAt, isMyChapter})` —
  `partnerScore×2 + clientScore + recency(max 120) + 60 se è il mio capitolo`.

### Reciprocità (Givers Gain)

`src/lib/bni/reciprocity.ts`:
- `extractSeekingTags(text)` — normalizza il "chi cerca" detto a parole in tag
  cercabili (stopword italiane, singolarizzazione grossolana, max 12 tag).
- `scoreCandidate(tags, fields)` — punteggio pesato per campo: professione/categoria ×3,
  nome ×2, zona/note ×1. Restituisce anche `matchedOn` per spiegare il suggerimento.

Modello **`ReferralGiven`** (`referrals_given`): `membroId`, `contactName`, `contactInfo`,
`leadId?`, `note`, `outcome` (`PROPOSTO|ACCETTATO|CHIUSO|NULLA`), `givenAt`. Se il
contatto regalato è un lead del CRM, viene creata un'`Activity` di tipo `NOTE` sulla
sua timeline.

Campi su `BniMembro`: `seeking` (testo libero), `seekingTags` (csv rigenerato a ogni
PATCH del campo `seeking`), `roleLocked` (override manuale: blocca la riclassificazione).

### Capitoli

Modello **`BniChapter`** (`bni_chapters`): `name` **unique** (deve combaciare con
`BniMembro.chapter`, che resta stringa libera — nessuna migrazione delle relazioni),
`city`, `region`, `mode` (`PRESENZA|ONLINE|IBRIDO`), `meetingDay/Time`, `visitStatus`
(`DA_ANALIZZARE|ANALIZZATO|VISITA_PIANIFICATA|VISITATO`), `isMine`.

`GET /api/bni/chapters` unisce i membri raggruppati per nome capitolo ai metadati e calcola:
- `attractiveness` = Σ partnerScore ×2 + Σ clientScore
- `topTargets` — i 5 con `oneToOnePriority` più alta (chi intercettare nel libero networking)
- `personaMix` — composizione per persona, detta il pitch da usare in quel capitolo
- `visitable` — falso solo se `mode === "ONLINE"` (regola: Sardegna di persona, fuori solo ibrido)

### API (tutte protette da `requireSession()`)

| Endpoint | Scopo |
|----------|-------|
| `GET/PATCH/DELETE /api/bni/membri/[id]` | Scheda completa (121, referenze ricevute e date, classificazione ricalcolata, bilancio reciprocità) · update con riclassificazione automatica salvo `roleLocked` |
| `GET /api/bni/match?membroId=&q=` | Matcher di reciprocità: chi regalare a quel membro |
| `GET/POST/PATCH /api/bni/referral-given` | Referenze date e loro esito |
| `GET /api/bni/queue?chapter=&limit=` | Coda 121 prioritizzata (esclude i `CONCORRENTE`) |
| `GET/POST /api/bni/chapters` | Dossier capitoli · upsert metadati per nome |
| `POST /api/bni/classify?all=1` | Riclassificazione retroattiva (salta i `roleLocked`) |

`GET /api/bni/stats` esteso con: `partnersCount`, `clientsCount`, `referralsGivenTotal`,
`referralsGivenThisMonth`, `never121`, `chaptersToVisit`, `reciprocityBalance`.

### UI (v3.33.0)

- `rete-bni/page.tsx` riorganizzata in 4 tab: **Coda 121** (default), **Capitoli**,
  **Membri**, **Ultimi 121**.
- `src/components/bni/membro-121-panel.tsx` — memo 121 mobile-first: campo "chi cerca",
  matcher, registrazione referenza data, bilancio dato/ricevuto.

### Import massivo membri (v3.34.0)

Il vero collo di bottiglia del modulo non era il matching ma l'**anagrafica**: in produzione
c'era **1 membro e 0 capitoli** contro 2807 lead con categoria. Il pool per il matcher era
quindi già ricco; mancavano i membri BNI. Da qui l'import mirato sui capitoli.

- `src/lib/bni/member-parser.ts` — `parseMembers(raw)` su testo libero. Rileva il separatore
  più frequente fra `\t`, `|`, `;`, `—`, `–`, `-` (deve comparire in ≥ metà delle righe),
  con fallback sul formato `Nome (Professione)`. Estrae **e rimuove** email/telefono dalla riga
  prima di assegnare i campi testuali (regex telefoni IT fissi/mobili). Scarta intestazioni e
  titoli (`NOISE_PATTERNS`), deduplica per nome. Ordine campi assunto: Nome · Professione · Azienda.
  Le righe che non rispettano il separatore globale vengono **segnalate con warning, non scartate**.
- `POST /api/bni/membri/import` — `{raw, chapter?, mode: "preview"|"commit", status?}`.
  `preview` non tocca il DB: interpreta, classifica sui due assi, marca i duplicati.
  `commit` usa `createMany({skipDuplicates: true})` e **salta** i duplicati invece di
  sovrascriverli (un import non deve poter cancellare il `seeking` raccolto in un 121).
  Tetto `MAX_MEMBERS = 300` per invocazione, segnalato via `summary.truncated`.
  Se il capitolo è nuovo viene fatto upsert in `BniChapter` con `visitStatus = "ANALIZZATO"`.
- UI: `src/components/bni/import-membri-dialog.tsx` — anteprima obbligatoria con conteggi
  per ruolo, duplicati in trasparenza e warning per riga.

Verifica del classificatore su casi reali (commercialista → PARTNER 100 su 3 personas;
web agency / social media manager → CONCORRENTE; infissi → CLIENTE persona CASA;
property manager e agenzia immobiliare → doppia natura cliente 70 + partner 80/90;
fioraio → NEUTRO).

### Pipeline di vendita BNI (v3.35.0)

Pipeline parallela a quella dei lead freddi, con le tappe del processo reale di Alessio.

- `src/lib/bni/bni-stages.ts` — 7 stadi ordinati: `DA_AVVICINARE → RICHIESTA_121 →
  PREP_REFERENZE → FATTO_121 → OFFERTA → RECALL → CONSOLIDATO`. Ogni stadio ha label,
  icona, colore e `hint` (la prossima azione). Le prime due tappe del funnel narrato
  (visita al capitolo, pitch dedicato) vivono su `BniChapter.visitStatus`, non sul membro.
- Schema: `BniMembro.bniStage` (default `DA_AVVICINARE`, indicizzato) + `nextRecallAt`
  (indicizzato) per la tappa RECALL.
- `PATCH /api/bni/membri/[id]` accetta `bniStage` e `nextRecallAt` (azzerato fuori da RECALL).
- **Coda 121 recall-aware** (`/api/bni/queue`): un membro in `RECALL` con `nextRecallAt`
  scaduto riceve `priority += 1000` e la ragione "recall a scadenza" → risale in cima.
- `/api/bni/stats` espone `offerteAperte` (stage OFFERTA) e `recallDovuti` (RECALL scaduti).
- UI: tab **Pipeline** (membri in colonne per stadio); controllo stadio + data recall nel
  `membro-121-panel.tsx`; badge stadio nella coda; KPI "Recall da fare oggi" / "Offerte aperte".

### Pitch dedicato per capitolo (v3.35.0)

- `src/lib/bni/chapter-pitch.ts` — `generateChapterPitch({personaMix, competitorsCount,
  topTargets, ...})` → `{headline, openingAngle, targets[], competitorWarning, focus}`.
  Persona dominante fra le tre core → tema d'apertura; primi 2-3 target (partner prima) con
  il perché; warning se `competitorsCount > 0`. Esposto da `/api/bni/chapters` come `pitch`,
  reso nel dossier UI come blocco "Come giocartela qui".

### Limiti noti

- Il matcher dipende dalla **qualità dei tag sui contatti**: senza categoria/professione/zona
  produce pochi risultati. Sul lato lead il pool è già ricco (2807 con categoria).
- Il pitch per capitolo è euristico (persona dominante + top target): un promemoria, non un
  documento. Migliora con la qualità della classificazione dei membri.
- L'**ingestione automatica dei membri dai siti region BNI** non è implementata: le pagine
  `findamember` di `bni-sardegnanord/centro/sud.it` caricano i dati via JavaScript, quindi
  serve automazione browser o l'endpoint JSON sottostante. Fallback attuale: inserimento manuale.
- `PARTNER_CATEGORIES` è euristica: va tarata sull'esperienza reale dei 121.

---

## Protezioni e Security

### SSRF Protection (v3.1.0 → centralizzata in v3.17.0)

File: `src/lib/url-validator.ts` + `src/lib/safe-fetch.ts`

Il validatore `src/lib/url-validator.ts` blocca host privati / non instradabili sia come letterale sia **dopo la risoluzione DNS** (anti DNS-rebinding di base), coprendo IPv4 (dotted, decimale, esadecimale, ottale) e IPv6:
- `127.0.0.0/8` (loopback), `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
- `169.254.0.0/16` (link-local + `169.254.169.254` metadata cloud), `100.64.0.0/10` (CGNAT), `0.0.0.0/8`
- IPv6: `::1`, `::`, `fe80::/10` (link-local), `fc00::/7` (ULA), IPv4-mapped (`::ffff:127.0.0.1`)
- Hostname: `localhost`, `0.0.0.0`, `[::]`, `[::1]`, `metadata.google.internal`
- Protocolli diversi da `http:`/`https:` vengono rifiutati

Funzioni esportate:

| Funzione | Tipo | Uso |
|----------|------|-----|
| `validatePublicUrl(url)` | sincrona | Controllo sui soli letterali (protocollo, hostname, IP letterale). Firma storica. |
| `assertPublicUrl(url)` | async | Validazione COMPLETA: letterali **+** risoluzione DNS con verifica che TUTTI gli IP risolti siano pubblici. Da usare prima di ogni fetch non fidato. |
| `isPrivateAddress(host)` | sincrona | `true` se l'host (IP letterale in qualsiasi forma) è privato/non instradabile. |

Dettagli completi del nuovo wrapper `safeFetch()` nella sezione [Sicurezza — v3.17.0](#1-difesa-ssrf-centralizzata--safefetch).

### Auth Endpoint Interni

- `/api/internal/*` e `/api/cron/*` richiedono header `Authorization: Bearer CRON_SECRET`
- `/api/debug/reset-data` accessibile solo in `NODE_ENV=development` + ruolo `ADMIN`. In produzione ritorna 404.

### Security Headers

Configurati in `next.config.ts`, applicati a tutte le rotte (`source: "/(.*)"`):

| Header | Valore |
|--------|--------|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `X-XSS-Protection` | `1; mode=block` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` (HSTS, 2 anni) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=()` |
| `Content-Security-Policy` | baseline compatibile con Next (vedi sotto) |

Inoltre, `images.remotePatterns` è ora una **allowlist esplicita** (`i.ytimg.com`, `img.youtube.com`, `*.googleusercontent.com`, `*.gstatic.com`): rimosso `hostname: "**"` che rendeva l'Image Optimizer un open-proxy. Dettagli nella sezione [Sicurezza — v3.17.0](#3-security-headers--content-security-policy).

### Rate Limiting

- `/api/public/video-view`: 1 request/10s per IP (in-memory Map)
- Rate limit **per-utente** sulle azioni costose autenticate (search, audit, audit-batch, gemini) via `enforceUserRateLimit()` — vedi [Sicurezza — v3.17.0](#2-autorizzazione-in-profondità--rate-limit).

### Limiti Input

- pageSize GET `/api/leads`: cap 1-200
- HTML: rifiutato se > 5MB in `extractStrategicData()` e `fetchAndExtractPageText()`
- POST `/api/leads`: validazione Zod (name required, max lengths)
- POST `/api/scheduled-searches`: validazione Zod (max 50 items, query/location max 255)

### Recovery

- `POST /api/cron/recover-stuck-jobs`: resetta job RUNNING da 30+ min a PENDING

---

## Sicurezza — v3.17.0

Release di sicurezza pre-lancio. Centralizza la difesa SSRF, aggiunge una seconda barriera di autorizzazione + rate limit a livello di handler, irrigidisce gli header HTTP e aggiorna le dipendenze con advisory note.

### 1. Difesa SSRF centralizzata — `safeFetch`

File: `src/lib/safe-fetch.ts`

Nuovo wrapper unico per ogni richiesta verso un URL **non fidato** (sito di un lead). Sostituisce le chiamate dirette a `fetch()`. Garantisce due cose:

1. **Validazione DNS pre-richiesta** — prima di OGNI richiesta chiama `assertPublicUrl(url)` (da `src/lib/url-validator.ts`), che risolve il DNS e blocca host che risolvono a IP privati / loopback / link-local / metadata cloud.
2. **Redirect seguiti manualmente** — usa `redirect: "manual"` e segue i 3xx in un ciclo (max 5 hop di default, `SafeFetchOptions.maxRedirects`), **rivalidando ogni hop** con `assertPublicUrl` prima di seguirlo. Questo chiude il bypass classico *"sito pubblico → 301 → http://169.254.169.254/..."* o *→ IP interno*: un URL d'ingresso pulito non basta più ad aggirare il controllo.

```typescript
export async function safeFetch(
  url: string,
  init: RequestInit = {},
  options: SafeFetchOptions = {}   // { maxRedirects?: number }  (default 5)
): Promise<Response>
```

Comportamento: ad ogni iterazione valida `currentUrl`, esegue `fetch(currentUrl, { ...init, redirect: "manual" })`, e se la risposta è un 3xx con header `Location` risolve la destinazione (anche relativa) e ricomincia il ciclo; oltre il numero massimo di redirect lancia un errore. Tutti i chiamanti usano GET, quindi metodo e header restano invariati a ogni hop.

**Regola per gli sviluppatori:** ogni fetch verso un URL di un lead / sito esterno **DEVE** passare per `safeFetch`. Non usare mai `fetch()` diretto su URL che provengono, direttamente o indirettamente, dai dati di un lead.

**Call-site che usano `safeFetch` (v3.17.0):**

| File | Punto |
|------|-------|
| `src/app/api/audit/route.ts` | Fetch HTML homepage (POST singolo + PUT batch) |
| `src/lib/audit/index.ts` | Orchestratore audit |
| `src/lib/audit/blog-detector.ts` | Fetch pagina blog per date/conteggio post |
| `src/lib/audit/seo-checker.ts` | Fetch `sitemap.xml` e `robots.txt` |
| `src/lib/audit/strategic-extractor.ts` | Fetch pagine interne (import dinamico) |
| `src/lib/gemini-analyst.ts` | Scrape sito per Prompt 1 (Analista) |
| `src/lib/ads-intelligence.ts` | Fetch landing page degli annunci |
| `src/lib/background-jobs.ts` | Fetch HTML nei job in background |
| `src/app/api/internal/batch-analysis/route.ts` | Batch analysis manuale |
| `src/app/api/cron/batch-gemini-analysis/route.ts` | Batch Gemini schedulato |
| `src/app/api/leads/manual/route.ts` | Inserimento lead manuale (fetch sito) |
| `src/app/api/leads/[id]/gemini-analysis/route.ts` | Scraping per analisi Gemini |

### 2. Autorizzazione in profondità + rate limit

File: `src/lib/api-auth.ts`

Helper di autorizzazione usati **dentro** gli handler API come SECONDA barriera. Il middleware (`src/middleware.ts`) resta la **PRIMA** barriera (fail-closed: protegge già tutte le rotte `/api` richiedendo una sessione); questi helper garantiscono che una eventuale regressione del matcher del middleware non esponga da sola dati o azioni sensibili.

| Funzione | Ritorna | Scopo |
|----------|---------|-------|
| `requireSession()` | `Gate` (`{ ok, userId, role }` \| `{ ok:false, response }` con 401) | Richiede una sessione valida |
| `requireAdmin()` | `Gate` (401 senza sessione, 403 se non ADMIN) | Richiede sessione **+** ruolo `ADMIN` |
| `enforceUserRateLimit(scope, userId, max, windowMs)` | `NextResponse` 429 oppure `null` | Rate limit per-utente su azione costosa |

**Pattern d'uso** (vedi `src/app/api/searches/route.ts`, `src/app/api/audit/route.ts`, `src/app/api/leads/[id]/gemini-analysis/route.ts`):

```typescript
const gate = await requireSession();
if (!gate.ok) return gate.response;
const limited = enforceUserRateLimit("search", gate.userId, 15, 10 * 60_000);
if (limited) return limited;
// ... gate.userId, gate.role disponibili
```

La risposta 429 include l'header `Retry-After` (secondi residui della finestra).

**Limiti applicati (per-utente, finestra 10 minuti):**

| Scope | Limite | Rotta |
|-------|--------|-------|
| `search` | 15 / 10 min | `POST /api/searches` |
| `audit` | 40 / 10 min | `POST /api/audit` |
| `audit-batch` | 10 / 10 min | `PUT /api/audit` (batch) |
| `gemini` | 40 / 10 min | `POST /api/leads/[id]/gemini-analysis` |

**Store rate limit** (`src/lib/rate-limit.ts`): `rateLimit(key, max, windowMs)` è **in-memory e per-processo** (Map di bucket con auto-pulizia delle chiavi scadute oltre i 5000 elementi). Va bene come freno ad abusi/brute-force con una **singola istanza PM2** (setup attuale). Per un deploy **multi-istanza** servirebbe uno store condiviso (es. **Redis**) — vedi ROADMAP.

### 3. Security headers + Content-Security-Policy

File: `next.config.ts`

Aggiunta una **`Content-Security-Policy`** come ultima linea di difesa contro XSS/clickjacking. Baseline compatibile con Next (script/style inline ancora ammessi); immagini, font, iframe e media solo via HTTPS; `object-src`/`base-uri`/`form-action` blindati. L'irrigidimento a **nonce** per gli script inline è hardening futuro.

```
default-src 'self'
base-uri 'self'
object-src 'none'
frame-ancestors 'none'
form-action 'self'
script-src 'self' 'unsafe-inline' 'unsafe-eval'
style-src 'self' 'unsafe-inline'
img-src 'self' data: blob: https:
font-src 'self' data:
connect-src 'self' https:
frame-src 'self' https:
media-src 'self' https: blob:
```

Header presenti (tutti su `source: "/(.*)"`): `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Strict-Transport-Security` (HSTS 2 anni, `includeSubDomains; preload`), `Permissions-Policy` (camera/microphone/geolocation/interest-cohort disattivati), `Content-Security-Policy`.

**Image Optimizer non più open-proxy:** `images.remotePatterns` è ora una allowlist esplicita di host (`i.ytimg.com`, `img.youtube.com`, `*.googleusercontent.com`, `*.gstatic.com`). Rimosso il precedente `{ protocol: "https", hostname: "**" }`, che permetteva all'optimizer di proxare immagini da qualsiasi host (vettore SSRF/DoS). Eventuali nuovi host immagine vanno aggiunti qui esplicitamente.

### 4. Dipendenze e advisory

| Pacchetto | Versione | Motivo |
|-----------|----------|--------|
| `next` | 16.1.1 → **16.2.9** | Chiude advisory middleware / SSRF / request smuggling |
| `jspdf` | → **4.2.1** | Patch sicurezza |
| `undici` | → **7.28.0** | Patch sicurezza (transitiva) |
| `form-data` | → **4.0.6** | Patch sicurezza (transitiva) |

**Stato `npm audit --omit=dev`:** 0 critical, 0 high, **9 moderate** residue. Tra queste, l'advisory di `next` traccia a `postcss` (XSS in fase di stringify CSS, **build-time**, non sfruttabile a runtime e non risolvibile senza declassare Next); le restanti moderate sono in dipendenze transitive (es. `nodemailer`, `@anthropic-ai/sdk`, `@hono/node-server` via `@prisma/dev`) e non risultano sfruttabili nel contesto d'uso dell'app. Nessuna vulnerabilità critical/high aperta.

**Requisito Node:** Prisma 7 richiede **Node ≥ 20.19**. Conformi sia il Docker `node:20-slim` sia la CI (`node 20`). `package.json` dichiara `engines.node >= 20.0.0`.

---

## Componenti UI

### Layout
| File | Componente |
|------|-----------|
| `layout/sidebar.tsx` | Sidebar collassabile con badge conteggi e polling |
| `layout/sidebar-context.tsx` | Context per stato collapsed sidebar (localStorage) |
| `layout/command-palette.tsx` | Cmd+K ricerca globale lead + navigazione |
| `layout/breadcrumb.tsx` | Breadcrumb navigazione contestuale |
| `layout/mobile-header.tsx` | Header mobile responsive |
| `layout/bottom-nav.tsx` | Navigazione bottom mobile |

### Lead
| File | Componente |
|------|-----------|
| `leads/audit-button.tsx` | Bottone avvia audit |
| `leads/audit-check.tsx` | Semaforo audit (verde/ambra/rosso) |
| `leads/audit-pdf-button.tsx` | Generazione PDF report audit con jsPDF |
| `leads/audit-radar.tsx` | Radar chart a 6 assi per panoramica audit |
| `leads/pipeline-stage-selector.tsx` | Selettore stadio pipeline |
| `leads/pipeline-page.tsx` | Vista pipeline riutilizzabile (con hideHeader) |
| `leads/score-ring.tsx` | Anello SVG circolare animato per score |
| `leads/talking-points-grouped.tsx` | Talking points raggruppati per servizio |

### Dashboard
| File | Componente |
|------|-----------|
| `dashboard/funnel-chart.tsx` | Funnel chart pipeline con Recharts |

### Shadcn/ui (`components/ui/`)
button, card, dialog, input, textarea, table, tabs, select, dropdown-menu, switch, badge, label, separator, input-otp, sonner, skeleton

---

## Tipi e Interfacce

### Tipi Audit (`src/types/index.ts`)

```typescript
interface AuditData {
  website?: WebsiteAudit;
  seo?: SEOAudit;
  tracking?: TrackingAudit;
  social?: SocialAudit;
  content?: ContentAudit;
  emailMarketing?: EmailMarketingAudit;
  trust?: TrustAudit;
  tech?: TechStackAudit;
}
```

---

## Configurazione

### next.config.ts

```typescript
{
  output: "standalone",
  poweredByHeader: false,
  // Allowlist esplicita (niente "**" → no open-proxy). Vedi Sicurezza v3.17.0.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
      { protocol: "https", hostname: "*.gstatic.com" },
    ],
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-XSS-Protection", value: "1; mode=block" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        { key: "Content-Security-Policy", value: "/* baseline — vedi Sicurezza v3.17.0 */" },
      ]
    }]
  }
}
```

### middleware.ts

- Protezione JWT su tutte le route — **PRIMA barriera** (fail-closed). La SECONDA barriera è negli handler via `src/lib/api-auth.ts` (`requireSession`/`requireAdmin`).
- Route pubbliche: `/login`, `/forgot-password`, `/reset-password`
- Route API pubblica: `/api/auth`, `/api/public/*`, `/api/health`

### Credenziali Test

| Servizio | Credenziali |
|----------|-------------|
| Login CRM | `admin@agenzia.it` / `admin123` |
| Database locale | `postgresql://alessio@localhost:5432/sales_app` |

---

## Variabili d'Ambiente

```env
# === OBBLIGATORIE ===

# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/sales_app"

# NextAuth
NEXTAUTH_SECRET="openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"     # o https://crm.karalisdemo.it

# === OPZIONALI ===

# Apify (senza token funziona in mock mode)
APIFY_TOKEN=""
APIFY_WEBHOOK_SECRET=""

# Gemini AI
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"

# Cron Secret (per endpoint interni e cron)
CRON_SECRET=""

# SMTP per email
SMTP_HOST="mail.karalisweb.net"
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=""
SMTP_PASSWORD=""
SMTP_FROM="noreply@karalisweb.net"
```

---

## Docker e Deploy

### Docker Compose (3 servizi)

| Servizio | Immagine | Porta | Note |
|----------|---------|-------|------|
| `db` | postgres:16-alpine | interna | Volume: postgres_data |
| `migrate` | build locale | - | Profile: migrate (opzionale) |
| `app` | build locale | 3003:3000 | Dipende da db healthy |

### Dockerfile (Multi-stage)

1. **deps** - Installa npm dependencies
2. **builder** - Genera Prisma client + build Next.js standalone
3. **runner** - Immagine minima con OpenSSL per Prisma

### Deploy in Produzione

Il deploy usa PM2 (non Docker) sul VPS Contabo:

```bash
# Deploy automatico (auto-patch bump):
./deploy.sh "descrizione modifiche"

# Con bump versione esplicito:
./deploy.sh --bump minor "nuova feature"

# Senza bump:
./deploy.sh --no-bump "hotfix veloce"
```

Lo script esegue 9 step: versioning → verifica CHANGELOG → verifica Git → build locale → commit → push → pull VPS → npm install + Prisma → build server → restart PM2 + health check

Vedi `DEPLOY.md` per tutti i dettagli.

---

## Troubleshooting

### Problemi Comuni

| Problema | Soluzione |
|----------|----------|
| App non si avvia | `ssh root@185.192.97.108 'pm2 logs sales-crm --lines 50'` |
| Errore build | `ssh root@185.192.97.108 'cd /opt/sales-app && npm run build 2>&1 \| tail -30'` |
| DB non connesso | Verifica `DATABASE_URL` nel `.env` sul server |
| Prisma errore | `ssh root@185.192.97.108 'cd /opt/sales-app && npx prisma generate'` |
| Porta occupata | `ssh root@185.192.97.108 'lsof -i :3003'` |
| Nginx errore | `ssh root@185.192.97.108 'nginx -t && systemctl reload nginx'` |
| Job bloccati | `curl -X POST .../api/cron/recover-stuck-jobs -H "Authorization: Bearer CRON_SECRET"` |
| Health check | `curl http://localhost:3000/api/health` → `{"status":"ok"}` o 503 |

### Comandi Debug Utili

```bash
# Logs in tempo reale
ssh root@185.192.97.108 'pm2 logs sales-crm'

# Status processo
ssh root@185.192.97.108 'pm2 show sales-crm'

# Apri Prisma Studio (locale)
cd sales-app && npm run db:studio

# Reseed database
npm run db:seed

# Rigenera Prisma client
npx prisma generate

# Backup database
./scripts/backup-db.sh
```

---

*Documentazione aggiornata il 2026-06-16 | KW Sales CRM v3.17.0*

---

## Registro unico dei soggetti (v3.40.0)

Prima tappa della Fase 1 di `PIANO-ORCHESTRAAI-v1.md`. **Additiva**: nessun modello
preesistente è stato toccato.

### Modello dati

| Tabella | Ruolo |
|---|---|
| `subjects` | Soggetto economico canonico. Campi minimi: `display_name`, `google_place_id` (unique), `primary_domain`, `vat_number` (sempre `NULL`, vedi OPEN-02), `country_code`. |
| `subject_identities` | `(source, external_id)` unique. `source` ∈ `crm_lead`, `crm_opportunita`, `crm_bnimembro`, `gads_account`, `seoi_client`, `hub_project`. `payload` jsonb con la fotografia dei campi di origine. |
| `reconciliation_candidates` | Coda manuale. `(left_subject_id, right_subject_id)` unique, `reason`, `score`, `evidence`, `status` ∈ `PENDING`/`MERGED`/`REJECTED`. |

Migrazione: `prisma/migrations/20260811090000_add_subject_registry/`
— `migration.sql` + **`rollback.sql` scritto prima dell'esecuzione** (regola 0.8).
Puramente additiva: 3 `CREATE TABLE`, 2 `CREATE TYPE`, indici, chiavi esterne.
Zero `DROP`, zero `ALTER` distruttivi.

### Codice

```
scripts/subject-registry/
├─ lib/normalize.mjs     normalizzazione domini/nomi, similarità, frequenze
├─ dataset.dev.mjs       dataset finto con attese dichiarate
├─ seed-dev.mjs          popola l'ambiente di sviluppo (rifiuta URL non-localhost)
├─ import.mjs            lettura origini → deduplicazione → scrittura registro
└─ report.mjs            genera docs/inventory/sovrapposizioni.md
```

Pagina: `src/app/(dashboard)/registro-soggetti/page.tsx` (server component, sola lettura).

### Regole di deduplicazione

Uniscono, tramite insiemi disgiunti (union-find):

1. `normalizePlaceId` uguale → stesso soggetto.
2. `normalizeDomain` uguale **e** non in `HOSTING_SUFFIXES` → stesso soggetto.

`normalizeDomain` rimuove schema, credenziali, porta, percorso, query, frammento,
`www.` iniziale e punto finale; scarta IP, host senza punto e TLD di un carattere.

**Non uniscono mai** (finiscono in coda con un punteggio):

| `reason` | Punteggio | Quando |
|---|---:|---|
| `shared_email_domain` | 0,75 | dominio di posta aziendale = dominio di un altro soggetto (i provider pubblici sono in blocklist) |
| `domain_host_mismatch` | 0,65 | un dominio è sottodominio dell'altro |
| `same_normalized_name` | 0,60 | `normalizeName` identica |
| `similar_name` | ≤0,55 | Dice sui bigrammi ≥ 0,80 |
| `shared_distinctive_tokens` | 0,45 | ≥2 token condivisi con copertura ≥50 % del nome più corto; il criterio di rarità su token singolo si attiva solo con corpus ≥ `MIN_CORPUS_FOR_SINGLE_TOKEN` (200) |
| `shared_hosting_domain` | 0,30 | stesso dominio di hosting condiviso |

### Sola lettura sulle origini

- SQLite aperto con `new DatabaseSync(file, { readOnly: true })`.
- PostgreSQL: solo `SELECT`.
- `seed-dev.mjs` termina con errore se `DEV_*_URL` non punta a `localhost`/`127.0.0.1`.
- Il registro è ricostruibile per intero: `import.mjs` fa `TRUNCATE` **solo** delle
  tre tabelle del registro, mai delle anagrafiche.

### Limite noto

`google_ads_accounts` non espone né `place_id` né dominio (`docs/inventory/gads.md`,
S-05): gli account GADS non sono deduplicabili automaticamente e possono solo essere
proposti per somiglianza di ragione sociale.

### Variabili d'ambiente degli script

| Variabile | Uso |
|---|---|
| `SRC_CRM_URL` | copia del DB CRM (lettura) |
| `SRC_GADS_URL` | copia del DB GADS (lettura, opzionale) |
| `SRC_SEOI_DB` | copia del file SQLite SEOI (opzionale) |
| `SRC_HUB_DB` | copia del file SQLite HUB (opzionale) |
| `TARGET_URL` | database che ospita il registro |
| `REPORT_OUT`, `REPORT_STAMP`, `DATASET_LABEL` | generazione del rapporto |

---

## Tenancy e isolamento (v3.41.0)

Seconda tappa della Fase 1 di `PIANO-ORCHESTRAAI-v1.md`. **Additiva.**

### Modello

| Tabella | Note |
|---|---|
| `organizations` | `slug` unique. Invisibile in UI quando ne esiste una sola. |
| `companies` | FK → `organizations` (`onDelete: Restrict`), `slug` unique, `status`, `vat_number`. |
| `projects_core` | FK → `companies`, unique `(company_id, slug)`. Nome fisico scelto per non collidere con `hub.projects` (piano, sezione 3.3). Porta la conoscenza condivisa della sezione 3.4: `value_proposition`, `tone_of_voice`, `reference_contact`. |
| `licences` | Una per Company (`company_id` unique). `max_projects` 2, `max_users` 3: **colonne**, non costanti. |
| `memberships` | `(user_id, role, scope_type, scope_id)` unique. `scope_id` è null solo per `GLOBAL`. |
| `subjects.company_id` | Colonna aggiunta, **nullable**. FK `Restrict`. |

Enum: `TenantStatus`, `MembershipRole` (7 valori, sezione 2 del piano), `ScopeType`
(`GLOBAL`, `ORGANIZATION`, `COMPANY`, `PROJECT`, `RESOURCE`).

Migrazione `20260811120000_add_tenancy` + `rollback.sql` scritto prima
dell'esecuzione. Verificato: zero `DROP TABLE`, zero `DROP COLUMN`, zero
`SET NOT NULL`.

### Codice

```
src/lib/core/
├─ access-context.ts   resolveAccessContext(userId) → AccessContext
├─ tenant-guard.ts     tenantScoped(ctx) → client Prisma già filtrato
└─ __tests__/isolation.test.ts
scripts/tenancy/bootstrap.mjs   avvio idempotente
```

**`resolveAccessContext`** legge le Membership ed espande gli scope:
`ORGANIZATION` → tutte le sue Company. **Non** espande `PROJECT` → `COMPANY`:
sarebbe una scalata di privilegi, e il criterio di completamento della Fase 1
lo vieta esplicitamente.

**`tenantScoped`** usa `$extends` con `$allOperations`. Tre categorie:

| Categoria | Modelli | Filtro |
|---|---|---|
| `SCOPED_BY_COMPANY` | `subject`, `project`, `licence` | `companyId in (...)` |
| `SCOPED_BY_ID` | `company` | `id in (...)` |
| `SCOPED_BY_RELATION` | `subjectIdentity`, `reconciliationCandidate` | risale al soggetto |

`COMMERCIAL_ONLY` (`licence`) è invisibile quando `canSeeCommercialData` è falso.
`PLATFORM_ADMIN` salta ogni filtro. Ambito vuoto → `{ id: { in: [] } }`, mai
nessuna riga. Le scritture: con `where` si restringono, senza `where` devono
dichiarare una `companyId` in ambito, altrimenti sollevano.

I modelli non elencati passano non filtrati **per scelta**: `Lead`, `Activity`,
`Task` e gli altri non hanno ancora una colonna di tenant. Vanno aggiunti alla
mappa quando l'avranno.

### Test

`npm run test:isolation` — dieci casi. Gira solo se `DATABASE_URL` punta a
localhost: `describe.runIf(isLocal)`. Copre lettura, lettura diretta per id,
conteggio, creazione, `updateMany`, `deleteMany` oltre confine, più i casi
`PROJECT_MEMBER` e utente senza alcuna membership.

### Avvio

```bash
npm run tenancy:bootstrap
```

Idempotente. Crea Organizzazione, Azienda, Licenza e Progetto per Karalisweb,
assegna una Membership a ogni utente (`ADMIN` → `PLATFORM_ADMIN` con scope
`GLOBAL`, gli altri → `COMPANY_MEMBER`), e riempie `subjects.company_id` dove
è vuoto. Tutto in una transazione.

### Limite noto

Un `PROJECT_MEMBER` non vede alcun soggetto: i soggetti stanno a livello di
Azienda e non esiste ancora un legame Soggetto ↔ Progetto. È deliberato — la
scelta prudente è non vedere niente, non vedere tutto.

---

## Adapter di sola lettura (v3.43.0)

Criticità 2 del piano, **soluzione di riserva**: accesso in sola lettura ai
database degli altri moduli in attesa delle API. *Mai in scrittura.*

```
src/lib/adapters/
├─ types.ts    EsitoModulo<T>, prova(), forme dei dati
├─ sqlite.ts   apertura readOnly di un file SQLite
├─ gads.ts     PostgreSQL, aggancio per customer_name
├─ seoi.ts     SQLite, aggancio per dominio
└─ hub.ts      SQLite, aggancio per dominio del wp_url
```

**Configurazione** (assente ⇒ modulo mostrato come "non collegato"):

| Variabile | Contenuto |
|---|---|
| `ADAPTER_GADS_URL` | stringa di connessione, utenza in sola lettura |
| `ADAPTER_SEOI_DB` | percorso del file SQLite |
| `ADAPTER_HUB_DB` | percorso del file SQLite |

**Garanzie.** `leggiSqlite` apre con `{ readOnly: true }`. Su PostgreSQL solo
`SELECT`, pool limitato a 2 connessioni. `prova()` cattura l'errore e lo
restituisce come `EsitoModulo`: un modulo irraggiungibile non propaga
l'eccezione e non fa cadere la pagina.

`node:sqlite` è importato con specificatore calcolato e tipizzato a mano:
`@types/node` è alla 20 e non lo dichiara ancora. `next.config.ts` lo elenca in
`serverExternalPackages` perché non va impacchettato.

**Pagina** `src/app/(dashboard)/registro-soggetti/[id]/page.tsx`, server
component. Legge il soggetto dal **client filtrato**: un id fuori ambito
produce 404, non una fuga di dati.

**Limite noto.** L'aggancio a GADS è per `lower(customer_name)`. È debole e
dichiarato: quella tabella non ha `place_id` né dominio. Quando GADS avrà una
delle chiavi canoniche, l'adapter va cambiato.

---

## Squadra di agenti (v3.44.0)

Progetto e decisioni: `PROGETTO-AGENTI.md`. Il CRM viene riprogettato come squadra di agenti;
il passo 1 introduce il motore (lavori, referti, regista, cassetta) e i quattro agenti economici.

### Tabelle (nuove, separate da `leads`)

| Tabella | Modello | Ruolo |
|---|---|---|
| `agent_runs` | `AgentRun` | Un lavoro = un agente su un'azienda. Stato `IN_CODA/IN_CORSO/FATTO/FALLITO`, errore, costo in centesimi. Sostituisce le code in memoria: sopravvive ai riavvii. |
| `agent_reports` | `AgentReport` | Il referto: `summary`, `findings` (JSON dell'agente), `levers` `[{servizio, testo, prova}]`, `evidence` `[{cosa, fonte, citazione}]`, `confidence`, `valid_until`. |
| `approval_items` | `ApprovalItem` | La cassetta: `kind` (`FASCICOLO_BASE`), `payload`, stato `IN_ATTESA/APPROVATO/SCARTATO`, chi e quando ha deciso. |

Migrazione: `prisma/migrations/20261015090000_squadra_agenti/migration.sql`, **solo additiva e
idempotente**, da applicare a mano con `psql` (il DB di produzione ha `_prisma_migrations` vuota).

**Schema = produzione.** Dalla 3.44 lo schema contiene anche `module_entitlements` (enum
`PlatformModule`) e 11 colonne di `projects_core` che esistevano solo nel DB di produzione (lavoro
del branch `fase1`, mai arrivato in main). Senza, `db push --accept-data-loss` del deploy le
avrebbe cancellate. Verifica: `prisma migrate diff --from-config-datasource --to-schema` su una
copia di produzione deve essere vuoto.

### Codice (`src/lib/agents/`)

| File | Contenuto |
|---|---|
| `tipi.ts` | `Leva`, `Prova`, `Referto`, `AgenteEseguibile`, `SERVIZI` |
| `pagina.ts` | `scaricaPagina` (homepage SSRF-safe, header da browser, URL finale dopo i redirect), `scaricaTesto` |
| `agenti/tecnico.ts` | 2.5 — `detectTech` + anno del © (`annoCopyright`) + PHP da `X-Powered-By`. Validità 90 gg |
| `agenti/seo.ts` | 3 — `checkSEO` → leve. Validità 60 gg |
| `agenti/blog.ts` | 3.5 — API WordPress → feed RSS/Atom → `checkBlog`. Validità 30 gg |
| `agenti/tracciamenti.ts` | 5 — `detectTracking` → leve; con GTM la fiducia scende a MEDIA. Validità 60 gg |
| `registro.ts` | `SQUADRA` (tutti gli agenti previsti, con stato) e `AGENTI_ESEGUIBILI` |
| `regista.ts` | **Logica pura**: `agentiDaEseguire` (validità, pausa 20 h dopo un fallimento, stop dopo 3 di fila), `valutaFascicolo` (soglia 3 leve) |
| `turno.ts` | Accesso al DB: `sbloccaLavori` (IN_CORSO > 30 min → FALLITO), `scegliAziende` (prima le mai viste per `opportunity_score`, poi scaduti/da riprovare), `lavoraSuAzienda` (homepage scaricata una volta per tutti gli agenti), `proponiInCassetta` (una volta per azienda), `eseguiTurno` (4 aziende in parallelo) |

Aziende escluse: senza sito, `unsubscribed`, stadi `NON_TARGET`, `SENZA_SITO`, `CLIENTE`, `PERSO`, `ARCHIVIATO`.

Test: `src/lib/agents/__tests__/` (regista e i quattro agenti, su HTML/feed finti).

### API

| Rotta | Auth | Cosa fa |
|---|---|---|
| `POST /api/cron/squadra?limit=20` | `CRON_SECRET` | Un turno (max 100 aziende) |
| `POST /api/squadra/lancia` | ADMIN, 6 lanci/10 min | Turno a mano, max 10 aziende |
| `GET /api/squadra` | sessione | Registro + lavori 7 gg + conteggi + errori più frequenti |
| `GET /api/cassetta?stato=` | sessione | Voci della cassetta con l'azienda |
| `POST /api/cassetta/[id]` | sessione | `{decisione: APPROVATO|SCARTATO}`; una voce si decide una volta sola (409 se già decisa) |

Pagine: `/squadra`, `/cassetta`; componente `FascicoloCard` nella scheda lead. Badge `cassetta` in `/api/dashboard/mission`.

### Orologio

Crontab del VPS (unico scheduler):
`15 0-5 * * * curl -s -X POST -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3003/api/cron/squadra?limit=20"` → 6 turni a notte, ~120 aziende.

### Limiti noti

- Su 20 aziende reali, 7 siti hanno risposto 403/503 (protezioni anti-programma): si potranno leggere solo con gli agenti di browser.
- I tag dentro Google Tag Manager non si vedono dall'HTML statico: l'agente Tracciamenti lo dichiara.
- "Approfondisci" in cassetta per ora registra solo la decisione.


---

## Squadra di agenti completa (v3.45.0)

Tutti gli agenti di `PROGETTO-AGENTI.md` sono in `src/lib/agents/`. Registro e istruzioni dei
lavori di browser: `registro.ts`.

### L'imbuto (`turno.ts`)

1. **Base** (gratis) — `tecnico`, `seo`, `blog`, `tracciamenti` su tutte le aziende con sito
   (`BASE_AZIENDE`). Con ≥ 3 leve → `ApprovalItem` `FASCICOLO_BASE`.
2. **Approfondimento** — solo se `FASCICOLO_BASE` è `APPROVATO`: agenti di server a pagamento
   `lettore` (AI), `posizioni` (DataForSEO SERP), `google_ads` (DataForSEO Ads Transparency,
   `target` = dominio, annuncio "attivo" se `last_shown` negli ultimi 14 giorni) + lavori di browser
   accodati (`social`, `meta_ads`, `linkedin_azienda`, `decision_maker`), una volta sola, senza
   ripetizione automatica se falliscono.
3. **Sintesi** — quando tutti gli agenti dell'approfondimento hanno chiuso (referto valido o
   fallimento; i lavori di browser mai presi scadono dopo 3 giorni): catena `coerenza` →
   `regista_video` → `scheda_leve` → `aggancio` (si riparte dal primo anello mancante; al primo
   errore la catena si ferma). Poi `ApprovalItem` `SCHEDA_CONTATTO` (una per azienda).

Ogni turno: `sbloccaLavori` (server IN_CORSO > 30 min, browser IN_CORSO > 3 h, browser IN_CODA > 3
giorni → FALLITO), poi le approvate (`ceil(limit/4)`), poi la raccolta base.

### Moduli

| File | Ruolo |
|---|---|
| `ai.ts` | `chiediJSON` — Claude `claude-opus-5-5` (structured output, `fallbacks: "default"`, effort medium) se `ANTHROPIC_API_KEY`, altrimenti Gemini (`GEMINI_MODEL`, default `gemini-2.5-flash`). `REGOLE_COMUNI`: Metodo SD, niente fatti inventati, niente tono da venditore |
| `costi.ts` | Costo in centesimi di euro (decimali): DataForSEO dal campo `cost` della risposta; AI da token × `LISTINO_AI`. Cambio USD→EUR fisso `AGENTI_EUR_PER_USD` (default 0,92: **assunzione**). Tetto `AGENTI_BUDGET_EUR` (default 70) |
| `dataforseo.ts` | Client con costo; `dominio()` |
| `materiali.ts` | Referti in forma compatta per l'AI; `citazioneVera` (anti-allucinazione, accetta citazioni composte " / ") |
| `agenti/lettore.ts`, `posizioni.ts`, `google-ads.ts`, `sintesi.ts` | Agenti 2, 3, 4, 11, 13, 12, 10 |
| `esploratore.ts` | Agente 1 (Google Search): prossima coppia `SearchCategory` × `SearchLocation` non cercata da 60 giorni, SERP depth 30, filtro `NON_AZIENDE`, dedup per dominio, franchising → `NON_TARGET`; lead `source = "google_search"`, `address` = città |
| `browser.ts` | Coda browser: `prendiLavori` (presa atomica), `SchemaChiusura` (zod), `chiudiLavoro`; validità per agente |
| `bni-regole.ts` | **Puro**: `stessoRuolo`, `eSardo`, `formatoDa`, `dirigenzaDa`, `coperturaCapitolo`, `azioneCapitolo`, `REGIONI_ITALIA` |
| `bni.ts` | `importaMappaBni` (crea/completa capitoli e membri, non cancella), `eseguiTurnoBni`: B4 copertura (referto per capitolo, 1 giorno), B2 azione per capitolo (`AZIONE_BNI`, Sardegna ogni 7 giorni, altrove ogni 60), B1 accoda una regione (90 giorni), B3 messaggi per le azioni approvate (`MESSAGGIO_BNI`) |

### Database (migrazione `20261016090000_squadra_completa`, additiva, via psql)

- `agent_runs`, `agent_reports`, `approval_items`: `lead_id` facoltativo + `bni_chapter_id`,
  `bni_membro_id`; `agent_runs.input` (JSONB); `agent_runs.cost_cents` → `DOUBLE PRECISION`.
- `bni_chapters`: `regione_italiana`, `provincia`, `bni_connect_url`, `mapped_at`.
- `bni_membri`: `leadership_role`, `conosciuto_at` (PATCH `/api/bni/membri/[id]` accetta
  `conosciuto` e `leadershipRole`).

### API

| Rotta | Auth | Cosa fa |
|---|---|---|
| `POST /api/cron/squadra?limit=20` | `CRON_SECRET` | Turno commerciale (base + approfondimento + sintesi) |
| `POST /api/cron/squadra-bni` | `CRON_SECRET` | Turno BNI |
| `POST /api/cron/esploratore?ricerche=1` | `CRON_SECRET` | Ricerche Google (max 5) |
| `GET /api/agenti/browser/lavori?limit=5` | `AGENTI_BROWSER_KEY` (middleware) | Presa in carico lavori di browser |
| `POST /api/agenti/browser/referto` | `AGENTI_BROWSER_KEY` | Chiusura con referto validato (400 con dettaglio se non valido, 409 se non in corso) |
| `POST /api/squadra/lancia` | ADMIN | `{squadra: commerciale|bni|esploratore}` |

`ApprovalItem.kind`: `FASCICOLO_BASE`, `SCHEDA_CONTATTO`, `AZIONE_BNI`, `MESSAGGIO_BNI`
(approvato → membro da `DA_AVVICINARE` a `RICHIESTA_121`).

### Agenti di browser

> **v3.137 (2026-11-26): i lavori che agiscono a nome di Alessio (`scalda`, `collega`, `contatta_persona`) sono spenti.**
> Interruttore unico `AZIONI_SOCIAL_SPENTE` in `src/lib/agents/browser-regole.ts`: `agentiPrendibili()` non li dà mai
> all'agente e `accodaContatti`/`accodaCollega`/`accodaScalda` in `rete.ts` non li accodano. Restano i lavori di sola
> lettura. Motivo e seguito: `PROGETTO-ACQUISIZIONE-FUORI-BNI.md`.

Istruzioni operative in `agenti-browser/ISTRUZIONI.md`. **Dalla v3.134 girano sul VPS**, non più
sull'app Claude del Mac (che si fermava per Mac spento, estensione scollegata, permessi Chrome senza risposta).

Sul VPS (installazione idempotente: `bash /opt/sales-app/agenti-browser/server/installa.sh` da root):
- utente `agente` (home `/home/agente`), senza privilegi;
- `agente-schermo` (Xvfb `:99`), `agente-chrome` (Google Chrome stabile, profilo `/home/agente/profilo` con gli
  accessi di Alessio a LinkedIn/Instagram/Facebook, CDP su `127.0.0.1:9222`), `agente-vnc` (x11vnc `127.0.0.1:5901`)
  e `agente-novnc` (websockify `127.0.0.1:6080`): servizi systemd, nessuna porta aperta all'esterno;
- cron di `agente`: `7 * * * * /home/agente/giro.sh` → `claude -p` con `prompt.md`, Playwright MCP
  (`@playwright/mcp@0.0.86`, comando `playwright-mcp --cdp-endpoint`) e strumenti limitati (`mcp__playwright`, `crm-agenti.sh`,
  Write/Read solo in `referti/`). Un giro alla volta (`flock`), max 55 minuti, log in `/home/agente/log/`;
- `crm-agenti.sh` parla con il CRM su `127.0.0.1:3003`; dalle 22 alle 8 (ora italiana) aggiunge `soloLettura=1`:
  `prendiLavori` salta `AZIONI_BROWSER` (`scalda`, `collega`, `contatta_persona`), regole in `browser-regole.ts`
  (test `__tests__/browser-notte.test.ts`);
- segreti: `/home/agente/.config/crm.env` (chiave presa dal `.env` del CRM) e `/home/agente/.config/claude-token`
  (token dell'abbonamento Claude di Alessio, `claude setup-token`, messo con `scripts/agente-server-token.sh`).

Dal Mac: `scripts/agente-server-vista.sh` apre lo schermo del Chrome del server (tunnel SSH su 6080) per gli
accessi ai social o per guardare un giro.

### Orologio (crontab VPS)

- `15 0-5 * * *` squadra (20 aziende a turno)
- `0 7 * * *` squadra-bni
- `30 6,14 * * 1-5` esploratore (1 ricerca)

### Limiti noti

- Gli agenti di browser (v3.134) lavorano dal VPS, cioè da un indirizzo di datacenter: LinkedIn può chiedere
  verifiche o far scadere l'accesso più spesso; in quel caso i lavori LinkedIn falliscono con "accesso scaduto sul
  server" finché Alessio non rientra con `scripts/agente-server-vista.sh`.
- Il costo dell'AI è calcolato dai token con il listino in `costi.ts`; il cambio dollaro→euro è fisso.
- I nomi delle aziende trovate su Google sono ricavati dal titolo o dal dominio: possono essere imprecisi.

---

## Pipeline di vendita (v3.46.0)

Una sola pipeline per tutte le origini, in tabelle sue (`Lead` non cresce).

### Database (migrazione `20261016150000_pipeline_vendita`, additiva, via psql)

- `trattative` (`Trattativa`): nome, origine (`squadra|bni|opportunita|passaparola|sito|cliente`),
  stadio (`TrattativaStadio`), collegamento facoltativo a `leads` / `bni_membri` / `opportunita`
  (`ON DELETE SET NULL`), referente/telefono/email, `call_at`, `trascrizione`, `valore_euro`,
  `prossimo_passo`, `prossima_data`, `recall_fatti`, `motivo_uscita`, `ultimo_nurturing_at`, `chiusa_at`.
- `trattativa_eventi`: diario (`STADIO`, `NOTA`, `MESSAGGIO`, `TRASCRIZIONE`).
- `agent_runs`, `agent_reports`, `approval_items`: `trattativa_id` facoltativo.

### Codice (`src/lib/vendita/`)

| File | Contenuto |
|---|---|
| `regole.ts` | **Puro**: `STADI`, `TRANSIZIONI`/`puoPassare`, `ATTESA_GIORNI` (follow-up 3, lettera 7, recall 7, nurturing 45), `PASSO_DEFAULT`, `RECALL_MASSIMI` (2), `agenteDaFare` (quale agente lavora), `inRitardo`, `MOTIVI_USCITA` |
| `agenti.ts` | V1 `preparaCall`, V2 `dopoCall` (citazioni verificate sulla trascrizione, `[INVESTIMENTO]` al posto dei prezzi), V3 `preparaRecall`, V4 `preparaNurturing`; contesto dai referti della squadra / scheda BNI / opportunità |
| `trattative.ts` | `creaTrattativa` (una aperta per azienda/persona; lead → `CALL_FISSATA`), `cambiaStadio` (validato, chiude le voci superate; incarico → lead `CLIENTE`, exit → `PERSO` + `lostReason`), `eseguiAgenteVendita`, `eseguiTurnoVendita`, `applicaDecisioneVendita` |

Voci di cassetta: `PREPARAZIONE_CALL`, `DOPO_CALL` (approvare applica la raccomandazione: lettera →
`LETTERA_INVIATA`, follow-up, nurturing, exit), `RECALL` (approvare → `RECALL`, +7 giorni; scartare →
rimanda di 7), `NURTURING_PROPOSTO`, `MESSAGGIO_NURTURING` (approvare → +45 giorni; scartare → salta il giro).

### La fila configurabile (v3.93)

- Migrazione `20261103090000_vendita_fila` (additiva, idempotente, via psql): valore `RICHIESTA_INFO` in
  `TrattativaStadio` (prima di `CALL_FISSATA`), `trattative.passo` + `trattative.passo_dal`, tabella
  `vendita_config` (una riga `default`, JSON `passi` e `origini`).
- `fila.ts` (**puro**): `PASSI_DEFAULT` (richiesta → call_fissata → call_fatta → preventivo → accettato, ognuno con
  il suo stadio), `ORIGINI_DEFAULT`, `normalizzaPassi` (i fissi restano, accesi e nel loro ordine; i mancanti
  tornano dopo il fisso precedente), `passoAttuale` (senza `passo` vale lo stadio), `passoSuccessivo` (salta gli
  spenti), `promemoria` (fermo da più di `giorni`; per la call si conta da `call_at`; niente per EXIT/NURTURING).
- `config.ts`: `caricaConfigVendita`/`salvaConfigVendita`, `nomeOrigine`, `promemoriaVendita` (usata da
  `/api/oggi` → "Da non dimenticare" e dal report del mattino).
- `trattative.ts`: `creaTrattativa({ richiesta: true })` apre in `RICHIESTA_INFO`; `cambiaStadio` porta il
  passo dello stadio nuovo (i rami RECALL/FOLLOW_UP/NURTURING/EXIT lo lasciano) e usa i giorni del passo
  "preventivo" per il primo richiamo; `vaiAlPasso` (passo fisso → `cambiaStadio`, con `callAt` obbligatoria
  per la call; passo aggiunto → solo `passo`/`passo_dal` + evento `PASSO`).
- `ATTESA_GIORNI`: preventivo (`LETTERA_INVIATA`) 3, recall 4 (richiami a 3 e 7 giorni).
- UI: `NuovaRichiestaDialog` (Oggi e Trattative), barra dei passi + pulsante "Avanti" nella scheda,
  `PannelloVendita` (`@hello-pangea/dnd`) in Impostazioni → Vendita e `/trattative/configura`.
- API: `GET/PUT /api/vendita/config`; `PATCH /api/trattative/[id]` accetta `passo` (+ `callAt`); `POST /api/trattative`
  accetta `richiesta`, `nota` e qualsiasi `origine` (id della lista configurabile).

### API

| Rotta | Auth | Cosa fa |
|---|---|---|
| `GET/POST /api/trattative` | sessione | Elenco con conteggi per stadio / nuova trattativa (`daVoce` chiude la scheda contatto in cassetta) |
| `GET/PATCH /api/trattative/[id]` | sessione | Dettaglio con diario, referti, voci / dati, trascrizione, nota, cambio stadio |
| `POST /api/trattative/[id]/agente` | sessione, 10/10 min | Fa lavorare subito V1-V4 |
| `POST /api/cron/vendita` | `CRON_SECRET` | Turno di vendita |

`sync-calendar`: una prenotazione abbinata a un'azienda apre (o aggiorna) la trattativa.
Pagine: `/trattative`, `/trattative/[id]`; `/call-fissate` rimanda a `/trattative`. Badge `trattative` = in ritardo.

Orologio: `0 7-20 * * *` vendita (ogni ora).

## La rete al centro (v3.53.0)

Decisione di Alessio: `PROGETTO-AGENTI.md` "La rete al centro". Casi studio + relazione; BNI potenziatore.

- **Migrazione `20261020180000_rete_al_centro`** (additiva, idempotente): tabella `cerchia` (`CerchiaContatto`:
  nome, linkedin_url, nota, `rimosso_at` = tolta senza cancellare) e tabella `lavorazioni` (`Lavorazione`, una per
  lead: fase, strada, decisore, ponte, `ponti_provati`, `tentativi`, date chiesta/promemoria/scaldata/presentato/
  incontro/proposta/cliente, `pausa_fino`). Nessuna colonna su `leads`.
- `src/lib/agents/rete-regole.ts` (**puro**, test `__tests__/rete-regole.test.ts`): `capienzaLavorazione` (15 fino al
  2026-11-19, poi 30), `stessaPersona`/`nellaCerchia`, `strade` (BNI → CERCHIA → DIRETTO → SCALDATO, senza i provati e
  senza i ponti occupati), `nomiDaConfermare`, `forzaAzienda`, `prossimaAzione` (promemoria 5 gg, cambio 10 gg, pausa
  dopo 3, rientro), `settimanaConPosto` (tetto in avanti su 3 settimane), `TETTO_121_BNI = 8`, `POSTI_PRESENTATI = 2`,
  testi di riserva dei messaggi (`chiDecideTesto`).
- `src/lib/agents/rete.ts` (DB): `cerchiaNomi`, `datiAzienda` (dal referto `decision_maker` + `bni_presentazioni`),
  `turnoRete` (seguito, rientri, entrate fino alla capienza, `avanzaMappata`, `accodaScalda`), `creaMessaggio` (motivo
  dal caso studio via AI con controllo che il cliente non sia nominato; `cosaDare` per i ponti BNI), `decisioneRete`
  (hook in `POST /api/cassetta/[id]`), `importaScalda`, `azioneLavorazione`, `loConosco`.
- Contatti in comune (v3.57.1): `decision_maker` salva in `Persona.contattoInComune` tutti i nomi (fino a 50, `importaDecisionMaker`); il totale LinkedIn resta in `findings.persone[].numeroInComune` e la scheda azienda mostra "N in comune · di X si sa il nome".
- Cassetta: `RETE_PONTE`, `RETE_DIRETTO`, `RETE_PROMEMORIA`, `COMMENTO_LINKEDIN`. Agente di browser `scalda` (R4) nel
  budget LinkedIn comune (`lettureDi("scalda")` = numero di decisori, max 5 al giorno).
  Dalla v3.57.2 `riservaScalda` (motore-121.ts) tiene da parte fino a 5 letture nei feriali finché `scalda` non è accodato
  oggi: `linkedinPermette` le sottrae a tutti gli altri lavori LinkedIn (totale e quota non BNI).
  Dalla v3.66.2 `accodaScalda` chiede `linkedinPermette("scalda")` una volta sola all'inizio: se LinkedIn è fermo
  (budget o stop di 48 ore) toglie le pagine LinkedIn e commenta su Facebook/Instagram; salta solo chi ha soltanto
  LinkedIn o ha già iniziato lì. Prima una sola azienda su LinkedIn bloccava l'intero lavoro.
- Turni: `turnoRete` gira nel turno di arricchimento (6:45, 14:45, 18:15) e nella fase `richieste` di squadra-bni (14:00).
- API: `GET /api/rete`, `PATCH /api/rete/lavorazioni/[id]` (`presentato|scaldata|incontro|proposta|cliente|pausa|riprendi`),
  `POST /api/rete/cerchia` (`{nome, conosco, lavorazioneId?}`), `DELETE /api/rete/cerchia/[id]` (segna `rimosso_at`),
  `POST /api/rete/turno`. Pagina `/lavorazione`.
- Limiti: i segnali del contatto scaldato li legge l'agente dalle notifiche di LinkedIn (non sempre visibili; c'è anche
  il pulsante "Ha risposto ai miei commenti"); il "cosa dare" c'è solo per i ponti BNI (per gli altri non si conosce il
  mestiere); il motivo dal caso studio richiede l'AI (in locale manca la chiave: si usa il testo di riserva).

- Pagine ferme (v3.87): `liberaPagineFerme` (rete.ts) mette in pausa 45 gg con nota che inizia per
  `NOTA_PAGINA_FERMA` ("Pagina ferma"). `serbatoioNeiSettori` (presentazioni.ts) include anche queste lavorazioni in
  `PAUSA` (senza bisogno di ritrovamenti né settore) se `perchePaginaFerma` (presentazioni-regole.ts, puro) non è null:
  null quando `posizioni.posizione <= 10` o `google_ads.attiviOra > 0` o `meta_ads.inserzioniAttive > 0`.
  `AziendaDaPresentare.ferma` porta il perché; `ordinaAziende` le mette prima a parità di fonte; il foglio del 121 lo
  scrive nel "perché".

## Le presentazioni da chiedere (v3.68.0)

Decisione di Alessio del 2026-10-31 (`PROGETTO-AGENTI.md`, Flusso BNI). Nessuna migrazione: riusa `bni_presentazioni`
e `leads`.

- `src/lib/agents/presentazioni-regole.ts` (**puro**, test `__tests__/presentazioni-regole.test.ts`): `tipoPersona`
  (DIGITAL via `stessoRuolo` · ACCELERATORE · SETTORE_CASO · SETTORE_INTERESSE · ALTRO), `nelSettore`/`settoreDi` (radici
  dei `termini` e `termini_settore` dei casi studio attivi), `zonaDa` (sigla nell'indirizzo + città di `ZONE`),
  `stessaZona` (stessa provincia, o stessa città se manca), `ordinaMembri`, `ordinaAziende` (LINKEDIN → RAPPORTO → ZONA,
  poi caso → interesse, stessa città, con chi decide), `daChiedereOra` (max 3: fino a 2 membri, almeno 1 azienda),
  `domandaAzienda`/`domandaMembro`.
- `src/lib/agents/presentazioni.ts` (DB): `settoriAlessio`, `zonaMembro` (indirizzo dell'azienda del membro → "città:"
  nelle note → città del capitolo), `daChiedereA(membroId)` (le due liste + `ora`), `pontiInZona(leadId)` (membri ATTIVI
  della zona, prima i conosciuti e la stessa città; cache di 60 s perché il turno della rete lo chiede per centinaia di
  aziende), `trovaAzienda` (per nome senza forme societarie), `aziendaSegnalata` (lead `source=bni_segnalata`,
  `bniOriginType=PRESENTAZIONE`, `BNI_DA_LAVORARE`, `referredByMembroId`).
- Rete: `DatiAzienda.pontiZona` (solo membri della cerchia); `strade` aggiunge la strada `BNI` per il ponte di zona
  dopo DIRETTO e prima di SCALDATO, solo se c'è un decisore. Così il resto (un favore alla volta, Cassetta
  `RETE_PONTE`, Percorso) resta invariato.
- Dopo-121 (`src/lib/ricerca/dopo-121.ts`): lo schema AI ha `persone_da_presentare[].azienda|citta|settore` e
  `rapporti_stretti[]`. `aziendeDal121` collega o crea il lead delle aziende segnalate (forza +2 se nel settore di un
  caso, +1 se in uno che interessa) e salva i rapporti stretti come `bni_presentazioni` `DA_CHIEDERE` con
  `ruolo` = azienda e `perche` = "Rapporto stretto: …", che non partono da sole verso la Cassetta.
- API: `GET /api/ricerca/bni/membri/[id]/foglio` → `daChiedere {tipo, zona, membri[], aziende[]}` con `ora`;
  `GET /api/ricerca/aziende/[id]` → `ponti` comprende i membri della zona; `GET /api/oggi` → `incontri[].daChiedere`.
  Il foglio in Cassetta (`preparaFoglio121`) mette le richieste di questa volta fra le domande.
- Limiti: la zona è la provincia (in Sardegna larga: Olbia e Porto Torres sono vicine per il CRM); i membri senza
  città nelle note, senza azienda collegata e senza la città del capitolo restano senza zona; i "settori che
  interessano" sono solo i `termini_settore` dei casi studio.

## Avvisi di settore (v3.69.0)

Alessio, 2026-10-31: "se ci sono aziende dei miei casi studio o dei miei settori in BNI o su contatti LinkedIn me lo
devi dire". `src/lib/agents/avvisi-settore.ts`:

- `cercaAvvisi()`: membri BNI ATTIVI con `settoreDi(professione + azienda)`; `persone` con azienda/ruolo/lead del
  settore (saltata la persona che è il membro stesso); lead `ARCHIVIATO` con ritrovamenti nel settore di un caso
  (`CASO`), tranne i doppioni di un'azienda già attiva. Un avviso per azienda (`nomeConfrontabile` senza "srl") con
  `righe[]` (BNI → LinkedIn → eliminate) ed `eliminataId`; ordine: caso → BNI → Sardegna.
- `avvisaSettori()`: voci Cassetta `AVVISO_SETTORE` (dedupe su `payload.chiave`, anche se scartate; max 15 per turno).
  Gira in `squadraBni` a ogni fase (07:00 e 14:00).
- `decisioneAvviso()` (hook in `POST /api/cassetta/[id]` su APPROVATO): `eliminataId` torna `DA_ANALIZZARE`.
- `GET /api/oggi` → `avvisiSettore` (5) e `avvisiSettoreTotale`; Oggi li mostra in cima.
- v3.70: `SETTORI_CALDI` (CASA, TURISMO, BENESSERE) in `presentazioni-regole.ts` entrano in `settoriAlessio().interesse`;
  `nelSettore` vuole la radice a inizio parola. `ORDINE_PERSONE` (DIGITAL 0 · ACCELERATORE 1 · SETTORE_CASO 2 ·
  SETTORE_INTERESSE 3 · ALTRO 4) ordina `ordinaMembri`, `pontiInZona` e, via `MembroPerRegole.rango` (impostato in
  `caricaCapitoli`), i gruppi di `gruppiCapitolo`. Gli avvisi BNI prendono solo i tipi SETTORE_CASO/SETTORE_INTERESSE e
  si ordinano BNI → LinkedIn → eliminate, poi caso → caldo, poi Sardegna.
- v3.71 (Alessio: "un posto solo, o bianco o nero"): gli avvisi stanno **solo in Oggi**. `GET /api/oggi` li dà tutti
  (con `righe[]`), la home li decide con `POST /api/cassetta/[id]`; `GET /api/cassetta` e il contatore di
  `/api/dashboard/mission` escludono `AVVISO_SETTORE`. Restano `approval_items` (storico e dedupe).
- v3.72: payload con `perche` (da `qualeSettore` su `gruppiSettore`/`settoriConNome()`: caso studio per nome, settori
  larghi dei casi, `NOMI_CALDI`), `azione` ("121" | "AZIENDA") e `bottone`. `decisioneAvviso`: "121" → `invitoManuale`
  (MESSAGGIO_BNI); "AZIENDA" → lead trovato/creato (`aziendaSegnalata` o source `avviso_settore`), ARCHIVIATO/NON_TARGET
  → DA_ANALIZZARE, `lavorazione` + `avanzaMappata`. Se fallisce, `POST /api/cassetta/[id]` rimette la voce IN_ATTESA.
  `avvisaSettori()` riscrive le voci IN_ATTESA (titolo e payload) e il tetto di 15 vale solo per le nuove; `GET /api/oggi`
  lo chiama al più ogni 15 minuti e ordina BNI → LinkedIn → eliminate, caso → caldo, Sardegna.
- v3.73 (Alessio: "Fodde è nel mio capitolo e ho già fatto 121, Conti me l'hanno presentato"): niente avviso BNI per
  chi conosci già: `conosciutoAt`, `oneToOneCount > 0`, `isCustomer`, capitolo con `isMine`, `bniStage` ≠ DA_AVVICINARE,
  MESSAGGIO_BNI già IN_ATTESA, nome in `cerchia` (non rimosso) o in `bni_presentazioni` PRESENTATO (`stessaPersona`).
  Anche l'azienda di un membro conosciuto non genera avvisi da LinkedIn/eliminate. `avvisaSettori()` chiude (SCARTATO,
  `decidedBy: avvisi_settore`) le voci IN_ATTESA la cui chiave non esce più. In Oggi il pulsante è "Sì, scrivimi il
  messaggio" e c'è "Lo conosco già" (`PATCH /api/ricerca/bni/membri/[id]` `{conosciuto:true}` + scarto della voce).

- v3.74 Rubrica BNI (`/bni/membri`): `GET /api/ricerca/bni/membri` dà per ogni capitolo `regione` (`eSardo` →
  "Sardegna", altrimenti `regioneItaliana`) e `isMine`; la pagina raggruppa regione → capitolo (`perRegione`):
  Sardegna prima, poi le altre in ordine alfabetico, "Regione non indicata" in fondo; il capitolo `isMine` in cima.

- v3.75 Percorso più veloce: `collegamentiDaVerificare()` (turno alle 7 e alle 14) accoda `decision_maker` anche per le
  trovate senza FASCICOLO_BASE né lavorazione, con report `trova_sito` e senza report `decision_maker` (prima: un solo
  tentativo in `giroVeloce`, poi "In analisi" per sempre). Ordine: approvate → trovate (più vecchie) → in attesa;
  tetto 6 per turno e budget LinkedIn (15 letture non-BNI, 2 a controllo). `bloccoLinkedin()` ignora gli errori di
  permesso di Chrome ("nessun blocco", "permess", "approvazion"), che fermavano LinkedIn per `ORE_STOP_LINKEDIN` (48h).

- v3.76 Solo Sardegna: `cercaAvvisi()` scarta i membri di capitoli non sardi (`eSardo`) e persone/aziende fuori
  Sardegna (`inSardegna`: provincia sarda da `zonaDa` o "Sardegna" nel testo); le voci IN_ATTESA di fuori si chiudono
  da sole. Oggi mostra 5 avvisi alla volta (`AVVISI_VISIBILI`). `GET /api/ricerca/bni/membri` dà solo i capitoli sardi
  (prima `slice(0, 1000)` con ordine alfabetico tagliava fuori la Sardegna dopo l'import del Lazio).

- v3.77 Rubrica per regione: `GET /api/ricerca/bni/membri?regione=Lazio` (default Sardegna) filtra membri e capitoli
  della regione e dà `altreRegioni`; `/bni/membri?regione=…` mostra quella regione, con i link alle altre.

- v3.78 Oggi senza pulsanti: le liste di `p.oggi` (da `GET /api/percorso`) sono link a `/percorso?passo=N&azienda=ID`;
  "valida" si divide per passo (1: approfondisci, 2: li conosci). Il Percorso legge i parametri, apre il passo, evidenzia
  la scheda (`SchedaPercorso` con id `azienda-<leadId>`, prop `evidenziata`) e la porta in vista.

- v3.79 Oggi, aziende in attesa: per ogni lista le aziende di `p.aziende` con `tocca` ≠ "te" (passo 1 → valida, 3 → scalda,
  2 e 4 → contatta), contate per stato. `GET /api/oggi` dà `linkedinFermo` (ultimo `decision_maker` FALLITO per
  `fallimentoTecnico` più recente dell'ultimo FATTO): con gli stati analisi/collegamento/chi_decide/cerca_post, avviso Chrome.

- v3.80 `accodaScalda()` tutti i giorni, fino a `GIRI_SCALDA_AL_GIORNO` = 2 lavori al giorno (mai due in coda insieme),
  un COMMENTO_LINKEDIN al giorno per azienda; `riservaScalda()` non guarda più il feriale. Crontab VPS (2026-11-01, copia in
  `/root/crontab-backup-20261101.txt`): `/api/cron/arricchimento` tutti i giorni alle 6:45, 14:45 e 18:15 (prima `1-5`).

- v3.81 `statoLinkedinOggi()`: i lavori FALLITO per `fallimentoTecnico` (e non `bloccoLinkedin`) non contano nelle letture
  del giorno né nella riserva di "scalda".

- v3.82 Limiti alzati: `LETTURE_LINKEDIN_GIORNO` 35, `LETTURE_NON_BNI` 25, `collegamentiDaVerificare(limite = 10)`,
  `GIRI_SCALDA_AL_GIORNO` 3.

- v3.83 5 contatti al giorno, 10 da scaldare: `mandaAScaldare()` (motore.ts) approva da sola un'azienda sarda
  (`indirizzoSardo`) senza collegamento (`decidedBy: "crm_scalda"`, esclusa dalle "validate" del giorno), lancia
  `approfondisci` ed `entraSubito`; la chiama `dopoCollegamento` invece di scartare. `riempiScaldare()` nel `turnoRete`
  porta le lavorazioni MAPPATA/SCALDARE ad almeno `MINIMO_DA_SCALDARE` = 10 riprendendo le SCARTATO "Senza collegamento"
  con report `decision_maker`. Ricerca: `AZIENDE_AL_GIORNO` 20, `RICERCHE_PER_TURNO` 6, `zoneDisponibili()` solo le
  prime `ZONE_SARDEGNA`. Crontab VPS: arricchimento `45 6-20/2 * * *`, esploratore `30 6,14 * * *` (copie in
  `/root/crontab-backup-20261101*.txt`).

- v3.84 Rischi del piano: `COMMENTI_PER_CONTATTO` 3; `escluseDi` della ricerca sempre `[]` (niente esclusione della
  provincia del caso); `verificaCollegamento` non accoda oltre `CONTROLLI_IN_CODA_MAX` = 3 `decision_maker` in coda;
  `liberaPagineFerme()` nel `turnoRete` mette in PAUSA 45 giorni le MAPPATA/SCALDARE lette ≥3 volte da "scalda" in 10
  giorni senza COMMENTO; `linkedinFermoPerChrome()` (motore.ts) usato da `/api/oggi` e dalla mail delle 7; avvisi
  "eliminata" con `indirizzoSardo`.

- v3.94 Mail delle 7 (`mail-decisioni.ts`): `schedaAzienda(lead)` ricava origine (`Ritrovamento.canale` + `ChiaveRicerca.tipo/valore`,
  caso studio, membro BNI), cosa fanno (`lettore.findings.sintesi` → `scheda_google.findings.descrizione` →
  `linkedin_azienda.summary` → categoria), perché e chi decide (`decision_maker.findings.persone[0]`: profilo, contatti in
  comune). Nessun costo: solo referti già salvati.

- v3.85 Ricerca a turno: `prioritaChiave()` guarda solo la Sardegna (non più nicchia prima del settore), quindi conta
  `ultimoUsoAt`; `AZIENDE_PER_RICERCA` = 4 limita le nuove di una ricerca (Maps + Google).

- v3.86 Niente validazione per le collegate sarde: `dopoCollegamento` (COLLEGATA) chiama `mandaAScaldare(…, nota)`;
  il `turnoRete` fa avanzare le FASCICOLO IN_ATTESA con `payload.collegamento`. Crontab arricchimento ogni 30 minuti.

- v3.87 Contatto diretto: in `avanzaMappata` un ponte BNI/CERCHIA con chi decide noto porta a strada DIRETTO e
  `creaMessaggio(DIRETTO, inComune)` (`inComune` = il ponte, null se `Ponte.zona`); testo `testoDirettoConPonte`;
  canali da `canaleDiretto()` (wa.me ed email dal sito e dalla pagina contatti, cellulare dell'azienda, LinkedIn della
  persona) nel payload (`telefono`, `email`, `linkedin`, `inComune`). `daCassetta` porta i canali nella scheda del
  Percorso (pulsanti WhatsApp/Email/LinkedIn). Nel `turnoRete` le PONTE_SCELTO con RETE_PONTE IN_ATTESA tornano MAPPATA.

- v3.93 Vendita: fila configurabile dalla richiesta di info (vedi "Pipeline di vendita" → "La fila configurabile").
- v3.92 Report del mattino: `daily-report.ts` separa `raccogliDati()` (query) da `componiReport()` (puro, testato in `lib/__tests__/daily-report.test.ts`) e manda testo + HTML (`sendInternalEmail` ha il terzo argomento `html`). "Il CRM da solo" = approval_items con `decidedBy: "crm_auto"` (COMMENTO_LINKEDIN; RETE_DIRETTO/CONTATTO/PAGINA).
- v3.91 Testi di Contatto: `casoPerMessaggio()` (rete.ts) restituisce `{ gancio, casoId }` (gancio = 2 frasi AI,
  problema dell'azienda simile + cosa è cambiato; null senza budget/AI, il caso resta). I testi (`testoDirettoConPonte`,
  `testoContattoDiretto`, `testoContattoDopoCommenti`, `testoMessaggioPagina`) usano `offertaCaso()`: gancio, offerta
  del caso studio, permesso di mandarlo; senza caso studio non lo promettono. Payload: `casoId`, `emailPersonale`,
  `versioneTesto` (= `VERSIONE_TESTO`, 2). `aggiornaTestiContatto()` nel `turnoRete` riscrive le voci RETE_DIRETTO/
  CONTATTO/PAGINA IN_ATTESA con versione vecchia (max 20 per turno). `canaleDiretto(leadId, decisore|null)`: telefono/
  email del membro BNI omonimo, fino a 5 pagine del sito (home, contatti, link chi-siamo/team/about), email della persona
  (nome o cognome nella parte locale) prima di quella aziendale, WhatsApp da wa.me o da cellulare 3xx (tel: o testo con
  separatori). Scheda Percorso: pulsante "Caso studio (PDF)" → `/api/ricerca/casi-studio/[id]/pdf`.

- v3.88 Autonomia: `scalda` pubblica (istruzioni in `registro.ts`; `importaScalda` crea il COMMENTO già APPROVATO,
  `decidedBy: "crm_auto"`, e chiama `dopoCommento` se `pubblicato`). Nuovo agente di browser `contatta_persona` (R5,
  1 lettura LinkedIn): `accodaContatti()` nel `turnoRete` lo accoda per le RETE_DIRETTO/RETE_CONTATTO IN_ATTESA con
  profilo `linkedin.com/in/` (input: messaggio e `notaInvito()` ≤280 caratteri); `importaContattoPersona()` su
  MESSAGGIO/INVITO approva la voce (`decisioneRete` → CHIESTA) e registra un'attività LINKEDIN_SENT.
  `agenti-browser/ISTRUZIONI.md`: "solo lettura" tranne questi due lavori.

- v3.95 Tentativi: `archiviaSeNonRiuscito()` in `accodaContatti()`: con 2 `contatta_persona` FALLITO per lo stesso lead
  la voce RETE_DIRETTO/RETE_CONTATTO passa a SCARTATO con `decidedBy: "crm_non_riuscito"` e nota con l'ultimo motivo,
  e non torna più in coda. Nessun avviso in Oggi o nel report: si vede solo in Archivio → "Non riusciti"
  (`GET /api/archivio/non-riusciti`).
- v3.96 Senza nota: istruzioni di `contatta_persona` (registro.ts, ISTRUZIONI.md e compito pianificato): note gratuite
  finite → invito senza nota, findings `senzaNota: true`. Contano solo i fallimenti da `FALLIMENTI_CONTANO_DAL`
  (2026-11-05); `ridaiPossibilita()` rimette IN_ATTESA le voci archiviate con meno di 2 fallimenti da quella data.
- v3.97 Concorrenti: `src/lib/concorrenti.ts` → `rilevaConcorrente({nome, categoria, sito})` (regex a parole intere sui
  mestieri di Karalisweb; non usa il ruolo delle persone). `salvaAzienda()` crea il lead già NON_TARGET;
  `togliConcorrenti()` (idempotente) all'inizio di `eseguiTurnoRicerca()` e `inviaMailDecisioni()` porta in NON_TARGET
  i lead ancora in gioco e chiude le loro voci IN_ATTESA con `decidedBy: "crm_concorrente"`. `filtraSimili()` ha la
  regola nel prompt. Compito pianificato degli agenti di browser: `0 8-20/2 * * *`.
- v3.98 Mail: `componiReport()` solo IERI + SOLDI (oggetto "Com'è andata ieri"); `/api/cron/mail-decisioni` non manda
  più la mail (`inviaMailDecisioni` resta nel codice, non chiamata) e fa solo `togliConcorrenti()`.
- v3.99 Oggi e Percorso: `eliminaDalPercorso(leadId)` (percorso.ts, `DELETE /api/percorso/[leadId]`): lavorazione
  `fase: "ELIMINATA"` (passoDi → fuori), lead NON_TARGET, voci IN_ATTESA SCARTATO `decidedBy: "alessio_elimina"`,
  agentRun IN_CODA cancellati. Scaldare: `importaScalda` ignora i commenti non pubblicati, `accodaScalda` chiude i
  COMMENTO IN_ATTESA (`crm_scalda`), `passoDi` non dà più commenti ad Alessio; `cosaDi`: stato "pagina" → contatta.
  BNI: `collegaMembroAzienda()` (avvisi-settore.ts) al sì "121" lega `bniMembro.leadId`, mette in PAUSA la
  lavorazione MAPPATA/PONTE_SCELTO, chiude le voci RETE_*/COMMENTO (`crm_bni`) e i lavori contatta_persona/scalda;
  `accodaContatti`/`accodaScalda` saltano i lead con un membro BNI ATTIVO. Oggi: componente `Sezione` (`<details>`,
  stato in localStorage `oggi:<id>`); `togliConcorrenti()` anche in `/api/oggi` (ogni 15 minuti).
- v3.100 121 BNI: `testoFollowup121(nome)` (bni.ts) → campo `followup` delle righe di `GET /api/ricerca/bni`;
  `RigaSemplice` (tracker-incontri.tsx) apre WhatsApp col follow-up; `AggiungiNumero` salva il cellulare con
  `PATCH /api/ricerca/bni/membri/[id]` `{ telefono }` dove `linkWhatsApp` non trova un numero valido.
- v3.101 `MODELLO_MESSAGGIO = 3` (nuovo `ESEMPIO_MESSAGGIO`, tono confidenziale, max 300 caratteri): le MESSAGGIO_BNI
  IN_ATTESA col modello 2 le riscrive `riscriviRichiesteVecchie()`.
- v3.103 Follow-up e tracciamento: `KIND_RETE_FOLLOWUP` ("RETE_FOLLOWUP", in `KINDS_RETE`); `turnoRete` su
  PROMEMORIA con contatto diretto (strada ≠ BNI/CERCHIA) chiama `creaFollowup()` (canali copiati dall'ultimo
  RETE_CONTATTO/RETE_DIRETTO approvato, testo `testoFollowupContatto()`); su CAMBIA_PONTE diretto → pausa se il
  follow-up c'è stato. Approvato o "Non serve" → `promemoriaAt`. `passoDi`: voce RETE_FOLLOWUP → passo 4, stato
  "followup", tocca a te. `registraInvio()` (invio-tracciato.ts, `POST /api/percorso/invio {voceId, canale}`): email
  via `sendOutreachEmail`, WhatsApp/LinkedIn solo registrati; voce APPROVATO + `decisioneRete`, attività
  WHATSAPP_SENT/LINKEDIN_SENT/EMAIL_OUTREACH, `lead.lastContactedAt`. Fix: RETE_DIRETTO approvato porta anche
  MAPPATA → CHIESTA.
- v3.104 `AVVISI_AL_GIORNO = 5` (avvisi-settore.ts): `/api/oggi` conta gli AVVISO_SETTORE decisi oggi da Alessio
  (`decidedBy = userId`) e restituisce solo i rimanenti + `avvisiOggi { decisi, massimo }`.
- v3.105 121 BNI: `PATCH /api/ricerca/bni/richieste/[id] { followup: true }` salva `payload.followupAt` sulla MESSAGGIO_BNI
  APPROVATO; `GET /api/ricerca/bni` usa `ORE_SENZA_RISPOSTA = 72` contando da `followupAt ?? mandataIl` (solo per le
  schede; `GIORNI_SENZA_RISPOSTA = 7` resta per le altre regole).
- v3.107 `passoDi`: `RETE_PAGINA` (MAPPATA/SCALDARE) restituisce passo 4 stato `pagina`; `cosaDi` passo 3 = sempre `scalda`.
- v3.108 Massimo 48 ore dal ritrovamento al passo 2/3: `eseguiTurnoArricchimento` chiama `collegamentiDaVerificare`
  PRIMA del giro veloce (prima le nuove prendevano i 3 posti di `CONTROLLI_IN_CODA_MAX` e le vecchie aspettavano
  settimane); `LETTURE_NON_BNI` 25→60, `LETTURE_LINKEDIN_GIORNO` 35→70; `scartaSenzaStrade(leadId, oggi)` richiede solo
  il referto `decision_maker`: senza referto `social` decide comunque dopo `ORE_MASSIME_FERMA = 48` dall'approvazione.
- v3.109 `components/ui/sezione.tsx` (`Sezione`: `<details>` chiudibile con conteggio, stato in localStorage per `id`, `forzaAperta`): la usano Oggi (chiavi `oggi:*`) e Percorso (gruppi per stato, chiave `percorso:<passo>:<stato>`; le schede dei passi elencano i gruppi con il conteggio e `vaiA` apre e scorre al gruppo). Regola: ogni nuova lista nasce chiudibile.
- v3.110 `REGOLE_BROWSER` (registro.ts) e `agenti-browser/ISTRUZIONI.md`: domini ammessi in Chrome = linkedin.com, facebook.com, instagram.com, bni-italia.com, bniconnectglobal.com. Ogni altro dominio fa chiedere all'estensione Claude in Chrome un permesso per sito, che nelle esecuzioni pianificate senza nessuno blocca il lavoro per 5 minuti e lo fa fallire. `decision_maker` non legge più il sito (passo 4).
- v3.111 `forzaSottosezione(passo, stato)` (percorso.ts) + `POST /api/percorso/forza { passo, stato }`: per gli stati `analisi|collegamento|chi_decide|pronta` (tocca=crm) crea un `decision_maker` IN_CODA per ogni azienda senza referto né lavoro in coda, ignorando `CONTROLLI_IN_CODA_MAX` e il budget del giorno (si ferma solo con `statoLinkedinOggi().blocco`); poi sempre `turnoRete()`. `Sezione` ha la prop `azione` (pulsante nella barra, il clic non apre/chiude). Attività pianificata `squadra-crm-agenti-browser`: cron `0 8-20 * * *`, `crm-agenti.sh lavori 10`; ISTRUZIONI.md senza il tetto di 20 aziende LinkedIn.
- v3.112 `AziendaNelPercorso.mac` (`{ stato: in_coda|in_corso, dal }`): agent_runs di `CHIAVI_BROWSER` IN_CODA/IN_CORSO per l'azienda; `testoMac()` in scheda.tsx; conteggi "in coda" su gruppo e schede dei passi.
- v3.113 BNI: `capitoliInCorso` esclude i capitoli non sardi finché un capitolo sardo ha `conosciuti < totale` (test `capitoli-sardegna.test.ts`).
  Percorso passo 4: `AziendaNelPercorso.contatto` (`dettagliContatto()` in percorso.ts: ultimo RETE_CONTATTO/DIRETTO/PAGINA/FOLLOWUP APPROVATO con data, destinatario, canale dalla nota "via …", testo; caso studio da `payload.casoId`; ricerche da referto `decision_maker` + `bni_presentazioni`; `followupPossibile`). `POST /api/percorso/[leadId]/followup` → `creaFollowup`. Canale `pagina` in `/api/percorso/invio` (attività NOTE). `decisioneRete`: RETE_PAGINA approvata → lavorazione CHIESTA/SCALDATO. `creaFollowup` include RETE_PAGINA e copia `pagina`/`piattaforma`.
- v3.114 `GET /api/ricerca/bni/membri`: `scrittoAt` = ultima MESSAGGIO_BNI APPROVATO per `bniMembroId`; Rubrica: stato `SCRITTO` (dopo CONOSCIUTO e FISSATO), conteggio per capitolo.
- v3.115 `ORDINE_CANALI`, `canaliInOrdine()`, `paginaPreferita()` (rete-regole.ts, test): whatsapp > email > linkedin > pagina instagram > facebook > linkedin. `messaggioAllaPagina` usa `canaliAzienda()` (canaleDiretto(leadId, null) + pagina preferita) e salva `telefono`/`email`/`pagina`/`piattaforma`; `aggiornaCanaliPagina()` (in turnoRete) aggiorna le RETE_PAGINA in attesa (`canaliVersione: 1`). `raggiungibile()` sostituisce il controllo "ha pagine" in entrata e in `scartaSenzaStrade`. `canaleDiretto` ripulisce le email.
- v3.116 `KIND_RETE_CASO = "RETE_CASO_STUDIO"` (in KINDS_RETE): `segnaRispostaCaso(leadId)` (attività RESPONSE_RECEIVED, follow-up in attesa scartati, `promemoriaAt` = ora, voce con canali e `casoId` del primo contatto); `POST /api/percorso/[leadId]/risposta`; `passoDi` stato `caso`; `decisioneRete` APPROVATO → CHIESTA, `chiestaAt` = ora, `promemoriaAt` null. `sendOutreachEmail(..., { allegati })`; `registraInvio` email di RETE_CASO_STUDIO allega `casoStudio.pdf`. Scheda: WhatsApp/LinkedIn/pagina aprono e chiedono conferma (`localStorage aperto:<voceId>`), `traccia()` solo al "Sì, mandato".

## Sviluppo BNI (v3.159.0)

Pagina `/sviluppo-bni` (menu SVILUPPO BNI, voce unica), approvata da Alessio il 9/12: 121 → referenze → call.
- **Regole pure** `src/lib/bni/sviluppo.ts` (test `__tests__/sviluppo.test.ts`): `dividiRichieste` (da mandare, in attesa,
  senza risposta dopo 72 ore dall'ultimo messaggio), `daSegnare` (ultimo 121 per membro con le referenze non chiuse),
  `faseReferenza` / `referenzeAperte`, `messaggioReferenza`, `COSA_CHIEDERE` (ordine di `ORDINE_PERSONE`), `contaFasi`,
  `RIPRESA_121` (pausa fino a gennaio 2027).
- **Server** `src/lib/bni/sviluppo-server.ts`: `sviluppoBni()` legge `approval_items` MESSAGGIO_BNI (una richiesta per
  membro, esclusi conosciuti e fissati), `bni_membri.next_121_at`, `one_to_ones` (ultimo per membro) e
  `bni_presentazioni` PRESENTATO (= referenze ricevute); `aggiungiReferenza()` crea la presentazione PRESENTATO con
  `azienda`/`telefono` e chiama `presentato()` (lead BNI); `chiudiReferenze()`.
- **API**: `GET|POST /api/bni/sviluppo` (`{azione: referenza|chiudi}`); riusa `POST /api/cassetta/[id]` (121 chiesto),
  `PATCH /api/ricerca/bni/richieste/[id]` (follow-up), `PATCH /api/ricerca/bni/membri/[id]` (giorno del 121),
  `POST /api/ricerca/bni/membri/[id]/121` (121 fatto), `PATCH /api/ricerca/bni/presentazioni/[id]` (nuovo `contattata`,
  `incontro`, `cliente`, `stato: NO`).
- **Migrazione** `20261209120000_sviluppo_bni` (additiva): `bni_presentazioni.azienda|telefono|contattata_at`,
  `one_to_ones.referenze_chiuse_at`.

## Motore 121 (v3.52.0)

Processo deciso con Alessio il 2026-10-20: `PROGETTO-AGENTI.md` ("Il flusso, riprogettato") e lo schema
`docs/motore-121.html` (passi, punti di controllo, cruscotto). Sconti e commissioni restano fuori dall'app.

### Database (migrazione `20261020120000_motore_121`, additiva e idempotente, via psql)

- `bni_chapters.permesso` (`CONCESSO|NEGATO|null`), `permesso_at`.
- `bni_membri.newsletter_at` (invitato a newsletter LinkedIn e Substack), `studiato_at` (azienda studiata;
  il lead è `bni_membri.lead_id`).
- `bni_presentazioni`: `lead_id` (azienda della persona, senza FK), `punti_contatto` (JSON di codici),
  `forza`, `confermata` ("lo conosco bene" al 121), `chiesta_at`, `presentato_at`, `incontro_at`,
  `proposta_at`, `cliente_at`, `esito_note`.
- Tabella `bni_segnalazioni` (`BniSegnalazione`): contatti da segnalare a un membro (`DA_DARE|DATA|NON_SERVE`).
- Nessuna colonna nuova su `leads`. I lead dei membri nascono con `bni_origin_type = 'MEMBRO'` e
  `pipeline_stage = NON_TARGET`; quelli dei presentati con `PRESENTAZIONE` e `BNI_DA_LAVORARE`.

### Codice

| File | Contenuto |
|---|---|
| `src/lib/agents/motore-121.ts` | **Puro** (test `__tests__/motore-121.test.ts`): `richiesteDaPreparare` (20/settimana sui feriali rimasti, 0 col tetto di 12 pieno questa settimana o la prossima), `invitiDisponibili` (12/giorno, 100/settimana, feriali), `lettureDi` (costo LinkedIn per agente), `bloccoLinkedin`, `puntiDa`/`forzaPonte`/`etichettePunti`, `collegamentoDa` (diretto o ≥1 in comune), `messaggioPresentazione` |
| `src/lib/agents/motore.ts` | DB: `statoLinkedinOggi`/`linkedinPermette` (25 letture/giorno, non BNI max 15, stop 48 h), `leadDelMembro`/`studiaMembri` (passo 4, 4 giorni prima del 121, max 3 per turno, `trova_sito` se manca il sito), `proponiSegnalazioni` (AI, 1 volta ogni 30 giorni), `aziendeDaCercareNellaRete` (8 aziende del serbatoio per l'incrocio), `collegamentoAzienda`/`verificaCollegamento`/`dopoCollegamento`/`collegamentiDaVerificare` (filtro collegamento e ricontrollo dopo i 121), `serbatoioPieno` (40), `promemoriaDopo121`, `richiestePresentazione`, `presentazioneChiesta`, `presentato` |
| `src/lib/agents/cruscotto.ts` | `valuta` (pura, test `__tests__/cruscotto.test.ts`): 11 misure con soglie; `grezziSettimana`, `cruscottoSettimana` |
| `src/lib/agents/bni.ts` | `eseguiTurnoBni(oggi, fase)`: `mattina` (copertura, riscritture, rete del membro 3 giorni prima con `aziendeDaCercare`, segnalazioni e foglio 36 h prima, profili LinkedIn nel budget, Cartografo), `richieste` (quota del giorno), `tutto` (pulsante). Capitoli con permesso `NEGATO` o in `CAPITOLI_SENZA_121` (Atlantide, I Visionari; `capitoloSenza121` in `bni-regole.ts`, v3.62.1) fuori da `scegliProssimi`; per questi ultimi il turno scarta le richieste automatiche `IN_ATTESA`; `colleghiSenzaRisposta` per la nota al presidente |
| `src/lib/agents/arricchimento.ts` | il giro veloce finisce con `verificaCollegamento` (la voce `FASCICOLO_BASE` la crea `dopoCollegamento` solo se collegata); il turno chiama `studiaMembri` e `collegamentiDaVerificare` |
| `src/lib/ricerca/cercatore.ts` | `importaReteMembro` legge `ponti` (incrocio) e `puntiContatto`; `importaDecisionMaker` calcola `collegamento` (va nel referto come `importazione.collegamento`); la ricerca si ferma col serbatoio pieno |
| `src/lib/ricerca/dopo-121.ts` | l'AI riceve anche le persone da chiedere e i contatti da segnalare; restituisce `ponti_confermati` e `contatti_dati`; poi `richiestePresentazione` e `chiudiPromemoria` |
| `src/lib/opt-in-mailer.ts` | il filtro comune esclude i lead con un ritrovamento e quelli con `bni_origin_type` |

### Endpoint e pagine

- `GET /api/ricerca/cruscotto?settimane=N`; `POST /api/cron/cruscotto` (mail del venerdì, CRON_SECRET).
- `POST /api/cron/squadra-bni?fase=mattina|richieste`.
- `GET /api/ricerca/bni/membri/[id]/foglio` (pagina del 121); `PATCH /api/ricerca/bni/segnalazioni/[id]`;
  `PATCH /api/ricerca/bni/presentazioni/[id]` (stato, `confermata`, `incontro|proposta|cliente`);
  `PATCH /api/ricerca/bni/capitoli/[id]` (`permesso`); `PATCH /api/ricerca/bni/membri/[id]` (`newsletter`).
- Cassetta: voci `PRESENTAZIONE_BNI` (approvata = chiesta) e `DOPO_121` (promemoria del vocale).
- Pagine: `/cruscotto`, `/bni/121/[id]`; aggiornate Incontri BNI, scheda membro e capitolo, Aziende trovate.

### Crontab VPS (orari IT)

- `0 7 * * *` squadra-bni `?fase=mattina`; `0 14 * * 1-5` squadra-bni `?fase=richieste`;
  `0 17 * * 5` cruscotto.
- **Drip opt-in a freddo spento** (2026-10-20, decisione di Alessio): la riga `*/10 7-18 * * 1-5 … opt-in-mailer`
  è commentata nel crontab. Per riaccenderlo va tolto il commento, ma il Motore 121 dice "niente contatto a freddo".

### Limiti noti

- Il limite di ricerche di LinkedIn per gli account gratuiti è mensile e non pubblicato: il budget di 25 letture
  al giorno è una stima prudente (l'avviso è comparso dopo ~10 ricerche il 2026-10-19).
- Il collegamento su Meta (amici che seguono la pagina) non è automatico: solo LinkedIn.
- Le newsletter le scrive Orchestra: il CRM segna solo chi è stato invitato.
- "Inviti LinkedIn accettati" nel cruscotto è cumulativo (non per settimana).

## Relazione diretta (v3.117.0)

> v3.133.0: capitoli BNI doppi. `nomeCapitoloBase`/`stessoCapitolo`/`eAlessio` in `bni-regole.ts` (test in `__tests__/bni-regole.test.ts`). `importaMappaBni` confronta i capitoli senza il "BNI" davanti (il sito BNI li scrive così, il CRM no: il 16/11 il Cartografo ne aveva creati 9 doppi con 255 membri), salva i nuovi col nome base e salta Alessio stesso. `unisciCapitoliDoppi(prova)` in `bni.ts` + `POST /api/internal/unisci-capitoli-doppi?prova=0` (CRON_SECRET, di default è una prova): resta il capitolo più vecchio, i membri uguali (nome identico o `stessaPersona`) passano i dati mancanti e tutti i riferimenti (`RIFERIMENTI_MEMBRO`, 12 colonne) al vecchio e si cancellano; i membri nuovi si spostano; gli `AVVISO_SETTORE` IN_ATTESA dei doppioni → SCARTATO `decidedBy: "crm"` (non contano nei 5 al giorno); i capitoli sardi restanti perdono il "BNI" davanti. Idempotente.

> v3.132.0: `GET /api/ricerca/bni` → `tracker.senzaCellulare` (righe non mandate senza `numeroWhatsApp`), scheda "Senza cellulare" in `TrackerIncontri`. `scegliProssimi` mette prima chi ha il cellulare invece di scartare gli altri; tolta la chiusura automatica in `eseguiTurnoBni`.
>
> v3.131.0: `numeroWhatsApp()` (`src/lib/numero-whatsapp.ts`, usato anche da `linkWhatsApp`): cellulare o null, i fissi italiani (39 + non 3) esclusi. `scegliProssimi` scarta i membri senza; `eseguiTurnoBni` (fasi richieste/tutto) chiude come SCARTATO le `MESSAGGIO_BNI` IN_ATTESA non di Alessio senza cellulare; `GET /api/ricerca/bni` tiene in `daMandare` solo righe con cellulare (il telefono della scheda vince su quello del payload).
>
> v3.130.0: scheda membro BNI. `GET /api/ricerca/bni/membri/[id]` restituisce anche `scrittoAt` (ultima `MESSAGGIO_BNI` APPROVATO), `scrittoFuoriCrm`, `followupAt`, `oneToOneCount`, `ultimo121At`, `cliente`. `PATCH` accetta `scritto: true` (approva la richiesta pronta in cassetta o ne crea una APPROVATO con `payload.fuoriCrm`; `bniStage` DA_AVVICINARE→RICHIESTA_121) e `scritto: false` (cancella solo quella `fuoriCrm`). In pagina: "Invitalo" solo se niente richiesta pronta/mandata, niente `next121At` e non conosciuto; "Registra il 121" solo se non conosciuto o con `next121At`.
>
> v3.129.0: `setaccioPercorso()` (foto prima/dopo di lavorazioni e voci aperte, `aggiornaTestiContatto(oggi, 10000)` + `turnoRete`), esposto da `POST /api/internal/setaccio-percorso` (CRON_SECRET). In `turnoRete`: CHIESTA con `contattoDiretto`, azione dovuta o `RETE_FOLLOWUP` aperto, e `contattoAFreddo` (non `conosceAlessio` e primo messaggio via WhatsApp/mail/pagina da `canaleDallaNota` o payload) → `mollaAzienda(NOTA_FREDDO_SENZA_RISPOSTA)`.
>
> v3.128.0: senza relazione si molla. `mollaAzienda(lavorazioneId, motivo)` in `rete.ts`: fase `ELIMINATA`, note `NOTA_MOLLATA: motivo`, voci `KINDS_RETE` aperte scartate, run in coda cancellati, activity NOTE; `pipelineStage` invariato. Sostituisce `mettiInPausa` per chi decide introvabile (`NOTA_SENZA_CHI_DECIDE`), `NOTA_SENZA_PROFILI`, collegamento non accettato in `GIORNI_ATTESA_COLLEGAMENTO`, nessuna risposta dopo il follow-up. `turnoRete` molla le PAUSA con questi motivi (`pausaDaMollare`). Restano in pausa: "3 ponti", "non è interessato", pausa di Alessio.
>
> v3.127.0: niente WhatsApp/mail a freddo. `conosceAlessio(leadId, decisore)` in `rete.ts` (BNI attivo, cerchia, `presentatoAt`, voce `RETE_RISPOSTA`/`RETE_CASO_STUDIO`, activity `RESPONSE_RECEIVED`, `scaldataAt` con nota `segnaleDiRisposta`). `stradaContatto({conosce, whatsapp, email, linkedin, instagram})` → `contatta | scalda | pausa` (via `pubblicaDa`, 48 ore, info@). `avanzaMappata` mette in pausa (`NOTA_SENZA_PROFILI`) solo dopo `profiliCercati`; al rientro ricerca i profili. `dopoCommento` per chi non conosce: `telefono/email` null, salvati in `telefonoDopo/emailDopo`, `soloDopoRisposta: true`, testo con "Non ci conosciamo ancora" (`testoContattoDopoCommenti(..., sconosciuto)`); senza profili → pausa. `accodaContatti`: riprova ogni 2 giorni finché accetta il collegamento, dopo `GIORNI_ATTESA_COLLEGAMENTO` (14) pausa. `importaContattoPersona`: per `RETE_CONTATTO` conta solo `MESSAGGIO` (l'invito lascia la voce aperta). `segnaRispostaCaso` usa `telefonoDopo/emailDopo`. `aggiungiContatto` per chi non conosce restituisce `dopo_risposta` (canali in `*Dopo`). `aggiornaTestiContatto` (VERSIONE_TESTO 3) toglie WhatsApp/mail dalle voci aperte. `turnoVeloce` senza la clausola delle 48 ore. `passoDi`: stato `scrive_linkedin` (tocca al CRM) o Instagram in privato (tocca a te).
>
> v3.124.0: `leggiRisposte` (`risposte-mail.ts`, regole in `risposte-regole.ts`) gira in `turnoVeloce`: INBOX in sola lettura, mittente = destinatario della mail del Percorso (o stesso dominio aziendale). Voce `RETE_RISPOSTA` → stato `ha_risposto`. Il primo controllo dopo ogni avvio lascia un `agent_runs` `risposte_mail` (FATTO/FALLITO): è la prova che IMAP funziona.
>
> v3.122.0: percorso veloce. `verificaCollegamento` chiama `cercaChiDecideServer` (DataForSEO + sito + AI, verifiche in `chi-decide-regole.ts`; run `chi_decide_server`, referto `decision_maker`). `turnoVeloce` gira ogni 10 minuti da `src/instrumentation.ts` (off con `TURNO_VELOCE=off`). `avanzaMappata`: con WhatsApp o mail crea subito `RETE_CONTATTO`. Il Chrome resta per collegamento e commenti.
> v3.135.0: dall'8/11/2026 i risultati organici DataForSEO hanno `url` = `google.com/goto?url=…` (dominio `google.com`). `chiamaDataForSeo` (dataforseo.ts), per i percorsi `/serp/google/organic/`, li sostituisce con l'indirizzo vero (`sistemaLinkGoogle`/`linkVero`: segue i redirect, max 4 salti, 8 s; `/url?q=` letto senza chiamate) e aggiorna `domain`. In `cercaChiDecideServer` i profili si cercano con due query separate `"<nome>" site:linkedin.com/in` e `"<nome>" site:instagram.com` (la query con `OR` dava 40101).

> v3.136.0: in `cercaChiDecideServer` le ricerche dei profili non hanno più `.catch`: un errore fa fallire il run (`chi_decide_server` FALLITO). `accodaCollega` (rete.ts) rifà la ricerca se l'ultimo run `relazioneDiretta` è FALLITO e i FALLITI sono < 3; solo dopo l'azienda va avanti senza profili. `profiloDi` (chi-decide-regole.ts) sceglie prima il risultato che `parlaDi` l'azienda; col solo `nelNomeAzienda` scarta i LinkedIn con sottodominio di paese diverso da `it.`/`www.` (`LINKEDIN_ESTERO`). Recupero una tantum: `scripts/recupera-mollate-profilo.ts --fai` (lanciato 2 volte il 19/11: 14 + 9 riprese).
>
> v3.126.1: `aggiornaTestiContatto` riscrive anche le voci aperte `RETE_FOLLOWUP` (non `contattoManuale`) e `RETE_CASO` dei colleghi.
>
> v3.126.0: colleghi dal caso di una consulente. `casoDaColleghi({settore})` (`concorrenti.ts`, regex su consulenza/coaching/formazione/marketing/comunicazione/posizionamento) → `chiaveDaColleghi(chiaveId)` e `trovataDaColleghi(leadId)` (dai `ritrovamenti`). Effetti: `salvaAzienda` non mette NON_TARGET, `filtraSimili(..., colleghi)` tiene consulenti e marketing, `togliConcorrenti` li salta e chiama `rimettiColleghi()` (NON_TARGET con nota concorrente → DA_ANALIZZARE, voci `crm_concorrente` riaperte; marcate da `NOTA_COLLEGA`, idempotente). `casoPerMessaggio` restituisce `collega` e usa `ISTRUZIONI_GANCIO_COLLEGA`; i testi in `rete-regole.ts` hanno l'ultimo parametro `collega` (`offertaCollaborazione`, follow-up, cambio canale, invio caso); payload `collega: true`; `aggiornaTestiContatto` riscrive le voci aperte quando `collega` cambia. Test: `__tests__/colleghi.test.ts`.
>
> v3.125.1: la pagina azienda mostra il riquadro `ContattiAzienda` (`aggiungi-contatto.tsx`); `GET /api/ricerca/aziende/[id]` restituisce `contatti` (a mano prima, poi `leads`).
>
> v3.125.0: mail e telefono trovati a mano. `POST /api/percorso/[leadId]/contatto` → `pulisciContattoManuale` (`rete-regole.ts`) → `aggiungiContatto` (`rete.ts`). Si salvano in una voce `approval_items` di kind `CONTATTO_MANUALE` (una per azienda, già APPROVATO; niente colonne nuove) e `canaleDiretto` li mette prima di tutto. Effetti: voci aperte a chi decide aggiornate nel payload (`telefono`/`email`, `contattoManuale: true`, il Mac salta LinkedIn e la sua coda `contatta_persona` si annulla); fase `MAPPATA` → `dopoCommento(..., subito)`; fase `CHIESTA` senza voci aperte né risposta → `RETE_FOLLOWUP` solo sul nuovo canale con `testoCambioCanale`. Solo fisso: si salva su `leads.phone` (l'attività conserva il vecchio) e il percorso non cambia. Se c'è già la mail dell'azienda, `leads.email` resta com'è.
>
> v3.120.0: le mail del Percorso (`registraInvio` → `mandaOutreach(..., { inInviata: true })` in `src/lib/email.ts`) si salvano anche in Posta inviata via IMAP (`salvaInPostaInviata`, imapflow; cartella `\\Sent` o per nome, o `IMAP_SENT_FOLDER`), con lo stesso Message-ID. Controllo: `GET /api/percorso/posta-inviata`. In Percorso "Aspetti la risposta" si divide per `contatto.inviato.canale` (`CANALI_RISPOSTA`).
>
> v3.119.0: `riallineaRelazioneDiretta` riporta a MAPPATA le lavorazioni CHIESTA il cui unico "mandato" è un invito del Mac sulla voce vecchia `RETE_DIRETTO` (`soloInvito`), e chiude il loro follow-up. `accodaContatti` conta solo i `contatta_persona` FATTO dopo la creazione della voce. Lettura prod: `scripts/leggi-prod.sh "select …"` (read-only).
>
> v3.118.0: in "Aspetti la risposta" il canale dell'invio si legge solo dalla nota registrata all'invio (`Mandato via …` da `invio-tracciato.ts`, `… su LinkedIn dal CRM` dal Mac); `payload.canale` è il canale consigliato e non si usa più come ripiego.

Decisione di Alessio del 2026-11-06: niente contatti in comune né presentazioni; la relazione si fa con chi decide.
Nessuna migrazione, niente colonne nuove: valori nuovi di `lavorazioni.strada` e un lavoro di browser nuovo.
- **Collegata = chi decide trovato**: `collegamentoDa()` (motore-121.ts) guarda il `nome` dei decisori, non più grado e
  contatti in comune; `collegamentoDaFindings()` ricalcola sempre dalle `persone` (il valore salvato nei referti vecchi
  seguiva la regola di prima). `dopoCollegamento()`: senza chi decide l'azienda non va più a scaldare.
- **Strade** (`rete-regole.ts`): `COLLEGARE` (passo 2) → `SCALDARE` (passo 3) → voce `RETE_CONTATTO` (passo 4).
  `avanzaMappata()`: chi decide nella cerchia → `RETE_DIRETTO` come prima; chi decide noto → `COLLEGARE`; nessuno → pausa
  90 giorni con nota `Chi decide non trovato` (al rientro `ricercaChiDecide()` riaccoda `decision_maker`). Le strade
  BNI/CERCHIA/DA_CONFERMARE/IN_ATTESA_PONTE non si creano più (il codice che le legge resta per sicurezza).
- **Lavoro `collega`** (R6, registro.ts): input `{ leadId, persona, ruolo, azienda, linkedin, instagram }`; invito LinkedIn
  senza nota + "Segui" su Instagram; findings `{ linkedin: INVITO|GIA_COLLEGATI|GIA_IN_SOSPESO|NON_TROVATO|SALTATO,
  instagram: SEGUITO|GIA_SEGUITO|NON_TROVATO|SALTATO }`. `accodaCollega()` nel turno (max `COLLEGAMENTI_AL_GIORNO` = 10,
  LinkedIn dentro il budget, 1 lettura); `importaCollega()` porta a `SCALDARE`. Senza profili: un nuovo `decision_maker`
  con `input.relazioneDiretta = true`, e se nemmeno così il contatto parte subito.
- **Commenti alla persona** (`scalda`): input per azienda `{ profilo, altroProfilo, piattaforma }` (profili personali da
  `profiliDecisore()`, piattaforma da `piattaformaPersona()`: Instagram, poi LinkedIn). I commenti nuovi hanno
  `payload.persona = true` e solo quelli contano (`commentiDi`). `senzaPost` nel referto o 3 letture in 10 giorni senza
  post (`liberaPagineFerme`) → `dopoCommento(leadId, oggi, true)`: contatto subito, testo "ci siamo collegati da poco".
- **Contatto**: `accodaContatti()` manda su LinkedIn un `RETE_CONTATTO` solo se non ci sono WhatsApp né mail. Le voci
  nuove hanno `payload.relazioneDiretta = true`.
- **Riallineamento** `riallineaRelazioneDiretta()` (inizio di `turnoRete`, idempotente): chiude le voci in attesa
  PONTE/PROMEMORIA/DIRETTO/CONTATTO/PAGINA senza `relazioneDiretta` (tranne il diretto a chi decide della cerchia), riporta
  a `MAPPATA` senza strada le lavorazioni su ponte o sui commenti alla pagina senza collegamento chiesto, annulla i lavori
  `scalda`/`contatta_persona` in coda col formato vecchio. Prova sulla copia del 2026-11-06 07:06: 9 aziende riallineate
  (6 al collegamento, 2 in pausa senza chi decide), rifatto subito → 0.
- `decision_maker`: istruzioni nuove (niente liste dei collegamenti in comune; profilo Instagram personale e date
  dell'ultimo post su LinkedIn e Instagram). Il prompt dell'attività programmata del Mac autorizza `collega` e i commenti
  ai post personali di chi decide (LinkedIn e Instagram).

## Il Percorso (v3.62.0)

Decisione di Alessio del 2026-10-27 ("ogni giorno un passo avanti"). Nessuna migrazione, niente colonne nuove.
- `percorso-regole.ts` (pura, test in `percorso-regole.test.ts`): `passoDi(stato, oggi)` mette l'azienda in uno dei
  4 passi (1 Trovate, 2 Chi me la presenta, 3 In riscaldamento, 4 Contatto) con `tocca` (te/crm/attesa), una riga
  `cosa` e una sola `azione` (decidi, voce di Cassetta, "lo conosco", presentato, incontro). Fuori: scartate,
  pausa, dopo l'incontro. `coseDiOggi` (v3.64): dove tocca a te, divise in contatta (passo 4 e messaggi al ponte del 2) / scalda (passo 3) /
  valida (passo 1 "decidi" e "lo conosco" del 2), tutte (dalla v3.67 niente tetto: `AL_GIORNO` 2/3/5 tolto, `alGiorno` non c'è più nella risposta); prima il passo più alto, a parità le più vecchie. `fatte` resta solo come conteggio.
- `percorso.ts` `leggiPercorso()`: lavorazioni + aziende trovate non ancora in lavorazione (stessi filtri di
  Aziende trovate: scartate e concorrenti del cliente fuori) + voci rete in attesa + commenti fatti.
  `fatte` (v3.64) da mezzanotte: contatta = voci RETE_CONTATTO/DIRETTO/PONTE/PROMEMORIA approvate + incontri;
  scalda = COMMENTO_LINKEDIN/RETE_PAGINA approvate; valida = FASCICOLO_BASE decise + cerchia aggiunta oggi.
- `GET /api/percorso`; pagina `/percorso` (prima voce del Motore 121 e della barra in basso). I pulsanti usano le
  API esistenti (`/api/cassetta/[id]`, `/api/ricerca/aziende/[id]/decisione`, `/api/rete/cerchia`,
  `/api/rete/lavorazioni/[id]`). Aziende trovate e In lavorazione passano sotto "Altro".
- **v3.63.0 — una pagina sola.** `/aziende-trovate` e `/lavorazione` fanno `redirect("/percorso")` e sono fuori
  dal menu (la scheda `/aziende-trovate/[id]` resta). La card è `components/percorso/scheda.tsx`
  (`SchedaPercorso`), usata da `/percorso` e da Oggi (`/`), che legge `/api/percorso` e mostra `oggi` +
  `fattiOggi` sotto "Da fare adesso" (tolta la riga "Decidi su N aziende"). Dalla v3.64 Oggi mostra
  "Le aziende di oggi" in 3 blocchi (`oggi.contatta/scalda/valida` + `fatte`/`alGiorno`). Nel Percorso: passo 1 con
  `LanciaAdesso` e `CercaTu`, passo 2 con la cerchia stretta (`/api/rete`); su ogni lavorazione "Pausa 3 mesi".
- 5 commenti (da v3.65; prima 7) sulla stessa piattaforma: `piattaformaPiuCommentata` (rete-regole); `commentiFatti(leadId, piattaforma?)`
  conta la piattaforma indicata o la più commentata, non la somma; il lavoro "scalda" resta sulla piattaforma già
  iniziata.
- **v3.65.0 — ordine per stato, più posti, foglio del contatto.** `passoDi` dà a ogni azienda uno `stato` (chiavi di
  `STATI` in `percorso-regole.ts`, nell'ordine in cui si mostrano; `ordineStato`); `leggiPercorso` ordina per stato,
  poi commenti fatti, poi anzianità, e passa `statoNome`; `/percorso` raggruppa con il nome sopra.
  `AZIENDE_PER_PASSO` 10 → 20 (60 in lavorazione), `COMMENTI_PER_CONTATTO` 7 → 5: il giro `scalda` chiama
  `dopoCommento` sulle aziende già a quota, così chi era a 5-6 commenti riceve il contatto. Foglio "Cosa dirgli":
  `GET /api/percorso/[leadId]` (ganci + apertura, riassunti dei referti per area, note di Alessio, commenti da
  `commenti.ts` `commentiDaLeggere`), componente `components/percorso/cosa-dirgli.tsx`, pulsante sulla card al
  passo 4. I ganci leggono i commenti fatti (la frase per aprire parte da lì) e `ganciDaRifare` li rifà quando
  nasce un `RETE_CONTATTO` più recente dei ganci.
- **v3.66.0 — scarto da solo.** `rete.ts` `scartaSenzaStrade(leadId)`: con i referti `decision_maker` e `social` già
  arrivati, se non ci sono decisori, ponti BNI né pagine (`pagineAzienda`) il FASCICOLO_BASE approvato passa a
  SCARTATO con `decidedBy = SCARTATA_DAL_CRM` ("crm"). Gira nel turno della rete (passo 1b, su tutte le approfondite
  senza lavorazione) e in `entraSubito`. Le "fatte" di Oggi escludono `decidedBy = "crm"`.

## Seguito del 121 con MSD (v3.60.0)

- Fonte delle regole: `src/lib/agents/msd/scheda-msd.md` (letta a runtime, va nel prompt di sistema), derivata dalla
  Carta Fondativa MSD v1.3 (documento interno di Alessio, non nel repository). Regole pure in `msd-regole.ts` (`controllaTesto`, `paroleVietate`,
  `seguitoDopo121`, `richiamoDovuto`; test in `msd-regole.test.ts`).
- `dopo-121.ts`: lo schema dell'AI ha `msd: { interesse, target, perche_target, richiesta, parole_sue, passo_fissato }`;
  salva `one_to_ones.member_interested` / `interest_service` e chiama `seguitoMsd`.
- `msd.ts`: voci `PROPOSTA_MSD` (una per 121; secondo tentativo se `controllaTesto` trova problemi; avvisi nel
  payload), `MSD_FUORI_TARGET`, `RICHIAMO_MSD`. `decisioneMsd` (da `POST /api/cassetta/[id]`): proposta mandata →
  `bni_stage = OFFERTA`, `next_recall_at` +7 giorni; fuori target approvato → proposta; richiamo → `RECALL`, in attesa.
  `richiamiMsd` gira nel turno BNI del mattino. Lavori `agent_runs.agent = "proposta_msd"` (costo AI).
- Link per candidarsi: variabile d'ambiente `MSD_CANDIDATURA_URL`; se manca, il testo ha "[link al tuo calendario]"
  e un avviso.
- Nessuna migrazione.

## Entrare in relazione (v3.59.0)

Decisione di Alessio: `PROGETTO-AGENTI.md` "Entrare in relazione". Nessuna migrazione.
- Regole pure in `rete-regole.ts`: `COMMENTI_PER_CONTATTO` (7), `PIATTAFORME`, `piattaformaDi`, `frequenzaTesto`,
  `piattaformaConsigliata`, `testoContattoDopoCommenti`, `testoMessaggioPagina` (test in `rete-regole.test.ts`).
- `rete.ts`: `pagineAzienda` (referti `social`, `instagram`, `linkedin_azienda`, link di Alessio sopra tutto),
  `piattaformaScelta` (`findings.piattaforma` del referto `alessio`, scelta con `scegliPiattaforma` in
  `arricchimento.ts`), `commentiFatti` (voci `COMMENTO_LINKEDIN` APPROVATE: il nome del kind resta per lo storico),
  `segnaCommento`, `dopoCommento` (al 7° voce `RETE_CONTATTO`, una sola), `messaggioAllaPagina` (voce `RETE_PAGINA`),
  `profiliDecisore`. `decisioneRete` gestisce i nuovi kind; `avanzaMappata` senza decisori crea il messaggio alla
  pagina; l'entrata in lavorazione accetta aziende senza chi decide se hanno una pagina.
- Lavoro `scalda`: input `{ aziende: [{ leadId, azienda, citta, decisore, piattaforma, pagina }] }`; `importaScalda`
  accetta post Facebook/Instagram/LinkedIn. Il budget LinkedIn si controlla solo se c'è una pagina LinkedIn.
- `decision_maker`: findings `persone[].profiloFacebook | profiloInstagram | amiciInComuneFacebook`; gli amici in comune
  entrano in `datiAzienda` e in `importaDecisionMaker` (ponti BNI). `linkedin_azienda`: `postUltimi3Mesi`.
- API: `GET /api/ricerca/aziende/[id]` → `relazione`; `POST /api/ricerca/aziende/[id]/relazione`
  `{ azione: "piattaforma"|"commento", piattaforma }` | `{ azione: "messaggio_pagina" }`.
- UI: sezione 7 della scheda (`EntrareInRelazione`), Cassetta `CorpoContatto` / `CorpoPagina`.

## Impressioni di Alessio (v3.58.0)

- Nessuna colonna nuova: le note sono il referto dell'agente `alessio` in `agent_reports` (uno per azienda,
  `validUntil` 2100, `findings = { impressioni: {sezione: testo}, social: {facebook?, instagram?, linkedin?} }`).
  Le impressioni delle sezioni con un servizio diventano `levers` (prova "L'ha visto Alessio (…)").
- `src/lib/agents/impressioni-sezioni.ts` (senza db, usato anche dalla pagina): `SEZIONI_IMPRESSIONI`,
  `noteDaReferti`, `leveDaNote`. `arricchimento.ts`: `salvaImpressione` (rifà i ganci se ci sono o se approvata),
  `salvaSocial` (server: `social` + `meta_ads` poi ganci; Mac: `instagram` se cambia FB/IG, `linkedin_azienda` se cambia LI).
- I link di Alessio hanno la precedenza: `pagineSocial` in `agenti/meta.ts` (fonte `alessio`), `socialNoto` e
  `paginaLinkedinNota` in `browser.ts`. `agenteGanci` passa all'AI le note ("QUELLO CHE HA VISTO ALESSIO") con la
  regola che valgono più degli agenti.
- API (sessione): `POST /api/ricerca/aziende/[id]/impressioni` `{sezione, testo}` (testo vuoto = cancella);
  `POST /api/ricerca/aziende/[id]/social` `{facebook?, instagram?, linkedin?}` (null/vuoto = togli; host controllato).
- Test: `src/lib/agents/__tests__/impressioni.test.ts`.

## Agenti dell'analisi: catalogo e modi (v3.49.0)

- `src/lib/agents/catalogo.ts`: una riga per agente (dove: server|mac, momento: trovata|approfondisci|sintesi,
  modo predefinito). `settings.agenti_modo` (migrazione `20261018150000_agenti_modo`) tiene le scelte di Alessio.
  `giroVeloce` e `lavoraSuApprovate` usano `automatici(modi, momento, dove)`.
- `lanciaAgente(leadId, chiave)` (`POST /api/ricerca/aziende/[id]/lancia`): server → gira subito e rifà i ganci;
  mac → in coda. Pagina `/agenti` (`GET/PATCH /api/agenti/catalogo`).
- `social` e `meta_ads` girano sul server (`src/lib/agents/agenti/meta.ts`, `leggiPaginaPubblica` in `fotografo.ts`):
  pagina Facebook dal sito; inserzioni dalla Libreria Meta con `view_all_page_id`. Instagram richiede l'accesso.
- Agente sul Mac: solo `linkedin_azienda`, `decision_maker` e i lavori BNI/LinkedIn; usa `~/.karalisweb/crm-agenti.sh`
  (permesso fisso in `.claude/settings.local.json`); l'attività programmata gira `*/30 8-20 * * *`.

## Fase 2 Arricchimento (v3.48.0)

Processo deciso con Alessio: `PROGETTO-AGENTI.md` (Fase 2). Due giri, una decisione.

- **Migrazione `20261018100000_nicchia_provincia`** (additiva, via psql): `casi_studio.provincia` (sigla
  del cliente), `casi_studio.termini_settore` (ricerche larghe). La chiave `AZIENDA` è la **nicchia**
  (cercata per prima, mai nella provincia del cliente: `passoRicerca(..., escluse)`, `nellaZona(..., escluse)`);
  `SETTORE` = settore + `termini_settore`. Ordine: `prioritaChiave` (nicchia in Sardegna → settore in
  Sardegna → nicchia fuori → settore fuori). Chiave `MANUALE` (non attiva) per quello che Alessio aggiunge a mano.
- **Agenti nuovi** (`src/lib/agents/agenti/arricchimento.ts`): `trova_sito` (Google sul nome, email nei
  risultati, domini indovinati; verifica con punteggio: telefono 3, nome nel dominio 2, nome nel titolo 2,
  città 1; serve ≥2 — `src/lib/ricerca/trova-sito.ts`), `sito_visto` (PageSpeed mobile+desktop, screenshot
  → AI con immagini: `RichiestaAI.immagini`), `contatto` (deterministico), `recensioni` (DataForSEO
  `business_data/google/reviews` task_post/task_get, AI con citazioni verificate), `concorrenti` (Maps),
  `ganci` (l'AI sceglie per numero fra le leve trovate: la prova resta quella dell'agente).
- **Rafforzati**: `lettore` (fino a 3 pagine in più: lavori, prezzi, FAQ…; "domande del cliente" sì/no),
  `posizioni` (usa il termine della nicchia, `AziendaContesto.ricerca`), `google_ads` (con Tag Manager non
  afferma che mancano le conversioni), `chiamaDataForSeo` riprova sugli errori passeggeri.
- **Imbuto** (`regista.ts`): `AGENTI_ECONOMICI` = giro veloce; `AGENTI_APPROFONDIMENTO_SERVER` =
  concorrenti, tracciamenti, google_ads; `AGENTI_SINTESI` = ganci; i ganci aspettano solo il server e si
  rifanno quando arriva un referto di browser più recente.
- **Foto del sito** (`src/lib/agents/fotografo.ts`): Chromium headless sul server (`playwright-core` 1.63.0;
  browser in `/opt/pw-browsers`, installato con `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers npx playwright@1.63.0
  install --with-deps chromium-headless-shell`). Telefono 390×844 con 4G lento simulato (150 ms, 1,6 Mbit/s)
  e computer 1366×860; chiude il banner cookie scegliendo "solo necessari"; blocca gli indirizzi interni.
  Le chiavi PageSpeed del `.env` sono scadute/bloccate (2026-10-18): non si usano più.
- **Turno** `eseguiTurnoArricchimento` (`src/lib/agents/arricchimento.ts`), cron `POST /api/cron/arricchimento`
  dopo ogni turno di ricerca; esclude i concorrenti diretti del cliente (`concorrenteDelCliente`).
  Decisione: voce `FASCICOLO_BASE` (`POST /api/ricerca/aziende/[id]/decisione` approfondisci|scarta|ripensaci|elimina|ripristina,
  con `motivo` facoltativo su scarta/elimina; approfondisci avvia subito `approfondisci(leadId)`).
  **Motivi degli scarti (v3.54.0)**: il motivo va nella `note` della voce con il prefisso `Motivo di Alessio:`
  (`src/lib/ricerca/scarti.ts`); `filtraSimili` (`src/lib/ricerca/filtro.ts`) legge gli ultimi 40 e li passa all'AI
  come esempi da non ripetere. Ripensaci cancella il motivo.
  **Pulizia (v3.54.0)**: `nomeAziendaGenerico` (`regole.ts`) blocca in `salvaPersona` le aziende con nome-mestiere;
  `eNonAzienda` scarta elenchi e domini parcheggiati (`PARCHEGGI`, confronto sul dominio intero); `fallimentoTecnico`
  (`motore.ts`) esclude dal conteggio "2 fallimenti = senza collegamento" i lavori di browser non partiti; `dopoCollegamento`
  mette da parte (voce SCARTATO "Senza collegamento") anche le aziende senza voce; `daGiroVeloce` salta chi ha un
  `decision_maker` in coda.
  **Da contattare (v3.55.0)**: `src/lib/ricerca/contattare.ts` — regola `daContattare` (approvata + collegata o ponte BNI,
  salvo scelta a mano). Scelta a mano: voce `DA_CONTATTARE` (APPROVATO aggiunta, SCARTATO tolta), azioni
  `da_contattare|non_contattare|contattare_auto` su `POST /api/ricerca/aziende/[id]/decisione`. `GET /api/ricerca/aziende`
  dà `daContattare`/`contattareAMano`; la scheda `contatto`.
  **Approfondisci = tutti (v3.56.0)**: `lavoraSuApprovate` usa `agentiApprofondimento(dove, conSito)` (`catalogo.ts`):
  tutto il catalogo tranne `trova_sito` e la sintesi, ignorando `agenti_modo`; senza sito salta le voci `serveSito`
  (posizioni, sito_visto, contatto, lettore, tracciamenti, google_ads). Le aziende senza sito non sono più escluse.
  **Sequenza di Alessio (v3.57.0)**: `social` (`agenti/meta.ts`, `pagineSocial`) prende i profili dal sito, dalla scheda,
  poi per nome (`social-per-nome.ts`: DataForSEO organic "<nome> <città> facebook instagram linkedin", tiene i profili col
  nome nel titolo) e legge i numeri pubblici di Instagram; `meta_ads` riusa i findings di `social`. Nuovo agente server
  `scheda_google` (`agenti/arricchimento.ts`: `my_business_info/live` + `my_business_updates` task). Nuovo agente browser
  `instagram` (registro `6b`, validità 30 giorni; il lavoro riceve `azienda.social` con i findings di `social`).
  `sito_visto` aggiunge `findings.vita` (`segni-vita.ts`: anno nel piè di pagina, ultima data). Catalogo: `social` prima di `meta_ads`. Mail: `POST /api/cron/mail-decisioni` alle 07:00
  (`src/lib/agents/mail-decisioni.ts`). Casella manuale: `POST /api/ricerca/manuale` (`src/lib/ricerca/manuale.ts`).
- **Scheda azienda** (`/aziende-trovate/[id]`): decisione, i 3 ganci, chi decide, chi la presenta, ti trovano?,
  il sito (foto), recensioni, pubblicità e social, prossimo passo, storia.

## Fase 1 Ricerca (v3.47.0)

Specifica: `FASE-1-RICERCA.md`; processo deciso con Alessio: `PROGETTO-AGENTI.md` (v3, Fase 1).
BNI fa da motore: 8 121 a settimana; i casi studio dicono cosa cercare prima; le reti dei membri
diventano chiavi di ricerca.

### Database (migrazione `20261017090000_fase_ricerca`, additiva, via psql)

- `casi_studio` (`CasoStudio`): PDF (`bytea`, max 15 MB), storia da 30 secondi, settore, azienda,
  persona, `termini` (ricerche per i simili), stato `DA_CONFERMARE|ATTIVO|SCADUTO`, `valido_fino` (+6 mesi).
- `chiavi_ricerca` (`ChiaveRicerca`): `SETTORE|AZIENDA|PERSONA|RETE_MEMBRO`, `termini`, caso o membro di
  origine, `zona_indice` (dove è arrivata), `usi`, `trovati`, `scade_at`, `esaurita_at`.
- `persone` (`Persona`): il contenitore LinkedIn; `linkedin_url` unico; `lead_id` (l'azienda),
  `bni_membro_id` (se è un membro BNI), `contatto_in_comune`, `fonte` (`linkedin|rete_membro`).
- `ritrovamenti`: chi ha trovato cosa (`chiave_id`, `lead_id`/`persona_id`, `canale`).
- `bni_presentazioni`: persone da farsi presentare da un membro (`DA_CHIEDERE|CHIESTA|PRESENTATO|NO`).
- Colonne: `bni_membri.linkedin_url, cosa_fa, referenze_puo_dare, prossimo_passo(_at), lead_id,
  indicato_da/_at, rete_letta_at` ("referenze che cerca" = `seeking`); `one_to_ones.formato,
  trascrizione, riassunto, promesse`; `bni_chapters.sede`. Nessuna colonna nuova su `leads`.

### Codice

| File | Contenuto |
|---|---|
| `src/lib/agents/bni-regole.ts` | **Puro**: `gruppiCapitolo` (stesso ruolo → presidente + formazione/eventi → indicati → altri; senza stesso ruolo: presidente → indicati → altri; senza dirigenza nota solo lo stesso ruolo), `prossimiDelCapitolo` (un gruppo alla volta; chiuso quando ognuno è conosciuto, rinviato o non risponde da 7 giorni), `capitoliInCorso` (2, Sardegna prima), `visitaDaProporre` (a 1/3, mai il proprio capitolo), `settimanaDi`/`mezzanotteRoma`, costanti (10 121, 12 richieste aperte) |
| `src/lib/agents/bni.ts` | `importaMappaBni` (+ sede; i ruoli si sovrascrivono), `caricaCapitoli`, `statoSettimana`, `scegliProssimi`, `eseguiTurnoBni` (chiude le vecchie `AZIONE_BNI`, copertura, visita, richieste — max 8 nuove al giorno —, rete del membro e foglio del giorno prima, Cartografo: solo Sardegna, ogni 30 giorni — `REGIONI_ITALIA` = ["Sardegna"] dalla v3.98.0), `accodaReteMembro`, `chiudiRichiesteSuperate` |
| `src/lib/ricerca/regole.ts` | **Puro**: zone (18 sarde, poi Italia), `prossimaChiave`, `passoRicerca` (termine × zona), `normalizzaLinkedin`, `stessoNome`, `punteggioBisogno` |
| `src/lib/ricerca/dopo-121.ts` | `registra121`: salva il 121, membro conosciuto, chiude la richiesta in cassetta, accoda la rete; con testo ≥150 caratteri l'AI compila la scheda, le presentazioni e i membri indicati |
| `src/lib/ricerca/casi-studio.ts` | `caricaCasoStudio` (PDF all'AI: Claude `document`, Gemini `inlineData`), `confermaCasoStudio` (nascono/si aggiornano le 3 chiavi), `sospendiCasoStudio`, `scadenzeCasi` |
| `src/lib/ricerca/filtro.ts` | `filtraSimili`: l'AI tiene solo chi fa lo stesso mestiere del cliente del caso (se l'AI non risponde tiene tutto) |
| `src/lib/ricerca/cercatore.ts` | `eseguiTurnoRicerca` (quota 5 aziende nuove al giorno, max 4 ricerche a turno; Maps e, se porta poco, Google; i simili oltre la quota restano per il giro dopo e la zona non avanza; senza chiavi → Esploratore classico; accoda 1 `cerca_meta` al giorno e fino a 2 lavori LinkedIn), `salvaAzienda`/`salvaPersona` (doppioni per place_id, dominio, pagina social, nome+città; profilo LinkedIn; membri BNI riconosciuti), importazioni `importaAziendeMeta`, `importaPersoneLinkedin`, `importaReteMembro` |

`src/lib/agents/ai.ts`: `RichiestaAI.pdf` (base64). `src/lib/agents/browser.ts`: lavori BNI
(`cartografo_bni`, `rete_membro`) presi per primi; chiusure di `cerca_meta`, `cerca_linkedin`, `rete_membro`.

Agenti nuovi nel registro: `pianificatore_121` (B2, al posto dello Stratega), `rete_membro` (B5, browser),
`dopo_121` (B6), `lettore_casi` (R1), `cerca_meta` (R2, browser), `cerca_linkedin` (R3, browser).
Voci di cassetta nuove: `VISITA_CAPITOLO` (approvare → capitolo `VISITA_PIANIFICATA`), `PREPARAZIONE_121`
(foglio del giorno prima, senza AI). `MESSAGGIO_BNI` porta `perche` e `formato`. `AZIONE_BNI` non si crea più.

### API (tutte con sessione)

| Rotta | Cosa fa |
|---|---|
| `GET /api/ricerca/bni` | Settimana, calendario, richieste aperte, capitoli con avanzamento e prossimi |
| `GET/PATCH /api/ricerca/bni/capitoli/[id]` | Scheda del capitolo con i gruppi in ordine / sede, formato, giorno, ora, zona, visita |
| `GET /api/ricerca/bni/membri?q=` | Elenco o ricerca per bisogno |
| `GET/PATCH /api/ricerca/bni/membri/[id]` | Scheda del membro / correzioni, `next121At` (chiude la richiesta e accoda la rete), `conosciuto` |
| `POST /api/ricerca/bni/membri/[id]/121` | Registra un 121 (Dopo-121), 20 ogni 10 minuti |
| `PATCH /api/ricerca/bni/presentazioni/[id]` | Stato di una presentazione |
| `GET/POST /api/ricerca/casi-studio` | Elenco / carica un PDF (multipart `pdf`), 10 ogni 10 minuti |
| `GET/PATCH /api/ricerca/casi-studio/[id]` | Caso con chiavi e trovati / `conferma`, `rileggi`, `sospendi` |
| `GET /api/ricerca/casi-studio/[id]/pdf` | Il PDF originale |
| `GET /api/ricerca/persone` | Contenitore LinkedIn (`q`, `fonte`, `bni`) |

`POST /api/cron/esploratore` ora esegue `eseguiTurnoRicerca` (stesso orario, `30 6,14 * * 1-5`).
`POST /api/squadra/lancia` accetta `squadra: "ricerca"`.

Pagine: `/bni`, `/bni/capitoli/[id]`, `/bni/membri`, `/bni/membri/[id]`, `/casi-studio`,
`/casi-studio/[id]`, `/persone` (sezione di menu RICERCA). `/rete-bni` resta raggiungibile ma non è
più nel menu; Opportunità è passata in VENDITA. La voce di menu attiva è la più specifica (`voceAttiva`).


## Acquisizione fuori BNI (v3.138)

Progetto: `PROGETTO-ACQUISIZIONE-FUORI-BNI.md`. Regola di fondo: sui social clicca solo Alessio (v3.137 ha spento le
azioni automatiche, interruttore `AZIONI_SOCIAL_SPENTE` in `src/lib/agents/browser-regole.ts`).

**Tabelle** (migrazione `prisma/migrations/20261126100000_acquisizione_fuori_bni/migration.sql`, additiva, a mano con psql):
- `persone` + `facebook_url`, `instagram_url`, `social_principale` (linkedin|facebook|instagram), `grado_linkedin` (1 = collegato).
- `interazioni`: un fatto per riga (`tipo` in `TIPI`), `chiave` unica contro i doppioni (`chiaveInterazione()`:
  persona + tipo + post normalizzato, o + giorno se non c'è post), `registrata_da` alessio|agente|calendario|import|crm.
- `bozze_commento`: bozza per post (unica per persona + post), stato DA_PUBBLICARE|PUBBLICATA|SCARTATA.
- `acquisizione_config`: una riga (`default`), `testi` e `limiti` in JSON.

**Regola degli stati**: `src/lib/acquisizione/stato.ts`, funzione pura `statoPersona(persona, interazioni, oggi)` con test
in `__tests__/stato.test.ts`. Lo stato non si salva mai. Ordine: cliente → uscita a mano → rifiuto → call fatta (bisogno /
nessun bisogno) → call prenotata → silenzio (28 giorni dall'ultimo segno suo, o dal primo commento; contano
RISPOSTA_A_COMMENTO, COLLEGAMENTO_ACCETTATO, ISCRIZIONE, RISPOSTA_INVITO, CALL_PRENOTATA) → call richiesta → 2 risposte o
risposta all'invito (l'iscrizione conta) → riscaldamento (2 commenti; LinkedIn: collegamento se grado ≠ 1; poi invito;
poi ATTESA_RISPOSTA). `daCommentare` è vero finché non risponde.
**Dal v3.154 (schema di Alessio del 9/12), su LinkedIn**: dopo «call richiesta» → iscrizione o risposta all'invito = PRONTO_CALL;
poi: invito mandato = ATTESA_RISPOSTA; collegato con accettazione da meno di `GIORNI_PRIMA_DELL_INVITO` (5) giorni = `COLLEGATO`
(con `invitoDal`), altrimenti PRONTO_INVITO (già collegato di 1° grado: serve prima `RISPOSTE_PER_IL_COLLEGAMENTO` = 2 risposte);
richiesta mandata = COLLEGAMENTO_IN_ATTESA; 2 risposte ai commenti = PRONTO_COLLEGAMENTO; altrimenti DA_COMMENTARE. Facebook e
Instagram restano con la regola sopra. `COLLEGATO` sta tra quelli in attesa nella coda.
**v3.157 — pagina Sviluppo LinkedIn**: `GET /api/acquisizione/linkedin` → `linkedinDiOggi()` (server.ts) → `tracciaLinkedin()` (`src/lib/acquisizione/traccia.ts`, puro, test in `__tests__/traccia.test.ts`): per persona risposte, commenti e le date di collegamento/newsletter/call; `FASI` in ordine collegamento → newsletter → call. Esclusi i titolari delle schede (`fonte = scheda`). I fatti arrivano dalla copia della sera dall'artifact (`specchio.ts`, task `copia-artifact-crm`).

### Fase 2: coda "Passi di oggi" e contatore (v3.139)

- **Logica pura**: `src/lib/acquisizione/coda.ts` (test in `__tests__/coda.test.ts`). `calcolaCoda(persone, bozze, config, oggi)`
  usa solo `statoPersona()`: CALL (PRONTO_CALL) → INVITO (PRONTO_INVITO) → COLLEGAMENTO (PRONTO_COLLEGAMENTO) → COMMENTO
  (`daCommentare`, già seguito o già commentato; un commento al giorno per persona; la bozza DA_PUBBLICARE più vecchia,
  altrimenti solo dopo `giorniTraCommenti`) → SEGUI (mai seguito né commentato). Dentro ogni gruppo prima chi è più vicino
  alla call (stato, risposte, commenti). Tempo: `minutiAlGiorno` con i minuti per passo; le prime `richiesteCallMinime`
  entrano comunque. `inAttesa`: COLLEGAMENTO_IN_ATTESA, ATTESA_RISPOSTA, CALL_RICHIESTA, CALL_FISSATA, PRONTO_VENDITA.
  `contaSettimana()` (lunedì-lunedì, ora di Roma via `settimanaDi`): RICHIESTA_CALL, risposte (RISPOSTA_A_COMMENTO,
  RISPOSTA_INVITO, ISCRIZIONE), CALL_PRENOTATA, CALL_FATTA, usciti per silenzio (calcolati, nessuna scrittura).
  `chiHaPrenotato()`: tutte le parole del nome (≥2) nel nome/email/titolo dell'evento, una sola persona o nessuna.
- **Chi è nel flusso** (`nelFlusso`, D3): `fonte` in `ricerca|upvizory|prototipo|altro` o almeno un'interazione; mai
  `fonte = bni` o `bni_membro_id` valorizzato. Le persone del Motore 121 (`linkedin`, `rete_membro`, `sito`) restano fuori.
- **Configurazione**: `acquisizione_config` (`testi`, `limiti` JSON) letta con `normalizzaConfig()` (default e limiti
  numerici). `{link}` nella richiesta di call diventa `linkCalendario`.
- **DB**: `src/lib/acquisizione/server.ts`: `oggiAcquisizione()`, `registraInterazione()` (chiave anti-doppione, bozza →
  PUBBLICATA, CALL_FATTA BISOGNO → `creaTrattativa` origine `fuori_bni`), `scartaBozza()`, `aggiungiPersona()` (riusa la
  persona con lo stesso LinkedIn; rifiuta i membri BNI), `callDalCalendario()` (chiamata da `/api/cron/sync-calendar`,
  chiave `gcal:<eventId>`). Le userà anche il connettore (Fase 3).
- **API** (sessione): `GET /api/acquisizione/oggi`, `POST /api/acquisizione/fatto` `{personaId, tipo, bozzaId?, postUrl?,
  testo?, esito?}`, `POST /api/acquisizione/bozza` `{bozzaId}` (scarta), `GET|PUT /api/acquisizione/config`,
  `POST /api/acquisizione/persona`. Errori `{passo, error, dettaglio?, ora}`; la pagina li mostra con "Copia errore".
- **UI**: `/passi` (menu FUORI BNI). Rapporto del mattino: blocco "FUORI BNI, QUESTA SETTIMANA" (`DatiReport.fuoriBni`).
- **Rapporto del mattino (v3.140)**: `ieri.approvateDaTe` esclude ogni `decidedBy` che inizia con `crm` (crm, crm_auto,
  crm_scalda, crm_bni, crm_concorrente); `ieri.passiFuoriBni` = interazioni di ieri `registrata_da = alessio` di tipo
  SEGUITO, COMMENTO, COLLEGAMENTO_CHIESTO, INVITO_MANDATO, RICHIESTA_CALL. Righe a zero nascoste tranne 121 e fuori BNI.


### Connettore per gli agenti (v3.141)

Server MCP senza SDK: JSON-RPC in POST, una richiesta una risposta, niente sessioni (`src/lib/connettore/protocollo.ts`:
`initialize`, `ping`, `tools/list`, `tools/call`, `resources/list`, `prompts/list`; risposte tagliate a 180k caratteri).
- **Indirizzi**: `POST /api/mcp` (chiave Bearer, senza → 401 con `WWW-Authenticate` che punta ai metadati),
  `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `POST /api/connettore/registra`
  (registrazione dinamica, solo indirizzi di ritorno claude.ai/claude.com, 20/ora per rete), `POST /api/connettore/token`
  (`authorization_code` con PKCE S256, `refresh_token`), `/collega` (pagina del permesso: login con ritorno, Consenti/Annulla).
  Pubblici nel middleware; `/collega` senza sessione → `/login?ritorno=…` (il login accetta solo `ritorno` che inizia con `/collega?`).
- **Chiavi** (`src/lib/connettore/chiavi.ts`): codice 5 minuti monouso; chiave d'accesso = JWT di next-auth/jwt con sale
  `crm-connettore`, 1 ora, non nel DB; rinnovo cambiato a ogni uso, nel DB solo l'impronta sha256. A ogni richiesta si
  ricontrolla il permesso (ritirato = chiuso subito). Scollegare: `POST /api/acquisizione/connettore {scollega}` o la sezione
  "Collegamento con Claude" in `/passi`.
- **Tabelle** (migrazione `prisma/migrations/20261202120000_connettore_agenti/migration.sql`, additiva, a mano con psql):
  `connettore_app`, `connettore_permessi`; in più `bozze_commento.tipo` (COMMENTO | CALL | INVITO; i messaggi hanno
  `post_url = messaggio:<TIPO>:<giorno>`) e `acquisizione_config.istruzioni` (JSON per agente: procedura, stile, lezioni).
- **Strumenti** (`src/lib/connettore/strumenti.ts`): `inizio_giro` (apre un `AgentRun` `esterno:<agente>`, dà istruzioni
  con le ultime 60k caratteri di lezioni), `leggi_istruzioni`, `fine_giro`, `profili_da_controllare` (max 20, prima i più
  vicini alla call, con i post visti negli ultimi 45 giorni), `cerca`, `leggi_persona`, `aggiungi_persona`,
  `registra_interazione` (registrata_da `agente`; niente CALL_FATTA/CLIENTE/USCITA), `esci`, `proponi_commento`,
  `proponi_messaggio` (CALL/INVITO: sostituisce il testo fisso nella coda, con `{nome}`, `{azienda}`, `{link}`),
  `coda_di_oggi`, `conteggi_settimana`, `aggiungi_lezione`.
- **Regola degli stati (v3.141)**: su LinkedIn, senza collegamento, `PRONTO_COLLEGAMENTO` solo con almeno 1 risposta a un
  commento (`RISPOSTE_PER_IL_COLLEGAMENTO`, regola di Alessio del 27/11); altrimenti resta `DA_COMMENTARE`.
- **Import dal prototipo**: `npx tsx scripts/import-prototipo.ts <cartella> [--fai]`, idempotente; procedura dell'agente
  da `docs/agenti/procedura-commenti.md`. Vedi cap. 9 del progetto.
- **v3.142 (3/12) — si torna all'artifact.** I giri dei commenti scrivono di nuovo nell'artifact «Commenti LinkedIn»
  (Y84DvRTnR8aLLmysc3kn4V); testi dei giri in `docs/agenti/TESTO-VECCHIO-giro-*.txt`. Il CRM riceve una copia:
  `src/lib/acquisizione/specchio.ts` (`specchioDaArtifact`, stessi fatti dell'import, `registrataDa: "artifact"`, niente
  bozze/uscite/istruzioni) via `POST /api/agenti/browser/specchio` (AGENTI_BROWSER_KEY). Sul Mac:
  `scripts/specchio-prepara.py` trasforma le letture dell'artifact nel JSON, `crm-agenti.sh specchio FILE` lo manda.
  `soloPassiDelCrm` (coda.ts) toglie da Passi di oggi INVITO, COLLEGAMENTO, COMMENTO, SEGUI.


## Catena di agenti sulla scheda azienda (v3.143.0)

Specifica di Alessio del 2026-12-08; progetto e conflitti in `PROGETTO-CATENA-SCHEDE-AZIENDA.md`. **Fase 1** (oggetto,
stati, strumenti): nessun agente gira ancora da solo; la scheda si riempie a mano dalla pagina o dal connettore.

- **Tabelle** (migrazione `prisma/migrations/20261208100000_schede_azienda/migration.sql`, additiva e idempotente, a mano
  con psql): `schede_azienda` (una per lead, `lead_id` unico; anagrafica su `leads`, nessuna colonna nuova lì),
  `scheda_osservazioni` (`fonte_url` e `letto_il` NOT NULL: vincolo 3 nel DB), `scheda_passi` (registro dei fatti,
  `chiave` unica `scheda:TIPO`), `difetti_risolti` (per caso studio: voce, difetto, risultato documentato).
- **Regola degli stati** (`src/lib/schede/stato.ts`, pura, test in `__tests__/stato.test.ts`): `statoScheda(passi,
  socialTitolare, interazioniTitolare, oggi)`. Prima dell'approvazione decidono i passi (TROVATA → ANALIZZATA →
  TITOLARE_UNA_FONTE = DA_VERIFICARE / TITOLARE_DUE_FONTI o TITOLARE_CONFERMATO = TITOLARE_TROVATO; SCARTATA con motivo
  vince). Dopo APPROVATA decidono le `interazioni` del titolare (persona): attivo (post negli ultimi 90 giorni) →
  IN_RISCALDAMENTO, altrimenti VIA_BNI; primo segno (RISPOSTA_A_COMMENTO, COLLEGAMENTO_ACCETTATO, MI_PIACE_RICEVUTO,
  RISPOSTA_INVITO, ISCRIZIONE) → PRONTA_CONTATTO; RICHIESTA_CALL → CONTATTATA; CALL_PRENOTATA → CALL_FISSATA;
  RIFIUTO/USCITA o 28 giorni dalla prima mossa di Alessio senza segni → CHIUSA. "Approvata" non è uno stato in cui si resta.
- **Regole dei passi** (`passoAmmesso`): ANALIZZATA vuole difetto + `difetti_risolti` con risultato + un'osservazione
  "difetto" con fonte sulla stessa voce; TITOLARE_DUE_FONTI vuole 2 pagine diverse (`fontiDistinte`); APPROVATA solo da
  TITOLARE_TROVATO; SCARTATA solo prima dell'approvazione e con motivo (FUORI_PROFILO, NESSUN_DIFETTO, DOPPIONE,
  TITOLARE_SBAGLIATO, ALESSIO; ALESSIO vuole la nota).
- **Server** (`src/lib/schede/server.ts`): `creaScheda` (doppioni: P.IVA tra le schede, poi `salvaAzienda` del cercatore
  con `source: "scheda"`; lead NON_TARGET → scarto FUORI_PROFILO automatico), `aggiornaScheda(sezione)` (azienda,
  dimensione, osservazione, analisi, titolare, contatto; fonte https e data obbligatorie; la bozza del messaggio con
  "gratis/gratuita/regalo/omaggio/senza impegno" è rifiutata: vincolo 7), `aggiungiPasso`, `decidiScheda` (sì → il
  titolare diventa `persone` con `fonte = "scheda"`, prima cercato per profilo LinkedIn), `schedePerStato`,
  `listaDelMattinoSchede` (`lista.ts`, pura: messaggi → da scaldare → da approvare → da verificare, tetto 15 minuti).
- **Separazione delle tattiche**: le persone `fonte = "scheda"` sono fuori da `WHERE_FLUSSO` (Passi di oggi, contatore);
  i lead `source = "scheda"` sono fuori da `batch-gemini-analysis`; senza `ritrovamenti` non entrano nel giro veloce.
- **Interazioni**: due tipi nuovi in `TIPI` (`MI_PIACE`, `MI_PIACE_RICEVUTO`); non cambiano `statoPersona`.
- **Lista di controllo** (`VOCI` in `stato.ts`): le 7 voci della specifica più `prove_visibili` (v3.144.0, decisione di
  Alessio). La voce è testo: aggiungerne una non richiede migrazioni.
- **API** (sessione): `GET|POST /api/schede`, `GET|PUT /api/schede/[id]`, `POST /api/schede/[id]/passo`
  (`{decisione: si|no|conferma_titolare}` o `{tipo, motivo, nota}`), `POST /api/schede/difetti`. Le interazioni del
  titolare passano da `POST /api/acquisizione/fatto`. Errori `{passo, error, dettaglio?, ora}`.
- **Connettore**: 8 strumenti nuovi (22 in tutto): `crea_scheda`, `leggi_scheda`, `aggiorna_scheda`, `passo_scheda`
  (solo ANALIZZATA, TITOLARE_*, SCARTATA), `schede_per_stato`, `decidi_scheda` (solo su parola di Alessio),
  `lista_del_mattino`, `difetti_risolti`.
- **UI**: `/schede` (lista del mattino, schede per stato chiudibili con i conteggi, motivi di scarto, nuova scheda a mano,
  "Cosa hanno risolto i casi studio") e `/schede/[id]` (prossimo passo, sezioni con fonti, decisioni, riscaldamento,
  primo contatto, passi). Menu FUORI BNI → Schede azienda.

### L'Analista e le soluzioni (v3.145.0)

- **Soluzione**: colonna `soluzione` (TEXT) su `difetti_risolti` (cosa cambiare nel sito, dal caso studio) e su
  `schede_azienda` (su misura per l'azienda). Migrazione `20261208200000_soluzioni` (additiva, idempotente). Passa da
  `POST /api/schede/difetti`, dalla sezione `analisi` di `aggiorna_scheda` e da `leggi_scheda`/`difetti_risolti` nel connettore.
- **Da scaldare senza vicoli ciechi (v3.170)**: `GIORNI_SOCIAL_ATTIVO` = 30 (come `GIORNI_POST_RECENTI`) e
  `GIORNI_ATTESA_RISPOSTA` = 7 in `stato.ts`: dopo la settimana (assenze escluse) `stradaSenzaPost`, niente più CHIUSA per
  silenzio calcolata; `siScriveIl` al posto di `esceIl`. La data del post è `ultimoPostDi()` (`social-regole.ts`): vince
  `post_ultimo` letto dal CRM su `ultimo_post` (giorno del clic). In lista solo con `daScaldareOggi()`. Lettura: `leggiPostDi`
  (`post-server.ts`) all'inizio del giro, una volta al giorno, coda di 2 (Apify: max 5 corse e 16 GB), scritture in fila;
  `nonESua()` segna `sbagliato_da: "crm"` sulle pagine di altri (non quelle guardate da Alessio, `giusta` = «era giusta»).
  `sistemaIndirizzi()`: indirizzo e mail dal sito per le schede in gioco, una volta (`profilo.recapiti_visti`).
  `SISTEMA_PRIVATO` = messaggio senza le 3 idee quando i social non sono fermi; `negaRecapiti`/`haRecapiti` in `analista-regole.ts`.
- **Togli dalla lista (v3.172)**: `TogliDallaLista` in `schede/[id]/page.tsx`, negli stati `SI_TOGLIE` (IN_RISCALDAMENTO,
  SOCIAL_FERMI, DA_SCRIVERE, PRONTA_CONTATTO, CONTATTATA): registra `USCITA` con esito `ALTRO` e la nota via
  `POST /api/acquisizione/fatto` → `statoScheda` dà CHIUSA, motivo USCITA («tolta dalla lista» in `NOMI_MOTIVO_SCHEDA`).
- **Citazioni corte nelle mail (v3.172.0)**: `mail-regole.ts` `PAROLE_CITAZIONE = 12`, `accorciaCitazioni` (applicata ai
  FATTI in `preparaMail` prima di darli all'AI), `citazioneLunga` (oltre 15 parole tra «»: `mailNonValida` respinge e
  `mailDaRifare` fa riscrivere la bozza nel giro). Test in `mail-regole.test.ts`.
- **Mail: niente lavori negati e niente spunto ricopiato (v3.171)**: in `mail-regole.ts` `NEGA_LAVORI` (respinge un difetto
  che dice che mancano lavori/cantieri/realizzazioni/referenze se il suo FATTO non lo dice; esclusi i fatti dei social) e
  `ricopiaSpunto()` (8 parole di fila uguali alla frase `COSA_SUCCEDE`/`succede` passata come spunto). `mailNonValida()` ha il
  quarto parametro `spunti` (da `preparaMail`, `problemi.map(p => p.succede)`); `SISTEMA_MAIL` chiede che la reazione del
  cliente venga da quel fatto. `COSA_SUCCEDE.prove_visibili` riscritta senza «non vede cosa avete già fatto».
- **Social fermi (v3.160)**: stato `SOCIAL_FERMI` in `stato.ts` (approvata, nessuna mossa, `titolareAttivo` falso e
  `canaleSocialFermi()` = profilo LinkedIn `/in/` del titolare, se no Instagram; senza: `VIA_BNI`). La bozza la scrive
  `preparaMessaggioSocial()` (`catena.ts`, `SISTEMA_SOCIAL`: sito letto con `leggiSito`, 3 idee numerate, niente link,
  validata da `messaggioSocialValido` in `catena-regole.ts`) nel giro orario o con `POST /api/schede/[id]/messaggio`
  («Un altro»). «Messaggio mandato» = `RICHIESTA_CALL` con `piattaforma` (`POST /api/acquisizione/fatto` ora la accetta)
  → `CONTATTATA`. Lista del mattino: voce `SOCIALE` (`lista.ts`).
- **Tempi del giro (v3.169.1)**: `cercaChiDecide` lancia insieme social, Google e registro; investigatore e
  `completaTitolare` lavorano `LIMITI_CATENA.ricercheInsieme` (3) aziende per volta con `pocheAllaVolta`. Un giro per volta:
  segno in `globalThis.giroSchedeDa` (il processo pm2 è uno solo; scade dopo 3 ore), il secondo esce con `saltati`.
  `tentativoVale`: un `agent_run` FATTO vale 30 giorni, FALLITO 6 ore, IN_CORSO 1 ora (riavvio a metà lavoro).
- **Titolare dopo l'analisi (v3.169)**: nel giro, dopo l'investigatore, `senzaTitolare()` prende le `ANALIZZATA` senza
  `titolareNome` (5 per giro, `titolariDopoPerGiro`; agente `titolare_dopo_scheda`, si ritenta dopo 30 giorni) e
  `completaTitolare()` le cerca. La ricerca è in `cercaChiDecide()` + `trovaEmail()`, le stesse dell'investigatore. Nome
  sicuro → sezioni `titolare` e `social` (nessun passo nuovo, lo stato non cambia). Una fonte sola →
  `profilo.titolare_possibile`, che la scheda mostra con «È lui» / «Non è lui» (`ChiDecidePossibile`); il no va in
  `profilo.titolare_no`. `ruoloDalleFonti()` legge il ruolo da ragione sociale snc/sas e titolo LinkedIn quando l'AI ne
  scrive uno generico. `cercaConRiprova()`: un secondo tentativo se DataForSEO dà errore.
- **Ricerca allargata di email e titolare (v3.168)**: regole pure in `catena-regole.ts` (test in
  `__tests__/ricerca-allargata.test.ts`): `scegliPagine()` (oltre alla home fino a 4 pagine chi siamo/contatti e 2
  privacy/note legali), `partiteIvaNelleFonti()` + `pivaValida()` (cifra di controllo), `ricercheRegistro()` (per P.IVA e
  per nome nei siti del registro), `dominioDi()`, `soloDelDominio()`. In `catena.ts`: `cercaNelRegistro()` (DataForSEO; la
  P.IVA vale e si salva sulla scheda solo se un risultato per quel numero parla dell'azienda; 2 pagine del registro lette
  per intero), `emailDaGoogle()` (`"@dominio"`, solo indirizzi del dominio). Il prompt del titolare esclude DPO e chi ha
  fatto il sito e tratta il «titolare del trattamento» come persona solo se ha nome e cognome. `riprendiSenzaTitolare()`
  (3 per giro): scarti dell'investigatore `SENZA_TITOLARE` senza email, prima di `RICERCA_ALLARGATA_DAL` e mai annullati →
  `SCARTO_ANNULLATO`, tornano `TROVATA` e il giro li toglie da `tentateDiRecente` per indagarli subito; una volta sola.
  `socialAziendaDaLink()` prende intere le pagine Facebook `/p/…`, `profile.php?id=…` e scarta le pagine di Instagram che non
  sono profili (`popular`, `explore`…); `vale()` (`social-regole.ts`) non conta le pagine dell'azienda salvate monche prima.
  Limite noto: per le srl il nome dell'amministratore nei registri è dietro la visura a pagamento; si trova quando è nella
  ragione sociale (snc, ditte) o su LinkedIn. Disegno aggiornato: `docs/catena-schede.html`.
- **Mail con i difetti (v3.167)**: stato `DA_SCRIVERE` (`stradaSenzaPost()` in `stato.ts`: LinkedIn `/in/` → `SOCIAL_FERMI`;
  `lead.email` → `DA_SCRIVERE`; Instagram → `SOCIAL_FERMI`; se no `VIA_BNI`; `statoScheda` riceve `haEmail`). Regole pure in
  `mail-regole.ts`: `difettiMisurati`, `difettoDaiTestiNo`, `scegliDifetti`, `componiMail`, `mailNonValida`, `linkMail`.
  `preparaMail()` (`catena.ts`) cerca i difetti una volta (`misuraSito` + `cercaAltriDifetti`, seconda passata se meno di 3),
  li salva in `schede_azienda.profilo.difetti_mail` (nessuna colonna nuova; la sezione `azienda` ora unisce `profilo`) e
  scrive la bozza con `messaggioSocial = "email"` e l'oggetto nella prima riga («Oggetto: …», `dividiMail`). Nel giro orario
  o con `POST /api/schede/[id]/messaggio`. Indirizzo: sezione `azienda`, campo `email`. «Mail mandata» = `RICHIESTA_CALL`
  con `piattaforma: "email"`. `riprendiScartate()` (v3.167.1, 3 per giro) rimette in fila gli scarti dell'investigatore
  `SENZA_TITOLARE`/`SENZA_SOCIAL` con email: il passo `SCARTATA` diventa `SCARTO_ANNULLATO`. `risposteSchede()` legge le risposte (anche a quelle mandate da Alessio). `analizzaScheda` usa
  `misuraSito` prima di `NESSUN_DIFETTO`.
- **Pagine sbagliate e problemi (v3.166)**: `social-regole.ts` (pure). In `titolareSocial` due voci nuove, senza colonne:
  `sbagliato: true` (resta scritta: un agente non la rimette) e `assente: true` (senza `url`); le scrive solo `chi ===
  "alessio"`, `assente: false` annulla. `unisciSocial()` unisce, `vale()` filtra: `socialDi()` le esclude, quindi non contano
  per stato, canale e lettura dei post. La sezione `social` di `aggiornaScheda` allinea i profili della persona con fonte
  `scheda` (`allineaPersona`), scarta le bozze `COMMENTO` di quel social e svuota la bozza di «Social fermi» se non vale più.
  `problemiDi()` dà fatto, `succede` (`COSA_SUCCEDE` per voce), soluzione e prova: li usano la scheda («Perché
  contattarla») e i due messaggi. `preparaMessaggioSocial()` chiede i pezzi (`PezziMessaggio`), `pezziMancanti()` rifiuta
  se mancano problema o soluzione, `componiMessaggio()` li mette in fila; su Instagram massimo 1000 caratteri. Nel giro
  `giaPreparate` = schede con una bozza + tentativi falliti nelle ultime 6 ore.
- **Giri saltati (v3.163)**: `lib/giri.ts` + `giri-regole.ts` (pure). `conSegno(nome, lavoro)` avvolge i cron `schede`,
  `esploratore`, `vendita`, `sync-calendar` e tiene una riga al giorno in `agent_runs` (id `giro:<nome>:<giorno>`, sempre
  `FATTO`, `input.riuscito`). `POST /api/agenti/browser/specchio` accetta `giri: [{giorno, mattina, pomeriggio}]` e
  scrive `giro:copia:<giorno>`; vale come copia della sera solo se arrivata dopo le 16. Dalla v3.165.1 la copia gira due
  volte (cron `17 7,21 * * *`, che con il ritardo fisso dell'app Claude parte alle 7:30 e alle 21:30): quella del mattino
  non manda `giri`, e la sera sovrascrive la stessa riga. I giri li ricava il task locale
  `copia-artifact-crm` dal campo `giro` dei post di oggi (se non ce ne sono, dalle righe `- GG/MM mattina|pomeriggio` di
  `config/regole.lezioni`). `giriSaltatiIeri()` → `DatiReport.giriSaltati`. Un lavoro del server mai visto nelle due
  settimane prima non dà allarme. `contatoreSettimana(adesso, settimanaDel)`: il report passa ieri.
- **Assenze di Alessio (v3.162)**: `acquisizione/assenze.ts` (pure): `scadenza(da, giorni, assenze)` salta i giorni di
  assenza (mezzanotte di Roma, estremi compresi), `situazioneAssenze()` = via adesso / prossima entro 14 giorni / rientro
  da meno di `GIORNI_RIENTRO` (7). Dati in `acquisizione_config.limiti.assenze` (`[{dal, al}]`; chiave assente =
  `ASSENZE_INIZIALI`, `[]` = nessuna); nessuna migrazione. `statoPersona()` e `statoScheda()` le ricevono come ultimo
  argomento: **ogni nuovo chiamante deve passare `await caricaAssenze()`**, altrimenti calcola senza. `Traccia` ha
  `assenza` e `ripartiDa` (10 id). `giroSchede()` salta il ricercatore durante un'assenza con almeno
  `SCHEDE_IN_ATTESA_DURANTE_ASSENZA` (30) schede in attesa.
- **Call solo ai collegati, risposte in chat, chi controlla (v3.164)**: in `statoPersona()` percorso LinkedIn, iscrizione o
  risposta all'invito senza collegamento (`gradoLinkedin` 1 o `COLLEGAMENTO_ACCETTATO`) → `PRONTO_COLLEGAMENTO` /
  `COLLEGAMENTO_IN_ATTESA`, non `PRONTO_CALL`. Tipo nuovo `RISPOSTA_CALL` (testo = le sue parole, `esito` = `AAAA-MM-GG` da
  cui risentirsi, validato da `giornoDaRisentire()`): se viene dopo l'ultimo messaggio di Alessio → `DA_RISCRIVERE`, o
  `CALL_RICHIESTA` fino a quel giorno; sposta anche `esceIl`. Testo: `RIPRESA_CALL` (`coda.ts`). `FASI` (`traccia.ts`) ha
  `tu` e `controlla`. `specchio.ts` legge anche `passi.rispostaInvito`, `passi.rispostaCall`, `passi.rifiuto` e i campi
  `rispostaCallTesto` e `risentire` della scheda (v3.165: li scrive il giro del mattino, regola «RISPOSTE IN CHAT» in
  `config/regole.procedura` dell'artifact; la copia sceglie anche chi ha `chatLetta` recente), e aggiorna `gradoLinkedin` di chi c'è già. Nessuna migrazione.
- **Riscrivi a chi non ha prenotato (v3.161)**: tipo `SOLLECITO_CALL` e stato calcolato `DA_RISCRIVERE` in
  `acquisizione/stato.ts` (ultima `RICHIESTA_CALL` da `GIORNI_PRIMA_DI_RISCRIVERE` = 5 giorni, nessun `SOLLECITO_CALL`,
  `fonte` diversa da `scheda`); dopo il sollecito torna `CALL_RICHIESTA`. `esceIl` = il maggiore fra 28 giorni dall'ultimo
  segno e 14 giorni (`GIORNI_PER_RISPONDERE_ALLA_CALL`) dall'ultimo messaggio per la call; `contaSettimana()` riceve le
  date `esceIl`. Testo: `testi.sollecitoCall` in `acquisizione_config` (vuoto = `SOLLECITO_CALL_DEFAULT`). Nessuna
  migrazione: `tipo` è testo libero. `callDalCalendario()` riconosce la prenotazione anche da `DA_RISCRIVERE`.
- **Conteggi del report (v3.160.1)**: `contaSettimana()` (`acquisizione/coda.ts`) riceve anche `fonte` della persona e
  `registrataDa`: `RICHIESTA_CALL` con `fonte: "scheda"` va in `messaggiAziende`, il resto in `richiesteCall`;
  `registrataDa: "crm"` non conta. `passiFuoriBni` (`daily-report.ts`) conta i passi di Alessio da ogni fonte tranne
  `NON_DI_ALESSIO` (crm, calendario, import): quindi anche `artifact` (copia delle 21:30) e `agente`.
- **Post e commenti (v3.158)**: `src/lib/schede/post-social.ts` (puro, test in `__tests__/post-social.test.ts`:
  `lettoreDi` sceglie l'attore Apify — `apify/instagram-post-scraper`, `apify/facebook-posts-scraper`,
  `harvestapi/linkedin-profile-posts` / `harvestapi/linkedin-company-posts`, senza login —, `postDaApify` uniforma le
  righe (con la foto: `displayUrl`, `media`, `postImages`; i post di sola foto valgono e la foto va all'AI), `postDaCommentare` tiene l'ultimo mese, max 3, niente doppioni per link o testo, `daRileggere` ogni 3 giorni) +
  `post-server.ts` (`avviaLetture` in background, una per profilo, stato in memoria `lettureInCorso`; il risultato va
  nella voce del profilo in `titolareSocial`: `post_letti_il`, `post_trovati`, `post_ultimo`, `post_errore`). I commenti
  li scrive `chiediJSON` con lo stile di `acquisizione_config.istruzioni.commenti` (stile + ultime lezioni) e diventano
  `BozzaCommento` (COMMENTO, `createdAt` = data del post) della persona del titolare; «Ho commentato» =
  `POST /api/acquisizione/fatto {tipo: COMMENTO, bozzaId}`. API `POST /api/schede/[id]/post {url?}` (sessione);
  `leggiScheda` restituisce `persona.bozze` e `letture`. Costo: pochi centesimi di Apify per profilo letto.
- **Analista**: `src/lib/schede/analista.ts` (DB, sito, AI) + `analista-regole.ts` (pure, testate).
  `leggiSito` scarica la home e fino a 6 pagine interne (`PAGINE_DA_LEGGERE`), 6000 caratteri a pagina (oltre: `troncata`).
  L'AI riceve i difetti risolti attivi (con la soluzione del caso) e per ognuno risponde sì/no/non si può dire, frase,
  soluzione su misura, citazione, pagina, mancanza. Regole: `verificaControllo` (la citazione deve stare nel testo
  scaricato; una mancanza vale solo se la frase riporta tra «» almeno 3 parole presenti nella pagina, mai su pagine
  troncate, mai su foto/immagini), `scegliAbbinamento` (difetto risolto con risultato; vince il caso più vicino di
  settore, `vicinanzaSettore`), `soluzioneDi` (su misura, sennò quella del caso), `sitoCompromesso` (casinò/scommesse).
- `analizzaSito` non scrive niente (usato da `scripts/prova-analista.ts`, da lanciare sul server dove c'è la chiave AI);
  `analizzaScheda(id)` scrive osservazioni, analisi e il passo ANALIZZATA o SCARTATA/NESSUN_DIFETTO, con un `agent_runs`
  `analista_scheda` per il costo (~0,3 centesimi a sito con Gemini). Non è ancora in nessun cron né strumento del connettore.
- Limite noto: il difetto «testi del produttore copiati» (IEM) non si vede leggendo un sito solo.


### La catena delle schede (v3.146.0, sui 6 punti dal v3.148.0, prima il titolare dal v3.150.0)

> **v3.150:** ordine nuovo TROVATA → (Investigatore) TITOLARE_TROVATO / DA_VERIFICARE → (Analista) ANALIZZATA =
> «Problema trovato» → sì/no di Alessio. `statoScheda`: titolare (DUE_FONTI o CONFERMATO) + ANALIZZATA → ANALIZZATA;
> titolare → TITOLARE_TROVATO; UNA_FONTE → DA_VERIFICARE; altrimenti TROVATA (una scheda analizzata col vecchio ordine
> senza titolare torna Trovata). `passoAmmesso`: TITOLARE_* da TROVATA, ANALIZZATA da TITOLARE_TROVATO (serve il problema
> e un'osservazione con fonte; il difetto risolto è facoltativo), APPROVATA da ANALIZZATA. Scarto `SENZA_SOCIAL` se il
> titolare non ha LinkedIn e il sito non porta a pagine social. Analista: `problema_principale` (stessa verifica dei
> controlli) quando nessun difetto risolto combacia; sito bucato = problema. Investigatore: 3 ricerche Google + `REGISTRO`
> (siti con i dati camerali, con il ruolo = confermato). **v3.151:** titolare non trovato ma pagine Facebook/Instagram
> dal sito → passo `SOLO_AZIENDA` (vale come titolare trovato; `personaDelTitolare` crea «Pagina di …» con gli url
> delle pagine; la bozza saluta con "Buongiorno,"); senza pagine → SCARTATA `SENZA_TITOLARE`. **v3.152:** pulsanti
> «Pubblica» / «Nessun post da 3 mesi» per profilo (`ProfiliSocial`, sezione `social`); `statoPersona` con
> `fonte: "scheda"`: solo DA_COMMENTARE → al primo segno (anche MI_PIACE_RICEVUTO) PRONTO_CALL (niente collegamento né
> invito); `preparaMessaggio` crea anche la bozza `CALL` (`proponiBozza`) che «Passi di oggi» mostra come richiesta di call. Lista commenti: `WHERE_FLUSSO` include `fonte: "scheda"`;
> `profili_da_controllare` aggiunge `scheda_id`, `pagine_azienda`, `nota_scheda`. Pagina: `Bacheca` (colonne `FILA`).

- `src/lib/schede/catena.ts` + `catena-regole.ts` (pure, testate). Cron `POST /api/cron/schede` (CRON_SECRET), crontab
  VPS `20 8-18 * * 1-5`. **Non approva e non manda niente** (v3.148, decisione di Alessio dopo l'invio a Imedia).
- **1 Ricercatore**: `ritrovamenti` delle chiavi dei casi studio ATTIVI → lead con sito, non `NON_TARGET/CLIENTE/PERSO/
  ARCHIVIATO`, non disiscritti, senza scheda, senza persone e senza lavorazione (= non già in un'altra tattica). 60/settimana.
- **2 Analista**: `analizzaScheda` sulle TROVATA (6 a giro; sito col JavaScript → browser del server; sito morto o
  illeggibile → SCARTATA FUORI_PROFILO con la nota).
- **3 Investigatore**: home + 4 pagine (chi siamo, contatti…, con i mailto) + 2 ricerche Google (`cercaSuGoogle`, link
  di Google seguiti con `linkVero`) → AI elenca i candidati → `titolareDaFonti`: due URL distinti → TITOLARE_DUE_FONTI;
  una sola dal sito con il ruolo (o nome nel nome dell'azienda) → TITOLARE_UNA_FONTE + TITOLARE_CONFERMATO (chi = regola);
  una sola altrove → DA_VERIFICARE (Alessio); nessuno → SCARTATA `SENZA_TITOLARE` (v3.149). Salva `leads.email`
  (`sceltaEmail`), il LinkedIn del titolare (`di: titolare`) e le pagine social dell'azienda dai link del sito
  (`socialAziendaDaLink`, `di: azienda`) in `titolare_social`.
- **4 Sì/no**: Alessio (`decidiScheda`, lista del mattino). **5 Riscaldamento**: `titolariDaScaldare` mette i titolari
  IN_RISCALDAMENTO in testa a `profili_da_controllare` (con `scheda_id` e `pagine_azienda`); il giro segna l'ultimo post
  con `aggiorna_scheda` sezione `social` (si unisce per indirizzo, ammessa anche dopo il sì). `titolareAttivo`: un post
  negli ultimi 90 giorni (titolare o azienda) o un profilo non ancora guardato (`controllato` falso) → si scalda;
  altrimenti VIA_BNI. Clicca Alessio. La call prenotata dal calendario (`callDalCalendario`) vale anche per i titolari
  delle schede con RICHIESTA_CALL.
- **6 Bozza**: su PRONTA_CONTATTO senza bozza, `preparaMessaggio` (AI, `messaggioValido`, link al calendario da
  `acquisizione_config`) scrive `bozza_messaggio`. La manda Alessio.
- `risposteSchede` legge ancora le risposte alle mail mandate dal CRM il 8/12 (solo Imedia).
- Un lavoro finito non si rifà per 30 giorni, uno fallito si riprova dopo 6 ore. Ogni giro lascia un `agent_runs`
  `giro_schede`. Prova dei 4 casi (titolare trovato fino alla call, non trovato, poco presente, post dell'azienda):
  `DATABASE_URL=…sales_app_copia npx tsx scripts/prova-scenari-schede.ts`.

