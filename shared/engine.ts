export const teams = [
  "Kochi Kites",
  "Pune Lynx",
  "Goa Marlins",
  "Jaipur Suns",
  "Surat Swifts",
  "Indore Arrows",
];
export const squads = [
  "Amal Dev,Rohan Iyer,Chris Roy,Sam Ali,Kiran Raj,Vin Paul,Dev Nair,Alex John,Ravi Bala,Ivan Lal,Jay Roy",
  "Arun Sen,Nikhil Das,Sunny Kumar,Dan Bose,Leo Jain,Sai Rao,Anil Joshi,Yash Gill,Neil Shah,Om Patel,Tariq Khan",
  "Rishi Dias,Ishan Rao,Noel Cruz,Ankit Puri,Dhruv Pai,Kunal Das,Suraj Pal,Naveen Fernandes,Rehan Khan,Harish Kale,Aman Dey",
  "Ajay Singh,Kabir Seth,Varun Mehta,Pranav Rao,Aryan Malik,Adil Mir,Sanjay Rana,Gagan Joshi,Vivek Kapoor,Tanay Jain,Rahul Soni",
  "Vasu Shah,Neel Vora,Ajit Roy,Yash Kale,Adi Shah,Aman Mir,Raj Desai,Arun Parmar,Dev Goel,Hari Joshi,Ivan Shah",
  "Ravi Jain,Ali Khan,Prem Nair,Rohit Das,Samir Patel,Karan Ali,Rohan Rai,Jay Rana,Raj Gill,Adil Sen,Amar Soni",
].map((s) => s.split(","));
export type Extra = "wide" | "noBall" | "bye" | "legBye";
export type Shot = {
  bat: number;
  extra?: Extra;
  wicket?: boolean;
  dismissal?: "bowled" | "lbw" | "caught";
  extraRuns?: number;
};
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
      dismissal: undefined as string | undefined,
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
  const extras = extra ? (shot.extraRuns ?? 1) : 0;
  if (
    shot.extraRuns !== undefined &&
    (!extra ||
      !Number.isInteger(extras) ||
      extras < 1 ||
      extras > 5 ||
      (extra === "noBall" && extras !== 1))
  )
    throw Error("Invalid extras");
  const runs = credited + extras;
  i.runs += runs;
  i.overs[over - 1] = (i.overs[over - 1] ?? 0) + runs;
  if (extra) i.extras[extra] += extras;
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
    if (shot.dismissal) hitter.dismissal = shot.dismissal + " b " + bowler.name;
    bowler.wickets++;
    i.wickets++;
    if (i.wickets < 10) i.strike = i.wickets + 1;
  }
  function swap() {
    [i.strike, i.other] = [i.other, i.strike];
  }
  if ((runs - Number(!legal)) % 2) swap();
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
      ...(wicket && hitter.dismissal ? { dismissal: hitter.dismissal } : {}),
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
  lineSource?: "ai" | "fallback";
  matchId?: string;
};
// Adjust only simulated outcomes. Explicit deliveries remain deterministic for replay.
export function delivery(seed: number, previous: State): Shot {
  const s = ready(previous),
    i = s.current;
  const shot = draw(seed);
  const roll = (Math.imul(seed, 1103515245) >>> 0) % 100;
  const attacking =
    i.legal >= 90 || (s.first && (s.first.runs + 1 - i.runs) * 6 > 10 * (120 - i.legal));
  const opening = i.legal < 36;
  const tail = i.strike >= 7;
  const specialist = Math.floor(i.legal / 6) % 5 === 0;
  if (shot.wicket)
    return { ...shot, dismissal: roll < 45 ? "caught" : roll < 77 ? "bowled" : "lbw" };
  if (shot.extra) {
    if (shot.extra === "noBall" && roll < 20) return { ...shot, bat: roll < 8 ? 4 : 1 };
    if (shot.extra !== "noBall" && roll < 12 && (!s.first || s.first.runs - i.runs > 2))
      return { ...shot, extraRuns: 2 };
    return shot;
  }
  if (shot.bat === 0 && roll < (attacking ? 7 : 0) + (tail ? 6 : 0) + (specialist ? 2 : 0))
    return { bat: 0, wicket: true, dismissal: "bowled" };
  if (shot.bat === 1 && roll < (attacking ? 18 : opening ? 10 : 0) && !tail)
    return { bat: roll < 4 ? 6 : 4 };
  return shot;
}
export function draw(seed: number): Shot {
  const x = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const n = ((Math.imul(x, 1664525) + 1013904223) >>> 0) % 100;
  if (n < 4) return { bat: 0, wicket: true };
  if (n < 9)
    return { bat: 0, extra: (["wide", "wide", "noBall", "bye", "legBye"] as const)[n - 4] };
  return { bat: n < 40 ? 0 : n < 72 ? 1 : n < 81 ? 2 : n < 83 ? 3 : n < 95 ? 4 : 6 };
}
