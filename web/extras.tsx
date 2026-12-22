import { Link2, Star } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { type Ball, rate, type State, teams } from "../shared/engine";
import { chase, type leagueStats } from "../shared/stats";

const key = "krikbuzz.likes";
function read() {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener("likes", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("likes", fn);
  };
}
export function useSaved() {
  return new Set(useSyncExternalStore(subscribe, read).split("|").filter(Boolean));
}
export function StarButton({ item, label }: { item: string; label: string }) {
  const saved = useSaved(),
    on = saved.has(item);
  const [error, warn] = useState(false);
  return (
    <button
      className="save"
      type="button"
      aria-label={"Favorite " + label}
      aria-pressed={on}
      onClick={() => {
        if (on) saved.delete(item);
        else saved.add(item);
        try {
          localStorage.setItem(key, [...saved].join("|"));
          window.dispatchEvent(new Event("likes"));
        } catch {
          warn(true);
        }
      }}
    >
      {error ? "Storage blocked" : <Star size={18} fill={on ? "currentColor" : "none"} />}
    </button>
  );
}
export function Share() {
  const [message, set] = useState("Copy link");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          set("Copied");
          setTimeout(() => set("Copy link"), 2000);
        } catch {
          window.prompt("Copy match link", location.href);
        }
      }}
    >
      <Link2 size={16} />
      {message}
    </button>
  );
}
type Player = ReturnType<typeof leagueStats>["players"][number];
export function Leaders({ players }: { players: Player[] }) {
  return (
    <div className="lineups">
      {(["runs", "wickets"] as const).map((field) => (
        <section key={field}>
          <h3>Most {field}</h3>
          {[...players]
            .sort((a, b) => b[field] - a[field])
            .slice(0, 3)
            .map((p) => (
              <div className="receipt" key={p.name}>
                {p.name} · <b>{p[field]}</b>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
export function Profile({ player: p }: { player: Player }) {
  return (
    <details className="player">
      <summary>{p.name}</summary>
      <div>
        <b>{teams[p.id]}</b>
        <p>
          {p.played} matches · High score {p.high} · {p.fours} fours · {p.sixes} sixes
        </p>
        <p>Recent scores · {p.latest.join(" / ") || "No innings"}</p>
        <p>
          {p.bowled
            ? p.wickets + " wickets · Economy " + rate(p.cost, p.bowled)
            : "No legal balls bowled"}
        </p>
      </div>
    </details>
  );
}
export function Moments({ balls, state }: { balls: Ball[]; state: State }) {
  const chance = useMemo(() => chase(state), [state]);
  const highlights = balls
    .filter((b) => b.cycle === state.cycle && (b.wicket || b.bat >= 4))
    .slice(-5)
    .reverse();
  return (
    <section>
      <small>IN THE BOOK</small>
      <h2>Key deliveries</h2>
      {chance !== null && (
        <details>
          <summary>Chase win estimate · {chance}%</summary>
          <p>
            1,000 simulated finishes from this score using the league delivery rules. Ties count
            separately from wins. No player strength adjustment.
          </p>
        </details>
      )}
      {highlights.length ? (
        highlights.map((b) => (
          <p key={b.seq}>
            <b>
              {b.innings} · {b.overs}
            </b>{" "}
            {b.batter} {b.wicket ? "out" : b.bat === 6 ? "hits six" : "hits four"} · {b.score}/
            {b.wickets}
          </p>
        ))
      ) : (
        <p>Boundaries and wickets appear here.</p>
      )}
    </section>
  );
}
