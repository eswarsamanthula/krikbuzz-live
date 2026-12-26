# QA evidence

## Live AI repair and verification, 26 December 2026

Live failures traced to Groq's model-specific daily request limit: `openai/gpt-oss-20b` returned HTTP 429 with `Limit 100, Used 100`, `remaining 0` and RPD code `rate_limit_exceeded`, while the application also capped hosted inference at 100 requests per database day. The key and model were valid. A stale `usage` row at 720 requests blocked the app guard, and a failed brief call updated its cooldown timestamp before the model call; that timestamp now moves only after a successful selection.

Production Render now runs `openai/gpt-oss-120b` (`GROQ_MODEL` override), which had separate quota headroom. Hosted completion budget is 1,024 tokens: a 256-token probe truncated the reasoning model before it produced valid JSON. The 100-request daily guard remains, with commentary capped at 80 requests. The live web service deployed commit `2a9af88` (`Allow hosted reasoning token budget`).

- Live public URL checks: health 200; Ask `What is the current run rate?` returned 200 with `9.25 runs per over.`; an authenticated brief returned 200 with the code-rendered facts and a model-selected angle, and an identical second request returned `cached: true`; admin simulation returned 200 `{"running":true}`; valid chat returned 200; abusive chat returned 422.
- Ten-minute live WebSocket sample: 277 balls, 0 reconnects, 277 commentary lines received, 0 missing lines. Delivery gaps had median 2,250 ms, p95 2,273 ms and maximum 2,366 ms, with 0 gaps of 3 seconds or more.
- 50-client live socket load: 1,250 frames, p50 287 ms, p95 486 ms, p99 493 ms, maximum latency 496 ms, maximum interval 2,366 ms, 0 missing, 0 duplicates, 0 reordered and recovery 1,056 ms.
- After deployment, `/api/status` reported 0 errors, `stalled: false` and maximum interval 2,488 ms. The production database had 0 demo balls with `line IS NULL`, 21 stored commentary choices, and usage at 74 requests / 5,513 tokens for the day.
- `npm run check` passed TypeScript, the production build and 36 Vitest cases across 21 files.

## Initial Render verification, 26 December 2026 (before AI repair)

Signup and login returned 200. Anonymous and fan simulation attempts returned 401 and 403. No authenticated admin was available for the positive test. A prediction placed before the over returned 200. The locked over returned 409. Four runs earned the expected three points on the leaderboard for a 6–10 pick.

One of six chat attempts returned 429. Four attempts used blank text to avoid posting spam. Abuse and valid chat both returned 503. Score and unrelated questions returned 503 twice each. Both current and prior innings briefs returned 429. A 601.818 second sample contained 187 commentary lines for 206 deliveries. Cached selections prevent attribution to fresh inference.

Chrome viewport checks across 320, 390, 768 and 1440 px found no page overflow or script exceptions in 27 tab checks. These were emulated widths.

Run npm run check after configuring a disposable TEST_DATABASE_URL with database name kriktest. The suite truncates test tables with cascade. Never point it to a shared or production database. The simulator service should use a separate database.

- Vitest exercises health, configuration, deterministic replay, free hits, scores, all-out, ties, exclusive history, two timers, login, role escalation, raw WebSockets, score buckets, duplicate requests, rate limits and model faults.
- Playwright checks every tab at 320, 360, 390, 768, 1024 and 1440 pixels in both themes, score visibility and a disposable signup/signout. Chromium passed locally. Images under screenshots are local synthetic matches.
- Model replies in unit tests are fixtures. No live-language accuracy, real billing or provider latency established.
- Pending public URL checks, backup restore, multi-host interruption, extended memory profiling, screen reader review and production AI checks. Refer to PERFORMANCE_REPORT.md for the measured socket cohort.

Final local matrix on Dec 21 • 9/9 Playwright cases passed across Chromium, Firefox and WebKit in 1.4 minutes. Each engine checked responsive tabs, disposable account creation and sign-out, and browser offline/online recovery. Observed score visible after 512, 1856 and 1069 ms respectively on these single headless runs. Vitest 14/14 passed including CSP, authentication throttling, repeated reconnects and invalid origins. Neither a private production session nor a live LLM was tested.


## Local release check, December 21

18/18 Vitest and 12/12 Playwright passed. Chromium, Firefox and WebKit first score samples were 412, 1022 and 448 ms. Completed-match prediction closure and rollover were exercised with controlled match state. Chromium axe WCAG 2 A/AA and 2.1 AA checks covered the 390 px scorecard in both themes. No violations in that scope.

Run node scripts/browser-local.mjs with local inference and a disposable local instance. It creates a real fan, waits for a rendered line, checks a run-rate answer, allows praise and rejects a threat. Observed 200, 200 and 422. Real isolated probe passed six captions, nine intents, five moderation decisions and a sixth rate-limited attempt. Separate pg_dump/pg_restore to a temporary database preserved match cursor and maximum sequence 1118, 13 fans and 2 chat rows. npm audit returned zero known vulnerabilities.

## League upgrade

19 automated tests passed including independent match state, scoped socket cursors and prediction settlement. 15 Playwright cases passed in Chromium, Firefox and WebKit. New coverage includes the homepage at 320, 390 and 1440 pixels, search, direct room reload, history navigation, archive closure, lineup and analysis views and account navigation. Chromium axe checks covered the desktop directory and both 390 px scorecard themes. The local database copy retained the original 1335 delivery sequence through migration. See LEAGUE.md for reproduction.

The 20-call isolated real model probe passed again. Mean commentary, intent and moderation latencies were 1751, 1676 and 1605 ms. The live browser probe returned 200 for a rate question, 200 for praise and 422 for a threat. Separate cross-room checks are logged in AI_USAGE_LOG.md. The retry change was tested using a one-off worker on the review database.

## Portfolio release, December 22

21 Vitest cases in 16 files passed after the final model change, including match isolation, reconnect replay, pick concurrency, NRR and the push subscription lifecycle. The browser suite passed 19 cases across Chromium, Firefox and WebKit. Two offline reload cases were skipped outside Chromium. Browser coverage includes mobile layouts, favorites, player details, standings, navigation, offline reconnect and targeted axe checks on the directory and scorecard. The original rollover fixture intercepted page requests until the new service worker took over. It now isolates its synthetic routes from the worker. A separate Chromium test reloads a real archived scorecard offline and checks private endpoints are absent from Cache Storage.

A 20-call probe under heavy concurrent load initially saw one moderation timeout and a sixth sequential request outside the ten-second window. Local commentary now uses a single constrained token, and local interactive calls have a ten-second timeout. The probe checks the 429 expectation when the first five requests still occupy the window. The independent automated burst test always checks 429. The final real run passed six captions, nine intents and five moderation decisions, with HTTP 429 on the sixth attempt. The cross-room probe verified three scores against the corresponding stored sequence and checked chat isolation. The live browser returned 200 for Ask, 200 for praise and 422 for a threat.

The gallery uses scripts/gallery.mjs against a local instance and a disposable test fan. No production users, API keys, audio capture or external notification deliveries were used. The GIF is a timed sequence of six actual Chromium captures, not a continuous recording.

## Real Cricket, December 23

The official Cricsheet seven-day download supplied 60 completed records across 16 event labels. Reported match start dates ranged from December 14 to 21, 2026. The local HTTP endpoint returned all 60 records with innings. Chromium exercised source navigation, all three status views, details, reload and return to the fictional league. Captures at widths 390 and 1280 are under screenshots. No keyed live data or fixtures were available.

Synthetic provider tests cover normalizing supported statuses, rejecting unknown stages, omitting extra fields, counting legal balls, penalties, request coalescing, disk-backed quota reservation and HTTP 429 plus network failure while simulated deliveries continue. The existing replay test missed its polling deadline during a busy parallel run and passed separately without a timeout change. The simulator status endpoint recorded a maximum 3409 ms post-commit gap during concurrent local work. These are not public performance measurements.
The clean rerun passed 24 tests in 17 files. A separate 50-client demo check delivered 550/550 frames with no duplicates or reordering. Maximum latency 154 ms, maximum sampled interval 2823 ms and replay 80 ms.

## Cricket experience audit and completion, December 25

`npm run check` passes lint, type checks, the production build and 31 Vitest cases in 20 files. New cases cover the shared-team fixture guard, multi-run extras with free hit, race-aware delivery reconciliation across 1,200 balls, local inference priority with slot release on failure, the rolling schedule refill (three future non-repeating fixtures), web-push payload, TTL and 410 pruning with a mocked sender, and service-worker push/notificationclick handling run in `node:vm`.

Playwright passed 30 cases across Chromium, Firefox and WebKit with zero skips in about 3.4 minutes. The offline scorecard reload now runs on all engines after the saved-state check in `web/main.tsx` uses `navigator.onLine` and the response's saved marker. A new accessibility spec checks axe WCAG 2 A/AA/2.1 AA on eight directory pages at 390 and 1440 px, the archive scorecard and all seven tabs of the demo match at both widths. A separate Chromium sweep of 32 page and viewport combinations reported no violations.

A 30-second delivery probe recorded 14 demo updates at 2045, 2168 and 2225 ms minimum, average and maximum intervals. `/api/status` reported a 2245 ms maximum post-commit gap, zero errors and `stalled: false` with commentary enabled. The local browser probe returned 200 for Ask, 200 for praise and 422 for a threat. Screenshots `home*`, `light*`, `dark*`, `real*`, `analysis`, `schedule`, `standings`, `players`, `ask`, `brief`, `scorecard-full`, `mobile-live` and `tour.gif` were regenerated from this build. The schedule now refills itself, so `schedule.png` and the tour come from the real upcoming fixtures without route interception.

Production configuration was checked locally without a deployment: both `compose.production.yaml` and its inference overlay passed `docker compose config --quiet` with placeholder values, but no Docker daemon was available to run them. A production-mode server (`NODE_ENV=production`, HTTPS origin, disposable database) behind a local TLS proxy served `https://localhost:4443`, upgraded `wss://localhost:4443/ws?matchId=demo&since=31` and delivered 3 frames in 5 seconds with health 200, `/api/status` maximum 2191 ms, zero errors and `stalled: false`. The proxy, server, temporary database and certificate were removed afterwards.

Wicket alerts: local VAPID keys enabled `/api/matches/demo/alerts` to return a public key. Headless Chromium denied notification permission and the Playwright Firefox build did not complete a push subscription, so real external delivery was not observed; server send and service-worker handler paths are covered by the mocked tests above.

Not verified: public host, DNS and HTTPS, container runtime, live keyed CricketData scores (the cache held 60 upcoming and 118 completed records while the provider reported its limit reached and live listings paused), real vendor push delivery, sustained production load, backups and manual screen-reader review.
