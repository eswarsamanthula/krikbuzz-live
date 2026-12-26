import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { expect, test } from "vitest";
import WebSocket from "ws";
import { app } from "../server/app";
import { feed, latest, prune, tick } from "../server/feed";
import { hub } from "../server/hub";
import { initial } from "../shared/engine";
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
test("retention keeps two cycles, league records and accepts an old reconnect cursor", async () => {
  const db = await database(),
    api = app(),
    fan = randomUUID();
  let socket: WebSocket | undefined;
  try {
    await db.query(
      "UPDATE matches SET sides=ARRAY[0,1],starts=now()-interval '1 hour',state=$1,seq=31,due=now() WHERE id='demo'",
      [JSON.stringify(initial(4, [0, 1]))],
    );
    await db.query(
      "INSERT INTO matches(id,sides,starts,repeating,state,seq,due) VALUES ('harbour',ARRAY[2,3],now()-interval '1 hour',true,$1,41,now()), ('keep',ARRAY[4,5],now()-interval '1 hour',true,$2,3,now())",
      [JSON.stringify(initial(5, [2, 3])), JSON.stringify(initial(3, [4, 5]))],
    );
    const rows: [string, number, number][] = [
      ["demo", 1, 1],
      ["demo", 2, 2],
      ["demo", 30, 3],
      ["demo", 31, 4],
      ["harbour", 10, 2],
      ["harbour", 40, 4],
      ["harbour", 41, 5],
      ["keep", 1, 1],
      ["keep", 2, 2],
      ["keep", 3, 3],
    ];
    for (const [match, seq, cycle] of rows)
      await db.query("INSERT INTO balls(match,seq,body,lease) VALUES($1,$2,$3,'infinity')", [
        match,
        seq,
        { seq, cycle, type: "ball", at: Date.now() },
      ]);
    for (const [match, cycle] of [
      ["demo", 1],
      ["demo", 2],
      ["demo", 3],
      ["demo", 4],
      ["harbour", 2],
      ["harbour", 4],
      ["harbour", 5],
      ["keep", 1],
    ] as const)
      await db.query("INSERT INTO results(match,cycle,ended,state) VALUES($1,$2,now(),'{}')", [
        match,
        cycle,
      ]);
    await db.query(
      "INSERT INTO fans(id,email,name,salt,digest) VALUES($1,'keep@example.org','Keep','salt',$2)",
      [fan, Buffer.from("digest")],
    );
    await db.query(
      "INSERT INTO picks(match,fan,cycle,innings,ordinal,bucket,status,points) VALUES('demo',$1,1,1,1,'0-5','settled',3)",
      [fan],
    );
    await db.query("INSERT INTO chat(match,fan,body) VALUES('demo',$1,'keep')", [fan]);

    expect(await prune(db)).toEqual({ balls: 3, results: 3 });
    const retainedBalls = await db.query(
      "SELECT match,seq::int AS seq,(body->>'cycle')::int AS cycle FROM balls WHERE match IN ('demo','harbour') ORDER BY match,seq",
    );
    expect(retainedBalls.rows).toEqual([
      { match: "demo", seq: 30, cycle: 3 },
      { match: "demo", seq: 31, cycle: 4 },
      { match: "harbour", seq: 40, cycle: 4 },
      { match: "harbour", seq: 41, cycle: 5 },
    ]);
    const retainedResults = await db.query(
      "SELECT match,cycle FROM results WHERE match IN ('demo','harbour') ORDER BY match,cycle",
    );
    expect(retainedResults.rows).toEqual([
      { match: "demo", cycle: 3 },
      { match: "demo", cycle: 4 },
      { match: "harbour", cycle: 4 },
      { match: "harbour", cycle: 5 },
    ]);
    expect(
      (await db.query("SELECT count(*)::int AS n FROM balls WHERE match='keep'")).rows[0].n,
    ).toBe(3);
    expect(
      (await db.query("SELECT count(*)::int AS n FROM results WHERE match='keep'")).rows[0].n,
    ).toBe(1);
    expect(
      (await db.query("SELECT count(*)::int AS n FROM picks WHERE fan=$1", [fan])).rows[0].n,
    ).toBe(1);
    expect(
      (await db.query("SELECT count(*)::int AS n FROM chat WHERE fan=$1", [fan])).rows[0].n,
    ).toBe(1);
    expect(
      (await db.query("SELECT count(*)::int AS n FROM fans WHERE id=$1", [fan])).rows[0].n,
    ).toBe(1);

    hub(api, db, "http://localhost");
    const url =
      (await api.listen({ host: "127.0.0.1", port: 0 })).replace("http", "ws") +
      "/ws?matchId=demo&since=10";
    socket = new WebSocket(url);
    const seen: number[] = [];
    socket.on("message", (raw) => seen.push(JSON.parse(raw.toString()).seq));
    await once(socket, "open");
    await expect.poll(() => seen).toEqual([30, 31]);
    await tick(db, { bat: 0 });
    await expect.poll(() => seen).toEqual([30, 31, 32]);
    expect(socket.readyState).toBe(WebSocket.OPEN);
    expect(await prune(db)).toEqual({ balls: 0, results: 0 });
  } finally {
    socket?.close();
    await api.close();
    await db.end();
  }
});
