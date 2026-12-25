import { readFileSync } from "node:fs";
import vm from "node:vm";
import { expect, test } from "vitest";

function serviceWorker() {
  const listeners = new Map<string, ((event: unknown) => void)[]>();
  const shown: { title: string; opts: Record<string, unknown> }[] = [];
  const opened: string[] = [];
  const self = {
    addEventListener: (type: string, fn: (event: unknown) => void) =>
      listeners.set(type, [...(listeners.get(type) ?? []), fn]),
    registration: {
      showNotification: async (title: string, opts: Record<string, unknown>) => {
        shown.push({ title, opts });
      },
    },
    clients: {
      openWindow: async (url: string) => {
        opened.push(url);
      },
    },
  };
  vm.runInNewContext(readFileSync("web/public/sw.js", "utf8"), {
    self,
    caches: {},
    fetch: async () => {
      throw Error("unexpected fetch");
    },
    location: { origin: "http://localhost" },
    URL,
    Response,
    console,
  });
  async function dispatch(type: string, event: Record<string, unknown>) {
    const tasks: Promise<unknown>[] = [];
    event.waitUntil = (task: Promise<unknown>) => tasks.push(task);
    for (const fn of listeners.get(type) ?? []) fn(event);
    await Promise.all(tasks);
  }
  return { shown, opened, dispatch };
}

test("service worker shows valid wicket pushes and opens the room on click", async () => {
  const sw = serviceWorker();
  const payload = { room: "nexta", seq: 4, text: "Amir out · 12/2 in 3.4 overs" };
  await sw.dispatch("push", { data: { json: () => payload } });
  expect(sw.shown).toEqual([
    {
      title: "Krikbuzz · Wicket",
      opts: { body: payload.text, tag: "nexta-4", data: "nexta", icon: "/icon.svg" },
    },
  ]);
  await sw.dispatch("push", { data: { json: () => ({ ...payload, room: "../demo" }) } });
  expect(sw.shown).toHaveLength(1);
  let closed = false;
  await sw.dispatch("notificationclick", {
    notification: { close: () => (closed = true), data: "nexta" },
  });
  expect(closed).toBe(true);
  expect(sw.opened).toEqual(["/#/match/nexta"]);
});
