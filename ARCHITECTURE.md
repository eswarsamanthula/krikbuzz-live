# Architecture
Fastify serves a Vite build. PostgreSQL migrations run in filename order under one transaction lock. A failed migration rolls back the batch. The health endpoint checks HTTP liveness.
