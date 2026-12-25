import { expect, test } from "@playwright/test";

test("favorites persist, player details and mobile standings fit", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Favorite Kochi Kites vs Pune Lynx").click();
  await page.reload();
  await button("★ Favorites").click();
  await expect(page.locator(".fixture")).toHaveCount(1);
  await page.locator(".dock summary").click();
  await page.getByRole("link", { name: "Teams", exact: true }).click();
  await button("Favorite Goa Marlins").click();
  await page.locator(".dock summary").click();
  await page.getByRole("link", { name: "Players", exact: true }).click();
  await page.locator(".player summary").first().click();
  await expect(page.getByText(/Recent scores/).first()).toBeVisible();
  await page.locator(".dock summary").click();
  await page.getByRole("link", { name: "Standings", exact: true }).click();
  await expect(page.getByText("NRR")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test("visited public scorecard survives an offline reload", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "SW offline environment");
  await page.goto("/#/match/derby/1");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.getByRole("button", { name: "Scorecard", exact: true }).click();
  await expect(page.locator("article table")).toHaveCount(4);
  await expect
    .poll(() =>
      page.evaluate(async () => !!(await caches.match("/api/matches/derby/balls?cycle=1"))),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Scorecard", exact: true }).click({ timeout: 8000 });
  await expect(page.locator("article table")).toHaveCount(4);
  await expect(page.getByText(/Offline scorecard/)).toBeVisible();
  const paths = await page.evaluate(async () => {
    const c = await caches.open("krikbuzz-score-v1");
    return (await c.keys()).map((k) => k.url);
  });
  expect(paths.some((p) => /auth|chat|predictions|ask|insights|alerts/.test(p))).toBe(false);
});
