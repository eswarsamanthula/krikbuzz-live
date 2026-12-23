import { expect, test } from "@playwright/test";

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
    await expect(page.getByText("All real matches", { exact: false })).toBeVisible();
    await expect(page.locator(".ticket")).toHaveCount(0);
    if (info.project.name === "chromium")
      await page.screenshot({ path: "docs/screenshots/real-detail.png" });
  }
  await page.getByRole("link", { name: "Simulated League" }).click();
  await expect(page.locator(".directory .feature")).toBeVisible();
});
