import { expect, test } from "vitest";
import { prioritize } from "../server/llm";

test("local commentary overtakes waiting tasks and failures release the slot", async () => {
  const seen: string[] = [];
  const run = prioritize(async (task) => {
    seen.push(task);
    if (task === "bad") throw Error("unavailable");
    return task;
  });
  const call = (task: string) => run(task, "", {}, []);
  const jobs = ["bad", "intent", "moderation", "intent", "intent", "excess", "commentary"].map(
    call,
  );
  const result = await Promise.allSettled(jobs);
  expect(result.filter((x) => x.status === "rejected")).toHaveLength(2);
  expect(seen).toEqual(["bad", "commentary", "intent", "moderation", "intent", "intent"]);
  expect(await call("intent")).toBe("intent");
});
