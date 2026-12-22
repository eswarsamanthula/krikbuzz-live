import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { type Ball, finished, rate, type State, teams } from "../shared/engine";
import { fail, user } from "./auth";
import type { DB } from "./db";
import { latest } from "./feed";
import { room } from "./fixtures";
import type { Generate } from "./llm";

export function angles(i: State["current"], balls: Ball[]) {
  const batter = [...i.bat].sort((a, b) => b.runs - a.runs || b.balls - a.balls)[0];
  const bowler = [...i.bowl].sort((a, b) => b.wickets - a.wickets || b.balls - a.balls)[0];
  const peak = Math.max(...i.overs);
  const over = i.overs.indexOf(peak) + 1;
  const labels = [
    {
      key: "batting",
      event: balls.filter((b) => b.batter === batter.name).sort((a, b) => b.bat - a.bat)[0],
      text:
        batter.name +
        " made " +
        batter.runs +
        " off " +
        batter.balls +
        ". Boundaries contributed " +
        (4 * batter.fours + 6 * batter.sixes) +
        " of those runs.",
    },
    {
      key: "bowling",
      event: balls
        .filter((b) => b.bowler === bowler.name)
        .sort((a, b) => Number(b.wicket) - Number(a.wicket))[0],
      text:
        bowler.name +
        " took " +
        bowler.wickets +
        " for " +
        bowler.runs +
        " from " +
        bowler.balls +
        " legal balls.",
    },
    {
      key: "tempo",
      event: balls.filter((b) => b.over === over).sort((a, b) => b.runs - a.runs)[0],
      text:
        "Over " +
        over +
        " produced " +
        peak +
        " runs. The innings rate was " +
        rate(i.runs, i.legal) +
        " per over.",
    },
  ];
  return labels.filter((l) => l.event);
}
export function insights(api: FastifyInstance, db: DB, model: Generate) {
  const cache = new Map<string, object>();
  let busy = false,
    last = 0;
  api.post(
    "/api/matches/:id/insights",
    { config: { rateLimit: { max: 12, timeWindow: 60000 } } },
    async (req) => {
      await user(req, db);
      if (process.env.AI_PROVIDER !== "local") fail(503, "Local AI required");
      const { cycle, innings } = z
        .object({
          cycle: z.number().int().positive().optional(),
          innings: z.number().int().min(1).max(2),
        })
        .parse(req.body);
      const id = room(req);
      const { state: s, seq } = await latest(db, id, cycle);
      const i = innings === s.current.innings ? s.current : s.first;
      if (!i?.legal) fail(409, "Wait for the first legal delivery");
      const complete = finished(i) || !!s.result;
      const key = [id, s.cycle, innings, Math.floor(i.legal / 6), complete, s.result].join("/");
      const existing = cache.get(key);
      if (existing) return { ...existing, cached: true };
      if (busy || Date.now() - last < 4000)
        fail(429, "Another brief is running. Try again shortly.");
      busy = true;
      try {
        const pending = await db.query(
          "SELECT 1 FROM balls WHERE line IS NULL AND lease<>'infinity' AND (body->>'at')::bigint>$1 LIMIT 1",
          [Date.now() - 10000],
        );
        if (pending.rowCount) fail(429, "Finishing live commentary. Retry in a moment.");
        const rows = await db.query(
          "SELECT body FROM balls WHERE match=$1 AND (body->>'cycle')::int=$2 AND (body->>'innings')::int=$3 AND seq<=$4 ORDER BY seq",
          [id, s.cycle, innings, seq],
        );
        const choices = angles(
          i,
          rows.rows.map((r) => r.body),
        );
        if (!choices.length) fail(409, "No verified events yet");
        last = Date.now();
        const pick = await model(
          "insights",
          "Choose the most influential cricket storyline using only these innings facts.",
          choices.map((c) => ({ angle: c.key, fact: c.text })),
          choices.map((c) => c.key),
        ).catch(() => fail(503, "Model unavailable"));
        const lead = choices.find((c) => c.key === pick);
        if (!lead) fail(503, "Invalid model selection");
        const b = lead.event;
        const situation =
          s.first && innings === 1
            ? "First innings total " + i.runs + "."
            : s.result ||
              (s.first
                ? s.first.runs +
                  1 -
                  s.current.runs +
                  " needed from " +
                  (120 - s.current.legal) +
                  " balls."
                : complete
                  ? "Target " + (i.runs + 1)
                  : "First innings in progress.");
        const value = {
          seq,
          cycle: s.cycle,
          innings,
          complete,
          result: s.result,
          team: teams[s.sides[innings - 1]],
          situation,
          score: i.runs + "/" + i.wickets,
          angle: pick,
          highlights: [lead, ...choices.filter((c) => c !== lead)].map((c) => c.text),
          turning: {
            seq: b.seq,
            overs: b.overs,
            text:
              b.bowler +
              " to " +
              b.batter +
              " · " +
              (b.wicket ? "wicket" : b.runs + " added") +
              " · " +
              (b.score - b.runs) +
              "/" +
              (b.wickets - Number(b.wicket)) +
              " → " +
              b.score +
              "/" +
              b.wickets,
          },
          report:
            s.result && s.first
              ? teams[s.sides[0]] +
                " " +
                s.first.runs +
                "/" +
                s.first.wickets +
                " · " +
                teams[s.sides[1]] +
                " " +
                s.current.runs +
                "/" +
                s.current.wickets +
                ". " +
                s.result
              : "",
        };
        if (cache.size >= 160) cache.delete(cache.keys().next().value as string);
        cache.set(key, value);
        return { ...value, cached: false };
      } finally {
        busy = false;
      }
    },
  );
}
