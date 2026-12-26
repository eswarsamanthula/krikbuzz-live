import { expect, test } from "vitest";
import { generate } from "../server/ai";
import { latest, tick } from "../server/feed";
import { database } from "./database";

test("a blocked provider falls back to a code-rendered caption while scoring continues", async () => {
  const db = await database();
  let begin = () => {},
    fail = () => {};
  const started = new Promise<void>((resolve) => {
    begin = resolve;
  });
  const pending = new Promise<string>((_, reject) => {
    fail = () => reject(Error("outage"));
  });
  const events: unknown[] = [];
  try {
    await tick(db, { bat: 2 });
    const worker = generate(
      db,
      async () => {
        begin();
        return pending;
      },
      (e) => events.push(e),
    );
    await started;
    await tick(db, { bat: 4 });
    expect((await latest(db)).state.current.runs).toBe(6);
    fail();
    await worker;
    expect(events).toEqual([
      expect.objectContaining({ type: "commentary", matchId: "demo", ballSeq: 1 }),
    ]);
    await tick(db, { bat: 1 });
    expect((await latest(db)).seq).toBe(3);
    const rows = (await db.query("SELECT seq,line FROM balls ORDER BY seq")).rows;
    expect(rows[0].line).toBeTruthy();
    expect(rows.filter((r) => r.line === null)).toHaveLength(2);
  } finally {
    await db.end();
  }
});
