![Krikbuzz Live — Follow every ball. Read the game.](docs/krikbuzz.svg)

[![Continuous integration](https://github.com/eswarsamanthula/krikbuzz-live/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/eswarsamanthula/krikbuzz-live/actions/workflows/check.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-104c40)
![React](https://img.shields.io/badge/React-104c40)
![Node](https://img.shields.io/badge/Node.js-24-d5fb68)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-d5fb68)
![Local inference](https://img.shields.io/badge/Qwen2.5-llama.cpp-104c40)

**Krikbuzz Live** is a mobile-first cricket scorebook for a fictional T20 league. Watch a chase, predict the next over, or ask who leads the innings. Every league player, club, fixture and delivery is simulated. The separate Real Cricket view displays attributed third-party records.

**[Open Krikbuzz Live](https://krikbuzz-live-b5gl.onrender.com)**

PostgreSQL connections with `sslmode=no-verify` use TLS but skip server certificate checking. The server strips legacy SSL parameters from Supabase URLs and requires certificate and hostname verification against the bundled [official Supabase roots](https://github.com/supabase/cli/tree/edb86b937cc7130d711efe9f4e3015289c31dc5b/apps/cli/src/command-internal/supabase-ca-templates). The readiness endpoint `/api/ready` checks that the database has a demo delivery less than 30 seconds old.
[Run locally](#run-locally) · [Architecture](ARCHITECTURE.md) · [API](docs/API_CONTRACTS.md) · [Test evidence](docs/TEST_REPORT.md) · [Limitations](docs/KNOWN_LIMITATIONS.md)

## Live service and UI preview

[Render homepage](https://krikbuzz-live-b5gl.onrender.com/#/home) · [Follow the demo match](https://krikbuzz-live-b5gl.onrender.com/#/match/demo) · [Real Cricket](https://krikbuzz-live-b5gl.onrender.com/#/real)

| Public Render build | Desktop | Mobile |
|---|---|---|
| Home | [1440 px](docs/screenshots/render-home1440.png) | [390 px](docs/screenshots/render-home390.png) |
| Match | [1440 px](docs/screenshots/render-match1440.png) | [390 px](docs/screenshots/render-match390.png) |

The following previews show the local UI branch. The public service still runs the previous version. The homepage includes a swipeable live list on small screens, a [seven-step tour](docs/screenshots/ui-guide.png) and an About section. Match tabs scroll in one row. Ask includes suggested questions. Commentary marked AI uses a model selection, which may be reused for similar deliveries. Unmarked descriptions are factual score updates. The local screenshots were taken with inference disabled.

![Desktop match centre in dark mode](docs/screenshots/ui-after-home-1440-dark.png)

<p>
<img width="31%" src="docs/screenshots/ui-after-home-390-light.png" alt="Mobile live fixtures">
<img width="31%" src="docs/screenshots/ui-after-match-390-dark.png" alt="Mobile match and scrolling tabs">
<img width="31%" src="docs/screenshots/ui-scorecard-390.png" alt="Dark batting scorecard">
</p>

[Desktop match](docs/screenshots/ui-after-match-1440-light.png) · [Disabled feed preview using the public response](docs/screenshots/ui-disabled.png)

### Verification snapshot

A 50-client run on Render lasted 69.852 seconds including setup and replay. It received 1,550 frames with median 183 ms, p95 378 ms, maximum 391 ms and longest sampled ball interval 2,300 ms. A separate local run received 1,900 frames in 66.649 seconds with maximum 49 ms and longest interval 1,812 ms. Both recorded zero missing, duplicate or reordered frames. Event timestamps and client clocks were not independently synchronized. Short tests cannot establish continuous uptime.

The free service can sleep when idle. AI availability depends on provider quotas. At review time the public Real Cricket endpoint returned zero live listings and zero archived matches. The UI distinguishes disabled coverage from a provider outage, no fixtures and unmatched filters. Local archive screenshots do not imply public coverage.

## Real Cricket

[Open the separate results view](http://localhost:4280/#/real) after starting the local server. Run `npm run real:refresh` to import the official seven-day Cricsheet JSON archive. This is a historical snapshot. Innings totals are derived from recorded deliveries. Data from [Cricsheet](https://cricsheet.org/) is available under the [Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).

Live and upcoming listings require an optional private CricketData free key. The delayed feed returned genuine fixtures and results in local testing. No match was live during the check. Real matches have no simulated predictions, AI captions, or socket ticks. [Provider permissions, setup and limits](docs/REAL_CRICKET.md)

[Desktop results](docs/screenshots/real1280.png) · [Mobile results](docs/screenshots/real390.png) · [Real innings detail](docs/screenshots/real-detail.png)

## Inside the scorebook

| Follow a fixture | Read the innings | Join the crowd |
| --- | --- | --- |
| Filter by date, team or player. Open a live room or revisit a completed round. | Compare strike rates, economy, fall of wickets, partnerships and scoring momentum. | Lock a runs bucket before the next over, climb the fan leaderboard and post moderated chat. |

<p align="center">
<img width="30%" src="docs/screenshots/home390.png" alt="Mobile match list">
<img width="30%" src="docs/screenshots/mobile-live.png" alt="Dark scorecard">
<img width="30%" src="docs/screenshots/analysis.png" alt="Match analysis">
</p>

[Light match centre](docs/screenshots/light1440.png) · [Dark match centre](docs/screenshots/dark1440.png) · [League guide](docs/LEAGUE.md)

<details>
<summary>Watch the 12-second tour and explore more screens</summary>

![Screen capture of match selection, a delivery and a real Qwen answer](docs/screenshots/tour.gif)

[Full scorecard](docs/screenshots/scorecard-full.png) · [Schedule](docs/screenshots/schedule.png) · [Player records](docs/screenshots/players.png) · [Standings](docs/screenshots/standings.png) · [Ask the Match](docs/screenshots/ask.png) · [AI brief](docs/screenshots/brief.png)

</details>

Star teams or fixtures on your device and share a direct match link. Expand a player to see recent scores, or compare net run rate, form and tournament leaders. The chase estimate uses 1,000 simulated finishes. [Calculation notes](docs/LEAGUE.md)

Previously visited public scorecards can reopen offline. Voice dictation depends on browser support. Wicket notifications are opt-in and require VAPID configuration. [Setup and limits](docs/DEPLOYMENT.md)

## Cricket first, AI alongside

The TypeScript engine owns every run, wicket and legal ball. **Qwen2.5 0.5B Instruct** can run locally through llama.cpp, or Groq can serve hosted inference. With Groq, the background worker asks the model once for each kind of delivery (wicket/dismissal, wide, no-ball, bye, leg bye, dot, four, six or other runs) and stores the chosen caption style in `commentary_choices`; later balls of that kind reuse the choice while the server renders fresh verified facts. The ball reaches fans independently of inference.

Hosted inference uses the lower of `AI_DAILY_LIMIT` and 100 requests per database day. Commentary stops at 80% of that request budget or 160,000 tokens, leaving room for Ask, briefs and moderation within 200,000 tokens. Hosted requests allow up to 1,024 completion tokens so reasoning models can finish schema-bound JSON. These are application safeguards. Check [Groq limits](https://console.groq.com/docs/rate-limits) for the actual account and model. Cached commentary reuses a model selection for similar deliveries. If the model fails, returns an invalid choice, or reaches its daily guard, the worker saves the first code-rendered factual alternative for that delivery. Those fallback lines are written by code, not by the model, and are not cached as model choices. Lowering `AI_DAILY_LIMIT` below requests already recorded for the current database day blocks hosted AI until the next day unless that usage row is reconciled.

Ask the Match maps a question to a supported statistic. The server computes the answer from the selected innings. Moderation evaluates chat before publishing it. The model can misclassify a question or repeat a caption style. [Local setup and constraints](docs/LOCAL_AI.md) · [AI usage log](docs/AI_USAGE_LOG.md)

### What changed the game?

Open **Ask** for an answer without signing in; sign in to load the AI brief. The configured model (local Qwen or Groq) selects a focus from batting, bowling or tempo. The brief lists the supporting figures, a candidate turning point with the score before and after, and the delivery number. Completed innings and archived results have on-demand summaries. Statistics and report wording are rendered by code. Responses are cached per match, round, innings and over.

## Run locally

Use Node.js 24, npm and PostgreSQL 17. Run commands from the repository root.

```sh
git clone https://github.com/eswarsamanthula/krikbuzz-live.git
cd krikbuzz-live
npm ci
node -e "require('node:fs').copyFileSync('.env.example','.env',1)"
```

1. Set a random `POSTGRES_PASSWORD` in `.env` and run `docker compose up -d db`, or use a private existing database.
2. Set `DATABASE_URL` for database `krikbuzz`. The included container uses user `postgres` on `127.0.0.1:55432`. URL-encode the password. Generate a fresh `JWT_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
3. Keep `PORT=4280` and `ORIGIN=http://localhost:4280` paired. For AI, follow the [model setup](docs/LOCAL_AI.md) and set `AI_PROVIDER=local` with `AI_DAILY_LIMIT=85000`. Leave hosted credentials blank. With the default zero limit, scores and picks work while AI is disabled.
4. Run `npm run build` then `npm start`. Startup applies migrations and seeds missing fixtures. Open [localhost:4280](http://localhost:4280) in your browser.

**Test login** — Public throwaway fan account for the live demo. Email `review-2ec41ed817@example.org` and password `r46HT5NQiAV2VYhjEcE`. This account is shared and has no administrator privileges. Do not enter personal data. For independent predictions, choose Sign in → Create account.

<details>
<summary>Routes, configuration and repository map</summary>

| Route | Purpose |
| --- | --- |
| `/#/match/demo` | Competition room, continuous simulation |
| `/#/match/harbour` | Independent second stream |
| `/#/match/derby/1` | Archived scorebook |
| `/#/players` · `/#/standings` | League records |

The [environment template](.env.example) includes the test connection, optional hosted model and reverse-proxy flags. Keep proxy trust disabled outside a controlled loopback proxy.

| Path | Responsibility |
| --- | --- |
| [web](web) | React, Vite, Tailwind CSS and the socket client |
| [shared](shared) | Scoring and innings transitions |
| [server](server) | Fastify, raw ws, authentication, AI and scheduled ticks |
| [server/sql](server/sql) | Ordered PostgreSQL migrations |
| [tests](tests) · [e2e](e2e) · [scripts](scripts) | Vitest, Playwright and independent probes |
| [docs](docs) | Technical reports and screenshots |

</details>

## How a ball travels

```mermaid
flowchart LR
  Clock --> Engine --> DB[(PostgreSQL)]
  DB --> Hub[WebSocket hub] --> Browser
  Browser <-->|REST| API[Fastify]
  API <--> DB
  DB --> Worker --> Model[Qwen or Groq]
  Worker --> DB
  API --> Model
```

Each room keeps a monotonic sequence. Reconnecting clients send their last contiguous cursor. The hub reads committed rows in order and shares each replay batch among fans at the same position. [System, replay, inference and persistence diagrams](ARCHITECTURE.md) · [Database tables](docs/DATABASE.md)

<details>
<summary>HTTP and WebSocket reference</summary>

| Method | Path |
| --- | --- |
| GET | `/api/real` · isolated attributed provider listings |
| GET | `/api/health`, `/api/status`, `/api/matches`, `/api/results` |
| POST | `/api/auth/signup`, `/api/auth/login` |
| GET | `/api/matches/:id`, `/api/matches/:id/balls?since=0`, `/api/matches/:id/leaderboard` |
| GET / POST | `/api/matches/:id/predictions`, `/api/matches/:id/chat` |
| POST | `/api/matches/:id/ask`, `/api/matches/:id/simulate` (admin) |
| GET / POST | `/api/matches/:id/alerts` for optional Web Push |
| POST | `/api/matches/:id/insights` for a grounded brief |
| WS | `/ws?matchId=demo&since=0` |

[Payloads, authorization and errors](docs/API_CONTRACTS.md)

</details>

## Local evidence

The December 22 release run delivered all **2,250 receipts** across 50 local WebSocket clients in two minutes. Median latency was 68 ms, p95 was 129 ms and maximum latency was 147 ms. All 45 sampled deliveries had saved captions on follow-up. These are loopback delivery measurements. AI latency is measured separately. [Benchmark conditions](docs/PERFORMANCE_REPORT.md)

**Testing** — Create a disposable database named `kriktest` and set `TEST_DATABASE_URL`. Tests truncate fixture data there. Never use a shared database. Run `npm run check` for lint, build and Vitest. With the local server running, run `npx playwright install` then `npx playwright test`. Run `node scripts/scan.mjs` to scan tracked paths, staged changes and Git history for common secret patterns.

## Release boundaries

- **Privacy** — Keep secrets outside Git. Local inference keeps questions on the host. Hosted inference, if configured, sends input to the provider. Public chat is visible to other fans. [Security notes](docs/SECURITY_REPORT.md)
- **Limits** — Fixed lineups, simplified dismissals, a bounded results window and process-local chat delivery. [Feature matrix](docs/FEATURE_STATUS.md)
- **Roadmap** — Validate Linux capacity, rehearse restoration and verify public HTTPS, WSS, uptime and fan-out before release. [Deployment checklist](docs/DEPLOYMENT.md)

Built for **India AI Open · Round 2 · Full Stack Developer**. The mandatory `demo` room remains available alongside the league.

**Author** — [Eswar Samanthula](https://github.com/eswarsamanthula) · [License](LICENSE) — All rights reserved. Third-party dependencies retain their own licenses.
