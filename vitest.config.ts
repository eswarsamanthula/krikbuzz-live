import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "vitest/config";

if (existsSync(".env")) loadEnvFile();
export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], isolate: false, testTimeout: 30000 },
});
