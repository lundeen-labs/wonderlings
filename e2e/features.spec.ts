import { expect, test } from "@playwright/test";
import { openWarmUp, openWorldMap, passGate } from "./helpers";

test.describe("first launch warm-up", () => {
  test("skipping it lands on the map, and it does not come back on the next launch", async ({ page }) => {
    await openWorldMap(page);
    await page.reload();
    await expect(page.getByTestId("world-map")).toBeVisible();
    await expect(page.getByTestId("placement")).toHaveCount(0);
  });

  test("it shows no score and no timer, only a board and a way out", async ({ page }) => {
    await openWarmUp(page);
    await page.getByTestId("placement-start").click();
    await expect(page.getByTestId("placement-board")).toBeVisible();
    await expect(page.getByTestId("placement-skip")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/score|seconds|timer|points/i);
  });
});

test.describe("home screen navigation", () => {
  test("omits removed pills and keeps zone switch and Settings cogwheel working", async ({ page }) => {
    await openWorldMap(page);
    await expect(page.getByTestId("open-sandbox")).toHaveCount(0);
    await expect(page.getByTestId("open-collection")).toHaveCount(0);
    await expect(page.getByTestId("open-journal")).toHaveCount(0);
    await expect(page.getByTestId("jungle-host")).toHaveCount(0);

    await page.getByTestId("toggle-jungle-zone").click();
    await expect(page.getByTestId("world-map")).toHaveAttribute("data-zone", "canopy");

    const settings = page.getByTestId("open-settings");
    await expect(settings).toHaveAccessibleName("Settings");
    await settings.click();
    await expect(page.getByTestId("parental-gate")).toBeVisible();
  });
});

test.describe("play-together cards", () => {
  test("the grown-ups hub shows one card per region", async ({ page }) => {
    await openWorldMap(page);
    await passGate(page);
    const cards = page.getByTestId("coplay");
    await expect(cards).toBeVisible();
    for (const region of ["Banana Grove", "Lily Pond", "Tower Cliffs", "Seesaw River"]) {
      await expect(cards).toContainText(region);
    }
  });
});

test.describe("the story", () => {
  test("Newton's prologue asks the child to help, and Let's go! walks straight into Banana Grove", async ({ page }) => {
    await openWarmUp(page);
    await page.getByTestId("placement-skip").press("Enter");
    const moment = page.getByTestId("story-moment");
    await expect(moment).toContainText("Hello, explorer!");
    await expect(page.getByTestId("story-go")).toBeFocused();
    await page.getByTestId("story-go").press("Enter");
    await expect(page.getByTestId("board")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("world-map")).toBeVisible();
    await expect(page.getByTestId("story-moment")).toHaveCount(0);
  });
});
