import { afterEach, expect, test, vi } from "vitest";
import { aiEnabled, provider } from "../server/llm";
import { database } from "./database";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
test("local inference stays private, validates choices and stops at daily allowance", async () => {
  vi.stubEnv("AI_PROVIDER", "local");
  vi.stubEnv("LOCAL_AI_CONTAINER", "0");
  vi.stubEnv("GROQ_API_KEY", "irrelevant");
  vi.stubEnv("AI_DAILY_LIMIT", "0");
  expect(aiEnabled()).toBe(false);
  const db = await database();
  try {
    const before = Number(
      (await db.query("SELECT requests FROM usage WHERE day=current_date")).rows[0]?.requests ?? 0,
    );
    vi.stubEnv("AI_DAILY_LIMIT", String(before + 2));
    const call = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe("http://127.0.0.1:8089/v1/chat/completions");
      expect(new Headers(init.headers).has("Authorization")).toBe(false);
      expect(init.redirect).toBe("error");
      return Response.json({
        choices: [{ message: { content: JSON.stringify({ choice: "allow" }) } }],
        usage: { total_tokens: 10 },
      });
    });
    vi.stubGlobal("fetch", call);
    const infer = provider(db);
    expect(await infer("moderation", "Classify", { text: "Nice" }, ["allow", "block"])).toBe(
      "allow",
    );
    await expect(infer("intent", "Classify", {}, ["score", "unsupported"])).rejects.toThrow();
    await expect(infer("intent", "Classify", {}, ["score", "unsupported"])).rejects.toThrow(
      "AI daily limit",
    );
    expect(call).toHaveBeenCalledTimes(2);
  } finally {
    await db.end();
  }
});
test("unknown provider cannot silently enable hosted inference", () => {
  vi.stubEnv("AI_PROVIDER", "typo");
  vi.stubEnv("GROQ_API_KEY", "irrelevant");
  vi.stubEnv("AI_DAILY_LIMIT", "100");
  expect(aiEnabled()).toBe(false);
});
