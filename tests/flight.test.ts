import { expect, test } from "vitest";
import { tick } from "../server/feed";
import { ensureSchedule, fixtures } from "../server/fixtures";
import { delivery, initial, play } from "../shared/engine";
import { database } from "./database";

test("a delayed start cannot double-book clubs", async () => {
  const db = await database();
  try {
    await fixtures(db);
    await db.query(
      "UPDATE matches SET starts=now()-interval '1 hour' WHERE id in ('return','summit','finale')",
    );
    const due = (
      await db.query("select id,sides from matches where repeating or state is null order by id")
    ).rows;
    const live = new Set<number>();
    for (const g of due) {
      if (await tick(db, { bat: 1 }, g.id))
        for (const side of g.sides) {
          expect(live.has(side)).toBe(false);
          live.add(side);
        }
    }
    expect(live.size).toBe(6);
  } finally {
    await db.end();
  }
});
test("multi-run extras preserve free hit and rotate on completed runs", () => {
  const a = play(initial(), { bat: 4, extra: "noBall" }).state;
  const b = play(a, { bat: 0, extra: "wide", extraRuns: 2 }).state;
  expect(b.current).toMatchObject({ runs: 7, legal: 0, free: true, strike: 1 });
  expect(play(b, { bat: 0, wicket: true }).ball.wicket).toBe(false);
});
test("rolling schedule keeps three upcoming fixtures", async () => {
  const db = await database();
  try {
    await fixtures(db);
    await ensureSchedule(db);
    const upcoming = async () =>
      (
        await db.query(
          "SELECT id,sides FROM matches WHERE NOT repeating AND state IS NULL AND starts > now() ORDER BY starts",
        )
      ).rows;
    expect(await upcoming()).toHaveLength(3);
    await db.query(
      "UPDATE matches SET starts=now()-interval '2 hours' WHERE id IN ('summit','return','finale')",
    );
    await ensureSchedule(db);
    const next = await upcoming();
    expect(next.map((r) => r.id)).toEqual(["nexta", "nextb", "nextc"]);
    expect(next.map((r) => r.sides)).toEqual([
      [4, 5],
      [5, 4],
      [4, 5],
    ]);
    await ensureSchedule(db);
    expect(await upcoming()).toHaveLength(3);
  } finally {
    await db.end();
  }
});
test("phase-aware outcomes reconcile across repeated chases", () => {
  let s = initial();
  for (let n = 0; n < 1200; n++) {
    s = play(s, delivery(n, s)).state;
    const i = s.current;
    expect(i.runs).toBe(
      i.bat.reduce((sum, b) => sum + b.runs, 0) +
        Object.values(i.extras).reduce((a, b) => a + b, 0),
    );
    expect(i.bowl.every((b) => b.balls <= 24)).toBe(true);
  }
});
