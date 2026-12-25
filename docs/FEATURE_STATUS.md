# Feature evidence

| Area | Local status | Outstanding checks |
| --- | --- | --- |
| Authentication and admin controls | Automated login, signup and role checks | Production accounts and proxy limits |
| Simulator, persisted deliveries and replay | Two continuous rooms, three scheduled fixtures, shared-team conflict waits, archived results and reconnect tests | Public WSS and sustained uptime |
| Fan predictions and chat | Isolation, duplicate prevention, settlement and moderation covered | Public multi-user traffic |
| League experience | Search, dates, browser-local favorites, share links, player details, team NRR, recent form, leaders, key deliveries, socket-synced home cards and a bottom mobile dock | Wider device review |
| AI | Qwen captions, Ask intents, moderation and on-demand story selection | Model accuracy beyond the small probe |
| Innings summaries | Three verified observations and a Qwen-selected lead on demand | No automatic summary job at innings end |
| Offline | Public scorecard restored in Chromium after reload | Verify other browsers and device installation |
| Voice | Browser recognition, editable transcript before sending | Actual microphone recognition unverified |
| Wicket alerts | VAPID, subscription API and service-worker handler | Actual external delivery unverified |
| Redis | Deferred | Needed for distributed chat and AI broadcasts |

All scores are simulated. No cloud resources or public endpoint are part of this release.


## Optional real cricket

The separate results directory supports provider filters, search and linked details. The official Cricsheet archive supplied completed matches. CricketData returned 82 upcoming fixtures and 126 results. The live tab had no active games during verification. In-progress scores have synthetic test coverage. The required fictional league remains independent.
