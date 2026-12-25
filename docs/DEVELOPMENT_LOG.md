# 21 December 2026
Stage 1 • npm workspaces, strict types, Fastify health, SQL migration runner, CI and local database. Docker engine unavailable, using isolated native Postgres 17. Codex assisted with source and tests. Scope ahead is tracked in REQUIREMENTS.md.
Fixed Vitest root discovery with explicit tests include. Gate runs Biome, tsc, Vite and Vitest including health.
Verified origin/main ccb698b7109b461831ff6596fe882d22b0e347b2 — chore: initialize strict workspaces, database migrations and CI.
Stage 2 • shared/engine.ts. Vitest fixtures include 14 runs from eight events, free hits, innings changes and ties. Secret scanner corrected to avoid matching across empty example variables.
Verified origin/main 84b365e89b18f7db2264abfd36f870c911da2e66 — feat: score simulated T20 innings with legal balls, free hits and chases.
Stage 3 • feed, migration 002 and real PostgreSQL competing-clock test. Tick target 2.6 seconds. Status exposes observed gaps.
Verified origin/main 48aa6ad47dd6aac55a312c9b747555c057539446 — feat: persist the demo simulator and exclusive delivery cursor.
Stage 4 • server/auth, fans and auth tests. Only a database operator can promote a fan. Tokens expire in 12 hours.
Made public account fields explicit after lint detected an implicit type.
Verified origin/main e7fec91d96c6a16122b7d4c25e4435e2de7a9d7e — feat: authenticate fans with scrypt and enforce live database roles.
Stage 5 • hub, client, integration test for 101–106 and 50 raw clients. Continuous 120 ms reads share batches by cursor. Sustained results follow separately.
Verified origin/main 221c093518a09cb422f784cf7684e66ce960ca5e — feat: deliver ordered PostgreSQL replay and reconnect raw sockets.
Stage 6 • picks table, routes, settlement and nine bucket cases. One demo match. Overs open until the first delivery, including a wide. Partial overs void.
Verified origin/main 41fd67d4e9d90254823d50b40743a49ce1ff815f — feat: lock predictions transactionally and compute standings from settled picks.
Stage 7 • chat, Groq adapter, daily request limit, raw load harness. Mock allow/block/timeout verified, live moderation pending credentials.
Verified origin/main b98736f8afaa5f1fad4426172614e231e65b6358 — feat: moderate chat before persistence and enforce rolling fan limits.
Stage 8 • AI intent router, durable per-ball lease, constrained line selection and retry tests. Live provider, billing, sustained quota and semantic quality unverified.
Verified origin/main cb3db700091569de8f94fc0f1bd1ab5001f7b384 — feat: ground Ask in typed score statistics and queue constrained commentary.
Stage 9 • React match centre and themes. Playwright Chromium passed six widths in two themes and disposable signup. Corrected singular run label after visual review.
Verified origin/main 291df1d1df02a915dca34eda32389526245ff7b1 — feat: build responsive match centre, scorecards and fan tabs.
QA checkpoint • local loopback cohorts 1/10/50/100. All receipts matched. Additional reconnect and origin tests. Stages 10 and 11 held pending required live AI checks.
Verified origin/main f3d24466de149ecf4acdaa23e05f37537f6adb82 — test: record sustained fan-out and verify repeated cursor recovery.
Stage 13 • headers, safer errors and HTTPS production check. Added throttle and CSP regression. npm audit --omit=dev reported zero known vulnerabilities.
Security regression caught an inactive route limiter. Delayed auth and Ask route registration until the Fastify plugin is ready. Rechecked thirteenth request for HTTP 429.
Verified origin/main 84d376b6876f9c77efb9342eacc4c7b4b3f7d4fa — fix: register protected routes after rate limiter and enforce response security.
Stage 14 preparation • Compose configuration checked only. Deployment requires host, TLS, backup storage and approved AI capacity.
Verified origin/main dbd1006b63b72a1edbc2c5288a754fb53cffeb40 — build: prepare persistent Docker deployment and recovery runbook.
Browser QA • recovered online without reload, added retry after initial network errors and native modal semantics. All 9 Playwright checks passed on Chromium, Firefox and WebKit.
Verified origin/main 362c374e5e203809b6052fe84534178b308c4024 — fix: restore socket on network recovery and contain account dialog focus.
Documentation • 62 practice answers and walkthrough, README, operational risks, feature status, AI disclosure, release gates. No public deployment or submission.
Verified origin/main 8ae1a625ae2b7665f0e3966abb00b031e70e1067 — docs: publish setup, data model, release gates and walkthrough practice.
Final contract checks • concurrent pick and first delivery, typed Ask evidence and provider outage. See git log and GitHub Actions for the containing commit and verification.
Release audit • fixed premature next-cycle picks, invalid over 21 ticket, stale standings and history, mobile score spacing and offline commentary status. 15 Vitest checks, 9 local browser cases and 3 controlled rollover cases passed.
Verified origin/main 1e0c8b39597e5d826e7127320c1c1afaafb1af2c — fix: close completed match predictions and isolate cycle-specific scores.
AI verification tooling • separate temporary test schema, at most eight explicitly enabled requests. A controlled pending promise verifies a stalled AI request does not block the next tick. No provider success inferred from the fixture.
Verified origin/main a53742c926eef9122f2657f3a0cde3e711b9ac54 — test: isolate a capped live Groq probe and verify scoring during AI outages.

Local AI stage. Real 20-call test passed after prompt refinement and a narrow sports criticism rule. Updated the lease test to verify newest-first handling and backfill. 18 automated tests passed. Compose overlay config validated only.


Verified origin/main a61e994c85c31ea5cd2a5c420c955f2081baed8d and successful CI. Local release review added mobile chase metrics, innings tables, result totals, targeted axe checks and real browser inference checks. See TEST_REPORT.md and PERFORMANCE_REPORT.md.

Verified origin/main 98bb56fb6c9872858a93ea1f561f8ccfcf150f4e. Screenshot review found singular over totals needed a grammar fix.
Match isolation stage. Additive migration for match scope, two repeaters, finite fixtures and cycle history. 19 tests passed including two independent sockets and independent match data.


Verified origin/main 9a85940b3a20987a31353943710201964530d743 and green CI. Built hash navigation, score analysis, account and league directories. Recovered a real timed-out caption by prioritizing eligible deliveries by timestamp. Updated the retry regression to keep the actual failed attempt count.


December 22 · 476dbb2 introduced the README and diagrams. c96d690 added favorites, profiles and league calculations. c02453a introduced local AI briefs, offline scorecards, speech input and push. Follow-up testing separated controlled Playwright routes from the offline service worker and reduced local commentary output to one constrained token. The gallery uses actual synthetic match captures. No public deployment or competition submission.


Real Cricket stage · Added isolated providers, local cache, test fixtures and separate navigation. No new migration or cloud service. Cricsheet records are stored outside Git. CricketData credentials were unavailable.

## December 25 - Cricket experience audit. Migration 010 and a fixture guard stop shared-team scheduled fixtures from overlapping the two repeaters, and the wait is visible in the API. Homepage cards sync through per-match sockets with a last update time, archived rounds stay reachable from the match page and results list, and the scoreboard adds phase, free-hit, over-transition and last-ball context. Phones move secondary destinations into a More sheet behind a bottom dock. Local commentary overtakes waiting interactive inference tasks.

Completion pass the same day. The schedule now refills itself, keeping three future fixtures queued as earlier ones finish. The offline scorecard reload passes on Chromium, Firefox and WebKit after the saved-state check honours `navigator.onLine`. An axe sweep covers eight directory pages at 390 and 1440 px, the archive scorecard and all seven match tabs. Wicket alerts gained mocked web-push send/prune tests and service-worker push/click handler tests. Production compose configuration was validated, and a production-mode server behind a local TLS proxy served HTTPS and upgraded WSS with a disposable database. Verified with 31 Vitest cases in 20 files and 30 Playwright cases across the three engines with no skips. Public deployment, live keyed CricketData scores, real device push delivery and manual screen-reader review remain unverified.

Pre-deployment contract pass the same day. Ask answers no longer require a login in the API or the match page, while chat, picks, briefs and alerts remain signed in. `npm run admin -- verified@example.org` promotes an existing verified account without shared passwords, and the public link served an anonymous Ask answer, replay WSS and 50 concurrent clients within one second. The delivery entrance animation no longer fades opacity, so the live last-ball timestamp keeps contrast while updating. Verified with 31 Vitest cases in 20 files and 30 Playwright cases across three engines with no skips; the temporary public tunnel is not permanent hosting.
