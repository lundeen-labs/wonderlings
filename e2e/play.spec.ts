import { expect, test } from "@playwright/test";
import {
  askedCount,
  completeActivityByKeyboard,
  installHeldClock,
  placeByKeyboard,
  placeWrongByKeyboard,
  pressDoneByKeyboard,
  startNumberMeadow,
} from "./helpers";

test.describe("playing a ten-frame activity", () => {
  test("keyboard only: place every berry and the board celebrates by itself", async ({ page }) => {
    await startNumberMeadow(page);
    const locked = page.locator('[data-testid="board"][data-celebrating="true"]'); // the board, locked while the praise plays
    const lockedSeen = locked.waitFor({ state: "attached", timeout: 15_000 }); // watched continuously from before the answer
    await completeActivityByKeyboard(page); // the right berries; the board answers by itself
    await lockedSeen; // the beat was held on screen (the flashcard fix) with the board locked under it
  });

  test("the right answer moves on by itself: no Done, no Next", async ({ page }) => { // auto-advance (Tyler, 2026-11-05)
    await startNumberMeadow(page); // the first ten-frame item
    const firstAsk = (await page.getByTestId("story-ask").innerText()).trim(); // what the guide asked
    await placeByKeyboard(page, await askedCount(page)); // exactly the berries asked for, and no Done
    // It answers by itself, the praise plays and ends on its own, and the next item is on screen. (The celebration
    // itself can be over between two polls on a busy machine, so the test checks where the child ends up.)
    await expect(page.getByTestId("story-ask")).not.toHaveText(firstAsk, { timeout: 20_000 }); // the next item, with no press
    await expect(page.getByTestId("board")).not.toHaveAttribute("data-celebrating", "true"); // and it is ready to play
  });

  test("pointer: dragging one berry into a cell fills that cell", async ({ page }) => {
    await startNumberMeadow(page);
    const piece = page.locator('[data-testid="entity-node"]').first();
    const cell = page.locator("[data-snap-id]").first();
    const from = await piece.boundingBox();
    const to = await cell.boundingBox();
    if (!from || !to) throw new Error("piece or cell has no box");

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();

    await expect(cell).toHaveAttribute("aria-label", /filled, 1 of 1/);
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(1);
  });

  test("a wrong answer shows the hint panel and never solves it for the child", async ({ page }) => {
    await installHeldClock(page);
    await startNumberMeadow(page);
    const asked = await askedCount(page);
    // One berry too many (or one too few when the ask is already the full ten).
    const wrong = await placeWrongByKeyboard(page, asked);
    await pressDoneByKeyboard(page);

    const hint = page.getByTestId("hint-panel");
    await expect(hint).toBeVisible();
    // The first miss is the lightest rung of the ladder, never the worked example.
    await expect(hint).toHaveAttribute("data-hint-step", "nudge");
    await expect(page.locator('[data-feedback="celebrating"]')).toHaveCount(0);
    // The child's attempt is left exactly as they made it.
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(wrong);
    await expect(page.getByTestId("board")).not.toHaveAttribute("data-celebrating", "true");
  });
});
