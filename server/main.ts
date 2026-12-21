import pg from "pg";
import { app } from "./app";
import { config, migrate } from "./db";

const env = config.parse(process.env);
const db = new pg.Pool({ connectionString: env.DATABASE_URL });
await migrate(db);
const api = app();
await api.listen({ port: env.PORT, host: "0.0.0.0" });
