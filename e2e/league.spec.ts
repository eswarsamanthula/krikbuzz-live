import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("directory deep links, independent rooms and archived scorecards", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const live = page.locator('a[href="#/match/harbour"]').first();
  await expect(live).toBeVisible();
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 960 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (info.project.name === "chromium" && width !== 320)
      await page.screenshot({ path: "docs/screenshots/home" + width + ".png" });
  }
  if (info.project.name === "chromium") {
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect.soft(report.violations.map((v) => v.id)).toEqual([]);
  }
  const search = page
    .getByRole("searchbox")
    .or(page.getByPlaceholder("Search teams, players or matches"));
  await search.fill("Rishi Dias");
  await expect(page.locator('a[href="#/match/demo"]')).toHaveCount(0);
  await live.click();
  await expect(page.locator("h1")).toContainText("Goa Marlins");
  await page.reload();
  await expect(page.locator("h1")).toContainText("Jaipur Suns");
  await page.goBack();
  await expect(page.locator(".directory")).toBeVisible();
  await page.goForward();
  await expect(page.locator("h1")).toContainText("Goa");
  await page.getByRole("button", { name: "Info", exact: true }).click();
  await expect(page.getByText("1. Rishi Dias")).toBeVisible();
  await page.getByRole("button", { name: "Analysis" }).click();
  await expect(page.getByText("Momentum").first()).toBeVisible();
  await page.getByRole("link", { name: "Results", exact: true }).click();
  await page.locator('a[href="#/match/derby/1"]').click();
  await expect(page.getByText("PREDICTIONS CLOSED")).toBeVisible();
  await page.getByRole("button", { name: "Analysis" }).click();
  await expect(page.getByText("Momentum")).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 960 });
  await page.getByRole("button", { name: "Switch theme" }).click();
  if (info.project.name === "chromium")
    await page.screenshot({ path: "docs/screenshots/analysis.png" });
  for (const name of [
    "Matches",
    "Schedule",
    "Series",
    "Teams",
    "Players",
    "Standings",
    "My Predictions",
    "Profile",
  ]) {
    if (!["Matches", "Schedule"].includes(name)) await page.locator(".dock summary").click();
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page.locator("h1")).toHaveText(name);
    await expect(page.locator(".skeleton")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  }
  expect(errors).toEqual([]);
});
