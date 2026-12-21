import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { database } from "./database";

test("auth throttle before password hash and CSP", async () => {
  const db = await database(),
    api = app();
  auth(api, db, randomUUID());
  const login = () => api.inject({ method: "POST", url: "/api/auth/login", payload: {} });
  for (let n = 0; n < 12; n++) expect((await login()).statusCode).toBe(400);
  expect((await login()).statusCode).toBe(429);
  expect((await api.inject("/")).headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  await api.close();
  await db.end();
});
