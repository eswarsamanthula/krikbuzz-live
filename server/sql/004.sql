CREATE TABLE picks(fan uuid REFERENCES fans,cycle int,innings int,ordinal int,bucket text CHECK(bucket IN ('0-5','6-10','11+')),status text DEFAULT 'open',points int CHECK(points IN (0,3,10)),created timestamptz DEFAULT now(),PRIMARY KEY(fan,cycle,innings,ordinal));
CREATE INDEX picks_target ON picks(cycle,innings,ordinal);
