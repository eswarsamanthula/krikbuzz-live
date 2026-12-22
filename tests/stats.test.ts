import { expect, test } from "vitest";
import { initial, innings } from "../shared/engine";
import { chase, leagueStats } from "../shared/stats";

test("all out uses full allocation and chase uses balls faced", () => {
  const s = initial();
  s.first = s.current;
  s.first.runs = 120;
  s.first.legal = 93;
  s.first.wickets = 10;
  s.current = innings(2);
  s.current.runs = 121;
  s.current.legal = 60;
  s.result = "Pune Lynx won";
  const { table } = leagueStats([{ state: s, sides: s.sides }]);
  expect(table[0].nrr).toBeCloseTo(6.1);
  expect(table[0].form).toBe("W");
  expect(chase(s)).toBeNull();
  s.result = "";
  s.current.runs = 119;
  s.current.legal = 119;
  expect(chase(s)).toEqual(chase(s));
  expect(chase(s)).toBeGreaterThan(0);
  expect(chase(s)).toBeLessThan(100);
});
