export const teams = ["Kochi Kites", "Pune Lynx", "Goa Marlins", "Jaipur Suns"];
export const squads = [
  "Amal Dev,Rohan Iyer,Chris Roy,Sam Ali,Kiran Raj,Vin Paul,Dev Nair,Alex John,Ravi Bala,Ivan Lal,Jay Roy",
  "Arun Sen,Nikhil Das,Sunny Kumar,Dan Bose,Leo Jain,Sai Rao,Anil Joshi,Yash Gill,Neil Shah,Om Patel,Tariq Khan",
  "Rishi Dias,Ishan Rao,Noel Cruz,Ankit Puri,Dhruv Pai,Kunal Das,Suraj Pal,Naveen Fernandes,Rehan Khan,Harish Kale,Aman Dey",
  "Ajay Singh,Kabir Seth,Varun Mehta,Pranav Rao,Aryan Malik,Adil Mir,Sanjay Rana,Gagan Joshi,Vivek Kapoor,Tanay Jain,Rahul Soni",
].map((s) => s.split(","));
export type Extra = "wide" | "noBall" | "bye" | "legBye";
export type Shot = { bat: number; extra?: Extra; wicket?: boolean };
export function innings(n: number, sides = [0, 1]) {
  return {
    innings: n,
    runs: 0,
    wickets: 0,
    legal: 0,
    strike: 0,
    other: 1,
    free: false,
    extras: { wide: 0, noBall: 0, bye: 0, legBye: 0 },
    bat: squads[sides[n - 1]].map((name) => ({
      name,
      runs: 0,
      balls: 0,
      out: false,
      fours: 0,
      sixes: 0,
    })),
    bowl: squads[sides[2 - n]].slice(-5).map((name) => ({ name, runs: 0, balls: 0, wickets: 0 })),
    overs: [] as number[],
  };
}
export function initial(cycle = 1, sides = [0, 1]) {
  return {
    cycle,
    sides,
    first: null as null | ReturnType<typeof innings>,
    current: innings(1, sides),
    result: "",
  };
}
export type State = ReturnType<typeof initial>;
export const notation = (n: number) => Math.floor(n / 6) + "." + (n % 6);
export const rate = (r: number, n: number) => (n ? ((r * 6) / n).toFixed(2) : "—");
export const finished = (i: State["current"]) => i.legal === 120 || i.wickets === 10;
export function ready(s: State): State {
  if (s.result) return initial(s.cycle + 1, s.sides);
  if (finished(s.current)) return { ...s, first: s.current, current: innings(2, s.sides) };
  return s;
}
export function play(prev: State, shot: Shot) {
  const state = structuredClone(ready(prev)),
    i = state.current;
  const { bat, extra } = shot;
  if (
    ![0, 1, 2, 3, 4, 6].includes(bat) ||
    (extra && extra !== "noBall" && bat) ||
    (shot.wicket && (extra || bat))
  )
    throw Error("Invalid delivery");
  const legal = extra !== "wide" && extra !== "noBall",
    over = Math.floor(i.legal / 6) + 1;
  const hitter = i.bat[i.strike],
    bowler = i.bowl[(over - 1) % 5];
  const wicket = !!shot.wicket && !i.free;
  const target = state.first ? state.first.runs + 1 : 0;
  const credited = extra === "noBall" && target === i.runs + 1 ? 0 : bat;
  const runs = credited + Number(!!extra);
  i.runs += runs;
  i.overs[over - 1] = (i.overs[over - 1] ?? 0) + runs;
  if (extra) i.extras[extra]++;
  if (extra !== "wide") hitter.balls++;
  hitter.runs += credited;
  if (credited === 4) hitter.fours++;
  if (credited === 6) hitter.sixes++;
  if (extra !== "bye" && extra !== "legBye") bowler.runs += runs;
  if (legal) {
    i.legal++;
    bowler.balls++;
    i.free = false;
  }
  if (extra === "noBall") i.free = true;
  if (wicket) {
    hitter.out = true;
    bowler.wickets++;
    i.wickets++;
    if (i.wickets < 10) i.strike = i.wickets + 1;
  }
  function swap() {
    [i.strike, i.other] = [i.other, i.strike];
  }
  if (credited % 2 || extra === "bye" || extra === "legBye") swap();
  if (legal && i.legal % 6 === 0) swap();
  if (target && (i.runs >= target || finished(i)))
    state.result =
      i.runs >= target
        ? teams[state.sides?.[1] ?? 1] + " won by " + (10 - i.wickets) + " wickets"
        : i.runs === target - 1
          ? "Tie"
          : teams[state.sides?.[0] ?? 0] + " won by " + (target - 1 - i.runs) + " runs";
  return {
    state,
    ball: {
      cycle: state.cycle,
      innings: i.innings,
      over,
      legal,
      wicket,
      extra,
      runs,
      bat: credited,
      batter: hitter.name,
      bowler: bowler.name,
      score: i.runs,
      wickets: i.wickets,
      overs: notation(i.legal),
    },
  };
}
export type Ball = ReturnType<typeof play>["ball"] & {
  seq: number;
  type: "ball";
  at: number;
  line?: string;
  matchId?: string;
};
export function draw(seed: number): Shot {
  const x = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const n = ((Math.imul(x, 1664525) + 1013904223) >>> 0) % 100;
  if (n < 4) return { bat: 0, wicket: true };
  if (n < 9)
    return { bat: 0, extra: (["wide", "wide", "noBall", "bye", "legBye"] as const)[n - 4] };
  return { bat: n < 40 ? 0 : n < 72 ? 1 : n < 81 ? 2 : n < 83 ? 3 : n < 95 ? 4 : 6 };
}
