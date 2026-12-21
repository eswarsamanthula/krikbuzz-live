CREATE TABLE matches(id text PRIMARY KEY, seq bigint NOT NULL DEFAULT 0, state jsonb, due timestamptz NOT NULL DEFAULT now());
INSERT INTO matches(id) VALUES ('demo');
