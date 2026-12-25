import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

test("source switch and archive navigation stay outside the fictional room", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Real Cricket", exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Real Cricket");
  await expect(page.getByRole("link", { name: "Cricsheet", exact: true })).toBeVisible();
  for (const tab of ["Live", "Upcoming", "Completed"])
    await page.getByRole("button", { name: tab, exact: true }).click();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 920 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (info.project.name === "chromium" && (await page.locator(".real .game").count()))
      await page.screenshot({ path: "docs/screenshots/real" + width + ".png" });
  }
  const card = page.locator('a[href^="#/real/cs-"]').first();
  if (await card.count()) {
    await card.click();
    await page.reload();
    await expect(page.getByText("All real matches", { exact: false })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator(".ticket")).toHaveCount(0);
    if (info.project.name === "chromium")
      await page.screenshot({ path: "docs/screenshots/real-detail.png" });
  }
  await page.getByRole("link", { name: "Simulated League" }).click();
  await expect(page.locator(".directory .feature")).toBeVisible();
});

test("delayed feed shows live scores and nearest upcoming dates first", async ({ page }) => {
  // Synthetic browser fixtures only.
  const game = { teams: ["Test North", "Test South"], date: "2026-01-03", stage: "Upcoming" };
  await page.route("**/api/real", (route) =>
    route.fulfill({
      json: {
        feeds: [
          {
            source: "CricketData",
            updated: Date.now(),
            games: [
              { ...game, id: "cd-later" },
              { ...game, id: "cd-next", date: "2026-01-02" },
              { ...game, id: "cd-playing", stage: "Live", scores: ["42/1 (6)", ""] },
            ],
          },
        ],
      },
    }),
  );
  await page.goto("/#/real");
  await page.getByRole("button", { name: "Upcoming", exact: true }).click();
  await expect(page.locator(".real .game").first()).toHaveAttribute("href", "#/real/cd-next");
  await page.getByRole("button", { name: "Live", exact: true }).click();
  await expect(page.locator(".real .game")).toHaveCount(1);
  await page.locator(".real .game").click();
  await expect(page.locator(".real .club")).toContainText("42/1 (6)");
});
