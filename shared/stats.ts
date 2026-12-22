import { draw, type State, squads, teams } from "./engine";

type Game = { state: State; sides: number[] };
export function leagueStats(games: Game[]) {
  const table = teams
    .map((name, id) => {
      let scored = 0,
        faced = 0,
        against = 0,
        bowled = 0;
      const form: string[] = [];
      for (const { sides, state } of games) {
        if (!state.first || !state.result || !sides.includes(id)) continue;
        const [a, b] =
          sides[0] === id ? [state.first, state.current] : [state.current, state.first];
        scored += a.runs;
        against += b.runs;
        faced += a.wickets === 10 ? 120 : a.legal;
        bowled += b.wickets === 10 ? 120 : b.legal;
        form.push(a.runs > b.runs ? "W" : a.runs === b.runs ? "T" : "L");
      }
      const won = form.filter((x) => x === "W").length,
        tied = form.filter((x) => x === "T").length;
      return {
        name,
        id,
        won,
        tied,
        played: form.length,
        points: won * 2 + tied,
        nrr: faced && bowled ? 6 * (scored / faced - against / bowled) : null,
        form: form.slice(0, 5).join(" "),
      };
    })
    .sort((a, b) => b.points - a.points || (b.nrr ?? 0) - (a.nrr ?? 0));
  const players = squads.flatMap((group, id) =>
    group.map((name) => {
      const gamesPlayed = games.filter((g) => g.sides.includes(id) && g.state.result);
      const innings = gamesPlayed.flatMap((g) => [g.state.first, g.state.current]);
      const bat = innings.flatMap((i) => i?.bat.filter((b) => b.name === name) ?? []);
      const bowl = innings.flatMap((i) => i?.bowl.filter((b) => b.name === name) ?? []);
      return {
        name,
        id,
        played: gamesPlayed.length,
        runs: bat.reduce((n, b) => n + b.runs, 0),
        high: Math.max(0, ...bat.map((b) => b.runs)),
        fours: bat.reduce((n, b) => n + b.fours, 0),
        sixes: bat.reduce((n, b) => n + b.sixes, 0),
        wickets: bowl.reduce((n, b) => n + b.wickets, 0),
        bowled: bowl.reduce((n, b) => n + b.balls, 0),
        cost: bowl.reduce((n, b) => n + b.runs, 0),
        latest: bat.slice(0, 5).map((b) => (b.balls ? String(b.runs) + (b.out ? "" : "*") : "DNB")),
      };
    }),
  );
  return { table, players };
}
export function chase(state: State) {
  if (!state.first || state.result) return null;
  let seed = 71797,
    wins = 0;
  for (let trial = 0; trial < 1000; trial++) {
    let { legal, wickets, runs, free } = state.current;
    while (legal < 120 && wickets < 10 && runs <= state.first.runs) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const shot = draw(seed);
      runs += shot.bat + Number(!!shot.extra);
      if (shot.wicket && !free) wickets++;
      if (shot.extra === "noBall") free = true;
      else if (shot.extra !== "wide") {
        legal++;
        free = false;
      }
    }
    if (runs > state.first.runs) wins++;
  }
  return wins / 10;
}
