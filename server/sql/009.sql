CREATE TABLE wicket_alerts(
 match text REFERENCES matches(id),fan uuid REFERENCES fans(id),
 endpoint text NOT NULL,keys jsonb NOT NULL,PRIMARY KEY(match,endpoint)
);
