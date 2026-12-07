# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> Companion doc: **`AGENTS.md`** (same directory) holds the day-to-day coding conventions — imports, naming, formatting, error handling, file placement, and the verification ladder. This file covers the big-picture architecture; read both.

## Project Overview

ClawBot / **TrafficClaw** is a multi-service, AI-powered SEO & Analytics platform. Most product work happens in **`web/`** (Next.js dashboard). A FastAPI **`admin/`** service owns the database, OAuth tokens, and per-user Docker container lifecycle. Everything is orchestrated by `docker-compose.yml`.

> **Repo nesting:** the actual project lives in `vibecodeagent/vibecodeagent/` (its own git repo, where this file is). The outer `vibecodeagent/` folder is just a wrapper. Run all commands from this inner directory.

## Commands

Web (run from `web/`):
```bash
cd web
npm run dev          # Next.js dev server (port 3000)
npm run build        # production build
npm run lint         # eslint .
npx tsc --noEmit     # TypeScript type check (no single-file tsc mode)
npx eslint src/path/to/file.tsx   # targeted lint for one file
npm run eval:chat    # AI-chat integration eval (see below)
```

Full stack (from project root):
```bash
docker compose up --build      # admin-api, web, watchdog, nginx, leaderboard-cron (+ image builders)
docker compose up web
docker compose build web       # or: admin-api
```

Admin (from `admin/`):
```bash
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000   # or: python main.py
python ../test_db.py            # ad hoc DB inspection (NOT a test suite)
```

### Test / eval status
There is **no unit/integration/E2E framework** (no jest/vitest/pytest/playwright). The one automated check is **`npm run eval:chat`**: it POSTs scenarios to a live `/api/ai-chat`, reads the SSE stream, and grades answers with a Gemini-as-judge (`web/src/services/chat/__eval__/`). It needs a running dev server plus `EVAL_CHAT_SESSION_COOKIE` (a real NextAuth session cookie) and `GEMINI_API_KEY`/`GOOGLE_VERTEX_API_KEY` for the judge. Do **not** claim you "ran a test" via any other path. Default verification ladder: targeted ESLint → `npx tsc --noEmit` (for shared types/routes/helpers) → `npm run build` (for broad/dependency changes). See `AGENTS.md`.

## Architecture

### Multi-Service Layout
```
vibecodeagent/
├── web/              # Next.js 16 dashboard (primary codebase)
├── admin/            # FastAPI admin API (Python, port 8000) — DB owner
│   ├── security/     # token_crypto (OAuth token encryption), github_app_jwt
│   ├── services/     # github_app_tokens, brevo (email)
│   └── migrations/   # manual migration scripts (NOT Alembic)
├── plugins/          # Node packages executed by admin (google-analytics, google-search-console, github-ghost)
├── clawbot/          # custom OpenClaw container image (GitHub CLI baked in)
├── nginx/            # reverse proxy config (self-host path only)
├── scripts/          # deploy/setup/maintenance + leaderboard-cron entrypoints
├── templates/        # OpenClaw config templates for spawned bot workspaces
├── Dockerfile.nanobot # nanobot image (LLM-fallback bot engine)
└── docker-compose.yml
```

**Docker services:** `admin-api`, `web`, `watchdog`, `nginx`, `leaderboard-cron` (alpine; hits `/api/cron/leaderboard-refresh` daily at 03:00 UTC, no external scheduler), plus `clawbot-image` and `nanobot-image` builders. Startup: admin-api (must pass healthcheck) → watchdog + web → nginx. All share the `clawbot-network` bridge. **admin-api mounts the Docker socket** to manage per-user bot containers.

**Per-user bot engine** (`User.bot_engine`): `openclaw` (default) or `nanobot` (LLM-fallback wrapper). Users get an isolated container reachable via Telegram; the watchdog auto-restarts unhealthy ones and alerts via Telegram.

**Deployment:** production runs at **`trafficclaw.com`** on Coolify (Traefik) — NOT the bundled nginx. The compose file + nginx config are the self-host path (its default `NEXTAUTH_URL` is `agent.divygoyal.in`).

### Web App Structure (`web/src/`)
App Router with route groups:
- `app/(marketing)/` — landing, pricing, about, tools (free public SEO tools), x, reddit, leaderboard
- `app/(dashboard)/dashboard/` — authenticated app: analytics (+ realtime, events, pages, sessions, journeys, retention, performance, goals, funnels), seo, audit, ai-chat, dashboards (custom builder), share, x-api, reddit-api, weekly, plan, support, settings, bot/setup
- `app/share/[token]`, `app/embed/...`, `app/view/[token]` — public, token-authenticated pages (no session)
- `app/api/` — API routes

**API routes by domain** (representative, not exhaustive):
- `api/ai-chat` — the streaming AI analyst (see below). `api/ai-chat/interrupt`, `api/chat-store` for thread persistence.
- `api/analytics/*` — GA4: overview, realtime, events, pages, sessions, journeys, retention, performance, intelligence, goals & funnels (with saved `*/definitions` CRUD), properties.
- `api/seo/*` — Google Search Console: opportunities, cannibalization, schema-audit, winners-losers, psi, keyword/page-detail, mobile-gap, sites.
- `api/dashboards/*` — custom dashboard CRUD, `[id]/widget-data`, share, duplicate, `public/[token]`.
- `api/share/[token]/*` — public shared-dashboard data (overview stats/live/map/journey/top-*, umami dashboard/realtime).
- `api/x-mentions`, `api/reddit-mentions` (+ `public/*` and `embed/*`) — social mention tracking + embeddable widgets; `api/social-embeds/tokens` for embed tokens.
- `api/leaderboard/*`, `api/badges/[id]` — opt-in public traffic leaderboard; `api/cron/leaderboard-refresh`.
- `api/embed/realtime` + `api/embed/tokens` — public realtime globe embed authenticated by embed token.
- `api/github`, `api/github/repos`, `api/github-app/*`, `api/auth/github-app/*`, `api/site-repo-links` — GitHub OAuth + GitHub App.
- `api/alerts` + `api/cron/daily-alerts`, `api/insights`, `api/audit`, `api/annotations`, `api/report/user-generate`, `api/support/*`, `api/credits`, `api/subscription/cancel`, `api/webhooks/dodo`, `api/container`, `api/provision`, `api/superadmin`, `api/user/workspace`, `api/contact`.

Cron routes (`api/cron/*`) are gated by the `CRON_SECRET` header.

**Code organization:**
- `services/` — durable AI/data workflow logic. `aiChatTools.ts` = ~32 tool declarations + server-side execution. `services/chat/` = the chat pipeline (`personas/`, `planner.ts`, `critic.ts`, `__eval__/`).
- `lib/` — shared helpers/hooks (~85 files), grouped by concern: auth (`auth.ts`), Google APIs (`googleApi.ts`), GenAI client (`googleGenAi.ts`), caching (`apiCache.ts` in-memory TTL), data hooks (`useDashboardData.ts` SWR), chat memory/state (`chatMemory.ts`, `chatThreadState.ts`, `chatSnapshot.ts`, `chatTelemetry.ts`, `questionFingerprint.ts`), dashboards (`dashboardBuilder.ts`, `widgetDataMapper.ts`), sharing (`shareOverview*.ts`, `umamiClient.ts`), social (`xMentions*.ts`, `redditMentions*.ts`), reports/PDF (`report*.ts`), email (`brevo.ts`), search (`braveSearch.ts`), `dataSources/` (psi/schema-audit/deploy-correlation batch fetchers).
- `stores/` — Zustand: `analyticsFilterStore.ts`, `chatStore.ts`, `annotationStore.ts`, `dashboardBuilderStore.ts`.
- `components/` — React UI (PascalCase), e.g. `AIChatbot.tsx`.
- Types are **colocated** in their feature's lib/service file; there is no central `types/` dump.

### The AI Chatbot — `api/ai-chat` (the centerpiece)
A multi-pass pipeline, not a single LLM call. Per turn:

1. **Context build** — GA4 + GSC dashboard data, an enriched snapshot (`chatSnapshot.ts`), and server-side **memory** are injected: durable user facts (`ChatFact`), a rolling thread summary, and semantically recalled past turns (`chatMemory.ts` — embeddings stored as JSON, brute-force cosine recall). Anti-repetition state (`ChatThreadState` + `questionFingerprint.ts`) demotes already-surfaced insights.
2. **Intent classification** — a cheap LLM call (`classifyIntent`) emits one of ~11 `IntentLabel`s.
3. **Persona resolution** — `resolvePersona(label)` (`services/chat/personas/index.ts`) returns a `Persona` bundling `systemPrompt`, `allowedTools` (shrinks hallucination surface), `plannerEnabled`, `criticEnabled`, `temperatureOverride`. 12 personas exist (`SEO_CONSULTANT`/`COACHING` are applied via fallback heuristics). Unknown → `DIAGNOSTIC`. Final prompt = `SHARED_PREAMBLE` + persona prompt + `SHARED_RULES` + memory/dashboard blocks.
4. **Planner pre-pass** (`planner.ts`, plannerEnabled personas) — emits a structured JSON plan surfaced via a `plan_proposed` SSE event. Pre-flight only; never auto-executes.
5. **Tool loop** — `generateContentStream` with function calling over `AI_CHAT_TOOL_DECLARATIONS`. `MAX_LOOPS = 8`. Tools run server-side (GSC/GA4/page audits/GitHub/SERP/cross-source/funnels/etc.); results feed back for the final answer. A model fallback chain (`CHAT_MODELS`) retries on a faster model.
6. **Critic post-pass** (`critic.ts`, criticEnabled personas) — Flash-Lite scores the answer 0-5 on 7 axes (groundedness, completeness, format, specificity, numerical_sourcing, audience_alignment, one_thing_discipline) + cross-turn drift. On failure it returns ONE rewrite prompt fed back for a single corrective pass (no loop).
7. **Persistence + telemetry** — thread/messages/facts/embeddings/state saved to the admin DB; telemetry events emitted best-effort.

SSE event vocabulary: `status`, `source_loading`, `credits`, `intent`, `planning`/`plan_proposed`/`planning_done`, `text`, `tool_progress`, `tool_result`, `error`.

**🔴 Critical Gemini gotcha:** when handling function calling, preserve the **raw** `chunk.candidates?.[0]?.content?.parts` objects (including `thoughtSignature`). Never manually reconstruct function-call parts — that strips the signature and causes 400 errors on Gemini 3+.

### Model provider — Vertex AI / Gemini 3.x
All GenAI goes through `lib/googleGenAi.ts` (`getGoogleGenAIClient()`), which resolves a client in priority order: `GOOGLE_VERTEX_API_KEY` (Vertex Express) → Vertex project+location → `GEMINI_API_KEY` (AI Studio). Model constants: primary `gemini-3.5-flash`, fallback `gemini-3-flash-preview`, plus planner/light/legacy (`gemini-2.5-flash`) overrides — all env-tunable. Use `getGoogleGenAIText(res)` to extract text robustly. Brave Search (`braveSearch.ts`) backs the chat's web/SERP tools.

### Admin API (`admin/`) & Database
Async FastAPI + SQLAlchemy 2.0 + `aiosqlite` (SQLite). `main.py` holds all REST endpoints; `docker_manager.py` owns container lifecycle; `watchdog.py` is a separate health-monitor process.

**OAuth tokens are encrypted at rest** — `OAuthConnection.access/refresh/id_token` use the `EncryptedToken` SQLAlchemy `TypeDecorator` (`security/token_crypto.py`), keyed by `OAUTH_TOKEN_ENC_KEY`. **GitHub App** support mints short-lived installation tokens via JWT (`security/github_app_jwt.py`, `services/github_app_tokens.py`). Transactional email via Brevo (`services/brevo.py`).

`models.py` has ~25 models. Core: `User` (subscription, container, workspace selection, credits), `OAuthConnection`, `GitHubAppInstallation`, `SiteRepoLink`, `UsageLog`, `ContainerEvent`, `Alert`. Feature tables: `EmbedToken`, `SocialEmbedToken`, `SharedDashboard`, `CustomDashboard`, `AnalyticsGoal/FunnelDefinition`, `Annotation`, `ContactQuery`, `SupportMessage`, `LeaderboardEntry` (+ `LeaderboardStatsHistory`), `WeeklyDigest`. Chat-memory tables: `ChatThread`, `ChatMessage`, `ChatFact`, `ChatEmbedding`, `ChatFeedback`, `ChatThreadState`, `ChatTelemetryEvent`. Schema changes are **manual scripts** in `admin/migrations/`.

### Major web subsystems
- **Custom dashboards** — drag-and-drop widget builder (`react-grid-layout` + `@dnd-kit`), per-widget data mapping, PDF export, optional public share/embed (`CustomDashboard`).
- **Public sharing** — `share/[token]` pages backed by `api/share/[token]/*`, watermarked, no session required.
- **Social mention tracking** — X/Twitter and Reddit mention feeds with public pages and embeddable widgets; `@upstash/redis` caches public lookups, with rate limiting (`publicMentionsRateLimit.ts`).
- **Umami** — self-hosted Umami analytics integrated alongside GA4 (`umamiClient.ts`).
- **Leaderboard / gamification** — opt-in GA4-verified public traffic leaderboard, badges, daily cron refresh, history sparklines.
- **Weekly digests** — per-user weekly enriched snapshot + AI headline (`WeeklyDigest`, `weeklyDigestRunner.ts`).
- **Reports** — AI-synthesized PDF reports (`report*.ts`, `@react-pdf/renderer`/`jspdf`), emailed via Brevo.
- **Support** — single in-app message thread per user with admin replies + unread badges.
- **Analytics deep-dives** — journeys/funnels rendered as Sankey diagrams (`@nivo/sankey`, `d3-sankey`).

### Authentication & identity
NextAuth.js, JWT strategy (30-day max age), **no Next.js middleware** — auth checked via `useSession()` (client) and `getServerSession(authOptions)` (API routes). Two providers:
- **GitHub** — login (`read:user user:email repo`)
- **Google** — Analytics/GSC access (`analytics.readonly webmasters.readonly`)

Google tokens are stored in the DB via admin API and refreshed through `getValidAccessToken()`. The `OAuthConnection` table supports multiple providers (GitHub, Google, WordPress) per user.

**🔴 CRITICAL — User identity mapping:**
- `session.user.id` (from `token.sub`) is the **OAuth provider ID string** (e.g. GitHub ID `"12345678"`), NOT the DB `User.id` (auto-increment int).
- The DB's **primary identity is now `email`**; `github_id` is legacy/optional.
- Web sends the provider ID string to admin API → admin resolves the real user with **`get_user_by_identifier(db, identifier)`** (tries `github_id` → `OAuthConnection.provider_account_id` → email/id).
- **Never `parseInt(session.user.id)` as a `user_id`** — it silently creates rows with wrong foreign keys.

### Service communication
- Web → Admin API: REST with `ADMIN_API_URL` + `X-API-Key: ADMIN_API_KEY`.
- Web → Google APIs: direct calls with the user's OAuth tokens.
- Web → GenAI: `@google/genai` via `lib/googleGenAi.ts` (Vertex-first).
- Admin API → Docker: manages per-user bot containers via the mounted socket.
- Admin API → Plugins: executes Node packages for data fetching.

## Tech Stack
- **Next.js 16.1**, **React 19.2**, **TypeScript 5** (strict). Path alias `@/*` → `./src/*`.
- **Tailwind CSS 4** — no `tailwind.config.js`; theme via `@import`/`@theme` in `globals.css`. Dark default; light via `data-theme='light'`. zinc-950 base + emerald/cyan accents. Geist Sans/Mono.
- State/data: **Zustand** (client state), **SWR** + **@tanstack/react-query** (both present), **nuqs** (URL query state).
- GenAI: `@google/genai` (Vertex AI Gemini 3.x).
- Viz: **Recharts**, **@nivo/sankey** + **d3-sankey/d3-shape** (journeys/funnels), **maplibre-gl** (maps), **cobe** + **ogl** (globe), **@number-flow/react** (animated counters), Framer Motion, Lucide.
- Export/PDF: **@react-pdf/renderer**, **jspdf**, **html2canvas-pro**, **jszip**.
- Payments **dodopayments**; HTML parsing **cheerio**; toasts **sonner**; markdown **react-markdown** + **remark-gfm**; caching **@upstash/redis**.
- Admin: FastAPI, SQLAlchemy 2.0 async, aiosqlite, cryptography (token encryption), Brevo.

## Subscription tiers
`User.plan` ∈ `free`, `starter`, `growth`, `pro` — higher tiers raise container resources, message limits, and unlock plugins (GitHub, GSC/Analytics, custom rules). Checkout via Dodo Payments (`lib/checkout.ts`, `api/webhooks/dodo`). Pricing on the marketing pricing page.

## Environment Variables
Web dev (`web/.env.local`):
```
NEXTAUTH_SECRET=            # openssl rand -base64 32
NEXTAUTH_URL=              # http://localhost:3000
GOOGLE_CLIENT_ID= / GOOGLE_CLIENT_SECRET=
GITHUB_ID= / GITHUB_SECRET=
ADMIN_API_URL=             # http://localhost:8000
ADMIN_API_KEY=
# GenAI (Vertex-first; falls back to GEMINI_API_KEY)
GOOGLE_VERTEX_API_KEY= / GOOGLE_GENAI_USE_VERTEXAI=true
GOOGLE_CLOUD_PROJECT= / GOOGLE_CLOUD_LOCATION=global
GOOGLE_GENAI_MODEL=gemini-3.5-flash / GOOGLE_GENAI_FALLBACK_MODEL=gemini-3-flash-preview
GEMINI_API_KEY=            # AI Studio fallback
CRON_SECRET=               # gates api/cron/* routes
# optional: EVAL_CHAT_SESSION_COOKIE, EVAL_CHAT_BASE_URL (for npm run eval:chat)
```
Production/Docker (`.env`) adds: `OAUTH_TOKEN_ENC_KEY` (OAuth token encryption — required), GitHub App (`GITHUB_APP_ID`, `GITHUB_APP_CLIENT_ID/SECRET`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_APP_SLUG`), `ADMIN_TELEGRAM_BOT_TOKEN`/`ADMIN_TELEGRAM_CHAT_ID`, `MAX_USERS`, `DEFAULT_RAM_LIMIT`, `DEFAULT_CPU_LIMIT`, `DATA_DIR`, `HEALTH_CHECK_INTERVAL`, `MAX_RESTART_ATTEMPTS`, plus Upstash Redis and Brevo keys.
