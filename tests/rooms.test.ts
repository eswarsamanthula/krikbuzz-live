import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { expect, test } from "vitest";
import WebSocket from "ws";
import { ask, generate } from "../server/ai";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { chat } from "../server/chat";
import { feed, latest, tick } from "../server/feed";
import { fixtures } from "../server/fixtures";
import { hub } from "../server/hub";
import { predictions } from "../server/picks";
import { database } from "./database";

test("rooms isolate cursors, scores, picks, chat, answers and captions", async () => {
  const db = await database(),
    api = app();
  try {
    await fixtures(db);
    await fixtures(db);
    feed(api, db);
    auth(api, db, randomUUID());
    predictions(api, db);
    const broadcast = hub(api, db, "http://localhost");
    chat(api, db, async () => "allow", broadcast);
    api.after(() => ask(api, db, async () => "score"));
    const url = await api.listen({ host: "127.0.0.1", port: 0 });
    expect((await api.inject("/api/matches")).json().matches).toHaveLength(8);
    expect(await tick(db, { bat: 1 }, "summit")).toBeUndefined();
    expect((await latest(db, "derby")).state.result).toBeTruthy();
    expect((await latest(db, "derby", 1)).state).toEqual((await latest(db, "derby")).state);
    const token = (
      await api.inject({
        method: "POST",
        url: "/api/auth/signup",
        payload: { email: "fan@example.org", password: randomUUID(), name: "Fan" },
      })
    ).json().token;
    const call = (path: string, payload?: object) =>
      api.inject({
        method: payload ? "POST" : "GET",
        url: "/api/matches/" + path,
        headers: { authorization: "Bearer " + token },
        payload,
      });
    const sockets = ["demo", "harbour"].map(
      (id) => new WebSocket(url.replace("http", "ws") + "/ws?matchId=" + id + "&since=0"),
    );
    await Promise.all(sockets.map((s) => once(s, "open")));
    const reads = sockets.map((s) => once(s, "message"));
    for (const id of ["demo", "harbour"]) {
      expect(
        (await call(id + "/predictions", { innings: 1, over: 1, bucket: "0-5" })).statusCode,
      ).toBe(200);
      await tick(db, { bat: id === "demo" ? 1 : 4 }, id);
    }
    expect((await Promise.all(reads)).map(([r]) => JSON.parse(r.toString()).runs)).toEqual([1, 4]);
    expect((await call("harbour/ask", { question: "score?" })).json().answer).toContain("4 runs");
    expect((await call("demo/ask", { question: "score?" })).json().answer).toContain("1 run");
    await call("harbour/chat", { text: "Good shot" });
    expect((await call("demo/chat")).json().messages).toEqual([]);
    expect((await call("harbour/chat")).json().messages).toHaveLength(1);
    for (let i = 0; i < 2; i++)
      await generate(db, async (_t, _p, _b, values) => values[0], broadcast);
    for (const id of ["demo", "harbour"]) {
      const b = (await call(id + "/balls")).json().balls[0];
      expect(b.line).toContain(b.batter);
      expect(b.line).toContain(id === "demo" ? "Amal" : "Rishi");
    }
    for (let i = 0; i < 5; i++) await tick(db, { bat: 0 }, "harbour");
    expect((await call("harbour/leaderboard")).json().leaderboard[0].points).toBe(10);
    expect((await call("demo/leaderboard")).json().leaderboard).toEqual([]);
    await fixtures(db);
    expect((await latest(db, "harbour")).seq).toBe(6);
  } finally {
    await api.close();
    await db.end();
  }
}, 20000);
