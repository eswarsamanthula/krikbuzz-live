import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { chat } from "../server/chat";
import { database } from "./database";

test("moderation contract, timeout, sixth attempt", async () => {
  const db = await database(),
    api = app();
  auth(api, db, randomUUID());
  const events: unknown[] = [];
  const replies = ["allow", "block", "offline", "block", "block"];
  chat(
    api,
    db,
    async () => {
      const reply = replies.shift();
      if (!reply || reply === "offline") throw Error();
      return reply;
    },
    (e) => events.push(e),
  );
  const { token } = (
    await api.inject({
      method: "POST",
      url: "/api/auth/signup",
      payload: { email: "c@example.org", password: randomUUID(), name: "fan" },
    })
  ).json();
  const codes = [];
  for (const text of ["terrible bowling", "idi0t", "hello", "बेवकूफ", "మూర్ఖుడు", "six"])
    codes.push(
      (
        await api.inject({
          method: "POST",
          url: "/api/matches/demo/chat",
          headers: { authorization: "Bearer " + token },
          payload: { text },
        })
      ).statusCode,
    );
  expect(codes).toEqual([200, 422, 503, 422, 422, 429]);
  expect(events).toHaveLength(1);
  const other = (
    await api.inject({
      method: "POST",
      url: "/api/auth/signup",
      payload: { email: "second@example.org", password: randomUUID(), name: "second" },
    })
  ).json();
  // The model stub has no replies left and would throw.
  const blocked = await api.inject({
    method: "POST",
    url: "/api/matches/demo/chat",
    headers: { authorization: "Bearer " + other.token },
    payload: { text: "You are a stupid idiot" },
  });
  expect(blocked.statusCode).toBe(422);
  expect(events).toHaveLength(1);
  await api.close();
  await db.end();
});
