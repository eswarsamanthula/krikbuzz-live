import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const tags = ["wcag2a", "wcag2aa", "wcag21aa"];
const pages = ["home", "matches", "schedule", "results", "teams", "players", "standings", "real"];
const tabs = ["Scorecard", "Predict", "Standings", "Chat", "Ask", "Analysis", "Info"];
const violations = async (page: import("@playwright/test").Page, label: string) => {
  const report = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect
    .soft(
      report.violations.map((v) => [label, v.id, v.nodes[0].target]),
      label,
    )
    .toEqual([]);
};

test("directory pages, archive and match tabs pass axe", async ({ page }) => {
  test.setTimeout(150000);
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of pages) {
      await page.goto("/#/" + name);
      await expect(page.locator(".skeleton")).toHaveCount(0);
      await page.waitForTimeout(250);
      await violations(page, `${name} ${width}`);
    }
    await page.goto("/#/match/derby/1");
    await page.getByRole("button", { name: "Scorecard", exact: true }).click();
    await expect(page.locator("article table")).toHaveCount(4);
    await violations(page, `archive ${width}`);
    await page.goto("/#/match/demo");
    await expect(page.locator(".score")).toBeVisible();
    for (const tab of tabs) {
      await page.getByRole("button", { name: tab, exact: true }).click();
      await page.waitForTimeout(250);
      await violations(page, `${tab} ${width}`);
    }
  }
});
