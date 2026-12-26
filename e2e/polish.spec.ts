import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test("mobile tour, carousel and keyboard match navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Quick tour" }).click();
  const guide = page.getByRole("dialog");
  for (let step = 1; step < 7; step++) await guide.getByText("Next", { exact: true }).click();
  await guide.getByText("Done", { exact: true }).click();
  await expect(guide).toBeHidden();
  await page.getByRole("button", { name: "Next live match" }).click();
  await expect
    .poll(() => page.locator(".spotlight").evaluate((e) => e.scrollLeft))
    .toBeGreaterThan(0);
  await page.goto("/#/match/demo");
  const rail = page.getByRole("navigation", { name: "Match centre" });
  const tabs = rail.getByRole("button");
  await tabs.first().focus();
  await expect(tabs).toHaveCount(8);
  for (let k = 0; k < 8; k++) {
    if (k) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(tabs.nth(k)).toHaveAttribute("aria-pressed", "true");
    await expect(tabs.nth(k)).toBeInViewport({ ratio: 0.98 });
  }
  await expect
    .poll(() =>
      tabs.evaluateAll((nodes) => new Set(nodes.map((n) => (n as HTMLElement).offsetTop)).size),
    )
    .toBe(1);
  await rail.getByText("Ask", { exact: true }).click();
  await page.getByText("What is the score?", { exact: true }).click();
  await expect(page.locator('input[name="question"]')).toHaveValue("What is the score?");
});
test("disabled live coverage and empty search point to available results", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.route("**/api/real", (route) =>
    route.fulfill({
      json: {
        feeds: [
          {
            source: "CricketData",
            games: [],
            updated: null,
            message: "Historical results remain available under Completed.",
          },
          {
            source: "Cricsheet",
            updated: null,
            games: [
              {
                id: "fixture",
                stage: "Completed",
                teams: ["Test A", "Test B"],
                competition: "Test cup",
                date: "2025-01-01",
              },
            ],
          },
        ],
      },
    }),
  );
  await page.goto("/#/real");
  await page.getByRole("button", { name: "Live", exact: true }).click();
  await expect(page.getByText("Live coverage is off")).toBeVisible();
  await page.getByText("Explore past matches").click();
  await page.getByLabel("Search real matches").fill("absent");
  await expect(page.getByText("No matches fit your filters")).toBeVisible();
  await page.getByText("Clear filters").click();
  await expect(page.locator(".real .game")).toHaveCount(1);
  await expect(page.evaluate(() => document.documentElement.scrollWidth)).resolves.toBe(320);
});
