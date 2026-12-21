import { expect, test } from "vitest";
import { app } from "../server/app";
import { config } from "../server/db";

test("health and missing secrets", async () => {
  const api = app();
  expect((await api.inject("/api/health")).json()).toEqual({ status: "ok" });
  expect(config.safeParse({}).success).toBe(false);
  await api.close();
});
