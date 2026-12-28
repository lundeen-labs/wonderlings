import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  askedCount,
  completeActivityByKeyboard,
  openWarmUp,
  openWorldMap,
  passGate,
  placeByKeyboard,
  pressDoneByKeyboard,
  startNumberMeadow,
} from "./helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Run axe against the current screen and fail with every violation spelled out. */
async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.help}\n` +
      violation.nodes.map((node) => `    ${node.target.join(" ")}\n    ${node.failureSummary}`).join("\n"),
  );
  expect(summary, `axe found ${results.violations.length} violation(s)`).toEqual([]);
}

test.describe("accessibility: axe, WCAG 2.1 A and AA", () => {
  test("world map", async ({ page }) => {
    await openWorldMap(page);
    await expectNoViolations(page);
  });

  test("a started activity", async ({ page }) => {
    await startNumberMeadow(page);
    await expectNoViolations(page);
  });

  test("the world map and Coral Reef", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("globe-button").click();
    await expect(page.getByTestId("world-view")).toBeVisible();
    await expectNoViolations(page);
    await page.getByTestId("land-reef").click();
    await expect(page.getByTestId("land-view")).toBeVisible();
    await expectNoViolations(page);
  });

  test("the parental gate", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-settings").click();
    await expect(page.getByTestId("parental-gate")).toBeVisible();
    await expectNoViolations(page);
  });

  test("the grown-ups hub after passing the gate", async ({ page }) => {
    await openWorldMap(page);
    await passGate(page);
    await expectNoViolations(page);
  });

  test("the settings screen", async ({ page }) => {
    await openWorldMap(page);
    await passGate(page);
    await page.getByTestId("parent-open-settings").click();
    await expect(page.getByTestId("settings")).toBeVisible();
    await expectNoViolations(page);
  });

  test("the warm-up intro on first launch", async ({ page }) => {
    await openWarmUp(page);
    await expectNoViolations(page);
  });

  test("a warm-up item", async ({ page }) => {
    await openWarmUp(page);
    await page.getByTestId("placement-start").click();
    await expect(page.getByTestId("placement-board")).toBeVisible();
    await expectNoViolations(page);
  });

  // The two states a child spends the most time reading after the board itself.
  test("the celebration beat", async ({ page }) => {
    await startNumberMeadow(page);
    await completeActivityByKeyboard(page);
    await expectNoViolations(page);
  });

  test("the hint panel after a wrong answer", async ({ page }) => {
    await startNumberMeadow(page);
    const asked = await askedCount(page);
    await placeByKeyboard(page, asked < 10 ? asked + 1 : asked - 1);
    await pressDoneByKeyboard(page);
    await expect(page.getByTestId("hint-panel")).toBeVisible();
    await expectNoViolations(page);
  });
});
