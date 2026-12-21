ALTER TABLE balls ADD COLUMN line text, ADD COLUMN lease timestamptz DEFAULT now(), ADD COLUMN tries int DEFAULT 0;
CREATE INDEX pending_lines ON balls(tries,seq) WHERE line IS NULL;
