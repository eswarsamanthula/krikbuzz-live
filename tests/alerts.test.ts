import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { alerts, approved } from "../server/alerts";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { database } from "./database";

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
