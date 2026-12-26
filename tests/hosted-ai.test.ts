import { randomUUID } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { tick } from "../server/feed";
import { insights } from "../server/insights";
import { provider } from "../server/llm";
import { database } from "./database";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function groqReply(_url: string | URL | Request, init?: RequestInit) {
  const body = JSON.parse(String(init?.body));
  const options: string[] = body.response_format.json_schema.schema.properties.choice.enum;
  const choice = options.includes("batting") ? "batting" : options[0];
  return Response.json({
    choices: [{ message: { content: JSON.stringify({ choice }) } }],
    usage: { total_tokens: 10 },
  });
}

test("hosted Groq calls reserve interactive requests and the daily token ceiling", async () => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("AI_DAILY_LIMIT", "5");
  const fetchMock = vi.fn(groqReply);
  vi.stubGlobal("fetch", fetchMock);
  const db = await database();
  try {
    const infer = provider(db);
    for (let n = 0; n < 4; n++)
      expect(await infer("commentary", "", { runs: 0, wicket: false }, ["A", "B", "C"])).toBe("A");
    await expect(
      infer("commentary", "", { runs: 0, wicket: false }, ["A", "B", "C"]),
    ).rejects.toThrow("AI daily limit");
    expect(await infer("moderation", "", { text: "hello" }, ["allow", "block"])).toBe("allow");
    await expect(infer("moderation", "", { text: "hello" }, ["allow", "block"])).rejects.toThrow(
      "AI daily limit",
    );
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect((fetchMock.mock.calls[0][0] as string).startsWith("https://api.groq.com/")).toBe(true);
    const usage = (
      await db.query("SELECT requests,tokens,reserved FROM usage WHERE day=current_date")
    ).rows[0];
    expect(usage.requests).toBe(5);
    expect(Number(usage.tokens)).toBe(50);
    expect(Number(usage.reserved)).toBe(0);
  } finally {
    await db.end();
  }
});
test("hosted Groq stops at the daily request and token ceilings", async () => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("AI_DAILY_LIMIT", "5000");
  const fetchMock = vi.fn(groqReply);
  vi.stubGlobal("fetch", fetchMock);
  const db = await database();
  try {
    await db.query("INSERT INTO usage(day,requests,tokens,reserved) VALUES(current_date,100,0,0)");
    await expect(provider(db)("moderation", "", {}, ["allow", "block"])).rejects.toThrow(
      "AI daily limit",
    );
    await db.query("UPDATE usage SET requests=0,tokens=197000,reserved=0 WHERE day=current_date");
    await expect(provider(db)("moderation", "", {}, ["allow", "block"])).rejects.toThrow(
      "AI daily limit",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    await db.query("UPDATE usage SET tokens=159000 WHERE day=current_date");
    await expect(provider(db)("commentary", "", { runs: 1 }, ["A", "B"])).rejects.toThrow(
      "AI daily limit",
    );
    expect(await provider(db)("moderation", "", {}, ["allow", "block"])).toBe("allow");
  } finally {
    await db.end();
  }
});
test("Groq serves and caches a grounded insights brief", async () => {
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("AI_DAILY_LIMIT", "900");
  const fetchMock = vi.fn(groqReply);
  vi.stubGlobal("fetch", fetchMock);
  const db = await database(),
    api = app();
  try {
    for (const bat of [4, 1, 6, 0, 0, 2]) await tick(db, { bat });
    // A pending commentary line must not starve a hosted brief.
    auth(api, db, randomUUID());
    insights(api, db, provider(db));
    const { token } = (
      await api.inject({
        method: "POST",
        url: "/api/auth/signup",
        payload: { email: "brief@example.org", password: randomUUID(), name: "Brief" },
      })
    ).json();
    const load = () =>
      api.inject({
        method: "POST",
        url: "/api/matches/demo/insights",
        headers: { authorization: "Bearer " + token },
        payload: { innings: 1 },
      });
    const first = await load();
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({ angle: "batting", innings: 1, cached: false });
    const second = await load();
    expect(second.json()).toMatchObject({ angle: "batting", innings: 1, cached: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  } finally {
    await api.close();
    await db.end();
  }
});
