import { expect, test } from "@playwright/test";

test("offline socket recovers to current play", async ({ page, context }) => {
  await page.goto("/#/match/demo");
  const live = page.getByRole("button", { name: "Live", exact: true });
  await expect(live).toBeVisible({ timeout: 12000 });
  await context.setOffline(true);

  await expect(page.getByText("Offline", { exact: true })).toBeVisible({ timeout: 15000 });
  await context.setOffline(false);
  await expect(live).toBeVisible({ timeout: 12000 });
});
