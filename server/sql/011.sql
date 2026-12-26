ALTER TABLE usage ADD COLUMN reserved bigint NOT NULL DEFAULT 0;
CREATE TABLE commentary_choices(kind text PRIMARY KEY, choice smallint NOT NULL CHECK (choice BETWEEN 0 AND 2));
