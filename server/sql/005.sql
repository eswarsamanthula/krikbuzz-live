CREATE TABLE attempts(fan uuid REFERENCES fans,at timestamptz DEFAULT clock_timestamp());
CREATE INDEX attempts_by_fan ON attempts(fan,at);
CREATE TABLE chat(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,fan uuid REFERENCES fans,body text NOT NULL);
CREATE TABLE usage(day date PRIMARY KEY,requests int,tokens bigint DEFAULT 0);
