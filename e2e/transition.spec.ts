import { expect, test } from "@playwright/test";
import { initial } from "../shared/engine";

// Keep synthetic cycle responses inside Playwright routing. The service worker is tested separately.
test.use({ serviceWorkers: "block" });
test("completed match closes picks and drops stale deliveries at rollover", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, "serviceWorker");
  });
  const ended = initial();
  ended.first = ended.current;
  ended.current = initial().current;
  ended.current.innings = 2;
  ended.current.runs = 1;
  ended.result = "Pune Lynx won by 10 wickets";
  let state = ended;
  await page.route("**/api/matches/demo", (route) =>
    route.fulfill({
      json: { id: "demo", seq: 0, state, commentaryEnabled: false, repeating: true, starts: 0 },
    }),
  );
  await page.route("**/api/matches/demo/balls?*", (route) =>
    route.fulfill({ json: { balls: [] } }),
  );
  await page.routeWebSocket("**/ws?*", () => {});
  await page.goto("/#/match/demo");
  await expect(page.getByText("PREDICTIONS CLOSED", { exact: true })).toBeVisible();
  await expect(page.getByText("THE OVER TICKET")).toHaveCount(0);
  state = initial(2);
  await page.locator(".meta button").click();
  await expect(page.getByText("THE OVER TICKET")).toBeVisible();
  await expect(page.locator(".meta")).toHaveAttribute("data-cycle", "2");
  await expect(page.locator(".meta")).toContainText("Krikbuzz T20 League");
  await expect(page.locator(".meta")).toContainText("Simulated");
  await expect(page.locator(".meta")).not.toContainText(/demo/i);
  await expect(page.getByText("PREDICTIONS CLOSED", { exact: true })).toHaveCount(0);
});
