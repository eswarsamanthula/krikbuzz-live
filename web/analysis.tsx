import { useEffect, useState } from "react";
import { type Ball, notation, rate, type State, squads, teams } from "../shared/engine";
import { Crest } from "./league";
export function Info({ state, starts }: { state: State; starts: number }) {
  const [record, set] = useState<string>("Loading results…");
  const [a, b] = state.sides;
  useEffect(() => {
    let active = true;
    fetch("/api/results")
      .then((r) => r.json())
      .then(({ results }: { results: { sides: number[]; state: State }[] }) => {
        const group = results.filter((r) => r.sides.includes(a) && r.sides.includes(b));
        const wins = (id: number) =>
          group.filter((r) => r.state.result.startsWith(teams[id])).length;
        if (active)
          set(
            group.length
              ? teams[a] +
                  " " +
                  wins(a) +
                  " – " +
                  wins(b) +
                  " " +
                  teams[b] +
                  " · " +
                  (group.length - wins(a) - wins(b)) +
                  " tied"
              : "No completed meetings.",
          );
      })
      .catch(() => {
        if (active) set("Results unavailable.");
      });
    return () => {
      active = false;
    };
  }, [a, b]);
  return (
    <>
      <p>Krikbuzz T20 League · Simulated fixture · {new Date(starts).toLocaleString()}</p>
      <h3>Toss</h3>
      <p>{teams[a]} chose to bat first.</p>
      <h3>Head to head</h3>
      <p>Within the last 100 league results</p>
      <b>{record}</b>
      <div className="lineups">
        {state.sides.map((id) => (
          <section key={id}>
            <h3>
              <Crest id={id} /> {teams[id]}
            </h3>
            {squads[id].map((name, k) => (
              <div className="receipt" key={name}>
                {k + 1}. {name}
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
export function Analysis({ state, balls }: { state: State; balls: Ball[] }) {
  return (
    <>
      {[state.current, ...(state.first ? [state.first] : [])].map((i) => {
        const events = balls.filter((b) => b.cycle === state.cycle && b.innings === i.innings);
        const wickets = events.filter((b) => b.wicket);
        const totals = i.overs.map((_, k) => i.overs.slice(0, k + 1).reduce((a, b) => a + b, 0));
        const end = i.overs.length;
        const peak = Math.max(1, ...i.overs);
        const completed = Math.floor(i.legal / 6);
        const recent = i.overs.slice(Math.max(0, completed - 5), completed);
        return (
          <section key={i.innings}>
            <h3>
              {teams[state.sides[i.innings - 1]]} · {i.runs}/{i.wickets}
            </h3>
            <p>
              {i.bat.reduce((s, p) => s + p.fours + p.sixes, 0)} boundaries ·{" "}
              {Object.values(i.extras).reduce((s, v) => s + v, 0)} extras
            </p>
            {!events.length ? (
              <p>Waiting for the first delivery.</p>
            ) : (
              <>
                <h3>Momentum</h3>
                <p>
                  Runs by over · Last {recent.length} complete overs yielded{" "}
                  {recent.reduce((s, n) => s + n, 0)} runs
                </p>
                <div className="bars">
                  {i.overs.map((runs, k) => (
                    <div
                      key={totals.slice(0, k + 1).join("-")}
                      title={"Over " + (k + 1) + ": " + runs}
                    >
                      <b>{runs}</b>
                      <div style={{ height: Math.max(2, (80 * runs) / peak) }} />
                      <small>{k + 1}</small>
                    </div>
                  ))}
                </div>
                <h3>Run rate</h3>
                <svg
                  viewBox="0 0 320 90"
                  role="img"
                  aria-label="Cumulative run rate by over, listed below"
                >
                  <title>Runs per six legal balls</title>
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    points={
                      "4,85 " +
                      totals
                        .map((v, k) => {
                          const legal = Math.min(i.legal, 6 * (k + 1));
                          return (
                            4 +
                            ((k + 1) * 310) / end +
                            "," +
                            (85 -
                              ((legal ? Number(rate(v, legal)) : 0) * 75) /
                                Math.max(
                                  1,
                                  ...totals.map(
                                    (x, j) => Number(rate(x, Math.min(i.legal, (j + 1) * 6))) || 0,
                                  ),
                                ))
                          );
                        })
                        .join(" ")
                    }
                  />
                </svg>
                <table>
                  <thead>
                    <tr>
                      <th>Over</th>
                      <th>Runs</th>
                      <th>Total</th>
                      <th>CRR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.map((v, k) => (
                      <tr key={totals.slice(0, k + 1).join("-")}>
                        <td>
                          <details>
                            <summary>{notation(Math.min(i.legal, (k + 1) * 6))}</summary>
                            {events
                              .filter((b) => b.over === k + 1)
                              .map((b) => (
                                <div key={b.seq}>
                                  {b.wicket ? "W" : (b.extra ?? b.runs)} · {b.batter}
                                </div>
                              ))}
                          </details>
                        </td>
                        <td>{i.overs[k]}</td>
                        <td>{v}</td>
                        <td>{rate(v, Math.min(i.legal, (k + 1) * 6))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <h3>Partnerships & wickets</h3>
                {[...wickets, ...(i.wickets < 10 && !events.at(-1)?.wicket ? [null] : [])].map(
                  (b, k) => {
                    const before = wickets[k - 1];
                    const pair = events.filter(
                      (x) => x.seq > (before?.seq ?? 0) && x.seq <= (b?.seq ?? Infinity),
                    );
                    const names = new Set(i.bat.slice(0, 2).map((p) => p.name));
                    for (const w of wickets.slice(0, k)) {
                      names.delete(w.batter);
                      const incoming = i.bat[w.wickets + 1];
                      if (incoming) names.add(incoming.name);
                    }
                    return (
                      <div key={b?.seq ?? "end"} className="receipt">
                        <b>
                          {[...names].join(" & ")} · {(b?.score ?? i.runs) - (before?.score ?? 0)}{" "}
                          runs ({pair.filter((x) => x.legal).length} balls)
                        </b>
                        {b && (
                          <p>
                            {b.score}/{b.wickets} · {b.batter} out at {b.overs}
                          </p>
                        )}
                      </div>
                    );
                  },
                )}
              </>
            )}
          </section>
        );
      })}
    </>
  );
}
