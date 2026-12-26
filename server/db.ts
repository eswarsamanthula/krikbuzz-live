import fs from "node:fs/promises";
import type pg from "pg";
import { z } from "zod";
export const config = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().default(4280),
  ORIGIN: z.string().url(),
});
// Official public CA bundle from supabase/cli edb86b937cc7130d711efe9f4e3015289c31dc5b,
// apps/cli/src/command-internal/supabase-ca-templates/prod-ca-{2021,2025}.ts.
export async function poolOptions(connectionString: string): Promise<pg.PoolConfig> {
  const url = new URL(connectionString);
  const options = { connectionTimeoutMillis: 8000, keepAlive: true };
  if (!url.hostname.endsWith(".supabase.com") && !url.hostname.endsWith(".supabase.co"))
    return { ...options, connectionString };
  // pg gives URL SSL parameters precedence over the explicit trust store.
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith("ssl")) url.searchParams.delete(key);
  }
  const ca = await fs.readFile(new URL("./supabase-roots.crt", import.meta.url), "utf8");
  return { ...options, connectionString: url.href, ssl: { ca, rejectUnauthorized: true } };
}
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
