import { randomInt } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { type Ball, draw, initial, play, type Shot, type State } from "../shared/engine";
import { type DB, tx } from "./db";
import { settle } from "./picks";
export async function tick(db: DB, fixture?: Shot) {
  return tx(db, async (c) => {
    const row = (await c.query("SELECT * FROM matches WHERE id='demo' FOR UPDATE")).rows[0];
    if (!fixture && row.due.getTime() > Date.now()) return;
    const state: State = row.state ?? initial();
    const { state: next, ball } = play(state, fixture ?? draw(randomInt(2147483647)));
    const event: Ball = { ...ball, type: "ball", seq: Number(row.seq) + 1, at: Date.now() };
    await c.query("INSERT INTO balls(match,seq,body) VALUES('demo',$1,$2)", [event.seq, event]);
    await c.query(
      "UPDATE matches SET state=$1,seq=$2,due=clock_timestamp()+interval '2600 ms' WHERE id='demo'",
      [next, event.seq],
    );
    await settle(c, event, next);
    return event;
  });
}
export function simulator(db: DB) {
  let busy = false,
    last = 0,
    max = 0,
    errors = 0;
  async function run() {
    if (busy) return;
    busy = true;
    try {
      if (await tick(db)) {
        const now = Date.now();
        if (last) max = Math.max(max, now - last);
        last = now;
      }
    } catch {
      errors++;
      console.error("Simulator tick failed");
    } finally {
      busy = false;
    }
  }
  void run();
  const timer = setInterval(run, 100);
  return {
    stop: () => clearInterval(timer),
    metrics: () => ({ last, max, errors, stalled: Date.now() - last > 3000 }),
  };
}
export const cursor = z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).default(0);
export async function latest(db: DB) {
  const {
    rows: [row],
  } = await db.query("SELECT * FROM matches WHERE id='demo'");
  return {
    id: "demo",
    seq: Number(row.seq),
    state: (row.state ?? initial()) as State,
    simulated: true,
    commentaryEnabled: !!process.env.GROQ_API_KEY && Number(process.env.AI_DAILY_LIMIT) > 0,
  };
}
export function feed(api: FastifyInstance, db: DB) {
  api.addHook("onRequest", async (req) => {
    const { id } = (req.params as { id?: string }) ?? {};
    if (id && id !== "demo") throw Object.assign(Error("Unknown match"), { statusCode: 404 });
  });
  api.get("/api/matches", async () => ({ matches: [await latest(db)] }));
  api.get("/api/matches/:id/balls", async (req) => {
    const { since, tail } = z
      .object({ since: cursor, tail: z.coerce.number().int().min(1).max(100).optional() })
      .parse(req.query);
    const start = tail ? Math.max(since, (await latest(db)).seq - tail) : since;
    return {
      balls: (
        await db.query("SELECT body FROM balls WHERE match='demo' AND seq>$1 ORDER BY seq", [start])
      ).rows.map((r) => r.body),
    };
  });
}
