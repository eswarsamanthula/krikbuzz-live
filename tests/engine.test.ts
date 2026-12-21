import { expect, test } from "vitest";
import { draw, initial, notation, play, ready, type Shot } from "../shared/engine";

test("wide, no ball boundary and six valid balls", () => {
  let s = initial();
  const shots: Shot[] = [
    { extra: "wide", bat: 0 },
    { extra: "noBall", bat: 4 },
    ...[1, 0, 2, 0, 4, 1].map((bat) => ({ bat })),
  ];
  for (const shot of shots) s = play(s, shot).state;
  expect(s.current).toMatchObject({ runs: 14, legal: 6, strike: 1, overs: [14] });
  expect(notation(s.current.legal)).toBe("1.0");
});
test("free hit survives wide, bye changes ends", () => {
  let s = initial();
  for (const shot of [
    { extra: "noBall", bat: 0 },
    { extra: "wide", bat: 0 },
    { bat: 0, wicket: true },
    { extra: "bye", bat: 0 },
  ] as Shot[])
    s = play(s, shot).state;
  expect(s.current).toMatchObject({ strike: 1, wickets: 0, runs: 3, legal: 2 });
  expect(s.current.bowl[0].runs).toBe(2);
});
test("all out, chase on wide, new cycle", () => {
  let s = initial();
  for (let i = 0; i < 10; i++) s = play(s, { bat: 0, wicket: true }).state;
  expect(ready(s).current.innings).toBe(2);
  s = play(s, { bat: 0, extra: "wide" }).state;
  expect(s.result).toContain("10 wickets");
  expect(ready(s).cycle).toBe(2);
});
test("full tie", () => {
  let s = initial();
  for (let i = 0; i < 240; i++) s = play(s, { bat: 0 }).state;
  expect(s.result).toBe("Tie");
});
test("seeded replay and reconciliation", () => {
  let s = initial();
  for (let k = 1; k < 800; k++) {
    s = play(s, draw(k)).state;
    const i = s.current;
    expect(i.runs).toBe(
      i.bat.reduce((a, b) => a + b.runs, 0) + Object.values(i.extras).reduce((a, b) => a + b),
    );
    expect(i.legal).toBe(i.bowl.reduce((a, b) => a + b.balls, 0));
  }
});
