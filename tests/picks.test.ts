import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { tick } from "../server/feed";
import { buckets, points, predictions } from "../server/picks";
import { database } from "./database";

test("all bucket pairs, concurrent picks, wide lock and settlement", async () => {
  expect(buckets.map((b) => [5, 6, 11].map((n) => points(b, n)))).toEqual([
    [10, 3, 0],
    [3, 10, 3],
    [0, 3, 10],
  ]);
  const db = await database(),
    api = app();
  auth(api, db, randomUUID());
  predictions(api, db);
  const { token } = (
    await api.inject({
      method: "POST",
      url: "/api/auth/signup",
      payload: { email: "p@example.org", password: randomUUID(), name: "fan" },
    })
  ).json();
  const pick = () =>
    api.inject({
      method: "POST",
      url: "/api/matches/demo/predictions",
      headers: { authorization: "Bearer " + token },
      payload: { innings: 1, over: 1, bucket: "0-5" },
    });
  expect((await Promise.all([pick(), pick()])).map((r) => r.statusCode).sort()).toEqual([200, 409]);
  await tick(db, { extra: "wide", bat: 0 });
  expect((await pick()).statusCode).toBe(409);
  for (let i = 0; i < 6; i++) await tick(db, { bat: 0 });
  expect((await api.inject("/api/matches/demo/leaderboard")).json().leaderboard[0].points).toBe(10);
  for (let j = 0; j < 10; j++) await tick(db, { bat: 0, wicket: true });
  await tick(db, { bat: 2 });
  expect((await pick()).statusCode).toBe(409);
  const next = await tick(db, { bat: 1 });
  expect(next).toMatchObject({ cycle: 2, innings: 1, score: 1, seq: 19 });
  expect((await api.inject("/api/matches/demo/leaderboard")).json().leaderboard).toEqual([]);
  await api.close();
  await db.end();
});
