import { expect, test } from "@playwright/test";
import { openWarmUp, openWorldMap, passGate, placeByKeyboard } from "./helpers";

test.describe("first launch warm-up", () => {
  test("skipping it lands on the map, and it does not come back on the next launch", async ({ page }) => {
    await openWorldMap(page);
    await page.reload();
    await expect(page.getByTestId("world-map")).toBeVisible({ timeout: 15_000 }); // a cold boot, like the profiles spec's reload waits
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

test.describe("free play", () => {
  test("placing berries updates the live count, and Clear empties the board", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await page.getByTestId("sandbox-pick-ten_frame").click();
    const caption = page.getByTestId("sandbox-caption");
    await expect(caption).toBeVisible();
    const before = await caption.innerText();

    await placeByKeyboard(page, 2);
    await expect(caption).not.toHaveText(before);
    await expect(caption).toContainText("2");

    await page.getByTestId("sandbox-clear").click();
    await expect(caption).toHaveText(before);
    await expect(page.locator('[data-snap-id][aria-label*="filled"]')).toHaveCount(0);
  });

  test("free play never offers a Done button, so nothing is graded", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-sandbox").click();
    await page.getByTestId("sandbox-pick-make_ten").click();
    await expect(page.getByTestId("sandbox")).toBeVisible();
    await expect(page.getByRole("button", { name: /done/i })).toHaveCount(0);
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
  test("The prologue asks the child to help, and Let's go! walks straight into Banana Grove", async ({ page }) => {
    await openWarmUp(page);
    await page.getByTestId("placement-skip").press("Enter");
    const moment = page.getByTestId("story-moment");
    await expect(moment).toContainText("Hello, explorer!");
    await expect(page.getByTestId("story-go")).toBeFocused();
    await page.getByTestId("story-go").press("Enter");
    await expect(page.getByTestId("board")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("world-map")).toBeVisible({ timeout: 15_000 }); // a cold boot, like the profiles spec's reload waits
    await expect(page.getByTestId("story-moment")).toHaveCount(0);
  });

  test("the journal shows the jungle's places and the lands to come", async ({ page }) => {
    await openWorldMap(page);
    await page.getByTestId("open-journal").click();
    await expect(page.getByTestId("journal-land-jungle")).toBeVisible();
    // The journal shows one land at a time: walk the ▶ arrow until the Sky's page is open (bounded by the 14 lands).
    for (let i = 0; i < 14 && (await page.getByTestId("journal-tab-sky").count()) === 0; i++) await page.getByTestId("journal-next-land").click();
    await expect(page.getByTestId("journal-land-sky")).toContainText("Coming soon"); // the Sky is not built yet
  });
});
