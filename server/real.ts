import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Feed, RealGame, Stage } from "../shared/real";
export const folder = ".local/real";
export interface Provider {
  load(): Promise<Feed>;
}
export async function save(path: string, data: Feed) {
  await writeFile(path + ".tmp", JSON.stringify(data));
  await rename(path + ".tmp", path);
}
export async function stored(path: string, source: Feed["source"]): Promise<Feed> {
  try {
    const x = JSON.parse(await readFile(path, "utf8"));
    if (x.source === source && Array.isArray(x.games) && Number.isFinite(x.updated)) return x;
  } catch {}
  return { source, updated: null, games: [] };
}
const row = z.object({
  id: z.string().regex(/^[\w-]{1,80}$/),
  t1: z.string().min(1),
  t2: z.string().min(1),
  ms: z.string(),
  dateTimeGMT: z.string(),
  t1s: z.string().nullish(),
  t2s: z.string().nullish(),
  series: z.string().nullish(),
  status: z.string().nullish(),
});
export function decode(raw: unknown): RealGame[] {
  const input = z
    .object({ status: z.literal("success"), data: z.array(z.unknown()).max(1000) })
    .parse(raw);
  const games: RealGame[] = [];
  for (const value of input.data) {
    const item = row.safeParse(value);
    if (!item.success) continue;
    const v = item.data;
    const stage = new Map<string, Stage>([
      ["live", "Live"],
      ["fixture", "Upcoming"],
      ["result", "Completed"],
    ]).get(v.ms.toLowerCase());
    if (!stage || !/^\d{4}-\d\d-\d\d/.test(v.dateTimeGMT)) continue;
    games.push({
      id: "cd-" + v.id,
      teams: [v.t1, v.t2],
      date: v.dateTimeGMT.slice(0, 10),
      stage,
      competition: v.series ?? undefined,
      result: v.status ?? undefined,
      scores: [v.t1s ?? "", v.t2s ?? ""],
    });
  }
  if (input.data.length && !games.length) throw Error("Unsupported response");
  return games;
}
export function cricketData(
  key: string,
  dir = folder,
  request = fetch,
  clock = Date.now,
): Provider {
  const source = "CricketData",
    path = join(dir, "scores.json");
  let task: Promise<Feed> | undefined,
    next = 0;
  let data: Feed | undefined;
  async function refresh(): Promise<Feed> {
    if (!key)
      return {
        source,
        updated: null,
        games: [],
        message: "Live scores and fixtures require a server-side CricketData key.",
      };
    data ??= await stored(path, source);
    const now = clock(),
      interval = 30 * 60 * 1000;
    if (now < next || (data.updated && now - data.updated < interval)) return data;
    next = now + interval;
    try {
      await mkdir(dir, { recursive: true });
      // Reserve before outbound I/O. A restart or failed request cannot reuse this slot.
      await writeFile(join(dir, "slot-" + Math.floor(now / interval)), String(now), { flag: "wx" });
      const r = await request(
        "https://api.cricapi.com/v1/cricScore?apikey=" + encodeURIComponent(key),
        { signal: AbortSignal.timeout(5000), redirect: "error" },
      );
      if (!r.ok) throw Error();
      const games = decode(await r.json());
      data = { source, updated: clock(), games };
      await save(path, data);
    } catch {
      data = {
        ...data,
        games: data.games.filter((g) => g.stage !== "Live"),
        message: "CricketData unavailable or request limit reached. Live listings paused.",
      };
    }
    return data;
  }
  return {
    load: () =>
      (task ??= refresh().finally(() => {
        task = undefined;
      })),
  };
}
export function real(
  api: FastifyInstance,
  primary: Provider = cricketData(
    process.env.NODE_ENV === "production" ? "" : (process.env.CRICKETDATA_API_KEY?.trim() ?? ""),
  ),
) {
  const history: Provider = {
    load: async () => {
      const x = await stored(join(folder, "archive.json"), "Cricsheet");
      if (!x.updated) x.message = "No archive imported yet.";
      return x;
    },
  };
  api.get("/api/real", async () => ({
    feeds: await Promise.all(
      [primary, history].map((p, k) =>
        p.load().catch(() => ({
          source: k ? "Cricsheet" : "CricketData",
          games: [],
          updated: null,
          message: "Source unavailable.",
        })),
      ),
    ),
  }));
}
