# QA evidence
Run npm run check after configuring a disposable TEST_DATABASE_URL with database name kriktest. The suite truncates test tables with cascade. Never point it to a shared or production database. The simulator service should use a separate database.

- Vitest exercises health, configuration, deterministic replay, free hits, scores, all-out, ties, exclusive history, two timers, login, role escalation, raw WebSockets, score buckets, duplicate requests, rate limits and model faults.
- Playwright checks every tab at 320, 360, 390, 768, 1024 and 1440 pixels in both themes, score visibility and a disposable signup/signout. Chromium passed locally. Images under screenshots are local synthetic matches.
- Model replies in unit tests are fixtures. No live-language accuracy, real billing or provider latency established.
- Pending public URL checks, backup restore, multi-host interruption, extended memory profiling, screen reader review and production AI checks. Refer to PERFORMANCE_REPORT.md for the measured socket cohort.

Final local matrix on Dec 21 • 9/9 Playwright cases passed across Chromium, Firefox and WebKit in 1.4 minutes. Each engine checked responsive tabs, disposable account creation and sign-out, and browser offline/online recovery. Observed score visible after 512, 1856 and 1069 ms respectively on these single headless runs. Vitest 14/14 passed including CSP, authentication throttling, repeated reconnects and invalid origins. Neither a private production session nor a live LLM was tested.
