import { useEffect, useState } from "react";
import type { Feed, RealGame, Stage } from "../shared/real";

function Source({ feed: f }: { feed: Feed }) {
  return (
    <p className="source-note">
      <a
        href={
          f.source === "Cricsheet" ? "https://cricsheet.org/downloads/" : "https://cricketdata.org/"
        }
      >
        {f.source}
      </a>{" "}
      · {f.updated ? "Last fetched " + new Date(f.updated).toLocaleString() : "No update"} ·{" "}
      {f.source === "Cricsheet" && !f.updated ? (
        "Historical archive."
      ) : f.source === "Cricsheet" ? (
        <>
          Historical results. Derived from Cricsheet under the{" "}
          <a href="https://opendatacommons.org/licenses/by/1-0/">ODC Attribution License</a>.
        </>
      ) : f.updated ? (
        "Delayed scores · Provider delay plus up to 30 minutes of caching."
      ) : (
        "Updates unavailable."
      )}{" "}
      {!f.message?.startsWith("Historical results remain") && f.message}
    </p>
  );
}
function Details({ game: g }: { game: RealGame }) {
  return (
    <section className="club">
      <small>
        {g.date} · {g.stage}
      </small>
      <h2>{g.teams.join(" vs ")}</h2>
      <p>
        {g.competition} {g.venue}
      </p>
      {g.scores?.some(Boolean) &&
        g.teams.map((t, k) => (
          <div key={t}>
            {t} {g.scores?.[k]}
          </div>
        ))}
      {g.innings?.length ? (
        <>
          <table>
            <thead>
              <tr>
                <th>Innings</th>
                <th>Score</th>
                <th>Overs</th>
              </tr>
            </thead>
            <tbody>
              {g.innings.map((i, k) => (
                <tr key={i.team + String(k + 1)}>
                  <td>{i.team}</td>
                  <td>
                    {i.runs}/{i.wickets}
                  </td>
                  <td>{i.overs}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Totals calculated from Cricsheet deliveries. Overs count legal balls.</p>
        </>
      ) : null}
      <b>{g.result}</b>
    </section>
  );
}
export function Real({ id }: { id: string }) {
  const [feeds, set] = useState<Feed[]>([]),
    [error, warn] = useState(false),
    [tab, change] = useState<Stage>("Completed"),
    [competition, filter] = useState(""),
    [query, search] = useState("");
  useEffect(() => {
    const c = new AbortController();
    async function sync() {
      try {
        const r = await fetch("/api/real", { signal: c.signal });
        if (!r.ok) throw Error();
        set((await r.json()).feeds);
        warn(false);
      } catch {
        if (!c.signal.aborted) warn(true);
      }
    }
    void sync();
    const timer = setInterval(sync, 60000);
    return () => {
      c.abort();
      clearInterval(timer);
    };
  }, []);
  const active = feeds.flatMap((f) => f.games.map((g) => ({ g, f })));
  const provider = feeds.find((f) => f.source === "CricketData");
  const archive = active.filter(({ f }) => f.source === "Cricsheet").length;
  const disabled =
    provider?.message?.startsWith("Historical results remain") || (!provider && archive > 0);
  const unavailable = error || (!disabled && !!provider?.message && !provider.games.length);
  const filtered = !!query.trim() || !!competition;
  const competitions = Array.from(
    new Set(active.map(({ g }) => g.competition).filter((c): c is string => !!c)),
  ).sort();
  const selected = active.find((x) => x.g.id === id);
  const games = active.filter(
    ({ g }) =>
      g.stage === tab &&
      (!competition || competition === g.competition) &&
      [...g.teams, g.competition].join(" ").toLowerCase().includes(query.toLowerCase().trim()),
  );
  if (tab === "Upcoming") games.sort((a, b) => a.g.date.localeCompare(b.g.date));
  return (
    <main className="wrap directory real">
      <div className="mast">
        <div>
          <small>INTERNATIONAL & DOMESTIC</small>
          <h1>Real Cricket</h1>
        </div>
        {!id && (
          <input
            type="search"
            aria-label="Search real matches"
            placeholder="Search teams or competitions"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        )}
      </div>
      {error && (
        <p role="alert">Real data unavailable. Live listings paused. Retrying automatically.</p>
      )}
      {!feeds.length && !error ? (
        <section aria-label="Loading matches" className="cards" role="status">
          <p className="skeleton">Loading sources…</p>
          <div aria-hidden="true" className="skeleton" />
          <div aria-hidden="true" className="skeleton" />
        </section>
      ) : id ? (
        <>
          <a href="#/real">← All real matches</a>
          {selected && (!error || selected.g.stage === "Completed") ? (
            <>
              <Source feed={selected.f} />
              <Details game={selected.g} />
            </>
          ) : (
            <p>This match is outside the available feed.</p>
          )}
        </>
      ) : (
        <>
          <div className="days">
            {(["Live", "Upcoming", "Completed"] as const).map((t) => (
              <button key={t} type="button" aria-pressed={t === tab} onClick={() => change(t)}>
                {t}
              </button>
            ))}
            <select
              aria-label="Competition"
              value={competition}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All competitions</option>
              {competitions.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="feed-status">
            <b>
              {disabled
                ? "Live feed disabled"
                : unavailable
                  ? "Provider unavailable"
                  : provider?.updated
                    ? "Delayed feed"
                    : "Awaiting provider update"}
            </b>
            {archive > 0 && (
              <button
                type="button"
                onClick={() => {
                  change("Completed");
                  search("");
                  filter("");
                }}
              >
                Browse archive · {archive} ↗
              </button>
            )}
          </div>
          {feeds
            .filter((f) => tab === "Completed" || f.source === "CricketData")
            .map((f) => (
              <Source key={f.source} feed={f} />
            ))}
          {(error && tab !== "Completed") || !games.length ? (
            <section className="empty-feed" aria-live="polite">
              <small>REAL CRICKET · {tab.toUpperCase()}</small>
              <h2>
                {tab !== "Completed" && disabled
                  ? "Live coverage is off"
                  : unavailable && (tab !== "Completed" || !archive)
                    ? "Scores temporarily unavailable"
                    : tab === "Completed" && disabled && !archive
                      ? "No archive loaded yet"
                      : filtered
                        ? "No matches fit your filters"
                        : tab === "Live"
                          ? "No matches in play"
                          : tab === "Upcoming"
                            ? "No fixtures scheduled"
                            : "No completed matches available"}
              </h2>
              <p>
                {tab !== "Completed" && disabled
                  ? "Live and upcoming scores are disabled here. You can follow ball-by-ball play in the simulated league."
                  : disabled && !archive
                    ? "There are no historical matches here yet. Follow the simulated league for live scores and predictions."
                    : unavailable && !games.length
                      ? "The match centre checks again every minute."
                      : filtered
                        ? "Try another competition or clear your search."
                        : "Check another match list or follow a simulated T20."}
              </p>
              {filtered && (
                <button
                  type="button"
                  onClick={() => {
                    search("");
                    filter("");
                  }}
                >
                  Clear filters
                </button>
              )}
              {archive > 0 && tab !== "Completed" && (
                <button
                  type="button"
                  className="action"
                  onClick={() => {
                    change("Completed");
                    search("");
                    filter("");
                  }}
                >
                  Explore past matches
                </button>
              )}
              <a href="#/home">Follow simulated T20 ↗</a>
            </section>
          ) : (
            <div className="cards">
              {games.map(({ g, f }) => (
                <a className="game" href={"#/real/" + g.id} key={g.id}>
                  <small>
                    {g.date} · {f.source}
                  </small>
                  <b>{g.competition}</b>
                  {g.teams.map((t, k) => (
                    <div className="side" key={t}>
                      <b>{t}</b>
                      <span>
                        {g.scores?.[k] ??
                          g.innings
                            ?.filter((i) => i.team === t)
                            .map((i) => i.runs + "/" + i.wickets)
                            .join(" & ")}
                      </span>
                    </div>
                  ))}
                  <div className="outcome">{g.result || g.stage} ↗</div>
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
