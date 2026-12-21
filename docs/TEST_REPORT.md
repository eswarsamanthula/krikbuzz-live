# QA evidence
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
