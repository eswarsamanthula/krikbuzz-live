import { expect, test } from "vitest";
import { facts, generate } from "../server/ai";
import { latest, tick } from "../server/feed";
import { database } from "./database";

test("statistics anchored to stored deliveries, invalid output rejected, lease retry", async () => {
  const db = await database();
  for (const bat of [4, 1, 6, 0, 0]) await tick(db, { bat });
  const f = facts((await latest(db)).state);
  expect(f.run_rate).toContain("13.20");
  expect(f.top_scorer).toContain("6 runs");
  expect(f.boundaries).toContain("2 boundaries");
  await expect(
    generate(
      db,
      async () => "invented 99",
      () => {},
    ),
  ).rejects.toThrow();
  await db.query("UPDATE balls SET lease=now(),tries=0");
  const events: unknown[] = [];
  await generate(
    db,
    async (_a, _b, _c, lines) => lines[0],
    (e) => events.push(e),
  );
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ ballSeq: 5 });
  for (let i = 0; i < 4; i++)
    await generate(
      db,
      async (_a, _b, _c, lines) => lines[0],
      (e) => events.push(e),
    );
  expect(events).toHaveLength(5);
  expect((await db.query("SELECT line FROM balls WHERE seq=1")).rows[0].line).toContain("four");
  await db.end();
});
