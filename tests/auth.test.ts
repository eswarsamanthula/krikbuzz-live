import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { database } from "./database";

test("signup ignores roles, login, duplicate, promotion and authorization", async () => {
  const db = await database(),
    api = app();
  auth(api, db, randomUUID());
  const payload = { email: "test@example.org", password: randomUUID(), name: "fan", role: "admin" };
  const post = (path: string, token = "") =>
    api.inject({
      method: "POST",
      url: "/api/" + path,
      payload,
      headers: { authorization: "Bearer " + token },
    });
  const { user, token } = (await post("auth/signup")).json();
  expect(user.role).toBe("fan");
  expect((await post("auth/signup")).statusCode).toBe(409);
  expect((await post("auth/login")).json().user.id).toBe(user.id);
  const path = "matches/demo/simulate";
  expect((await post(path)).statusCode).toBe(401);
  expect((await post(path, token)).statusCode).toBe(403);
  await db.query("UPDATE fans SET role='admin' WHERE id=$1", [user.id]);
  expect((await post(path, token)).statusCode).toBe(200);
  await api.close();
  await db.end();
});
