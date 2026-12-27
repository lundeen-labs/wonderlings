import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openWorldMap, watchCelebration } from "./helpers";

// The Coral Reef is the second open land: from the Jungle's globe to the World map, into the reef's page,
// and Shell Beach plays with Shelly in the reef's words, on the reef's painting, with no axe violation.
test.describe("the Coral Reef", () => {
  test("Shell Beach plays with Shelly on the reef's painting, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await page.getByTestId("land-reef").click(); // the open Coral Reef
    await expect(page.getByTestId("land-view")).toHaveAttribute("data-built", "true");
    await page.getByRole("button", { name: /^Shell Beach: Math/ }).click(); // Shelly's place
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("land-backdrop")).toHaveAttribute("data-land", "reef"); // the reef's painting, not the jungle path
    await expect(page.getByTestId("story-ask")).toContainText("Click, clack!"); // Shelly's sound
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    if (process.env.REEF_SHOT) await page.screenshot({ path: `${process.env.REEF_SHOT}-${test.info().project.name}.png` }); // a look for a person, on request
  });

  // Octopus Cave: Inky's pearl path to 120, in strings of ten. Every pearl is a 56 px button, Inky moves by drag,
  // by arrow key and by step button, and the right pearl celebrates.
  test("Octopus Cave plays Inky's pearl path: drag, keys and steps, every pearl at least 56 px, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await page.getByTestId("land-reef").click();
    await page.getByRole("button", { name: /^Octopus Cave: Math/ }).click(); // Inky's place
    await expect(page.getByTestId("pearl-path")).toBeVisible();
    await expect(page.getByTestId("land-backdrop")).toHaveAttribute("data-land", "reef");
    await expect(page.getByTestId("story-ask")).toContainText("Wiggle, wiggle!"); // Inky's sound
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

    // Every pearl, Inky and the step buttons are at least 56 CSS px on this screen. On the smallest sideways phone
    // (667 x 375) the task's words now keep their own band above the path instead of covering it (Tyler,
    // 2026-12-06: words never cover the board), so the path is drawn a little smaller there: at least 44 px.
    const least = test.info().project.name === "phone-landscape" ? 44 : 56;
    for (const box of await page.locator('[data-testid^="pearl-"][aria-label^="pearl"], [data-testid="inky"], [data-testid^="step-"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(least);
    }

    // The ask names the start and how far to go: "I'm on pearl 9. Count on 2 pearls with me."
    const ask = await page.getByTestId("story-ask").innerText();
    const match = /pearl (\d+)\. (?:Count (on|back) (\d+) pearls?|Swim me to the pearl that is 10 (more|less))/.exec(ask);
    if (!match) throw new Error(`unexpected ask: ${ask}`);
    const start = Number(match[1]);
    const target = match[2] ? start + (match[2] === "on" ? 1 : -1) * Number(match[3]) : start + (match[4] === "more" ? 10 : -10);
    const inky = page.getByTestId("inky");
    await expect(inky).toHaveAccessibleName(`Inky the octopus, on ${start}`);

    // A drag: carry Inky to the pearl below his own and let go there.
    const from = await inky.boundingBox();
    const below = await page.getByTestId(`pearl-${start + 10}`).boundingBox();
    if (from && below) {
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(below.x + below.width / 2, below.y + below.height / 2, { steps: 8 });
      await page.mouse.up();
      await expect(inky).toHaveAccessibleName(`Inky the octopus, on ${start + 10}`);
    }

    // The keyboard: Up is one string back up; then the step buttons walk to the target.
    await inky.focus();
    await page.keyboard.press("ArrowUp");
    await expect(inky).toHaveAccessibleName(`Inky the octopus, on ${start}`);
    const steps = target - start;
    const button = Math.abs(steps) === 10 ? (steps > 0 ? "step-down" : "step-up") : steps > 0 ? "step-on" : "step-back";
    const celebrated = watchCelebration(page); // the right pearl answers by itself (player/autoCommit.ts)
    for (let i = 0; i < (Math.abs(steps) === 10 ? 1 : Math.abs(steps)); i++) await page.getByTestId(button).click();
    await expect(inky).toHaveAccessibleName(`Inky the octopus, on ${target}`);
    await celebrated; // graded right, with no Done press
    if (process.env.REEF_SHOT) await page.screenshot({ path: `${process.env.REEF_SHOT}-cave-${test.info().project.name}.png` });
  });

  // Coral Garden: Clementine's story problems (the bar model of anemone rooms) and three schools to add (coral
  // ten-frames). The board is the garden's, every fish is a real button at least 56 px on screen, the right answer
  // placed from the keyboard reaches the celebration, and axe finds nothing.
  test("Coral Garden plays with Clementine from the keyboard to the celebration, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await page.getByTestId("land-reef").click(); // the open Coral Reef
    await page.getByRole("button", { name: /^Coral Garden: Math/ }).click(); // Clementine's place
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("land-backdrop")).toHaveAttribute("data-land", "reef"); // the reef's painting
    await expect(page.getByTestId("story-ask")).toContainText("Bloop!"); // Clementine's sound
    await expect(page.getByTestId("dom-mirror")).toHaveAttribute("data-theme", "garden"); // the garden board
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    if (process.env.GARDEN_SHOT) await page.screenshot({ path: `${process.env.GARDEN_SHOT}-${test.info().project.name}.png` }); // a look for a person, on request

    const pieces = page.getByTestId("entity-node");
    for (const piece of (await pieces.all()).slice(0, 3)) {
      const box = await piece.boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(55.5); // a 56 px target on every screen
    }
    // The answer: every fish for three schools; for a story, the number the "?" room is missing.
    const bar = (await page.getByTestId("bar-model").count()) > 0;
    let key = await pieces.count();
    if (bar) {
      const whole = await roomNumber(page, "bar-whole");
      const [p0, p1] = [await roomNumber(page, "bar-part-0"), await roomNumber(page, "bar-part-1")];
      key = whole === undefined ? (p0 ?? 0) + (p1 ?? 0) : whole - (p0 ?? p1 ?? 0);
    }
    const celebrated = watchCelebration(page); // the right count answers by itself (player/autoCommit.ts)
    for (let i = 0; i < key; i++) {
      await pieces.nth(i).focus();
      await page.keyboard.press("Enter"); // pick up
      await page.keyboard.press("Enter"); // drop in the next open place
    }
    await celebrated; // graded right, with no Done press
  });
});

/** The number in a garden room's accessible label ("the whole room, 8: empty"), or undefined for the "?" room. */
async function roomNumber(page: Page, id: string): Promise<number | undefined> {
  const label = (await page.getByTestId(`snap-${id}`).getAttribute("aria-label")) ?? "";
  const m = /room, (\d+)/.exec(label);
  return m ? Number(m[1]) : undefined;
}
