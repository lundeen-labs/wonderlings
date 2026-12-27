import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openWorldMap, watchCelebration } from "./helpers";

// Toucan Treetops, the Jungle's fifth place, plays: Palette's station on the journey map opens her pattern strip,
// she asks in her own words, the board is axe-clean, and copying her pattern by tapping the pieces in order is
// graded right (the celebration opens).
test.describe("Toucan Treetops", () => {
  test("Palette's pattern strip plays from the Jungle map, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("toggle-jungle-zone").click();
    const station = page.getByTestId("region-toucan_treetops");
    await expect(station).toHaveAccessibleName("Toucan Treetops: Math, Patterns & Sorting");
    await station.click();
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("story-ask")).toContainText("Kraa!"); // Palette's sound
    await expect(page.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "treetops");
    if (process.env.TREETOPS_SHOT) await page.screenshot({ path: `${process.env.TREETOPS_SHOT}-board-${test.info().project.name}.png` }); // a look for a person, on request
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

    // The first item copies Palette's pattern: read her nests, then tap the same pieces in order.
    await expect(page.getByTestId("pattern-strip")).toBeVisible();
    const nests = page.locator('[data-snap-id^="shown-nest-"]');
    const pattern = (await nests.evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? ""))).map((label) => /: (\w+):/.exec(label)?.[1] ?? "");
    expect(pattern.length).toBeGreaterThan(1);
    const celebrated = watchCelebration(page); // the copied pattern answers by itself (player/autoCommit.ts)
    for (const piece of pattern) {
      const free = page.getByTestId("entity-node").filter({ hasText: new RegExp(`^${piece} \\d+, free$`) }).first();
      await free.click();
    }
    await expect(page.locator('[data-snap-id^="slot-"][aria-label*="filled"]')).toHaveCount(pattern.length);
    await celebrated; // graded right, with no Done press
    if (process.env.TREETOPS_SHOT) await page.screenshot({ path: `${process.env.TREETOPS_SHOT}-done-${test.info().project.name}.png` });
  });
});
