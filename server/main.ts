import pg from "pg";
import { ask, worker } from "./ai";
import { alerts } from "./alerts";
import { app } from "./app";
import { auth } from "./auth";
import { chat } from "./chat";
import { config, migrate, poolOptions } from "./db";
import { feed, simulator } from "./feed";
import { fixtures } from "./fixtures";
import { hub } from "./hub";
import { insights } from "./insights";
import { provider } from "./llm";
import { predictions } from "./picks";
import { real } from "./real";

const env = config.parse(process.env);
const db = new pg.Pool(await poolOptions(env.DATABASE_URL));
db.on("error", () => console.error("Database connection interrupted"));
if (
  process.env.NODE_ENV === "production" &&
  (!env.ORIGIN.startsWith("https://") || new URL(env.ORIGIN).origin !== env.ORIGIN)
)
  throw Error("Set exact HTTPS ORIGIN");
await migrate(db);
await fixtures(db);
const api = app();
feed(api, db);
real(api);
predictions(api, db);
auth(api, db, env.JWT_SECRET);
const broadcast = hub(api, db, env.ORIGIN);
const model = provider(db);
chat(api, db, model, broadcast);
api.after(() => ask(api, db, model));
const jobs = worker(db, model, broadcast);
insights(api, db, model);
const clock = simulator(db, alerts(api, db), broadcast);
api.get("/api/status", clock.metrics);
// Check the shared stream, so a healthy standby passes during rolling deploys.
api.get("/api/ready", async (_, reply) => {
  const result = await db.query(
    "SELECT 1 FROM matches m JOIN balls b ON b.match=m.id AND b.seq=m.seq WHERE m.id='demo' AND (b.body->>'at')::bigint > $1",
    [Date.now() - 30000],
  );
  if (!result.rowCount) return reply.code(503).send({ status: "stale" });
  return { status: "ok" };
});
api.addHook("onClose", async () => {
  clearInterval(jobs);
  clock.stop();
  await db.end();
});
await api.listen({
  port: env.PORT,
  host: process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1",
});
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => void api.close());
