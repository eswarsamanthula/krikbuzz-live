import { Activity, ArrowRight, Moon, Radio, Sun } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Ball, teams as clubs, notation, rate, ready, type State } from "../shared/engine";
import { Analysis, Info } from "./analysis";
import { connect } from "./connect";
import { Directory, type Game, pages, slug } from "./league";
import "./style.css";

import { Alerts } from "./alerts";
import { Briefing, Voice } from "./brief";
import { Moments, Share, StarButton } from "./extras";

import { Real } from "./real";

const tabs = ["Commentary", "Scorecard", "Predict", "Standings", "Chat", "Ask", "Analysis", "Info"];
type Session = { token: string; user: { role: string; name: string } };
type Talk = { name: string; text: string; id: string };
type PickRow = {
  cycle: number;
  innings: number;
  ordinal: number;
  bucket: string;
  status: string;
  points: number;
};
async function send(base: string, path: string, token = "", payload?: unknown) {
  const r = await fetch(path.startsWith("/") ? path : base + path, {
    method: payload ? "POST" : "GET",
    headers: {
      ...(payload ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = await r.json();
  if (!navigator.onLine || r.headers.get("X-Krikbuzz-Saved")) data.savedOffline = true;
  if (!r.ok)
    throw Error(
      r.status === 503 ? "AI unavailable. Please retry later." : (data.error ?? "Request failed"),
    );
  return data;
}
const mark = (b: Ball) =>
  b.wicket
    ? "W"
    : b.extra
      ? (b.runs > 1 ? String(b.runs) : "") +
        { wide: "Wd", noBall: "Nb", bye: "B", legBye: "Lb" }[b.extra]
      : b.runs || "•";
function App() {
  const [route, go] = useState(location.hash),
    [session, setSession] = useState<Session>(),
    [dark, toggle] = useState(false);
  useEffect(() => {
    const navigate = () => {
      go(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  return (
    <Screen
      key={route}
      route={route}
      session={session}
      setSession={setSession}
      dark={dark}
      toggle={toggle}
    />
  );
}
function Screen({
  route,
  session,
  setSession,
  dark,
  toggle,
}: {
  route: string;
  session?: Session;
  setSession: (s?: Session) => void;
  dark: boolean;
  toggle: (v: boolean) => void;
}) {
  const [, page = "home", room = "", round] = route.split("/");
  const match = page === "match" && /^[a-z]+$/.test(room);
  const archive = round ? Number(round) : undefined;
  const [previous, remember] = useState<{ cycle: number; result: string }>();
  const [starts, startAt] = useState(0),
    [fixed, freeze] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const upcoming = waiting || starts > Date.now();
  const request = useCallback(
    (path: string, token = "", payload?: unknown) =>
      send("/api/matches/" + room + "/", path, token, payload),
    [room],
  );
  const [state, setState] = useState<State>(),
    [balls, setBalls] = useState<Ball[]>([]),
    [tab, select] = useState(0),
    [status, setStatus] = useState("Connecting"),
    [dialog, login] = useState(false),
    [signup, join] = useState(false),
    [error, warn] = useState(""),
    [pending, wait] = useState(false),
    [answer, reply] = useState(""),
    [talk, chat] = useState<Talk[]>([]),
    [ranks, rank] = useState<{ cycle: number; id: string; name: string; points: number }[]>([]),
    [picks, save] = useState<PickRow[]>([]),
    [version, refresh] = useState(0);
  const token = session?.token ?? "";
  const [savedOffline, setSaved] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const cursor = useRef(0);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (dialog) modal.current?.showModal();
    else modal.current?.close();
  }, [dialog]);
  useEffect(() => {
    if (!match) return;
    let dead = false,
      close = () => {},
      requestId = 0,
      waitingNow = false;
    const reconnect = () => refresh((v) => v + 1);
    const offline = () => setStatus("Offline");
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", offline);
    let previousCycle = 0;
    async function sync() {
      const id = ++requestId;
      const m: Game = await request("/api/matches/" + room + (archive ? "?cycle=" + archive : ""));
      const tail = await request("balls?cycle=" + m.state.cycle);
      if (dead || id !== requestId || m.seq < cursor.current) return;
      startAt(m.starts);
      waitingNow = !!m.waiting;
      setWaiting(waitingNow);
      setSaved(!!m.savedOffline || !!tail.savedOffline);
      freeze(!m.repeating && !!m.state.result);
      if (!m.repeating && m.state.result) setStatus("Completed");
      else if (m.waiting || m.starts > Date.now()) setStatus("Upcoming");
      setEnabled(m.commentaryEnabled);
      setState(m.state);
      if (!archive && m.repeating && m.state.cycle > 1 && !dead) {
        const cycle = m.state.cycle - 1;
        if (previousCycle !== cycle) {
          previousCycle = cycle;
          void request("/api/matches/" + room + "?cycle=" + cycle)
            .then((old) => {
              if (!dead && previousCycle === cycle && old.state.result)
                remember({ cycle, result: old.state.result });
            })
            .catch(() => {
              previousCycle = 0;
            });
        }
      }
      setBalls(tail.balls.filter((b: Ball) => b.seq <= m.seq));
      cursor.current = m.seq;
      return m;
    }
    function start() {
      sync()
        .then((m) => {
          if (dead || !m || archive || (!m.repeating && m.state.result)) return;
          close = connect(
            room,
            cursor.current,
            (e) => {
              if (dead) return;
              if (e.type === "ball") {
                const ball = e as unknown as Ball;
                // Publish the delivery and its totals together when sync receives the snapshot.
                cursor.current = ball.seq;
                if (Date.now() - ball.at < 4000) sync().catch(() => setStatus("Stale"));
              }
              if (e.type === "commentary")
                setBalls((xs) =>
                  xs.map((b) =>
                    b.seq === e.ballSeq
                      ? {
                          ...b,
                          line: String(e.line),
                          lineSource:
                            e.lineSource === "ai" || e.lineSource === "fallback"
                              ? e.lineSource
                              : undefined,
                        }
                      : b,
                  ),
                );
              if (e.type === "chat")
                chat((xs) => [...xs.filter((m) => m.id !== e.id), e as unknown as Talk].slice(-50));
            },
            (label) => {
              if (!m.repeating && m.state.result) setStatus("Completed");
              else if (label !== "Live" && (waitingNow || m.starts > Date.now()))
                setStatus("Upcoming");
              else setStatus(label);
            },
          );
        })
        .catch(() => {
          if (!dead) {
            setStatus("Offline");
            retry = window.setTimeout(start, 4000);
          }
        });
    }
    let retry = 0;
    start();
    const timer = setInterval(() => {
      if (!dead) sync().catch(() => setStatus("Offline"));
    }, 12000);
    return () => {
      dead = true;
      clearTimeout(retry);
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", offline);
      clearInterval(timer);
      close();
    };
  }, [version, request, match, room, archive]);
  useEffect(() => {
    if (!match) return;
    let valid = true;
    request("leaderboard" + (archive ? "?cycle=" + archive : ""))
      .then((x) => {
        if (valid) rank(x.leaderboard);
      })
      .catch(() => {});
    if (token)
      request("predictions", token)
        .then((x) => {
          if (valid) save(x.picks);
        })
        .catch(() => {});
    if (tab === 4)
      request("chat")
        .then((x) => {
          if (valid) chat(x.messages);
        })
        .catch(() => {});
    return () => {
      valid = false;
    };
  }, [tab, token, balls.at(-1)?.seq, request, match, archive]);
  async function act(fn: () => Promise<void>) {
    wait(true);
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(e instanceof Error ? e.message : "Try again");
    } finally {
      wait(false);
    }
  }
  function change(n: number) {
    select(n);
    warn("");
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = Object.fromEntries(new FormData(form));
    void act(async () => {
      if (dialog) {
        setSession(await request("/api/auth/" + (signup ? "signup" : "login"), "", data));
        login(false);
      } else if (tab === 4) {
        const message = await request("chat", token, data);
        chat((xs) => [...xs.filter((m) => m.id !== message.id), message].slice(-50));
        form.reset();
      } else {
        const x = await request("ask", token, { ...data, cycle: archive });
        reply(x.answer + " · Innings " + x.innings + " / ball #" + x.seq);
      }
    });
  }
  const teams = (state?.sides ?? [0, 1]).map((id) => clubs[id]);
  const i = state?.current,
    next = state && !state.result ? ready(state) : undefined,
    n = next?.current;
  const target = state?.first ? state.first.runs + 1 : 0;
  const over = (n?.overs.length ?? 0) + 1;
  const ticket = picks.find(
    (p) => p.cycle === next?.cycle && p.innings === n?.innings && p.ordinal === over,
  );
  const recent = balls.filter(
    (b) => b.cycle === state?.cycle && b.innings === i?.innings && b.over === i?.overs.length,
  );
  const last = recent.at(-1);
  const endOver = !!i && i.legal > 0 && i.legal % 6 === 0 && last?.legal;
  const interval = !!i && (i.legal === 120 || i.wickets === 10);
  const signin = (
    <button
      type="button"
      className="action"
      onClick={() => {
        warn("");
        login(true);
      }}
    >
      Sign in <ArrowRight size={16} />
    </button>
  );
  const predictor = upcoming ? (
    <section className="ticket">
      <h2>Scheduled</h2>
      <p>{new Date(starts).toLocaleString()} · Predictions open at play.</p>
    </section>
  ) : state?.result || over > 20 ? (
    <section className="ticket" role="status">
      <small>PREDICTIONS CLOSED</small>
      <h2>{state?.result || "Final over"}</h2>
      <p>
        {state?.result
          ? fixed
            ? "This match is complete."
            : "The next match starts shortly."
          : "Picks close when the last over begins."}
      </p>
    </section>
  ) : (
    <section className="ticket">
      <small>THE OVER TICKET</small>
      <h2>
        Over {over} · {teams[(n?.innings ?? 1) - 1]}
      </h2>
      <p>
        {ticket
          ? "Locked in · " + ticket.bucket + " runs"
          : over > 20
            ? "Next innings opens shortly"
            : "How many runs? Exact +10 · Adjacent +3"}
      </p>
      <div className="flex gap-2">
        {["0-5", "6-10", "11+"].map((bucket) => (
          <button
            className={ticket?.bucket === bucket ? "selected" : ""}
            type="button"
            key={bucket}
            disabled={pending || !!ticket || over > 20 || status !== "Live"}
            onClick={() => {
              if (!token) return login(true);
              void act(async () => {
                const pick = await request("predictions", token, {
                  cycle: next?.cycle,
                  innings: n?.innings,
                  over,
                  bucket,
                });
                save((xs) => [pick, ...xs]);
              });
            }}
          >
            {bucket}
          </button>
        ))}
      </div>
    </section>
  );
  return (
    <div className={dark ? "page dark" : "page"}>
      <header>
        <div className="masthead wrap flex items-center gap-3">
          <a href="#/home">
            <strong>
              <Activity aria-hidden />
              Krikbuzz
            </strong>
          </a>
          <nav className="modes" aria-label="Cricket source">
            <a href="#/home" aria-current={page !== "real" ? "page" : undefined}>
              Simulated League
            </a>
            <a href="#/real" aria-current={page === "real" ? "page" : undefined}>
              Real Cricket
            </a>
          </nav>
          <button
            type="button"
            className="ml-auto"
            aria-label="Switch theme"
            onClick={() => toggle(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {session ? (
            <button
              type="button"
              onClick={() => {
                setSession(undefined);
                save([]);
                reply("");
              }}
            >
              Sign out
            </button>
          ) : (
            signin
          )}
        </div>

        {page !== "real" && (
          <nav className="global wrap" aria-label="League">
            {pages.map((name) => (
              <a
                key={name}
                href={"#/" + slug(name)}
                aria-current={slug(name) === page ? "page" : undefined}
              >
                {name}
              </a>
            ))}
          </nav>
        )}
        {page !== "real" && (
          <nav className="dock" aria-label="Quick links">
            {["Home", "Matches", "Schedule", "Results"].map((name) => (
              <a
                key={name}
                href={"#/" + slug(name)}
                aria-current={page === slug(name) ? "page" : undefined}
              >
                {name}
              </a>
            ))}
            <details>
              <summary>More</summary>
              <div>
                {pages.slice(4).map((name) => (
                  <a key={name} href={"#/" + slug(name)}>
                    {name}
                  </a>
                ))}
              </div>
            </details>
          </nav>
        )}
      </header>
      {page === "real" ? (
        <Real id={room} />
      ) : !match ? (
        <Directory page={page} session={session} signin={signin} />
      ) : (
        <>
          <main className="wrap">
            <div className="meta" data-cycle={state?.cycle}>
              <small>
                <span className="competition">Krikbuzz T20 League</span>{" "}
                <span className="sim-label">Simulated · Fast play</span>
              </small>
              <button type="button" onClick={() => refresh((v) => v + 1)}>
                <Radio size={16} aria-hidden="true" />
                <span aria-live="polite">{status}</span>
              </button>
            </div>
            {!state || !i ? (
              <p role="status">
                {status === "Offline"
                  ? "Feed unavailable. Retry using the connection button."
                  : "Opening the scorebook…"}
              </p>
            ) : (
              <>
                {savedOffline && <p role="status">Offline scorecard · Last saved snapshot</p>}
                {!savedOffline && !fixed && !upcoming && status !== "Live" && (
                  <p role="status">Last saved score · waiting for a live delivery</p>
                )}
                {waiting ? (
                  <p>Waiting for the previous fixture to finish.</p>
                ) : (
                  upcoming && <p>Scheduled · {new Date(starts).toLocaleString()}</p>
                )}
                {previous && previous.cycle === state.cycle - 1 && !archive && (
                  <a className="previous" href={"#/match/" + room + "/" + previous.cycle}>
                    <span>Last result · {previous.result}</span>
                    <b>Scorecard ↗</b>
                  </a>
                )}
                <section className="score">
                  <div>
                    <small>
                      {upcoming
                        ? "UPCOMING"
                        : state.result
                          ? "RESULT"
                          : interval
                            ? "Innings break"
                            : (i.innings === 1 ? "First innings" : "Run chase") +
                              " · " +
                              (i.legal < 36
                                ? "Powerplay"
                                : i.legal >= 90
                                  ? "Death overs"
                                  : "Middle overs")}
                    </small>
                    <h1>
                      {teams[i.innings - 1]} <span>vs {teams[2 - i.innings]}</span>
                    </h1>
                    {upcoming ? (
                      <h2>
                        {new Date(starts).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </h2>
                    ) : (
                      <>
                        <div className="digits" aria-live="polite" key={last?.seq}>
                          {i.runs}
                          <em>/{i.wickets}</em>{" "}
                          <b>
                            {notation(i.legal)} <small>/ 20 OV</small>
                          </b>
                        </div>
                        <div className="rates">
                          <span>
                            CRR <b>{rate(i.runs, i.legal)}</b>
                          </span>
                          {target > 0 && (
                            <>
                              <span>
                                Target <b>{target}</b>
                              </span>
                              <span>
                                RRR{" "}
                                <b>{state.result ? "—" : rate(target - i.runs, 120 - i.legal)}</b>
                              </span>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="crease">
                    {upcoming ? (
                      <>
                        <small>MATCH PREVIEW</small>
                        <div>{teams[0]} bat first</div>
                        <div>20 overs per side</div>
                      </>
                    ) : (
                      <>
                        <small>
                          {state.result ||
                            (i.wickets === 10 || i.legal === 120
                              ? "Innings complete"
                              : target
                                ? "Need " +
                                  (target - i.runs) +
                                  " from " +
                                  (120 - i.legal) +
                                  " balls"
                                : "AT THE CREASE")}
                        </small>
                        {state.result && state.first ? (
                          <>
                            <div>
                              {teams[0]}
                              <b>
                                {state.first.runs}/{state.first.wickets} (
                                {notation(state.first.legal)})
                              </b>
                            </div>
                            <div>
                              {teams[1]}
                              <b>
                                {i.runs}/{i.wickets} ({notation(i.legal)})
                              </b>
                            </div>
                          </>
                        ) : (
                          <>
                            {(interval ? [] : [i.strike, i.other]).map((k) => (
                              <div key={k}>
                                {i.bat[k].name} {k === i.strike ? "*" : ""}
                                <b>
                                  {i.bat[k].runs} ({i.bat[k].balls})
                                </b>
                              </div>
                            ))}
                            <div>
                              {interval ? "Last bowler" : endOver ? "Next bowler" : "Bowling"}{" "}
                              <b>
                                {interval ? last?.bowler : i.bowl[Math.floor(i.legal / 6) % 5].name}
                              </b>
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </section>
                {!upcoming && (
                  <div className="strip">
                    <small>
                      {endOver ? "END OF " : ""}OVER {i.overs.length || 1}
                    </small>
                    {recent.map((b) => (
                      <span
                        key={b.seq}
                        className={
                          b.wicket ? "out" : b.bat === 6 ? "maximum" : b.bat === 4 ? "hit" : ""
                        }
                      >
                        {mark(b)}
                      </span>
                    ))}
                    <b>
                      {i.overs.at(-1) ?? 0} {i.overs.at(-1) === 1 ? "run" : "runs"}
                    </b>
                  </div>
                )}
                <div className="delivery-tools">
                  {last && (
                    <div className="last-ball" key={last.seq}>
                      <div>
                        <b>
                          {last.wicket
                            ? "Wicket"
                            : last.extra
                              ? mark(last) + " · " + last.runs
                              : last.bat === 6
                                ? "Six"
                                : last.bat === 4
                                  ? "Four"
                                  : last.runs === 0
                                    ? "Dot ball"
                                    : last.runs + (last.runs === 1 ? " run" : " runs")}
                        </b>{" "}
                        {last.bowler} to {last.batter}
                      </div>
                      {i.free && !state.result && !interval && <strong>Free hit next</strong>}
                      <time dateTime={new Date(last.at).toISOString()}>
                        Last ball {new Date(last.at).toLocaleTimeString("en-GB")}
                      </time>
                    </div>
                  )}
                  <div className="utilities">
                    <StarButton
                      item={"#/match/" + room + (archive ? "/" + archive : "")}
                      label={teams.join(" vs ")}
                    />
                    <Share />
                    {token && !fixed && <Alerts token={token} request={request} />}
                  </div>
                </div>
                <div className="match-rail">
                  <nav
                    className="match-tabs"
                    aria-label="Match centre"
                    onScroll={(event) => {
                      const rail = event.currentTarget;
                      rail.toggleAttribute(
                        "data-end",
                        rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1,
                      );
                    }}
                  >
                    {tabs.map((t, k) => (
                      <button
                        type="button"
                        key={t}
                        aria-pressed={tab === k}
                        onClick={(event) => {
                          change(k);
                          event.currentTarget.scrollIntoView({
                            block: "nearest",
                            inline: "center",
                          });
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </nav>
                </div>
                {error && !dialog && <p role="alert">{error}</p>}
                <div className="columns">
                  <article>
                    <h2>{tabs[tab]}</h2>
                    {tab === 4 && <p>Fan chat · {teams.join(" vs ")} · Shared across rounds</p>}
                    {!enabled && [0, 4, 5].includes(tab) && (
                      <p role="status">AI is offline. Scores and predictions still work.</p>
                    )}
                    {tab === 0 && (
                      <>
                        {!balls.some((b) => b.cycle === state.cycle) && (
                          <p>
                            {upcoming
                              ? "Open Info to see both lineups."
                              : "Waiting for the first ball."}
                          </p>
                        )}
                        {balls
                          .filter((b) => b.cycle === state.cycle)
                          .slice()
                          .reverse()
                          .map((b) => (
                            <div key={b.seq} className="entry">
                              <small>
                                {b.innings} · {b.overs}
                                <br />
                                {b.score}/{b.wickets}
                              </small>
                              <span
                                className={
                                  b.wicket
                                    ? "out"
                                    : b.bat === 6
                                      ? "maximum"
                                      : b.bat === 4
                                        ? "hit"
                                        : ""
                                }
                              >
                                {mark(b)}
                              </span>
                              <div>
                                <b>
                                  {b.bowler} to {b.batter}
                                </b>
                                <p>
                                  {b.line ??
                                    (b.wicket
                                      ? (b.dismissal ?? "Wicket")
                                      : b.extra
                                        ? {
                                            wide: "Wide",
                                            noBall: "No ball",
                                            bye: "Bye",
                                            legBye: "Leg bye",
                                          }[b.extra] +
                                          " · " +
                                          b.runs
                                        : b.runs === 1
                                          ? "1 run"
                                          : b.runs + " runs")}
                                  {b.line && b.lineSource === "ai" && (
                                    <small className="byline" title="Model-selected commentary">
                                      AI
                                    </small>
                                  )}
                                  {b.line && b.lineSource === "fallback" && (
                                    <small> · Factual update</small>
                                  )}
                                  {!b.line &&
                                    !fixed &&
                                    enabled &&
                                    Date.now() - b.at >= 12000 &&
                                    Date.now() - b.at < 60000 &&
                                    " · Commentary delayed"}
                                </p>
                              </div>
                            </div>
                          ))}
                      </>
                    )}
                    {tab === 1 &&
                      [i, ...(state.first ? [state.first] : [])].map((x) => (
                        <section key={x.innings}>
                          <h3 className="innings-title">
                            {teams[x.innings - 1]} · {x.runs}/{x.wickets}
                          </h3>
                          <table>
                            <thead>
                              <tr>
                                <th>Batting</th>
                                <th>R</th>
                                <th>B</th>
                                <th>4s</th>
                                <th>6s</th>
                                <th title="Strike rate">SR</th>
                              </tr>
                            </thead>
                            <tbody>
                              {x.bat.map((p) => (
                                <tr key={p.name}>
                                  <td>
                                    {p.name}
                                    {p.out ? " · " + (p.dismissal ?? "out") : ""}
                                  </td>
                                  <td>{p.runs}</td>
                                  <td>{p.balls}</td>
                                  <td>{p.fours}</td>
                                  <td>{p.sixes}</td>
                                  <td>{p.balls ? ((100 * p.runs) / p.balls).toFixed(1) : "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <table>
                            <thead>
                              <tr>
                                <th>Bowling</th>
                                <th>O</th>
                                <th>R</th>
                                <th>W</th>
                                <th title="Economy rate">Econ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {x.bowl.map((p) => (
                                <tr key={p.name}>
                                  <td>{p.name}</td>
                                  <td>{notation(p.balls)}</td>
                                  <td>{p.runs}</td>
                                  <td>{p.wickets}</td>
                                  <td>{p.balls ? rate(p.runs, p.balls) : "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </section>
                      ))}
                    {tab === 2 && (
                      <>
                        {predictor}
                        {picks
                          .filter(
                            (p) =>
                              p.cycle === state.cycle && (!state.result || p.status !== "open"),
                          )
                          .map((p) => (
                            <p key={[p.cycle, p.innings, p.ordinal].join("-")}>
                              Round {p.cycle} · Innings {p.innings} · Over {p.ordinal} · {p.bucket}{" "}
                              runs · {p.status} {p.points} pts
                            </p>
                          ))}
                      </>
                    )}
                    {tab === 3 &&
                      (ranks.length && ranks[0].cycle === state.cycle ? (
                        ranks.map((r, k) => (
                          <p key={r.id}>
                            {k + 1}. {r.name} · {r.points} pts
                          </p>
                        ))
                      ) : (
                        <p>Standings appear after the first pick settles.</p>
                      ))}
                    {tab === 5 && (
                      <p className="ask-note">
                        Ask the Match · AI selects a verified innings statistic.
                        {!token && " Sign in for the AI match brief."}
                      </p>
                    )}
                    {tab === 5 && token && enabled && (
                      <Briefing
                        key={state.cycle}
                        state={state}
                        load={(innings) => request("insights", token, { cycle: archive, innings })}
                      />
                    )}
                    {tab === 6 && <Analysis balls={balls} state={state} />}
                    {tab === 7 && <Info state={state} starts={starts} />}
                    {(tab === 4 || tab === 5) && (
                      <>
                        {tab === 4 && !token ? (
                          signin
                        ) : (
                          <form key={tab} onSubmit={submit}>
                            <label>
                              {tab === 4 ? "Message" : "Ask about this innings"}
                              <input
                                name={tab === 4 ? "text" : "question"}
                                required
                                maxLength={300}
                                placeholder={
                                  tab === 4 ? "Join the conversation" : "Who is the top scorer?"
                                }
                              />
                            </label>
                            {tab === 5 && (
                              <div className="questions">
                                {[
                                  "What is the score?",
                                  "Who is the top scorer?",
                                  "What is the run rate?",
                                ].map((q) => (
                                  <button
                                    type="button"
                                    key={q}
                                    onClick={(e) => {
                                      const input = e.currentTarget.form?.querySelector("input");
                                      if (input) {
                                        input.value = q;
                                        input.focus();
                                      }
                                    }}
                                  >
                                    {q}
                                  </button>
                                ))}
                              </div>
                            )}
                            {tab === 5 && <Voice />}
                            <button className="action" disabled={pending} type="submit">
                              {pending ? "Checking…" : "Send"}
                            </button>
                          </form>
                        )}
                        {tab === 4 ? (
                          talk.length ? (
                            talk
                              .slice()
                              .reverse()
                              .map((m) => (
                                <p key={m.id}>
                                  <b>{m.name}</b> {m.text}
                                </p>
                              ))
                          ) : (
                            <p>No messages yet.</p>
                          )
                        ) : (
                          <p aria-live="polite">{answer}</p>
                        )}
                      </>
                    )}
                  </article>
                  <aside>
                    {tab !== 2 && predictor}
                    <Moments state={state} balls={balls} />
                    <section>
                      <small>IN THE BOOK</small>
                      <h2>Match notes</h2>
                      <p>Simulated teams and deliveries. No real fixtures or money involved.</p>
                      {!fixed && !upcoming && session?.user.role === "admin" && (
                        <button
                          type="button"
                          onClick={() =>
                            act(async () => {
                              await request("simulate", token, {});
                            })
                          }
                        >
                          Advance simulator
                        </button>
                      )}
                    </section>
                  </aside>
                </div>
              </>
            )}
          </main>
        </>
      )}
      <dialog ref={modal} aria-label="Account" onCancel={() => login(false)}>
        {dialog && (
          <form onSubmit={submit}>
            <h2>{signup ? "Join the crowd" : "Sign in"}</h2>
            {signup && (
              <label>
                Name
                <input name="name" required maxLength={40} />
              </label>
            )}
            <label>
              Email
              <input type="email" name="email" required />
            </label>
            <label>
              Password
              <input type="password" name="password" minLength={8} required />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="action" type="submit" disabled={pending}>
              Continue
            </button>
            <button type="button" onClick={() => join(!signup)}>
              {signup ? "Existing account" : "Create account"}
            </button>
            <button
              type="button"
              onClick={() => {
                login(false);
                warn("");
              }}
            >
              Close
            </button>
          </form>
        )}
      </dialog>
    </div>
  );
}
if ("serviceWorker" in navigator)
  void navigator.serviceWorker
    .register("/sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
