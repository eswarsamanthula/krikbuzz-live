import { expect, test } from "vitest";
import { generate } from "../server/ai";
import { latest, tick } from "../server/feed";
import { database } from "./database";

test("a blocked provider and failed retry leave the scoring transaction independent", async () => {
  const db = await database();
  let begin = () => {},
    fail = () => {};
  const started = new Promise<void>((resolve) => {
    begin = resolve;
  });
  const pending = new Promise<string>((_, reject) => {
    fail = () => reject(Error("outage"));
  });
  try {
    await tick(db, { bat: 2 });
    const worker = generate(
      db,
      async () => {
        begin();
        return pending;
      },
      () => {
        throw Error("unexpected publication");
      },
    );
    await started;
    await tick(db, { bat: 4 });
    expect((await latest(db)).state.current.runs).toBe(6);
    fail();
    await expect(worker).rejects.toThrow("outage");
    await tick(db, { bat: 1 });
    expect((await latest(db)).seq).toBe(3);
    expect(
      (await db.query("SELECT count(*)::int AS n FROM balls WHERE line IS NULL")).rows[0].n,
    ).toBe(3);
  } finally {
    await db.end();
  }
});
