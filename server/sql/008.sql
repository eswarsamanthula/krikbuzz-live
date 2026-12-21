-- An eligible retry on a recent ball must precede the entire older import.
CREATE INDEX IF NOT EXISTS live_caption_time ON balls(((body->>'at')::bigint) DESC,seq DESC) WHERE line IS NULL;
