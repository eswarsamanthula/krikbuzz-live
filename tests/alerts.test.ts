import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { alerts, approved } from "../server/alerts";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { database } from "./database";

const send = vi.hoisted(() => vi.fn());
vi.mock("web-push", () => ({ sendNotification: send }));

test("push is opt-in, scoped and rejects untrusted destinations", async () => {
  expect(approved("https://localhost/any")).toBe(false);
  expect(approved("https://fcm.googleapis.com.example.org/")).toBe(false);
  const db = await database(),
    api = app();
  try {
    for (const key of ["VAPID_PRIVATE_KEY", "VAPID_PUBLIC_KEY", "VAPID_SUBJECT"])
      vi.stubEnv(key, "fixture");
    auth(api, db, randomUUID());
    alerts(api, db);
    const token = (
      await api.inject({
        method: "POST",
        url: "/api/auth/signup",
        payload: { email: "alerts@example.org", name: "Test", password: randomUUID() },
      })
    ).json().token;
    const post = (action: string, endpoint = "https://fcm.googleapis.com/test") =>
      api.inject({
        method: "POST",
        url: "/api/matches/demo/alerts",
        headers: { authorization: "Bearer " + token },
        payload: {
          action,
          device: { endpoint, keys: { auth: "a".repeat(22), p256dh: "b".repeat(87) } },
        },
      });
    expect((await post("enable", "http://localhost")).statusCode).toBe(400);
    expect((await post("status")).json().active).toBe(false);
    expect((await post("enable")).json().active).toBe(true);
    expect((await post("disable")).json().active).toBe(false);
  } finally {
    vi.unstubAllEnvs();
    await api.close();
    await db.end();
  }
});

test("wicket notifications send stored payloads and prune gone endpoints", async () => {
  const db = await database(),
    api = app();
  try {
    vi.stubEnv("VAPID_PRIVATE_KEY", "private");
    vi.stubEnv("VAPID_PUBLIC_KEY", "public");
    vi.stubEnv("VAPID_SUBJECT", "mailto:ops@example.org");
    send.mockReset().mockResolvedValue({ statusCode: 201 });
    auth(api, db, randomUUID());
    const notify = alerts(api, db);
    const token = (
      await api.inject({
        method: "POST",
        url: "/api/auth/signup",
        payload: { email: "alert-send@example.org", name: "Test", password: randomUUID() },
      })
    ).json().token;
    const endpoint = "https://fcm.googleapis.com/send/test";
    const enable = await api.inject({
      method: "POST",
      url: "/api/matches/demo/alerts",
      headers: { authorization: "Bearer " + token },
      payload: {
        action: "enable",
        device: { endpoint, keys: { auth: "a".repeat(22), p256dh: "b".repeat(87) } },
      },
    });
    expect(enable.statusCode).toBe(200);
    const ball = {
      cycle: 1,
      innings: 1,
      over: 7,
      legal: true,
      wicket: true,
      extra: undefined,
      runs: 0,
      bat: 0,
      batter: "Test Bat",
      bowler: "Test Bowler",
      matchId: "demo",
      seq: 7,
      type: "ball" as const,
      at: 0,
      score: 42,
      wickets: 3,
      overs: "6.2",
    };
    await notify({ ...ball, wicket: false });
    expect(send).not.toHaveBeenCalled();
    await notify(ball);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0].slice(0, 2)).toEqual([
      expect.objectContaining({ endpoint }),
      JSON.stringify({
        room: "demo",
        seq: 7,
        text: "Test Bat out · 42/3 in 6.2 overs",
      }),
    ]);
    expect(send.mock.calls[0][2]).toMatchObject({
      TTL: 60,
      timeout: 4000,
      vapidDetails: {
        publicKey: "public",
        privateKey: "private",
        subject: "mailto:ops@example.org",
      },
    });
    send.mockRejectedValueOnce({ statusCode: 410 });
    await notify(ball);
    expect(send).toHaveBeenCalledTimes(2);
    expect(
      (await db.query("SELECT 1 FROM wicket_alerts WHERE endpoint=$1", [endpoint])).rowCount,
    ).toBe(0);
  } finally {
    vi.unstubAllEnvs();
    await api.close();
    await db.end();
  }
});
