import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openWorldMap, passGate } from "./helpers";

// Child profiles (2026-12-27): a grown-up adds a child in the hub; with two children the app asks who is playing;
// each child keeps their own progress and settings; switching from the map reloads the other child.

/** Add a child from the grown-ups' hub, named `name`, grade `grade`, and play as them now. */
async function addChild(page: Page, name: string, grade: string): Promise<void> {
  await passGate(page);
  await page.getByTestId("add-child").click();
  await page.getByTestId("name-input").fill(name);
  await page.getByTestId("name-save").click();
  await page.getByTestId(`grade-${grade}`).click();
  await page.getByTestId("add-child-play").click();
}

/** The calm-mode flag saved in a database's appSettings. */
async function savedCalm(page: Page, dbName: string): Promise<unknown> {
  return page.evaluate(
    (name) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction("settings").objectStore("settings").get("appSettings");
          get.onsuccess = () => {
            resolve((get.result as { calmMode?: boolean } | undefined)?.calmMode);
            open.result.close();
          };
        };
      }),
    dbName,
  );
}

test.describe("child profiles", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "one project is enough for the profiles flow");
  });

  test("a second child is asked for on reload, plays apart from the first, and the picker passes axe", async ({ page }) => {
    test.setTimeout(90_000); // two warm-ups, a reload and two switches
    await openWorldMap(page); // child 1, no name
    await addChild(page, "Leo", "2");
    await expect(page.getByTestId("placement")).toBeVisible(); // a new child gets the warm-up
    await page.getByTestId("placement-skip").press("Enter");
    await page.getByTestId("story-later").press("Enter"); // Leo's own first visit opens the prologue
    await expect(page.getByTestId("map-greeting")).toContainText("Leo");

    // Leo turns on calm mode: it lands in Leo's database only.
    await passGate(page);
    await page.getByTestId("parent-open-settings").click();
    await page.getByTestId("toggle-calm").click();
    await expect.poll(() => savedCalm(page, "mathlings.child.child-2")).toBe(true);
    expect(await savedCalm(page, "mathlings")).toBe(false);
    await page.getByTestId("settings-back").click();

    await page.reload();
    await expect(page.getByTestId("who-is-playing")).toBeVisible({ timeout: 15_000 }); // boot opens both databases
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await page.getByTestId("who-child-1").click();
    await expect(page.getByTestId("map-greeting")).not.toContainText("Leo");
    await expect(page.locator("html")).not.toHaveAttribute("data-calm", "true"); // child 1 is not calm

    await page.getByTestId("map-switch-child").press("Enter"); // from the keyboard: the map's buttons wiggle, so they never hold still for a click
    await page.getByTestId("who-child-2").click();
    await expect(page.getByTestId("map-greeting")).toContainText("Leo");
  });
});
