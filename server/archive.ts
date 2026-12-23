import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";
import { z } from "zod";
import type { RealGame } from "../shared/real";
import { folder, save } from "./real";

const number = z.number().int().nonnegative();
const delivery = z.object({
  runs: z.object({ total: number }),
  extras: z.object({ wides: number.optional(), noballs: number.optional() }).optional(),
  wickets: z.array(z.object({ kind: z.string() })).optional(),
});
const schema = z.object({
  info: z.object({
    teams: z.array(z.string()).length(2),
    dates: z.array(z.string()).min(1),
    venue: z.string().optional(),
    balls_per_over: number.positive(),
    event: z.object({ name: z.string() }).optional(),
    outcome: z.object({
      winner: z.string().optional(),
      result: z.string().optional(),
      method: z.string().optional(),
      by: z.record(z.string(), number).optional(),
    }),
  }),
  innings: z.array(
    z.object({
      team: z.string(),
      penalty_runs: z.object({ pre: number.optional(), post: number.optional() }).optional(),
      overs: z.array(z.object({ deliveries: z.array(delivery) })).optional(),
    }),
  ),
});
export function parseGame(id: string, value: unknown): RealGame {
  const { info, innings } = schema.parse(value),
    o = info.outcome;
  const margin = Object.entries(o.by ?? {})
    .map(([k, n]) => n + " " + k)
    .join(" ");
  const result = o.winner ? o.winner + " won" + (margin ? " by " + margin : "") : o.result;
  if (!result) throw Error("Missing outcome");
  return {
    id: "cs-" + id,
    teams: info.teams,
    date: info.dates[0],
    competition: info.event?.name,
    venue: info.venue,
    stage: "Completed",
    result: result + (o.method ? " (" + o.method + ")" : ""),
    innings: innings
      .filter((i) => i.overs?.length)
      .map((i) => {
        let runs = (i.penalty_runs?.pre ?? 0) + (i.penalty_runs?.post ?? 0),
          wickets = 0,
          balls = 0;
        for (const over of i.overs ?? [])
          for (const d of over.deliveries) {
            runs += d.runs.total;
            if (!d.extras?.wides && !d.extras?.noballs) balls++;
            wickets += d.wickets?.filter((w) => w.kind !== "retired hurt").length ?? 0;
          }
        return {
          team: i.team,
          runs,
          wickets,
          overs: Math.floor(balls / info.balls_per_over) + "." + (balls % info.balls_per_over),
        };
      }),
  };
}
export async function refresh(local = false) {
  await mkdir(folder, { recursive: true });
  const file = ".local/real.zip";
  if (!local) {
    await writeFile(folder + "/archive-slot-" + Math.floor(Date.now() / 43200000), "", {
      flag: "wx",
    });
    const r = await fetch("https://cricsheet.org/downloads/recently_played_7_json.zip", {
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw Error("Archive unavailable");
    await writeFile(file, new Uint8Array(await r.arrayBuffer()));
  }
  const zip = await readFile(file);
  if (zip.length > 16_000_000) throw Error("Oversized archive");
  let bytes = 0;
  const records = unzipSync(zip, {
    filter: (e) => {
      if (!/^\d+\.json$/.test(e.name)) return false;
      bytes += e.originalSize;
      if (bytes > 80000000) throw Error("Archive too large");
      return true;
    },
  });
  const games = Object.entries(records)
    .map(([file, body]) => parseGame(file.split(".")[0], JSON.parse(strFromU8(body))))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!games.length) throw Error("No results");
  await save(folder + "/archive.json", {
    source: "Cricsheet",
    updated: (await stat(file)).mtimeMs,
    games,
  });
  console.log(games.length, "completed games", games.at(-1)?.date, games[0].date);
}
