import { once } from "node:events";
import pg from "pg";
import { expect, test } from "vitest";
import WebSocket from "ws";
import { app } from "../server/app";
import { latest, tick } from "../server/feed";
import { hub } from "../server/hub";
import { database } from "./database";

test("real database restart read, invalid origins and repeated reconnect", async () => {
  const db = await database();
  await tick(db, { bat: 2 });
  await db.end();
  const next = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
  expect((await latest(next)).seq).toBe(1);
  const api = app();
  hub(api, next, "http://localhost");
  const url =
    (await api.listen({ host: "127.0.0.1", port: 0 })).replace("http", "ws") +
    "/ws?matchId=demo&since=";
  await once(new WebSocket(url + 0, { origin: "https://invalid.example" }), "error");
  for (let j = 1; j <= 3; j++) {
    await tick(next, { bat: 0 });
    const s = new WebSocket(url + j);
    const [msg] = await once(s, "message");
    expect(JSON.parse(msg.toString()).seq).toBe(j + 1);
    s.close();
  }
  await api.close();
  await next.end();
});
