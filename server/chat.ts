import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { fail, user } from "./auth";
import { type DB, tx } from "./db";
import { room } from "./fixtures";
import type { Generate } from "./llm";
export function chat(
  api: FastifyInstance,
  db: DB,
  model: Generate,
  broadcast: (e: unknown) => void,
) {
  const path = "/api/matches/:id/chat";
  api.get(path, async (req) => ({
    messages: (
      await db.query(
        "SELECT m.id,f.name,m.body AS text FROM chat m JOIN fans f ON f.id=m.fan WHERE m.match=$1 ORDER BY m.id DESC LIMIT 50",
        [room(req)],
      )
    ).rows.reverse(),
  }));
  api.post(path, async (req) => {
    const fan = await user(req, db);
    await tx(db, async (c) => {
      await c.query("SELECT id FROM fans WHERE id=$1 FOR UPDATE", [fan.id]);
      await c.query(
        "DELETE FROM attempts WHERE fan=$1 AND at<=clock_timestamp()-interval '10 seconds'",
        [fan.id],
      );
      if ((await c.query("SELECT * FROM attempts WHERE fan=$1", [fan.id])).rows.length >= 5)
        fail(429, "Wait ten seconds");
      await c.query("INSERT INTO attempts(fan) VALUES ($1)", [fan.id]);
    });
    const { text } = z.object({ text: z.string().trim().min(1).max(360) }).parse(req.body);
    // Reject direct personal insults even when model capacity is exhausted.
    const normalized = text.normalize("NFKC").replace(/[\u200b-\u200d]/g, "");
    if (
      /\b(?:you(?:\s+are|['’]re)?|u(?:\s+r)?)\s+(?:(?:an?|stupid|complete|absolute|total)\s+)*(?:idiot|moron|loser|asshole)\b/i.test(
        normalized,
      )
    )
      fail(422, "Message rejected");
    const verdict = await model(
      "moderation",
      "Block threats, personal abuse, slurs and obfuscated attacks in English, Hinglish, Hindi, Telugu and Tamil. Allow cricket criticism and banter.",
      { text: normalized },
      ["allow", "block"],
    ).catch(() => fail(503, "Retry later"));
    // Narrow exception for unambiguous criticism of play after a valid model verdict.
    const criticism =
      /^(poor|bad|weak|terrible|awful|sloppy) (batting|bowling|fielding|keeping)( today)?[!.]?$/i.test(
        text,
      );
    if (verdict !== "allow" && !(verdict === "block" && criticism)) fail(422, "Message rejected");
    const {
      rows: [{ id }],
    } = await db.query("INSERT INTO chat(fan,body,match) VALUES($1,$2,$3) RETURNING id", [
      fan.id,
      text,
      room(req),
    ]);
    const event = { type: "chat", matchId: room(req), id, name: fan.name, text };
    broadcast(event);
    return event;
  });
}
