import { draw, initial, play } from "../shared/engine";
import { type DB, tx } from "./db";
export function room(req: { params: unknown }) {
  return (req.params as { id: string }).id;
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
      ["summit", [3, 1], 3],
      ["return", [0, 2], 24],
      ["finale", [1, 3], 48],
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
