# Traceability
All public checks pending. The competition matrix uses demo. The same endpoints serve separate league rooms. Contract details are in API_CONTRACTS.md.

|ID|Implementation|Verification|Public gate|
|---|---|---|---|
|M1 • 10|auth.ts, fans, Bearer JWT, server role lookup|auth and security tests|production signup, login, admin denial and operator access|
|M2 • 12|shared/engine, feed, matches and balls|engine and feed tests, status metrics|confirm continuing cycles and max gaps|
|M3 • 20|hub, web/connect, exclusive ordered SQL|socket, recovery, scripts/load.mjs|repeat 50-client test over WSS|
|M4 • 15|picks, unique keys and settlement|picks tests, all nine cases|race with live first event and check leaderboard|
|M5 • 10|chat, llm, attempts, chat history|scripted and local model moderation, sixth request|live multilingual abuse, 422, 429 and two viewers|
|M6 • 18|ai, llm, pending lease and typed facts|20 local model calls, fixtures, bad response and timeout|check real outputs, latency, quotas, costs|
|M7 • 15|web/main, style, native dialog|Playwright matrix, axe sweep and offline recovery|manual keyboard, assistive technology, production UI|
|G1, G2|Redis deferred, local on-demand innings summaries|real Qwen selection and three verified facts|check hosted latency and exact rubric|
|Bonus|offline public scorecard, voice input and opt-in push|Offline reload tests in Chromium, Firefox and WebKit; subscription, send and worker handler tests|verify speech, real device delivery and public HTTPS|

Submission requires genuine commits on actual working days, no credentials, complete setup and AI disclosure, public working links, and owner review of the declaration. No automatic future commits.
