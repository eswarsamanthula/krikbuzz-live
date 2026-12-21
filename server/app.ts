import path from "node:path";
import assets from "@fastify/static";
import Fastify from "fastify";
import { ZodError } from "zod";
export function app() {
  const api = Fastify({ bodyLimit: 8192 });
  api.setErrorHandler((err: Error & { statusCode?: number }, _, r) => {
    const code = err instanceof ZodError ? 400 : (err.statusCode ?? 500);
    r.code(code).send({
      error:
        code >= 500
          ? "Service unavailable"
          : err instanceof ZodError
            ? "Invalid input"
            : err.message,
    });
  });
  api.get("/api/health", () => ({ status: "ok" }));
  api.register(assets, { root: path.resolve("dist") });
  return api;
}
