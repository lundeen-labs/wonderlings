import { expect, test, type Page } from "@playwright/test";
import { openWorldMap, pickSandboxBoard } from "./helpers"; // home screen, and a free-play board through the paged picker

// The rest of the suite runs under reduced motion, where every physics motion is already at its
// end. These tests turn motion ON so the fixed-step world actually flies, bounces and settles.
test.use({ contextOptions: { reducedMotion: "no-preference" } });

/**
 * Record every state the board's physics frame loop reports (`data-physics` on the stage: "moving"
 * while the fixed-step world asks for frames, "asleep" once it has stopped). The jungle guide on
 * the same screen breathes on its own frame loop the whole time (the spec's continuous 2 s idle
 * breath), so the physics loop is watched through the attribute it writes, not through a count of
 * every requestAnimationFrame on the page.
 */
async function recordPhysics(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __physics: string[] };
    w.__physics = [];
    new MutationObserver((records) => {
      for (const r of records) {
        const value = (r.target as Element).getAttribute("data-physics");
        if (value !== null) w.__physics.push(value);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-physics"] });
  });
}

const physicsStates = (page: Page) => page.evaluate(() => (window as unknown as { __physics: string[] }).__physics);

/** The physics loop ran during the move, and has now stopped with the landing sparkle faded. */
async function expectLoopRanThenStopped(page: Page): Promise<void> {
  const stage = page.getByTestId("dom-mirror");
  await expect(stage).toHaveAttribute("data-physics", "asleep", { timeout: 8000 });
  await expect(stage).toHaveAttribute("data-particles", "idle", { timeout: 8000 });
  const states = await physicsStates(page);
  expect(states).toContain("moving");
  expect(states.at(-1)).toBe("asleep");
}

test.describe("physics with motion on", () => {
  test("a dragged banana falls into its cell, settles exactly on it, and the physics frame loop stops", async ({ page }) => {
    await recordPhysics(page);
    await openWorldMap(page);
    // Free play's basket: the same board and physics as a lesson, but ungraded, so a full basket does not answer by
    // itself and move on (player/autoCommit.ts) while the landing is being measured.
    await page.getByTestId("open-sandbox").click(); // free play
    await pickSandboxBoard(page, "ten_frame"); // the basket board

    const piece = page.getByTestId("entity-node").first();
    const cell = page.locator("[data-snap-id]").first();
    const from = await piece.boundingBox();
    const to = await cell.boundingBox();
    if (!from || !to) throw new Error("piece or cell has no box");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    // Release a little above the cell (a third of its height, so it stays inside the catch radius however small the
    // board is drawn): the banana falls the rest of the way.
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2 - to.height / 3, { steps: 12 });
    await page.mouse.up();

    // The scene (and so the screen-reader label) changes at once.
    await expect(cell).toHaveAttribute("aria-label", /filled, 1 of 1/);
    // The drawing lands, bounces once and comes to rest exactly centred on the cell.
    await expect
      .poll(async () => {
        const p = await piece.boundingBox();
        const c = await cell.boundingBox();
        if (!p || !c) return Number.POSITIVE_INFINITY;
        return Math.hypot(p.x + p.width / 2 - (c.x + c.width / 2), p.y + p.height / 2 - (c.y + c.height / 2));
      })
      .toBeLessThan(0.5);
    // Asleep: once the landing sparkle has faded the board's own loops ask for no more frames.
    await expectLoopRanThenStopped(page);
  });

  test("a seesaw loaded past its end stop in a rush rests on the stop and its frame loop stops", async ({ page }) => {
    await recordPhysics(page);
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await pickSandboxBoard(page, "balance"); // the seesaw board, paging the picker on a phone
    // Six right-hand stones tapped as fast as possible, so they land while the beam is still swinging.
    const right = page.getByTestId("entity-node").filter({ hasText: /on the right/ });
    for (let i = 0; i < 6; i++) await right.nth(i).click();
    await expect(page.getByTestId("sandbox-caption")).toContainText("right 6");
    await expect(page.getByTestId("sandbox-beam")).toHaveAttribute("data-angle", "15");
    await expect.poll(() => page.getByTestId("sandbox-beam").getAttribute("transform")).toBe("rotate(15.000 180 96)");
    // Before the resting-contact fix the beam rattled on the stop forever at 60 frames a second.
    await expectLoopRanThenStopped(page);
  });
});
