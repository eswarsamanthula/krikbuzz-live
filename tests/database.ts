import pg from "pg";
import { migrate } from "../server/db";
export async function database() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || new URL(url).pathname !== "/kriktest")
    throw Error("Set TEST_DATABASE_URL ending in /kriktest");
  const db = new pg.Pool({ connectionString: url });
  await migrate(db);
  await db.query(
    "TRUNCATE fans,matches,usage,commentary_choices CASCADE; INSERT INTO matches(id) VALUES ('demo')",
  );
  return db;
}
