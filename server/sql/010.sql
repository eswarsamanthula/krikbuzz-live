-- Keep all played deliveries and their original lineups intact.
UPDATE matches SET sides=CASE WHEN id='return' THEN ARRAY[5,4] ELSE ARRAY[4,5] END
WHERE id IN ('summit','return','finale') AND seq=0 AND state IS NULL;
