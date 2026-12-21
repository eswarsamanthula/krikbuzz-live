# Krikbuzz Live
A mobile-first league of fictional T20 matches with a searchable fixture calendar, live rooms, archived results, team and player statistics, standings and fan accounts. Follow deliveries, catch up after losing connectivity and play points-only next-over predictions.

**Local build available. Public URL pending.** Local AI runs with llama.cpp. See [local inference](docs/LOCAL_AI.md). No real sporting event is represented.

![Local match centre](docs/screenshots/home1440.png)

[Mobile home](docs/screenshots/home390.png) · [Analysis](docs/screenshots/analysis.png) · [League guide](docs/LEAGUE.md)

Open /#/match/demo for the original live room or /#/match/harbour for the second game. Direct historical links include the round number, for example /#/match/derby/1. Use the navigation to switch pages without losing an in-memory login. A full reload requires signing in again.

[Mobile light](docs/screenshots/light390.png) · [Mobile dark](docs/screenshots/dark390.png) · [Architecture](ARCHITECTURE.md) · [Feature status](docs/FEATURE_STATUS.md) · [Limitations](docs/KNOWN_LIMITATIONS.md)

## Local setup
Use Node 24, npm and PostgreSQL 17. Run from the repository root.

1. Run npm ci and copy .env.example to .env. Set POSTGRES_PASSWORD to a locally generated value and run docker compose up -d db, or supply your own isolated database.
2. Set DATABASE_URL to the PostgreSQL connection URI for database krikbuzz. Compose uses user postgres on 127.0.0.1 port 55432. URL-encode the password. Generate JWT_SECRET with a cryptographically random value of at least 32 bytes. Never commit the file.
3. Set PORT=4280 and ORIGIN=http://localhost:4280. Run npm run build then npm start. Visit http://localhost:4280 using this exact origin. Migrations run automatically. npm run dev starts a separate Vite client requiring its own matching ORIGIN for socket access.
4. For an evaluator login, click Sign in → Create account. Use a unique disposable address such as fan-UNIQUE@example.org and a new random password of at least eight characters. Replace UNIQUE each time. Sign out and use that same login. There is no shared password or public admin.
5. For optional hosted inference configure GROQ_API_KEY and a positive AI_DAILY_LIMIT only after checking the budget. GROQ_MODEL defaults to openai/gpt-oss-20b. Without these the score continues, commentary remains pending and Ask and chat fail closed.

## Checks
Create a separate disposable database named kriktest. Set TEST_DATABASE_URL in .env to its URI. Tests truncate test tables. Run npm run check for lint, strict types, build and Vitest. With the server running, run npx playwright install and npx playwright test. Run node scripts/load.mjs to exercise raw sockets. Use node scripts/scan.mjs after staging and before pushing.

See [AI usage](docs/AI_USAGE_LOG.md), [test report](docs/TEST_REPORT.md), [performance](docs/PERFORMANCE_REPORT.md), [security](docs/SECURITY_REPORT.md), [deployment](docs/DEPLOYMENT.md) and [walkthrough](docs/WALKTHROUGH_GUIDE.md).
