import { expect, test } from "vitest";
import { app } from "../server/app";
import { feed, latest, tick } from "../server/feed";
import { database } from "./database";

test("only one clock wins, restarted reader sees persisted tail", async () => {
  const db = await database(),
    api = app();
  feed(api, db);
  await Promise.all([tick(db), tick(db)]);
  expect((await latest(db)).seq).toBe(1);
  await tick(db, { bat: 2 });
  expect(
    (await api.inject("/api/matches/demo/balls?since=1"))
      .json()
      .balls.map((b: { seq: number }) => b.seq),
  ).toEqual([2]);
  expect((await api.inject("/api/matches/other/balls")).statusCode).toBe(404);
  await api.close();
  await db.end();
});
