import type { FastifyInstance } from "fastify";
import type { PoolClient } from "pg";
import { z } from "zod";
import { type Ball, finished, initial, ready, type State } from "../shared/engine";
import { fail, user } from "./auth";
import { type DB, tx } from "./db";
export const buckets = ["0-5", "6-10", "11+"] as const;
export function points(bucket: string, runs: number) {
  const distance = Math.abs(
    buckets.indexOf(bucket as (typeof buckets)[number]) - (runs <= 5 ? 0 : runs <= 10 ? 1 : 2),
  );
  return [10, 3, 0][distance];
}
export async function settle(c: PoolClient, event: Ball, s: State) {
  const i = s.current;
  const complete = event.legal && i.legal % 6 === 0;
  const end = finished(i) || !!s.result;
  if (!complete && !end) return;
  const runs = i.overs[event.over - 1];
  await c.query(
    "UPDATE picks SET status='settled',points=CASE bucket WHEN '0-5' THEN $4::int WHEN '6-10' THEN $5::int ELSE $6::int END WHERE cycle=$1 AND innings=$2 AND ordinal=$3 AND status='open'",
    [s.cycle, i.innings, event.over, ...buckets.map((b) => (complete ? points(b, runs) : 0))],
  );
  if (end)
    await c.query(
      "UPDATE picks SET status='void',points=0 WHERE cycle=$1 AND innings=$2 AND ordinal>=$3",
      [s.cycle, i.innings, event.over + Number(complete)],
    );
}
export function predictions(api: FastifyInstance, db: DB) {
  const path = "/api/matches/:id/";
  api.post(path + "predictions", async (req) => {
    const fan = await user(req, db);
    const p = z
      .object({
        cycle: z.number().int().optional(),
        innings: z.number().int(),
        over: z.number().int().min(1).max(20),
        bucket: z.enum(buckets),
      })
      .parse(req.body);
    return tx(db, async (c) => {
      const row = (await c.query("SELECT state FROM matches WHERE id='demo' FOR UPDATE")).rows[0];
      if (row.state?.result) fail(409, "Match complete");
      const s = ready(row.state ?? initial()),
        i = s.current;
      if (
        (p.cycle !== undefined && p.cycle !== s.cycle) ||
        p.innings !== i.innings ||
        p.over !== i.overs.length + 1
      )
        fail(409, "Prediction locked");
      const inserted = await c.query(
        "INSERT INTO picks(fan,cycle,innings,ordinal,bucket) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING *",
        [fan.id, s.cycle, p.innings, p.over, p.bucket],
      );
      return inserted.rows[0] ?? fail(409, "Already predicted");
    });
  });
  api.get(path + "predictions", async (req) => ({
    picks: (
      await db.query("SELECT * FROM picks WHERE fan=$1 ORDER BY created DESC LIMIT 40", [
        (await user(req, db)).id,
      ])
    ).rows,
  }));
  api.get(path + "leaderboard", async () => ({
    leaderboard: (
      await db.query(
        "SELECT p.cycle,f.name,f.id,sum(p.points)::int points FROM picks p JOIN fans f ON p.fan=f.id WHERE cycle=(SELECT (state->>'cycle')::int FROM matches WHERE id='demo') AND status='settled' GROUP BY f.id,p.cycle ORDER BY points DESC,count(*) FILTER(WHERE p.points=10) DESC,f.id LIMIT 100",
      )
    ).rows,
  }));
}
