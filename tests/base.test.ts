import { expect, test } from "vitest";
import { app } from "../server/app";
import { config, poolOptions } from "../server/db";

test("health and missing secrets", async () => {
  const api = app();
  expect((await api.inject("/api/health")).json()).toEqual({ status: "ok" });
  expect(config.safeParse({}).success).toBe(false);
  await api.close();
});

test("Supabase pool verifies TLS despite legacy URL settings", async () => {
  const options = await poolOptions(
    "postgres://example.pooler.supabase.com/postgres?sslmode=no-verify&application_name=score",
  );
  expect(options.ssl).toMatchObject({
    rejectUnauthorized: true,
    ca: expect.stringContaining("BEGIN CERTIFICATE"),
  });
  expect(options.connectionString).toBe(
    "postgres://example.pooler.supabase.com/postgres?application_name=score",
  );
  expect((await poolOptions("postgres://localhost/kriktest")).ssl).toBeUndefined();
});
