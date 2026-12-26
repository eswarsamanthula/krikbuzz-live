import { once } from "node:events";
import { expect, test } from "vitest";
import WebSocket from "ws";
import { app } from "../server/app";
import { tick } from "../server/feed";
import { hub } from "../server/hub";
import { database } from "./database";

test("replay through 105, append 106 while consuming, fan out to 50", async () => {
  const db = await database(),
    api = app();
  const publish = hub(api, db, "http://localhost");
  const url =
    (await api.listen({ host: "127.0.0.1", port: 0 })).replace("http", "ws") +
    "/ws?matchId=demo&since=";
  for (let i = 1; i <= 105; i++) await tick(db, { bat: 0 });
  const seen: number[] = [];
  const socket = new WebSocket(url + 100);
  socket.on("message", (raw) => {
    const b = JSON.parse(raw.toString());
    seen.push(b.seq);
    if (b.seq === 101) void tick(db, { bat: 1 });
  });
  await expect.poll(() => seen).toEqual([101, 102, 103, 104, 105, 106]);
  const sockets = Array.from({ length: 50 }, () => new WebSocket(url + 106));
  await Promise.all(sockets.map((s) => once(s, "open")));
  const received = Promise.all(sockets.map((s) => once(s, "message")));
  const ball = await tick(db, { bat: 0 });
  publish(ball);
  publish(ball);
  const rows = await received;
  expect(rows.every(([r]) => JSON.parse(r.toString()).seq === 107)).toBe(true);
  await tick(db, { bat: 1 });
  await expect.poll(() => seen).toEqual([101, 102, 103, 104, 105, 106, 107, 108]);
  await api.close();
  await db.end();
});
