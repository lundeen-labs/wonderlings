import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  askedCount,
  completeActivityByKeyboard,
  openWarmUp,
  openWorldMap,
  passGate,
  pickSandboxBoard, // opens a free-play board through the paged picker
  installHeldClock,
  placeWrongByKeyboard,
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

  test("the collection", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-collection").click();
    await expect(page.getByTestId("collection")).toBeVisible();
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

  test("the free-play picker and a free-play board", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await expect(page.getByTestId("sandbox-picker")).toBeVisible();
    await expectNoViolations(page);
    await pickSandboxBoard(page, "base_ten"); // the base-ten board, paging the picker on a phone
    await expect(page.getByTestId("sandbox")).toBeVisible();
    await expectNoViolations(page);
  });

  // The two states a child spends the most time reading after the board itself.
  test("the celebration beat", async ({ page }) => {
    await startNumberMeadow(page);
    await completeActivityByKeyboard(page);
    await expectNoViolations(page);
  });

  test("the hint panel after a wrong answer", async ({ page }) => {
    await installHeldClock(page);
    await startNumberMeadow(page);
    await placeWrongByKeyboard(page, await askedCount(page));
    await pressDoneByKeyboard(page);
    await expect(page.getByTestId("hint-panel")).toBeVisible();
    await expectNoViolations(page);
  });
});
