# Krikbuzz Live
Mobile-first simulated cricket. React, Vite, Tailwind, Fastify, ws and PostgreSQL.

Use Node 24 and PostgreSQL 17. Run npm ci. Copy .env.example to .env, set DATABASE_URL and a random JWT_SECRET of at least 32 bytes. For local Postgres with Docker set POSTGRES_PASSWORD and run docker compose up -d db. Use database krikbuzz on localhost port 55432 with user postgres. Run npm run check then npm start. Open http://localhost:4280. Migrations run at startup.

Development in progress. No public deployment.
