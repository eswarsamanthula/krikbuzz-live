ALTER TABLE matches ADD COLUMN sides int[] NOT NULL DEFAULT ARRAY[0,1],
 ADD COLUMN starts timestamptz NOT NULL DEFAULT now(), ADD COLUMN repeating boolean NOT NULL DEFAULT true;
ALTER TABLE picks ADD COLUMN match text NOT NULL DEFAULT 'demo' REFERENCES matches(id);
ALTER TABLE picks DROP CONSTRAINT picks_pkey, ADD PRIMARY KEY(match,fan,cycle,innings,ordinal);
ALTER TABLE chat ADD COLUMN match text NOT NULL DEFAULT 'demo' REFERENCES matches(id);
CREATE INDEX chat_room ON chat(match,id);
CREATE TABLE results(match text REFERENCES matches(id),cycle int,ended timestamptz,state jsonb NOT NULL,PRIMARY KEY(match,cycle));
CREATE INDEX cycle_balls ON balls(match,((body->>'cycle')::int),seq);
CREATE INDEX pending_recent ON balls(tries,((body->>'at')::bigint) DESC) WHERE line IS NULL;
