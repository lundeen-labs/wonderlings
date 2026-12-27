import { expect, type Page } from "@playwright/test";

/** Open the app on a first launch, skip the grown-up's name and grade screens, and wait for the silent warm-up to be on screen. */
export async function openWarmUp(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByTestId("name-skip").press("Enter"); // first launch asks for the child's name: go on without one
  await page.getByTestId("grade-skip").press("Enter"); // then the grade, asked with or without a name
  await expect(page.getByTestId("placement")).toBeVisible();
}

/**
 * Open the app and wait for the world map (the home screen). A fresh browser context is a
 * first launch, which opens the warm-up, so it is skipped the way a child or parent would:
 * with its Skip button. It is pressed from the keyboard so the pointer never rests on a
 * station (a hovered station's guide waves, which would make the map's snapshot depend on the pointer).
 */
export async function openWorldMap(page: Page): Promise<void> {
  await openWarmUp(page);
  await page.getByTestId("placement-skip").press("Enter");
  await expect(page.getByTestId("world-map")).toBeVisible();
  // The prologue opens over the map on a first visit; "Later" closes it and it never returns.
  await expect(page.getByTestId("story-moment")).toHaveAttribute("data-beat", "prologue");
  await page.getByTestId("story-later").press("Enter");
  await expect(page.getByTestId("story-moment")).toHaveCount(0);
}

/**
 * Open a free-play board from the picker. The picker shows as many cards as fit and pages the rest behind its
 * ▶ arrow (game/PagedGrid.tsx), so on a phone a later board is on a later page: press ▶ until the board's card
 * is on screen (at most once per board, so a missing board fails instead of looping), then tap it.
 */
export async function pickSandboxBoard(page: Page, kind: string): Promise<void> {
  const card = page.getByTestId(`sandbox-pick-${kind}`); // the board's card in the picker
  await expect(page.getByTestId("sandbox-picker")).toBeVisible(); // the picker is open
  for (let i = 0; i < 8 && !(await card.isVisible()); i++) await page.getByTestId("sandbox-grid-next").click(); // turn the page until the card shows
  await card.click(); // open the board
}

/**
 * Open a land's area by name. Held sideways with room, the areas stand on the painting; on a phone (a short screen,
 * since the 2026-12-27 fit pass) or upright they are paged cards (game/PagedGrid.tsx): press ▶ until the area shows.
 */
export async function openLandArea(page: Page, name: string): Promise<void> {
  await expect(page.getByTestId("land-view")).toHaveAttribute("data-built", "true");
  const card = page.getByRole("button", { name: new RegExp(`^${name}: `) }); // the area's station or card
  for (let i = 0; i < 8 && !(await card.isVisible()); i++) await page.getByTestId("land-areas-next").click(); // turn the page until it shows
  await card.click();
}

/**
 * Start Banana Grove (region id number_meadow). A fresh browser context has an empty IndexedDB, and the session
 * picks its first item deterministically from the content (no randomness), so every run
 * opens the same first activity: a ten-frame ("Put N berries in my basket").
 */
export async function startNumberMeadow(page: Page): Promise<void> {
  await openWorldMap(page);
  await page.getByTestId("region-number_meadow").click();
  await expect(page.getByTestId("board")).toBeVisible();
  await expect(page.getByTestId("entity-node").first()).toBeVisible();
}

/** The number of berries the story asks for, read from the visible prompt. */
export async function askedCount(page: Page): Promise<number> {
  const ask = (await page.getByTestId("story-ask").innerText()).trim();
  const match = /(\d+)/.exec(ask);
  if (!match) throw new Error(`No number in the prompt: "${ask}"`);
  return Number(match[1]);
}

/** What the focused element is, in the terms the keyboard helpers care about. */
async function focusKind(page: Page): Promise<"free-piece" | "done" | "other"> {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el) return "other";
    const text = el.textContent ?? "";
    if (el.getAttribute("data-testid") === "entity-node" && text.includes(", free")) return "free-piece";
    if (el instanceof HTMLButtonElement && /^\s*✓?\s*Done\s*$/.test(text)) return "done";
    return "other";
  });
}

/** Press Tab until the focused element is of the wanted kind; fail with a clear message if it never is. */
async function tabUntil(page: Page, wanted: "free-piece" | "done"): Promise<void> {
  for (let presses = 0; presses < 40; presses += 1) {
    await page.keyboard.press("Tab");
    if ((await focusKind(page)) === wanted) return;
  }
  throw new Error(`Tab never reached ${wanted}`);
}

/**
 * Place `count` pieces using only the keyboard: Tab to a free piece, Enter to pick it up,
 * Enter again to drop it in the next open slot (tap-to-place).
 */
export async function placeByKeyboard(page: Page, count: number): Promise<void> {
  // Start from the top of the page so Tab order is the reading order.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let placed = 0; placed < count; placed += 1) {
    await tabUntil(page, "free-piece");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(placed + 1);
  }
}

/** Tab to the Done button and press it with Enter. */
export async function pressDoneByKeyboard(page: Page): Promise<void> {
  await tabUntil(page, "done");
  await page.keyboard.press("Enter");
}

/**
 * Finish the current ten-frame correctly, keyboard only, and wait for the celebration beat. No Done press: a correct
 * board answers by itself once it holds still (player/autoCommit.ts), as it does for a child.
 */
export async function completeActivityByKeyboard(page: Page): Promise<void> {
  const count = await askedCount(page); // how many the guide asked for
  await placeByKeyboard(page, count); // place exactly that many
  // locator.waitFor watches without backing off, so a short praise beat (reduced motion) is never missed between
  // two polls the way expect's 100-250-500-1000 ms retries can miss it.
  await page.locator('[data-feedback="celebrating"]').waitFor({ state: "visible", timeout: 10_000 }); // the board answered by itself
}

/**
 * Start watching for the celebration before the last move of a right answer. A correct board answers by itself once
 * it holds still (player/autoCommit.ts), so a test presses no Done; the beat can be short (reduced motion), so the
 * watch begins before the answer and never polls past it. Await the returned promise after the move.
 */
export function watchCelebration(page: Page, timeout = 15_000): Promise<void> {
  return page.locator('[data-testid="board"][data-celebrating="true"]').waitFor({ state: "attached", timeout });
}

/** Read the grown-up gate's question ("What is 4 × 7?") and return its answer. */
export async function solveGate(page: Page): Promise<number> {
  const text = await page.getByTestId("parental-gate").innerText();
  const match = /(\d+)\s*×\s*(\d+)/.exec(text);
  if (!match) throw new Error(`No product in the gate text: "${text}"`);
  return Number(match[1]) * Number(match[2]);
}

/** Open the grown-ups gate from the map and pass it. */
export async function passGate(page: Page): Promise<void> {
  await page.getByTestId("open-settings").click();
  await expect(page.getByTestId("parental-gate")).toBeVisible();
  await page.getByTestId("gate-input").fill(String(await solveGate(page)));
  await page.getByTestId("gate-submit").click();
  await expect(page.getByTestId("parent-hub")).toBeVisible();
}

/**
 * Place a wrong number of pieces for the asked count: one too many (one too few when the ask is the full ten).
 * One too many passes through the right count on the way, and a right board answers by itself after holding still
 * for `AUTO_COMMIT_SETTLE_MS` (player/autoCommit.ts), so a slow machine could see the board answer before the extra
 * piece lands. The page's clock is held while the pieces go down, so the settle wait cannot run out between two
 * moves; the next move cancels it, as a child counting past the target is never cut off. Call `installHeldClock`
 * before the page loads. Returns the number placed.
 */
export async function placeWrongByKeyboard(page: Page, asked: number): Promise<number> {
  const wrong = asked < 10 ? asked + 1 : asked - 1;
  await page.clock.pauseAt(new Date(Date.now() + 1000)); // hold the page's timers while the pieces go down
  await placeByKeyboard(page, wrong);
  await page.clock.resume(); // the board is wrong now, so no answer is waiting to fire
  return wrong;
}

/** Let `placeWrongByKeyboard` hold the page's clock later: install Playwright's clock before the page loads. */
export async function installHeldClock(page: Page): Promise<void> {
  await page.clock.install();
}
