# Deployment runbook

[Live service](https://krikbuzz-live-b5gl.onrender.com) on Render. [Free instances](https://render.com/docs/free) can sleep after 15 minutes without inbound traffic. Continuous unattended scoring remains unverified. The local timing patch requires a new live test after release.

The following alternative VM instructions are historical planning notes.

Use an approved continuously running Linux VM with persistent disk, PostgreSQL 17 and a TLS reverse proxy. Verify cost, regional availability, network, off-host backups and domain ownership first. The Stage 0 comparison favored a small persistent VM. No account or funded service has been selected. A sleeping host and a local tunnel fail the uptime requirement.

1. Configure DNS, restrict inbound ports to HTTPS, HTTP for certificate issuance and private operator access. Install Docker with Compose and Caddy. Clone the verified release.
2. Supply a protected env file outside Git. POSTGRES_PASSWORD initializes the private database. DATABASE_URL must point to db:5432/krikbuzz with URL-encoded credentials. Bootstrap a dedicated schema owner for migrations and restrict its privileges to this database. The current process applies migrations at boot. JWT_SECRET needs at least 32 random bytes. ORIGIN must be the exact public HTTPS origin without trailing slash. Keep AI disabled until billing is approved.
3. Run docker compose --env-file /secure/krik.env -f compose.production.yaml config --quiet and then the same command replacing config --quiet with up -d --build. Caddy site directive reverse_proxy 127.0.0.1:4280 handles upgrades. Restrict forwarded client IP trust to the actual proxy. Without this step authentication attempts may share a proxy quota.
4. Verify /api/health and /api/status, two increasing snapshots, direct WSS, replay and private browser navigation from a second network. Sign up a verified operator account through the UI, promote it from inside the app container with `npm run admin -- operator@example.org`, then verify fan simulation denial and admin simulation from separate accounts. Set BASE_URL to the public HTTPS origin for scripts/load.mjs and Playwright. Only run tests against owned resources. Never run destructive database fixtures there.
5. Before enabling AI confirm Groq model access, limits, tokens, supported languages and latency using an approved budget. Set GROQ_API_KEY through the secret store and AI_DAILY_LIMIT to an approved daily request ceiling. This limits calls rather than dollars. Check usage and count pending balls where line IS NULL. A 2.6 s cadence can require 33,231 calls per day before retries. At 38 days, 120 input and 60 output tokens at the Stage 0 assumed $0.17/$0.36 per million imply about $53 for commentary. JSON schema and reasoning may substantially increase this. Reprice using real bills before enabling.
6. Monitor external heartbeat, stalled flag, growing queue, disk space, memory, egress and provider errors continuously through Jan 31. Nightly pg_dump -Fc to an encrypted off-host store, retain seven daily copies, verify restore into a new isolated database. Record last seq, stop writers during recovery, compare restored history before promotion. Restore prior compatible image on regression. Never roll back to a stale cursor without reconciling lost writes.

No Docker engine or approved public host was available during preparation. Validate actual proxy, TLS, backups and automatic restart before claiming deployment.


For private inference see LOCAL_AI.md and the Compose overlay. Compose configuration validated locally with placeholder image settings; both the production file and the inference overlay passed `docker compose config --quiet`. On December 25, a production-mode server behind a local TLS proxy was exercised over HTTPS and WSS with a disposable database (3 frames on `wss://localhost:4443`, health 200, zero errors). Public DNS, public HTTPS and WSS, container runtime, backup automation and VM suitability are unverified. No provisioning performed.


## Browser features

Serve the built app at the origin root over HTTPS or localhost. Visit a scorecard online before testing offline reload. Only public scores and static resources are eligible for caching. Voice input is available where SpeechRecognition is supported and may use the browser vendor's service. It never sends the transcript to the cricket API until the fan presses Send.

For wicket alerts generate a VAPID pair locally using the web-push package. Store VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (a monitored mailto address or HTTPS URL) in the protected environment. Keep the private key stable and outside version control. Without them alerts are hidden. On an authenticated live match enable alerts explicitly. Delivery depends on browser support, permission, vendor endpoint and network access. Test on a real device before advertising delivery; local headless verification covered only the server send and worker handler paths. Disable alerts before signing out on shared devices.

Use a sustained 4 vCPU, 8 GiB Linux machine as a capacity test candidate. Check student credit consumption and sustained CPU capacity separately before provisioning. Public DNS, HTTPS, WSS, backups, alerts, remote load and cost verification remain open.
