import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { DB } from "./db";
import { room } from "./fixtures";
export function fail(statusCode: number, message: string): never {
  throw Object.assign(Error(message), { statusCode });
}
function hash(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}
export async function user(req: FastifyRequest, db: DB) {
  const claims = await req.jwtVerify<{ sub: string }>().catch(() => fail(401, "Sign in required"));
  return (
    (await db.query("SELECT id,name,role FROM fans WHERE id=$1", [claims.sub])).rows[0] ??
    fail(401, "Sign in required")
  );
}
export function auth(api: FastifyInstance, db: DB, secret: string) {
  api.register(jwt, { secret, sign: { expiresIn: "12h" } });
  api.register(rateLimit, { global: false });
  api.after(() => {
    const schema = z.object({
      email: z.email().max(200).toLowerCase(),
      password: z.string().min(8).max(128),
    });
    for (const signup of [true, false]) {
      api.post(
        "/api/auth/" + (signup ? "signup" : "login"),
        { config: { rateLimit: { max: 12, timeWindow: 60000 } } },
        async (req) => {
          const { email, password } = schema.parse(req.body);
          let account: { id: string; name: string; role: string };
          if (signup) {
            const { name } = z.object({ name: z.string().trim().min(1).max(40) }).parse(req.body);
            const salt = randomBytes(16).toString("hex");
            account =
              (
                await db.query(
                  "INSERT INTO fans(email,name,salt,digest) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id,name,role",
                  [email, name, salt, await hash(password, salt)],
                )
              ).rows[0] ?? fail(409, "Email unavailable");
          } else {
            const row = (await db.query("SELECT * FROM fans WHERE email=$1", [email])).rows[0];
            const digest = await hash(password, row?.salt ?? "unregistered");
            if (!row || !timingSafeEqual(row.digest, digest)) fail(401, "Invalid login");
            account = { id: row.id, name: row.name, role: row.role };
          }
          return { token: api.jwt.sign({ sub: account.id }), user: account };
        },
      );
    }
    api.post("/api/matches/:id/simulate", async (req) => {
      if ((await user(req, db)).role !== "admin") fail(403, "Admin only");
      await db.query("UPDATE matches SET due=least(due,now()) WHERE id=$1", [room(req)]);
      return { running: true };
    });
  });
}
