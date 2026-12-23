// All provider payloads here are synthetic unit fixtures.
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { app } from "../server/app";
import { parseGame } from "../server/archive";
import { feed, tick } from "../server/feed";
import { cricketData, decode, real } from "../server/real";
import { database } from "./database";

const payload = {
  status: "success",
  data: ["live", "fixture", "result", "unknown"].map((ms) => ({
    ms,
    id: ms,
    t1: "Test A",
    t2: "Test B",
    dateTimeGMT: "2020-01-01T12:00:00",
    apikey: "hidden",
  })),
};
test("normalizes explicit stages only and omits sensitive fields", () => {
  const games = decode(payload);
  expect(games.map((x) => x.stage)).toEqual(["Live", "Upcoming", "Completed"]);
  expect(JSON.stringify(games)).not.toContain("hidden");
  expect(() => decode({ status: "failure" })).toThrow();
});
test("archive excludes wides from legal balls and includes penalties", () => {
  const g = parseGame("1", {
    info: {
      teams: ["Test A", "Test B"],
      dates: ["2020-01-01"],
      balls_per_over: 6,
      outcome: { result: "tie" },
    },
    innings: [
      {
        team: "Test A",
        penalty_runs: { pre: 5 },
        overs: [
          {
            deliveries: [
              { runs: { total: 1 }, extras: { wides: 1 } },
              { runs: { total: 0 }, wickets: [{ kind: "bowled" }] },
            ],
          },
        ],
      },
    ],
  });
  expect(g.innings).toEqual([{ team: "Test A", runs: 6, wickets: 1, overs: "0.1" }]);
});
test("single-flight, persistent quota and upstream errors leave demo playable", async () => {
  const dir = await mkdtemp(join(tmpdir(), "krik-test-"));
  let now = 1800000;
  const http = vi.fn(async () => Response.json(payload));
  const p = cricketData("test", dir, http, () => now);
  await Promise.all(Array.from({ length: 50 }, () => p.load()));
  expect(http).toHaveBeenCalledTimes(1);
  now += 1800000;
  http.mockResolvedValueOnce(new Response("", { status: 429 }));
  expect((await p.load()).games.some((g) => g.stage === "Live")).toBe(false);
  await cricketData("test", dir, http, () => now).load();
  expect(http).toHaveBeenCalledTimes(2);
  const db = await database(),
    api = app();
  try {
    feed(api, db);
    real(api, p);
    expect((await api.inject("/api/real")).json().feeds[0].message).toBeTruthy();
    expect((await tick(db, { bat: 1 }))?.seq).toBe(1);
    now += 1800000;
    http.mockRejectedValueOnce(Error("secret"));
    const res = await api.inject("/api/real");
    expect(res.body).not.toContain("secret");
    expect((await tick(db, { bat: 2 }))?.seq).toBe(2);
    expect((await api.inject("/api/matches/demo")).json().state.current.runs).toBe(3);
  } finally {
    await api.close();
    await db.end();
  }
});
