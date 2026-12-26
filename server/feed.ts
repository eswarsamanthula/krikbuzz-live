import { randomInt } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { type Ball, delivery, initial, play, type Shot, type State } from "../shared/engine";
import { type DB, tx } from "./db";
import { ensureSchedule, room } from "./fixtures";
import { aiEnabled } from "./llm";
import { settle } from "./picks";
export async function tick(db: DB, fixture?: Shot, id = "demo") {
  return tx(db, async (c) => {
    if (id !== "demo" && id !== "harbour") {
      await c.query("SELECT pg_advisory_xact_lock(428014)");
      const conflict = await c.query(
        `SELECT 1 FROM matches m JOIN matches earlier ON earlier.sides && m.sides
 WHERE m.id=$1 AND NOT earlier.repeating AND (earlier.starts,earlier.id)<(m.starts,m.id)
 AND coalesce(earlier.state->>'result','')='' LIMIT 1`,
        [id],
      );
      if (conflict.rowCount) return;
    }
    const row = (await c.query("SELECT * FROM matches WHERE id=$1 FOR UPDATE", [id])).rows[0];
    if (!row || row.starts.getTime() > Date.now() || (!row.repeating && row.state?.result)) return;
    if (!fixture && row.due.getTime() > Date.now()) return;
    const state: State = row.state ? { ...row.state, sides: row.sides } : initial(1, row.sides);
    const { state: next, ball } = play(state, fixture ?? delivery(randomInt(2147483647), state));
    const event: Ball = {
      ...ball,
      matchId: id,
      type: "ball",
      seq: Number(row.seq) + 1,
      at: Date.now(),
    };
    await c.query(
      `WITH recorded AS (INSERT INTO balls(match,seq,body) VALUES($3,$2,$5))
       UPDATE matches SET state=$1,seq=$2,due=statement_timestamp()+($4::int * interval '1 millisecond') WHERE id=$3`,
      [next, event.seq, id, id === "demo" ? 1550 : 5200, event],
    );
    await settle(c, event, next);
    if (next.result)
      await c.query("INSERT INTO results VALUES($1,$2,now(),$3) ON CONFLICT DO NOTHING", [
        id,
        next.cycle,
        next,
      ]);
    return event;
  });
}
export async function prune(db: DB) {
  const { rows } = await db.query(
    `WITH current AS (
       SELECT id, COALESCE((state->>'cycle')::int,1) AS cycle
       FROM matches WHERE id IN ('demo','harbour')
     ), old_results AS (
       DELETE FROM results r USING current c
       WHERE r.match=c.id AND r.cycle<c.cycle-1
       RETURNING 1
     ), old_balls AS (
       DELETE FROM balls b USING current c
       WHERE b.match=c.id AND (b.body->>'cycle')::int<c.cycle-1
       RETURNING 1
     )
     SELECT (SELECT count(*)::int FROM old_results) AS results,
            (SELECT count(*)::int FROM old_balls) AS balls`,
  );
  return rows[0] as { results: number; balls: number };
}
export function simulator(
  db: DB,
  notify?: (ball: Ball) => Promise<void>,
  publish?: (ball: Ball) => void,
) {
  async function advance(id = "demo") {
    const event = await tick(db, undefined, id);
    if (event) publish?.(event);
    if (event?.wicket && notify)
      void notify(event).catch(() => console.error("Wicket alert unavailable"));
    return event;
  }
  let busy = false,
    last = 0,
    max = 0,
    errors = 0;
  async function run() {
    if (busy) return;
    busy = true;
    try {
      if (await advance()) {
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
  let active = false;
  const secondary = setInterval(async () => {
    if (active) return;
    active = true;
    try {
      const rows = await db.query(
        "SELECT id FROM matches WHERE id<>'demo' AND starts<=now() AND due<=now() AND (repeating OR coalesce(state->>'result','')='') ORDER BY starts LIMIT 2",
      );
      for (const r of rows.rows) await advance(r.id);
    } catch {
      errors++;
    } finally {
      active = false;
    }
  }, 500);
  const schedule = setInterval(() => {
    void ensureSchedule(db).catch(() => console.error("Schedule refill failed"));
    void prune(db).catch(() => console.error("History prune failed"));
  }, 60000);
  void ensureSchedule(db).catch(() => console.error("Schedule refill failed"));
  void prune(db).catch(() => console.error("History prune failed"));
  void run();
  const timer = setInterval(run, 250);
  return {
    stop: () => {
      clearInterval(timer);
      clearInterval(secondary);
      clearInterval(schedule);
    },
    metrics: () => ({ last, max, errors, stalled: Date.now() - last > 3000 }),
  };
}
export const cursor = z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).default(0);
export async function latest(db: DB, id = "demo", cycle?: number) {
  const {
    rows: [row],
  } = cycle
    ? await db.query(
        "SELECT m.id,m.starts,m.sides,false AS repeating,r.state,(SELECT max(seq) FROM balls WHERE match=$1 AND (body->>'cycle')::int=$2) AS seq FROM matches m JOIN results r ON m.id=r.match WHERE m.id=$1 AND r.cycle=$2",
        [id, cycle],
      )
    : await db.query(
        "SELECT m.*,EXISTS(SELECT 1 FROM matches e WHERE NOT e.repeating AND e.sides && m.sides AND (e.starts,e.id)<(m.starts,m.id) AND coalesce(e.state->>'result','')='' AND m.starts<=now() AND NOT m.repeating) waiting FROM matches m WHERE id=$1",
        [id],
      );
  if (!row) throw Object.assign(Error("Unknown match"), { statusCode: 404 });
  return snapshot(row);
}
function snapshot(row: {
  id: string;
  starts: Date;
  sides: number[];
  state: State | null;
  seq: string;
  repeating: boolean;
}) {
  return {
    id: row.id,
    starts: row.starts.getTime(),
    repeating: row.repeating,
    seq: Number(row.seq),
    state: row.state ? { ...row.state, sides: row.sides } : initial(1, row.sides),
    simulated: true,
    updated: (row as { updated?: number }).updated,
    waiting: (row as { waiting?: boolean }).waiting,
    commentaryEnabled: aiEnabled(),
  };
}
export function feed(api: FastifyInstance, db: DB) {
  api.addHook("onRequest", async (req) => {
    const { id } = (req.params as { id?: string }) ?? {};
    if (
      id &&
      id !== "demo" &&
      !(await db.query("SELECT 1 FROM matches WHERE id=$1", [id])).rowCount
    )
      throw Object.assign(Error("Unknown match"), { statusCode: 404 });
  });
  api.get("/api/matches", async () => ({
    matches: (
      await db.query(
        "SELECT m.*, (SELECT (body->>'at')::float8 FROM balls WHERE match=m.id AND seq=m.seq) updated, EXISTS(SELECT 1 FROM matches e WHERE NOT e.repeating AND e.sides && m.sides AND (e.starts,e.id)<(m.starts,m.id) AND coalesce(e.state->>'result','')='' AND m.starts<=now() AND NOT m.repeating) waiting FROM matches m ORDER BY id='demo' DESC,starts",
      )
    ).rows.map(snapshot),
  }));
  api.get("/api/results", async () => ({
    results: (
      await db.query(
        "SELECT r.match,r.cycle,r.ended,r.state,m.sides FROM results r JOIN matches m ON m.id=r.match ORDER BY ended DESC LIMIT 100",
      )
    ).rows,
  }));
  api.get("/api/matches/:id", async (req) =>
    latest(
      db,
      room(req),
      z.object({ cycle: z.coerce.number().int().positive().optional() }).parse(req.query).cycle,
    ),
  );
  api.get("/api/matches/:id/balls", async (req) => {
    const { since, tail, cycle } = z
      .object({
        cycle: z.coerce.number().int().positive().optional(),
        since: cursor,
        tail: z.coerce.number().int().min(1).max(100).optional(),
      })
      .parse(req.query);
    const start = tail ? Math.max(since, (await latest(db, room(req))).seq - tail) : since;
    return {
      balls: (
        await db.query(
          "SELECT body FROM balls WHERE match=$2 AND seq>$1 AND ($3::int IS NULL OR (body->>'cycle')::int=$3) ORDER BY seq",
          [start, room(req), cycle ?? null],
        )
      ).rows.map((r) => r.body),
    };
  });
}
