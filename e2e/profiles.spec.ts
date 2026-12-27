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

/** Put children 2..n on the device list and give every child a 20-letter name (the longest allowed). */
async function seedChildren(page: Page, n: number): Promise<void> {
  await page.evaluate(async (count) => {
    const open = (name: string) =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(name);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
    const put = (db: IDBDatabase, store: string, value: unknown, key?: string) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(store, "readwrite");
        tx.objectStore(store).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    const device = await open("mathlings");
    for (let i = 2; i <= count; i++) await put(device, "children", { id: `child-${i}`, order: i - 1, dbName: `mathlings.child.child-${i}`, createdAt: i });
    device.close();
  }, n);
  await page.reload(); // boot opens (and so creates) every child's database
  await expect(page.getByTestId("who-is-playing")).toBeVisible({ timeout: 15_000 });
  await page.evaluate(async (count) => {
    for (let i = 1; i <= count; i++) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(i === 1 ? "mathlings" : `mathlings.child.child-${i}`);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("profile", "readwrite");
        tx.objectStore("profile").put({ name: `Wwwwwwwww Wwwwwwww${i}`.slice(0, 20), updatedAt: 1 }, "child");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    }
  }, n);
  await page.reload();
  await expect(page.getByTestId("who-is-playing")).toBeVisible({ timeout: 15_000 });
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

  for (const n of [3, 5, 6]) {
    test(`"who is playing?" fits a sideways phone with ${n} children, every button whole and on screen`, async ({ page }) => {
      test.setTimeout(90_000);
      await openWorldMap(page);
      await seedChildren(page, n);
      for (const size of [{ width: 667, height: 375 }, { width: 640, height: 320 }]) {
        await page.setViewportSize(size);
        await page.waitForTimeout(300); // the layout settles
        const boxes = await page.locator('[data-testid^="who-child-"], [data-testid^="who-hear-"]').evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            return { id: el.getAttribute("data-testid"), top: r.top, bottom: r.bottom, left: r.left, right: r.right };
          }),
        );
        expect(boxes.filter((b) => b.id?.startsWith("who-child-"))).toHaveLength(n);
        expect(boxes.filter((b) => b.id?.startsWith("who-hear-"))).toHaveLength(n); // sound is on by default: each name has its speaker
        const off = boxes.filter((b) => b.top < 0 || b.left < 0 || b.bottom > size.height || b.right > size.width);
        expect(off, `${size.width}x${size.height}`).toEqual([]);
      }
    });
  }
});
