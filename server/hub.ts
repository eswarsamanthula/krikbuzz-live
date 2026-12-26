import type { FastifyInstance } from "fastify";
import { WebSocket, WebSocketServer } from "ws";
import type { Ball } from "../shared/engine";
import type { DB } from "./db";
import { cursor, latest } from "./feed";
export function hub(api: FastifyInstance, db: DB, origin: string) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  const alive = new WeakSet<WebSocket>();
  const rooms = new WeakMap<WebSocket, string>();
  const offsets = new Map<WebSocket, number>();
  let busy = false;
  async function poll() {
    if (busy || !offsets.size) return;
    busy = true;
    try {
      const batches = new Map<string, Promise<Ball[]>>();
      await Promise.all(
        Array.from(offsets, async ([socket, last]) => {
          if (socket.readyState !== WebSocket.OPEN) return;
          if (socket.bufferedAmount > 512000) {
            socket.terminate();
            return;
          }
          if (socket.bufferedAmount > 128000) return;
          const id = rooms.get(socket);
          const key = id + ":" + last;
          if (!batches.has(key))
            batches.set(
              key,
              db
                .query("SELECT body FROM balls WHERE match=$2 AND seq>$1 ORDER BY seq LIMIT 64", [
                  last,
                  id,
                ])
                .then((r) => r.rows.map((row) => row.body)),
            );
          for (const ball of (await batches.get(key)) ?? []) {
            if (!offsets.has(socket)) break;
            // A committed delivery may have reached this socket during the replay query.
            if (ball.seq <= (offsets.get(socket) ?? last)) continue;
            socket.send(JSON.stringify(ball));
            last = ball.seq;
            offsets.set(socket, last);
          }
        }),
      );
    } catch {
      console.error("Replay read failed");
    } finally {
      busy = false;
    }
  }
  const timer = setInterval(poll, 120);
  const heart = setInterval(() => {
    for (const s of offsets.keys()) {
      if (!alive.has(s)) s.terminate();
      else {
        alive.delete(s);
        s.ping();
      }
    }
  }, 15000);
  api.server.on("upgrade", async (req, socket, head) => {
    socket.on("error", () => socket.destroy());
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const id = url.searchParams.get("matchId");
      const last = cursor.parse(url.searchParams.get("since") ?? 0);
      if (
        url.pathname !== "/ws" ||
        !id ||
        (req.headers.origin && req.headers.origin !== origin) ||
        offsets.size >= 512 ||
        last > (await latest(db, id)).seq
      ) {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (s) => {
        rooms.set(s, id);
        offsets.set(s, last);
        alive.add(s);
        s.on("pong", () => alive.add(s));
        s.on("message", () => s.close(1008));
        s.on("error", () => s.terminate());
        s.on("close", () => offsets.delete(s));
        void poll();
      });
    } catch {
      socket.destroy();
    }
  });
  api.addHook("preClose", async () => {
    clearInterval(timer);
    clearInterval(heart);
    for (const s of offsets.keys()) s.terminate();
    wss.close();
  });
  return (event: unknown) => {
    const data = JSON.stringify(event);
    for (const s of offsets.keys())
      if (
        rooms.get(s) === ((event as { matchId?: string }).matchId ?? "demo") &&
        s.readyState === WebSocket.OPEN &&
        s.bufferedAmount < 128000
      ) {
        const ball = event as Ball;
        if (ball.type === "ball") {
          // Only fast-path contiguous deliveries. Replay owns any gaps.
          if (offsets.get(s) !== ball.seq - 1) continue;
          offsets.set(s, ball.seq);
        }
        s.send(data);
      }
  };
}
