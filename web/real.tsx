import { useEffect, useState } from "react";
import type { Feed, RealGame, Stage } from "../shared/real";

function Source({ feed: f }: { feed: Feed }) {
  return (
    <p>
      <a
        href={
          f.source === "Cricsheet" ? "https://cricsheet.org/downloads/" : "https://cricketdata.org/"
        }
      >
        {f.source}
      </a>{" "}
      · {f.updated ? "Last fetched " + new Date(f.updated).toLocaleString() : "No update"} ·{" "}
      {f.source === "Cricsheet" ? (
        <>
          Historical results. Derived from Cricsheet under the{" "}
          <a href="https://opendatacommons.org/licenses/by/1-0/">ODC Attribution License</a>.
        </>
      ) : f.updated ? (
        "Delayed scores · Provider delay plus up to 30 minutes of caching."
      ) : (
        "Updates unavailable."
      )}{" "}
      {f.message}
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
  const selected = active.find((x) => x.g.id === id);
  const games = active.filter(
    ({ g }) =>
      g.stage === tab &&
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
        <p className="skeleton">Loading sources…</p>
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
          </div>
          {feeds
            .filter((f) => tab === "Completed" || f.source === "CricketData")
            .map((f) => (
              <Source key={f.source} feed={f} />
            ))}
          {error && tab !== "Completed" ? null : !games.length ? (
            <p>No {tab.toLowerCase()} matches available for this view.</p>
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
