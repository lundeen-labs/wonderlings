import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { openWorldMap, startNumberMeadow } from "./helpers";

// Baselines are per project and platform (see snapshotPathTemplate in playwright.config.ts).
// Animations are disabled by the config; reducedMotion is on, so the map's islands hold still and
// every jungle character holds a still pose. The stylesheet below opens every eye (blinks continue
// under reduced motion, as the spec asks), so a snapshot never catches a lid mid-blink.
const STILL = fileURLToPath(new URL("./visual-still.css", import.meta.url));

async function disablePlayMotion(page: import("@playwright/test").Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("mathlings");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction("settings", "readwrite");
          const store = tx.objectStore("settings");
          const get = store.get("appSettings");
          get.onsuccess = () => {
            const cur = (get.result as Record<string, unknown> | undefined) ?? {
              calmMode: false,
              reducedMotion: false,
              audio: true,
              bypassLocks: false,
              placementDone: true,
              volume: 0.6,
              music: true,
              musicVolume: 0.6,
              effects: true,
              effectsVolume: 0.8,
            };
            store.put({ ...cur, playMotion: false }, "appSettings");
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
}

test.describe("visual snapshots", () => {
  test("world map", async ({ page }) => {
    await openWorldMap(page);
    await disablePlayMotion(page);
    await expect(page.getByTestId("world-map")).toBeVisible();
    await expect(page.locator('[data-testid="character"][data-loading]')).toHaveCount(0);
    await expect(page).toHaveScreenshot("world-map.png", { fullPage: true, stylePath: STILL });
  });

  test("a started activity", async ({ page }) => {
    await startNumberMeadow(page);
    await disablePlayMotion(page);
    await page.getByTestId("region-number_meadow").click();
    // Every animal's drawing has arrived, and the guide has finished the welcome and the first
    // item's demonstration (2 s + 3 s) and is resting, so the picture is the board itself.
    await expect(page.locator('[data-testid="character"][data-loading]')).toHaveCount(0);
    await expect(page.getByRole("region", { name: "activity" })).toHaveAttribute("data-guide-state", "idle", {
      timeout: 10_000,
    });
    await expect(page.getByTestId("demo-ghost")).toHaveCount(0);
    await expect(page).toHaveScreenshot("activity.png", { fullPage: true, stylePath: STILL });
  });

  async function waitActivitySettled(page: import("@playwright/test").Page) {
    await expect(page.locator('[data-testid="character"][data-loading]')).toHaveCount(0);
    await expect(page.getByRole("region", { name: "activity" })).toHaveAttribute("data-guide-state", "idle", {
      timeout: 12_000,
    });
    await expect(page.getByTestId("demo-ghost")).toHaveCount(0);
  }

  test("canopy map", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium");
    await openWorldMap(page);
    await disablePlayMotion(page);
    await page.getByTestId("toggle-jungle-zone").click();
    await expect(page.getByTestId("world-map")).toBeVisible();
    await expect(page.locator('[data-testid="character"][data-loading]')).toHaveCount(0);
    await expect(page).toHaveScreenshot("canopy-map.png", { fullPage: true, stylePath: STILL });
  });

  const TRAIL_SNAPSHOTS: Array<[string, string]> = [
    ["region-fact_forest", "jungle-lily-pond.png"],
    ["region-place_valley", "jungle-tower-cliffs.png"],
    ["region-balance_bay", "jungle-seesaw-river.png"],
  ];
  for (const [testId, filename] of TRAIL_SNAPSHOTS) {
    test(`jungle trail: ${filename}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium");
      await openWorldMap(page);
      await disablePlayMotion(page);
      await page.getByTestId(testId).click();
      await waitActivitySettled(page);
      await expect(page).toHaveScreenshot(filename, { fullPage: true, stylePath: STILL });
    });
  }

  const CANOPY_SNAPSHOTS: Array<[string, string]> = [
    ["region-jaguar_rocks", "jungle-jaguar-rocks.png"],
    ["region-toucan_treetops", "jungle-toucan-treetops.png"],
    ["region-hammock_hollow", "jungle-hammock-hollow.png"],
  ];
  for (const [testId, filename] of CANOPY_SNAPSHOTS) {
    test(`canopy activity: ${filename}`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium");
      await openWorldMap(page);
      await disablePlayMotion(page);
      await page.getByTestId("toggle-jungle-zone").click();
      await page.getByTestId(testId).click();
      await waitActivitySettled(page);
      await expect(page).toHaveScreenshot(filename, { fullPage: true, stylePath: STILL });
    });
  }
});
