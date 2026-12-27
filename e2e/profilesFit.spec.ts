import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openWorldMap, passGate } from "./helpers";

// The grown-ups' new profile steps (2026-12-27) at every fit size Tyler named: the one-time grade question for a
// child who already plays, and an older backup's "which child?" and confirm steps. Every button is whole, on
// screen when scrolled to, not covered, at least 56 px tall, and nothing scrolls sideways.

const SIZES = [
  { width: 390, height: 844 },
  { width: 320, height: 568 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 640, height: 320 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
  { width: 1440, height: 900 },
];

/** An older (v1) one-child backup: the persistence tests' real fixture. */
const V1 = readFileSync(new URL("../persistence/fixtures/snapshot-v1.json", import.meta.url), "utf8");

/** Make child 1 a child who already plays from before grades: progress, no grade, never asked. */
async function playsWithoutGrade(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("mathlings");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction(["learner", "mastery"], "readwrite");
          tx.objectStore("learner").put({ gradePicked: null, readAloud: "auto", heldLands: [], updatedAt: 0 }, "learner");
          tx.objectStore("mastery").put({ skill: "number_sense.count", pKnown: 0.6 });
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
}

/** Every button matched: scrolled to, whole inside the window, at least 56 px tall, and the top element at its centre. */
async function expectFits(page: Page, selector: string, label: string): Promise<void> {
  const size = page.viewportSize();
  if (!size) throw new Error("no viewport");
  const buttons = page.locator(selector);
  const count = await buttons.count();
  expect(count, label).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const b = buttons.nth(i);
    const box = await b.evaluate(async (el) => {
      el.scrollIntoView({ block: "center", inline: "nearest" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height, covered: !(top && el.contains(top)) };
    });
    const where = `${label} button ${i} at ${size.width}x${size.height}`;
    expect(box.height, where).toBeGreaterThanOrEqual(55.5);
    expect(box.left >= 0 && box.right <= size.width + 0.5 && box.top >= 0 && box.bottom <= size.height + 0.5, where).toBe(true);
    expect(box.covered, `${where} is covered`).toBe(false);
  }
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideways, `${label} scrolls sideways at ${size.width}x${size.height}`).toBeLessThanOrEqual(0);
}

test.describe("profile steps fit every size", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "the spec sets each size itself");
  });

  test("the one-time grade question", async ({ page }) => {
    test.setTimeout(90_000);
    await openWorldMap(page);
    await playsWithoutGrade(page);
    await page.reload();
    await expect(page.getByTestId("world-map")).toBeVisible({ timeout: 15_000 });
    await passGate(page);
    await expect(page.getByTestId("grade-question")).toBeVisible();
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.waitForTimeout(200);
      await expectFits(page, '[data-testid="grade-question"] button', "grade question");
    }
  });

  test("an older backup's which-child and confirm steps", async ({ page }) => {
    test.setTimeout(90_000);
    await openWorldMap(page);
    await passGate(page);
    await page.getByTestId("restore-input").setInputFiles({ name: "wonderlings-backup.json", mimeType: "application/json", buffer: Buffer.from(V1) });
    await expect(page.getByTestId("restore-chooser")).toBeVisible();
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.waitForTimeout(200);
      await expectFits(page, '[data-testid="restore-chooser"] button', "which child");
    }
    await page.getByTestId("restore-for-child-1").click();
    await expect(page.getByTestId("restore-confirm-step")).toContainText("Replace Child 1's progress");
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.waitForTimeout(200);
      await expectFits(page, '[data-testid="restore-confirm-step"] button', "confirm");
    }
    await page.getByTestId("restore-confirm").click();
    await expect(page.getByTestId("restore-message")).toContainText("The backup is restored.");
  });
});
