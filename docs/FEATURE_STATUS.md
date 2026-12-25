# Feature evidence

| Area | Local status | Outstanding checks |
| --- | --- | --- |
| Authentication and admin controls | Automated login, signup and role checks | Production accounts and proxy limits |
| Simulator, persisted deliveries and replay | Two continuous rooms, rolling three-fixture schedule, shared-team conflict waits, archived results and reconnect tests | Public WSS and sustained uptime |
| Fan predictions and chat | Isolation, duplicate prevention, settlement and moderation covered | Public multi-user traffic |
| League experience | Search, dates, browser-local favorites, share links, player details, team NRR, recent form, leaders, key deliveries, socket-synced home cards and a bottom mobile dock; axe clean on directory pages, archive and match tabs | Wider device review |
| AI | Qwen captions, Ask intents, moderation and on-demand story selection | Model accuracy beyond the small probe |
| Innings summaries | Three verified observations and a Qwen-selected lead on demand | No automatic summary job at innings end |
| Offline | Public scorecard restored offline in Chromium, Firefox and WebKit | Physical device and installation checks |
| Voice | Browser recognition, editable transcript before sending | Actual microphone recognition unverified |
| Wicket alerts | VAPID, subscription API, mocked web-push send tests and service-worker handler tests | Actual external delivery on a real device |
| Redis | Deferred | Needed for distributed chat and AI broadcasts |

All scores are simulated. No cloud resources or public endpoint are part of this release.


## Optional real cricket

The separate results directory supports provider filters, search and linked details. The official Cricsheet archive supplied completed matches. On December 25 the configured-key cache held 60 upcoming and 118 completed CricketData records while the provider reported its limit reached and live listings paused. Live in-progress scores have synthetic test coverage. The required fictional league remains independent.
