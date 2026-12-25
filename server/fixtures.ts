import { draw, initial, play } from "../shared/engine";
import { type DB, tx } from "./db";
export function room(req: { params: unknown }) {
  return (req.params as { id: string }).id;
}
function letters(n: number) {
  let out = "";
  for (n++; n > 0; n = Math.floor((n - 1) / 26))
    out = String.fromCharCode(97 + ((n - 1) % 26)) + out;
  return out;
}
export async function ensureSchedule(db: DB) {
  await tx(db, async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(428013)");
    const upcoming = (
      await c.query(
        "SELECT starts FROM matches WHERE NOT repeating AND state IS NULL AND starts > now() ORDER BY starts",
      )
    ).rows as { starts: Date }[];
    if (upcoming.length >= 3) return;
    const day = 24 * 3600000;
    let start = upcoming.length
      ? upcoming[upcoming.length - 1].starts.getTime() + day
      : Date.now() + 3 * 3600000;
    let n = Number(
      (await c.query("SELECT count(*) FROM matches WHERE id LIKE 'next%'")).rows[0].count,
    );
    for (let k = upcoming.length; k < 3; k++, start += day) {
      let id = `next${letters(n)}`;
      while ((await c.query("SELECT 1 FROM matches WHERE id=$1", [id])).rowCount)
        id = `next${letters(++n)}`;
      await c.query("INSERT INTO matches(id,sides,starts,repeating) VALUES($1,$2,$3,false)", [
        id,
        n % 2 ? [5, 4] : [4, 5],
        new Date(start),
      ]);
      n++;
    }
  });
}
export async function fixtures(db: DB) {
  await tx(db, async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(428013)");
    const now = Date.now();
    const games: [string, number[], number][] = [
      ["harbour", [2, 3], 0],
      ["opener", [1, 2], -24],
      ["derby", [0, 3], -22],
      ["coast", [2, 0], -2],
      ["summit", [4, 5], 3],
      ["return", [5, 4], 24],
      ["finale", [4, 5], 48],
    ];
    for (const [id, sides, hours] of games) {
      const start = now + hours * 3600000;
      if (
        !(
          await c.query(
            "INSERT INTO matches(id,sides,starts,repeating) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
            [id, sides, new Date(start), hours === 0],
          )
        ).rowCount ||
        hours >= 0
      )
        continue;
      let state = initial(1, sides);
      const deliveries = [];
      while (!state.result) {
        const seq: number = deliveries.length + 1;
        const step = play(state, draw(seq * 23917 + start));
        state = step.state;
        deliveries.push({ ...step.ball, seq, type: "ball", matchId: id, at: start + seq * 2650 });
      }
      await c.query(
        "INSERT INTO balls(match,seq,body,lease) SELECT $1,(b->>'seq')::bigint,b,'infinity' FROM jsonb_array_elements($2::jsonb) b",
        [id, JSON.stringify(deliveries)],
      );
      await c.query("UPDATE matches SET state=$2,seq=$3 WHERE id=$1", [
        id,
        state,
        deliveries.length,
      ]);
      await c.query("INSERT INTO results VALUES($1,1,$2,$3)", [
        id,
        new Date(start + deliveries.length * 2650),
        state,
      ]);
    }
  });
}
