import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("responsive scorebook", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const start = Date.now();
  await page.goto("/#/match/demo");
  await expect(page.locator(".score")).toBeVisible();
  console.log("Score visible in ms", Date.now() - start);
  await expect(page.getByRole("button", { name: "Live", exact: true })).toBeVisible({
    timeout: 10000,
  });
  for (const theme of ["light", "dark"]) {
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const name of ["Scorecard", "Predict", "Standings", "Chat", "Ask", "Commentary"]) {
        await page.getByRole("button", { name, exact: true }).click();
        if (info.project.name === "chromium" && width === 390 && name === "Scorecard") {
          await page.screenshot({ path: "docs/screenshots/" + theme + "-scorecard.png" });
          const result = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze();
          expect.soft(result.violations.map((v) => [v.id, v.nodes[0].target])).toEqual([]);
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          name,
        ).toBeLessThanOrEqual(width);
      }
      if (info.project.name === "chromium" && [390, 1440].includes(width))
        await page.screenshot({ path: "docs/screenshots/" + theme + width + ".png" });
    }
    await page.getByRole("button", { name: "Switch theme" }).click();
  }
  expect(errors).toEqual([]);
});
test("local disposable fan", async ({ page }) => {
  test.skip(!!process.env.BASE_URL, "local signup fixture");
  await page.goto("/#/match/demo");
  await page.getByRole("button", { name: "Sign in" }).first().click();
  await page.getByText("Create account").click();
  await page.getByLabel("Name", { exact: true }).fill("Practice fan");
  await page.getByLabel("Email").fill(randomUUID() + "@example.org");
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByText("Continue").click();
  await expect(page.getByText("Sign out")).toBeVisible();
  await page.getByText("Sign out").click();
});
