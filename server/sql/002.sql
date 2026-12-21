CREATE TABLE balls(match text REFERENCES matches(id),seq bigint,body jsonb NOT NULL,PRIMARY KEY(match,seq));
