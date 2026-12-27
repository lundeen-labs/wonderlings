import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openWorldMap } from "./helpers";

// The Jungle's two newer areas play from their own stations on the Jungle map: Jaguar Rocks (Sage's quick looks,
// shown openly with stone number cards) and Hammock Hollow (Zen's number bonds with coconuts), each axe-clean.

async function axeClean(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/** A look for a person, on request (JUNGLE_SHOT=<path prefix>). */
async function shot(page: Page, name: string): Promise<void> {
  if (process.env.JUNGLE_SHOT) await page.screenshot({ path: `${process.env.JUNGLE_SHOT}-${name}-${test.info().project.name}.png` });
}

test.describe("the Jungle's opened areas", () => {
  test("Jaguar Rocks: Sage's quick look stays in view, a stone card answers it, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("toggle-jungle-zone").click();
    await page.getByTestId("region-jaguar_rocks").click(); // Sage's station in Canopy & Glade
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("quick-look")).toBeVisible();
    await expect(page.getByTestId("story-ask")).toContainText("Mrrr. One quick look!"); // Sage's sound
    const picture = page.getByTestId("look-picture");
    await expect(picture).toBeVisible();
    const count = Number(await page.getByTestId("look-things").getAttribute("data-count"));
    await axeClean(page);
    await shot(page, "rocks");
    await page.waitForTimeout(1500); // the picture is never flashed away: still there after a pause
    await expect(picture).toBeVisible();
    const card = page.getByRole("button", { name: String(count), exact: true });
    const box = await card.boundingBox();
    expect(box && box.width >= 56 && box.height >= 56).toBe(true); // a big target
    await card.click();
    await expect(page.getByTestId("beat-praise")).toContainText(String(count));
  });

  test("Hammock Hollow: coconuts into Zen's number bond, by keyboard, axe-clean", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("toggle-jungle-zone").click();
    await page.getByTestId("region-hammock_hollow").click(); // Zen's station in Canopy & Glade
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(page.getByTestId("story-ask")).toContainText("Mmm, slowly."); // Zen's sound
    await expect(page.getByTestId("number-bond")).toBeVisible();
    await axeClean(page);
    await shot(page, "hollow");
    // Read the bond from its tags: the missing circle says "?", the other two their numbers.
    const tag = async (spot: string) => (await page.getByTestId(`bond-tag-${spot}`).textContent())?.trim() ?? "";
    const [whole, left, right] = [await tag("whole"), await tag("left"), await tag("right")];
    const key = whole === "?" ? Number(left) + Number(right) : Number(whole) - Number(left);
    const coconuts = page.getByRole("button", { name: /^coconut \d+/ });
    // No Done press: the right bond answers by itself (player/autoCommit.ts). Watch for the praise from before the answer.
    const praised = page.getByTestId("beat-praise").filter({ hasText: "make" }).waitFor({ state: "attached", timeout: 15_000 });
    for (let i = 0; i < key; i++) {
      await coconuts.nth(i).focus();
      await page.keyboard.press("Enter"); // pick up
      await page.keyboard.press("Enter"); // drop in the one open circle
    }
    await expect(page.getByTestId("bond-count")).toContainText(`${key} coconut`);
    await praised; // the board answered by itself and Zen's praise names the bond
  });
});
