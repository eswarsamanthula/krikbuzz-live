import fs from "node:fs/promises";
import type pg from "pg";
import { z } from "zod";
export const config = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(4280),
  ORIGIN: z.string().url(),
});
export type DB = pg.Pool;
export async function tx<T>(db: DB, fn: (c: pg.PoolClient) => Promise<T>) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const value = await fn(c);
    await c.query("COMMIT");
    return value;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export async function migrate(db: DB) {
  await tx(db, async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(428012)");
    await c.query("CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)");
    for (const file of (await fs.readdir("server/sql")).sort()) {
      if (!file.endsWith(".sql")) continue;
      const result = await c.query("INSERT INTO migrations VALUES ($1) ON CONFLICT DO NOTHING", [
        file,
      ]);
      if (result.rowCount) await c.query(await fs.readFile("server/sql/" + file, "utf8"));
    }
  });
}
