import { expect, test } from "vitest";
import { facts, generate } from "../server/ai";
import { latest, tick } from "../server/feed";
import { database } from "./database";

test("commentary reuses the model choice for each kind of delivery", async () => {
  const db = await database();
  try {
    await tick(db, { bat: 4 });
    await tick(db, { bat: 4 });
    const events: unknown[] = [];
    let calls = 0;
    const model = async (_task: string, _instruction: string, _data: unknown, values: string[]) => {
      calls++;
      return values[1];
    };
    const broadcast = (e: unknown) => events.push(e);
    await generate(db, model, broadcast);
    await generate(db, model, broadcast);
    expect(calls).toBe(1);
    expect(events).toHaveLength(2);
    for (const e of events) expect(e).toMatchObject({ lineSource: "ai" });
    expect((await db.query("SELECT body->>'lineSource' as source FROM balls")).rows).toEqual([
      { source: "ai" },
      { source: "ai" },
    ]);
    const fours = (await db.query("SELECT line FROM balls ORDER BY seq")).rows;
    expect(fours[0].line).toContain("FOUR");
    expect(fours[1].line).toContain("FOUR");
    await tick(db, { bat: 0 });
    await generate(db, model, broadcast);
    expect(calls).toBe(2);
    expect((await db.query("SELECT line FROM balls WHERE seq=3")).rows[0].line).toContain(
      "DOT BALL",
    );
  } finally {
    await db.end();
  }
});
test("statistics come from stored deliveries and invalid model output falls back", async () => {
  const db = await database();
  try {
    for (const bat of [4, 1, 6, 0, 0]) await tick(db, { bat });
    const f = facts((await latest(db)).state);
    expect(f.run_rate).toContain("13.20");
    expect(f.top_scorer).toContain("6 runs");
    expect(f.boundaries).toContain("2 boundaries");
    const events: unknown[] = [];
    await generate(
      db,
      async () => "invented 99",
      (e) => events.push(e),
    );
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ ballSeq: 5, lineSource: "fallback" });
    expect((await db.query("SELECT line FROM balls WHERE seq=5")).rows[0].line).toContain(
      "dot ball",
    );
    for (let i = 0; i < 4; i++)
      await generate(
        db,
        async (_a, _b, _c, lines) => lines[0],
        (e) => events.push(e),
      );
    expect(events).toHaveLength(5);
    expect(
      (await db.query("SELECT body->>'lineSource' as source FROM balls WHERE seq=5")).rows[0]
        .source,
    ).toBe("fallback");
    expect(events[1]).toMatchObject({ lineSource: "ai" });
    expect((await db.query("SELECT line FROM balls WHERE seq=1")).rows[0].line).toContain("four");
  } finally {
    await db.end();
  }
});

test("wickets reuse a model choice without copying another bowler", async () => {
  const db = await database();
  try {
    await db.query(
      "INSERT INTO commentary_choices(kind,choice) VALUES('wicket:caught b Other Bowler',0)",
    );
    const event = await tick(db, { bat: 0, wicket: true, dismissal: "caught" });
    let calls = 0;
    await generate(
      db,
      async () => {
        calls++;
        throw Error("unavailable");
      },
      () => {},
    );
    const { body } = (await db.query("SELECT body FROM balls WHERE seq=1")).rows[0];
    expect(calls).toBe(0);
    expect(body.lineSource).toBe("ai");
    expect(body.line).toContain(event?.bowler);
    expect(body.line).not.toContain("Other Bowler");
  } finally {
    await db.end();
  }
});
