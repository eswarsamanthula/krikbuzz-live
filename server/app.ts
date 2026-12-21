import path from "node:path";
import assets from "@fastify/static";
import Fastify from "fastify";
import { ZodError } from "zod";
export function app() {
  const api = Fastify({
    bodyLimit: 8192,
    requestTimeout: 15000,
    trustProxy: process.env.TRUST_LOOPBACK === "1" ? "127.0.0.1" : false,
  });
  api.addHook("onSend", async (req, r, payload) => {
    r.header(
      "Content-Security-Policy",
      "default-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    );
    r.header("X-Content-Type-Options", "nosniff");
    r.header("Referrer-Policy", "no-referrer");
    if (req.url.startsWith("/api/")) r.header("Cache-Control", "no-store");
    return payload;
  });
  api.setErrorHandler((err: Error & { statusCode?: number }, _, r) => {
    const code = err instanceof ZodError ? 400 : (err.statusCode ?? 500);
    r.code(code).send({
      error:
        code >= 500
          ? "Service unavailable"
          : err instanceof ZodError
            ? "Invalid input"
            : code === 401
              ? "Sign in required"
              : err.message,
    });
  });
  api.get("/api/health", () => ({ status: "ok" }));
  api.register(assets, { root: path.resolve("dist") });
  return api;
}
