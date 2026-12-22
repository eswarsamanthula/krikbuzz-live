import type { FastifyInstance } from "fastify";
import * as push from "web-push";
import { z } from "zod";
import type { Ball } from "../shared/engine";
import { fail, user } from "./auth";
import type { DB } from "./db";
import { room } from "./fixtures";
export function approved(s: string) {
  try {
    const u = new URL(s);
    return (
      !u.username &&
      !u.password &&
      !u.port &&
      u.protocol === "https:" &&
      ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"].includes(
        u.hostname,
      )
    );
  } catch {
    return false;
  }
}
const subscription = z.object({
  endpoint: z.string().max(1800).refine(approved),
  keys: z.object({
    auth: z.string().regex(/^[\w-]{22}$/),
    p256dh: z.string().regex(/^[\w-]{87}$/),
  }),
});
export function alerts(api: FastifyInstance, db: DB) {
  const {
    VAPID_PUBLIC_KEY: publicKey,
    VAPID_PRIVATE_KEY: privateKey,
    VAPID_SUBJECT: subject,
  } = process.env;
  const enabled = publicKey && privateKey && subject;
  const path = "/api/matches/:id/alerts";
  api.get(path, async () => ({ publicKey: enabled ? publicKey : null }));
  api.post(path, { config: { rateLimit: { max: 10, timeWindow: 60000 } } }, async (req) => {
    const fan = await user(req, db);
    if (!enabled) fail(503, "Alerts disabled");
    const { action, device } = z
      .object({ action: z.enum(["status", "enable", "disable"]), device: subscription })
      .parse(req.body);
    const params = [room(req), device.endpoint, fan.id];
    if (action === "enable")
      await db.query(
        "INSERT INTO wicket_alerts(match,endpoint,fan,keys) VALUES($1,$2,$3,$4) ON CONFLICT(match,endpoint) DO UPDATE SET fan=$3,keys=$4",
        [...params, device.keys],
      );
    if (action === "disable")
      await db.query("DELETE FROM wicket_alerts WHERE match=$1 AND endpoint=$2 AND fan=$3", params);
    return {
      active: !!(
        await db.query(
          "SELECT 1 FROM wicket_alerts WHERE match=$1 AND endpoint=$2 AND fan=$3",
          params,
        )
      ).rowCount,
    };
  });
  return async (b: Ball) => {
    if (!b.wicket || !publicKey || !privateKey || !subject) return;
    const { rows } = await db.query("SELECT endpoint,keys FROM wicket_alerts WHERE match=$1", [
      b.matchId,
    ]);
    const payload = JSON.stringify({
      room: b.matchId,
      seq: b.seq,
      text: b.batter + " out · " + b.score + "/" + b.wickets + " in " + b.overs + " overs",
    });
    for (let n = 0; n < rows.length; n += 4)
      await Promise.all(
        rows.slice(n, n + 4).map(async (device) => {
          if (!approved(device.endpoint)) return;
          try {
            await push.sendNotification(device, payload, {
              TTL: 60,
              timeout: 4000,
              vapidDetails: { publicKey, privateKey, subject },
            });
          } catch (e) {
            if ([404, 410].includes((e as { statusCode: number }).statusCode))
              await db.query("DELETE FROM wicket_alerts WHERE endpoint=$1", [device.endpoint]);
          }
        }),
      );
  };
}
