import { ArrowUpRight, Radio, Search } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { notation, rate, type State, squads, teams } from "../shared/engine";
import { leagueStats } from "../shared/stats";
import { connect } from "./connect";
import { Leaders, Profile, StarButton, useSaved } from "./extras";

const steps = [
  [
    "Follow a T20",
    "Open a live card. The league plays continuously with simulated teams, even between visits.",
  ],
  [
    "Watch the next ball",
    "The Live indicator tracks the WebSocket connection. The over strip shows each delivery. Reconnecting retrieves missed balls.",
  ],
  [
    "Read the commentary",
    "An AI badge marks a model-selected line. Unbadged updates report the recorded delivery.",
  ],
  [
    "Ask the Match",
    "Open Ask for innings questions. Sign in for a match brief when AI is available.",
  ],
  [
    "Predict the next over",
    "Sign in and choose a runs range before the over starts. Picks lock at the start of play.",
  ],
  [
    "Check the leaderboard",
    "Open Standings in the match to compare points after each over settles.",
  ],
  [
    "Explore the archive",
    "Real Cricket keeps historical Cricsheet results separate from the simulated league. Open Completed to see whether an archive is available.",
  ],
];
function Guide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, go] = useState(0);
  return (
    <>
      <button
        className="guide-link"
        type="button"
        onClick={() => {
          go(0);
          dialog.current?.showModal();
        }}
      >
        Quick tour ↗
      </button>
      <dialog ref={dialog} className="guide" aria-labelledby="guide-title">
        <small>
          GUIDE · {step + 1} / {steps.length}
        </small>
        <h2 id="guide-title" aria-live="polite">
          {steps[step][0]}
        </h2>
        <p>{steps[step][1]}</p>
        <div>
          <button type="button" onClick={() => dialog.current?.close()}>
            Skip tour
          </button>
          <button type="button" disabled={!step} onClick={() => go(step - 1)}>
            Back
          </button>
          <button
            className="action"
            type="button"
            onClick={() => (step === steps.length - 1 ? dialog.current?.close() : go(step + 1))}
          >
            {step === steps.length - 1 ? "Done" : "Next"}
          </button>
        </div>
      </dialog>
    </>
  );
}
export const pages = [
  "Home",
  "Matches",
  "Schedule",
  "Results",
  "Series",
  "Teams",
  "Players",
  "Standings",
  "My Predictions",
  "Profile",
];
export const slug = (p: string) => p.toLowerCase().replaceAll(" ", "-");
export type Game = {
  waiting?: boolean;
  updated?: number;
  savedOffline?: boolean;
  id: string;
  state: State;
  starts: number;
  seq: number;
  repeating: boolean;
  archive?: number;
  commentaryEnabled: boolean;
};
type Result = { match: string; cycle: number; ended: string; state: State; sides: number[] };
const day = (ms: number) =>
  new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const time = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const codes = ["KK", "PL", "GM", "JS", "SS", "IA"];
export function Crest({ id }: { id: number }) {
  return (
    <span aria-hidden className={"crest c" + id}>
      {codes[id]}
    </span>
  );
}
export const link = (m: Game) => "#/match/" + m.id + (m.archive ? "/" + m.archive : "");
function status(m: Game) {
  return m.state.result ? "Completed" : m.waiting || m.starts > Date.now() ? "Upcoming" : "Live";
}
function Card({ game: m, featured = false }: { game: Game; featured?: boolean }) {
  const s = m.state,
    i = s.current,
    stage = status(m),
    scheduled = stage === "Upcoming";
  return (
    <div className="fixture">
      <StarButton
        item={link(m)}
        label={
          s.sides.map((side) => teams[side]).join(" vs ") +
          (m.archive && m.archive > 1 ? " · Round " + m.archive : "")
        }
      />
      <a className={featured ? "game feature" : "game"} href={link(m)}>
        <div className="cardtop">
          <small className={stage === "Live" ? "liveflag" : ""}>
            {stage === "Live" && <Radio size={14} />}
            {stage.toUpperCase()}
          </small>
          <small>
            {stage === "Live" && m.updated
              ? "Updated " + new Date(m.updated).toLocaleTimeString("en-GB")
              : m.archive && m.archive > 1
                ? "Round " + m.archive
                : "Krikbuzz T20"}
          </small>
          <ArrowUpRight size={18} />
        </div>
        {s.sides.map((id, k) => {
          const inn = k + 1 === i.innings ? i : s.first;
          return (
            <div key={id} className="side">
              <Crest id={id} />
              <b>{teams[id]}</b>
              <span>
                {scheduled ? (
                  ""
                ) : inn ? (
                  <>
                    {inn.runs}/{inn.wickets} <em>({notation(inn.legal)})</em>
                  </>
                ) : (
                  "Yet to bat"
                )}
              </span>
            </div>
          );
        })}
        <div className="outcome">
          {stage === "Live" && i.free && "Free hit · "}
          {s.result ||
            (scheduled
              ? m.waiting
                ? "Waiting for the previous fixture"
                : day(m.starts) + " · " + time(m.starts)
              : s.first
                ? "Need " + (s.first.runs + 1 - i.runs) + " from " + (120 - i.legal) + " balls"
                : "First innings · CRR " + rate(i.runs, i.legal))}
        </div>
      </a>
    </div>
  );
}

async function read(path: string, token = "") {
  const res = await fetch("/api/" + path, {
    headers: token ? { Authorization: "Bearer " + token } : {},
  });
  if (!res.ok) throw Error("Could not refresh the scorebook.");
  return res.json();
}
type Ticket = {
  match: string;
  cycle: number;
  innings: number;
  ordinal: number;
  points: number;
  bucket: string;
  status: string;
};
export function Directory({
  page,
  session,
  signin,
}: {
  page: string;
  session?: { token: string; user: { name: string; role: string } };
  signin: ReactNode;
}) {
  const [offline, saveOffline] = useState(false);
  const [games, set] = useState<Game[]>([]),
    [results, history] = useState<Result[]>([]),
    [error, warn] = useState(""),
    [query, search] = useState(""),
    [date, choose] = useState(""),
    [tickets, save] = useState<Ticket[]>([]),
    [filter, filterBy] = useState("");
  const token = session?.token ?? "";
  useEffect(() => {
    let dead = false;
    const sockets = new Map<string, () => void>();
    let running = false,
      again = false;
    async function sync() {
      if (dead) return;
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        const [list, record] = await Promise.all([read("matches"), read("results")]);
        if (dead) return;
        saveOffline(!!list.savedOffline);
        const rows: Game[] = list.matches;
        set((old) => rows.map((g) => old.find((x) => x.id === g.id && x.seq > g.seq) ?? g));
        if (["home", "matches", "schedule"].includes(page)) {
          const ids = new Set(
            rows.filter((g) => status(g) === "Live" || g.repeating).map((g) => g.id),
          );
          for (const [id, stop] of sockets)
            if (!ids.has(id)) {
              stop();
              sockets.delete(id);
            }
          for (const g of rows)
            if (ids.has(g.id) && !sockets.has(g.id)) {
              sockets.set(
                g.id,
                connect(
                  g.id,
                  g.seq,
                  (e) => {
                    if (e.type === "ball") void sync();
                  },
                  () => {},
                ),
              );
            }
        }
        history(record.results);
        warn("");
        if (token && ["profile", "my-predictions"].includes(page)) {
          const picks = await Promise.all(
            list.matches.map((m: Game) => read("matches/" + m.id + "/predictions", token)),
          );
          if (!dead) save(picks.flatMap((x) => x.picks));
        }
      } catch {
        if (!dead) warn("Could not refresh. Retrying automatically.");
      } finally {
        running = false;
        if (again) {
          again = false;
          void sync();
        }
      }
    }
    void sync();
    const timer = setInterval(sync, 6000);
    return () => {
      dead = true;
      for (const stop of sockets.values()) stop();
      clearInterval(timer);
    };
  }, [page, token]);
  const archive = results.map((r) => ({
    id: r.match,
    state: r.state,
    starts: Date.parse(r.ended),
    archive: r.cycle,
    seq: 0,
    repeating: false,
    commentaryEnabled: true,
  }));
  const all = [
    ...games.filter(
      (m) => !m.state.result || (!m.repeating && !archive.some((r) => r.id === m.id)),
    ),
    ...archive,
  ];
  const title = pages.find((p) => slug(p) === page);
  const { table: board, players: profiles } = leagueStats(results);
  const saved = useSaved();
  const [favorites, only] = useState(false);
  const lookup = (
    <label className="lookup">
      <Search size={18} />
      <input
        aria-label="Search teams, players or matches"
        placeholder="Search teams, players or matches"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
    </label>
  );
  const matches = (v: string) => v.toLowerCase().includes(query.trim().toLowerCase());
  const stamp = (m: Game) => day(m.repeating ? Date.now() : m.starts);
  const days = Array.from(new Set(all.map(stamp))).sort((a, b) => Date.parse(a) - Date.parse(b));
  const visible = all.filter(
    (m) =>
      (!favorites || saved.has(link(m)) || m.state.sides.some((id) => saved.has("team" + id))) &&
      (!filter || filter === status(m)) &&
      (!date || stamp(m) === date) &&
      matches([m.id, ...m.state.sides.flatMap((id) => [teams[id], ...squads[id]])].join(" ")),
  );
  const sections =
    page === "schedule"
      ? ["Upcoming"]
      : page === "results"
        ? ["Completed"]
        : ["Live", "Upcoming", "Completed"];
  const account = page === "profile" || page === "my-predictions";
  return (
    <main className="wrap directory">
      {offline && <p role="status">Offline · Showing last saved fixtures</p>}
      <div className="mast">
        <div>
          <small>KRIKBUZZ T20 LEAGUE</small>
          {page === "home" && <Guide />}
          <h1>{page === "home" ? "Match centre" : (title ?? "Page unavailable")}</h1>
        </div>
        {!account && page !== "standings" && lookup}
      </div>
      {error && <p role="alert">{error}</p>}
      {!title ? (
        <a href="#/home">Return home</a>
      ) : !games.length ? (
        <p className="skeleton" role="status">
          Opening the scorebook…
        </p>
      ) : account ? (
        !session ? (
          <section className="ticket">
            <h2>Keep track of your picks</h2>
            <p>Sign in to see your account and predictions.</p>
            {signin}
          </section>
        ) : (
          <>
            <h2>
              {session.user.name} · {session.user.role}
            </h2>
            <p>
              {tickets.length} recent picks · {tickets.reduce((n, t) => n + (t.points ?? 0), 0)}{" "}
              points
            </p>
            {tickets.map((t) => {
              const m = games.find((x) => x.id === t.match);
              return (
                <a
                  className="receipt"
                  key={[t.match, t.cycle, t.innings, t.ordinal].join("-")}
                  href={
                    "#/match/" +
                    t.match +
                    (m &&
                    m.state.cycle !== t.cycle &&
                    results.some((r) => r.match === t.match && r.cycle === t.cycle)
                      ? "/" + t.cycle
                      : "")
                  }
                >
                  {m?.state.sides.map((id) => teams[id]).join(" vs ") ?? "Past fixture"} · Round{" "}
                  {t.cycle} · Innings {t.innings} · Over {t.ordinal} · {t.bucket} runs · {t.status}{" "}
                  {t.points}
                </a>
              );
            })}
            {!tickets.length && (
              <a href="#/matches">Choose a live match to make your first prediction →</a>
            )}
          </>
        )
      ) : page === "standings" ? (
        <>
          <h2>Krikbuzz T20 League</h2>
          <p>Last five from newest · W win, L loss, T tie</p>
          <p>Latest {results.length} completed games · 2 points per win, 1 per tie</p>
          <table className="ranking">
            <thead>
              <tr>
                {["Club", "P", "W", "L", "T", "NRR", "Form", "Pts"].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {board.map((b) => (
                <tr key={b.id}>
                  <td>{b.name}</td>
                  <td>{b.played}</td>
                  <td>{b.won}</td>
                  <td>{b.played - b.won - b.tied}</td>
                  <td>{b.tied}</td>
                  <td>{b.nrr?.toFixed(2) ?? "—"}</td>
                  <td>{b.form || "—"}</td>
                  <td>
                    <b>{b.points}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Leaders players={profiles} />
          <a href="#/results">View results →</a>
        </>
      ) : page === "teams" || page === "players" ? (
        <>
          <p>Player totals from the latest {results.length} completed games.</p>
          <div className="cards">
            {teams.map((name, id) => {
              const players = squads[id].filter((n) => matches(name + " " + n));
              if (!players.length) return null;
              const rounds = results
                .filter((r) => r.sides.includes(id))
                .flatMap((r) => [r.state.first, r.state.current]);
              const fixture = games.find((m) => m.state.sides.includes(id) && !m.state.result);
              return (
                <section className="club" key={name}>
                  <StarButton item={"team" + id} label={name} />
                  <h2>
                    <Crest id={id} /> {name}
                  </h2>
                  {page === "teams" ? (
                    <p>{players.join(" · ")}</p>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>Player</th>
                          <th>Runs</th>
                          <th>SR</th>
                          <th>W</th>
                        </tr>
                      </thead>
                      <tbody>
                        {players.map((n) => {
                          const bat = rounds.flatMap(
                            (i) => i?.bat.filter((b) => b.name === n) ?? [],
                          );
                          const runs = bat.reduce((s, b) => s + b.runs, 0),
                            balls = bat.reduce((s, b) => s + b.balls, 0);
                          return (
                            <tr key={n}>
                              <td>
                                <Profile
                                  player={
                                    profiles.find((x) => x.name === n) as (typeof profiles)[number]
                                  }
                                />
                              </td>
                              <td>{runs}</td>
                              <td>{balls ? ((runs * 100) / balls).toFixed(1) : "—"}</td>
                              <td>
                                {rounds.reduce(
                                  (s, i) => s + (i?.bowl.find((b) => b.name === n)?.wickets ?? 0),
                                  0,
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                  {fixture && <a href={link(fixture)}>View match →</a>}
                </section>
              );
            })}
          </div>
          {!teams.some((t, id) => squads[id].some((p) => matches(t + " " + p))) && (
            <p>No players or clubs match this search.</p>
          )}
        </>
      ) : (
        <>
          {page === "series" && (
            <section className="series">
              <h2>Krikbuzz T20 League</h2>
              <p>
                Six clubs · 20 overs per side · Continuous exhibition rounds and scheduled games
              </p>
              <a href="#/standings">Points table →</a>
            </section>
          )}
          <div className="days">
            <button type="button" aria-pressed={favorites} onClick={() => only(!favorites)}>
              ★ Favorites
            </button>
            <select
              className="date-choice"
              aria-label="Filter by date"
              value={date}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All dates</option>
              {days.map((d) => (
                <option key={d} value={d}>
                  {d === day(Date.now()) ? "Today" : d.slice(0, -5)}
                </option>
              ))}
            </select>
            {["", ...days].map((d) => (
              <button type="button" key={d} aria-pressed={date === d} onClick={() => choose(d)}>
                {!d ? "All dates" : d === day(Date.now()) ? "Today" : d.slice(0, -5)}
              </button>
            ))}
            {sections.length > 1 && (
              <select
                aria-label="Filter by status"
                value={filter}
                onChange={(e) => filterBy(e.target.value)}
              >
                <option value="">All matches</option>
                {sections.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>
          {sections.map((section) => {
            const subset = visible.filter((m) => status(m) === section);
            if (!subset.length) return null;
            const focus = section === "Live" && page === "home";
            return (
              <section key={section} className={focus ? "live-section" : undefined}>
                <h2>
                  {section === "Completed" ? "Results" : section + " matches"}{" "}
                  <small>{subset.length}</small>
                  {focus && subset.length > 1 && (
                    <span className="carousel-controls">
                      {[-1, 1].map((dir) => (
                        <button
                          key={dir}
                          type="button"
                          aria-label={dir < 0 ? "Previous live match" : "Next live match"}
                          onClick={(e) => {
                            const row = e.currentTarget
                              .closest("section")
                              ?.querySelector(".spotlight");
                            if (row)
                              row.scrollBy({
                                left:
                                  dir *
                                  ((row.firstElementChild?.getBoundingClientRect().width ?? 0) +
                                    16),
                              });
                          }}
                        >
                          {dir < 0 ? "←" : "→"}
                        </button>
                      ))}
                    </span>
                  )}
                </h2>
                <div className={"cards" + (focus ? " spotlight" : "")}>
                  {(page === "home" && section === "Completed" ? subset.slice(0, 3) : subset).map(
                    (m, k) => (
                      <Card key={link(m)} game={m} featured={focus && k === 0} />
                    ),
                  )}
                </div>
                {page === "home" && section === "Completed" && (
                  <a className="receipt" href="#/results">
                    All results →
                  </a>
                )}
              </section>
            );
          })}
          {!visible.some((m) => sections.includes(status(m))) && (
            <p role="status">No matching fixtures. Try another date or team.</p>
          )}
        </>
      )}
      {page === "home" && (
        <details className="about">
          <summary>About Krikbuzz</summary>
          <p>
            Krikbuzz is a cricket scorebook for following a simulated T20 league, predicting overs
            and exploring historical results. React displays deliveries sent by a Node.js server
            over WebSockets and stored in PostgreSQL.
          </p>
          <p>
            AI selects commentary and match highlights from verified options and matches questions
            to innings statistics. Free service limits can pause AI or delay startup. The simulation
            does not represent real teams or scores.
          </p>
          <p>
            <a href="#/real">Real Cricket</a> can display separate historical results derived from{" "}
            <a href="https://cricsheet.org/">Cricsheet</a> under the ODC Attribution License. Live
            provider coverage may be disabled.
          </p>
        </details>
      )}
    </main>
  );
}
