import { expect, type Page, test } from "@playwright/test";
import { openWorldMap } from "./helpers";

const EXPECTED_LANDS: Readonly<Record<string, string>> = {
  jungle: "PK–K",
  reef: "G1",
  sky: "G2",
  desert: "G2",
  mountains: "G3",
  savanna: "G3–4",
  polar: "G4–5",
  space: "G5",
  waterfall: "PK–K",
  orchard: "K–2",
  town: "G1–5",
  grove: "K–3",
  canyon: "G1–4",
  wetlands: "G2–5",
};

interface AreaCheck {
  landId: string;
  placeId: string;
  boardTestIds: readonly string[];
  label: string;
}

const REPRESENTATIVE_AREAS: readonly AreaCheck[] = [
  { landId: "jungle", placeId: "balance_bay", boardTestIds: ["balance", "balance-judge"], label: "Math: BalanceScale (balance_bay)" },
  { landId: "reef", placeId: "kelp_forest", boardTestIds: ["fact-recall"], label: "Math: FactRecall (kelp_forest)" },
  { landId: "sky", placeId: "sundial_peak", boardTestIds: ["clock-time"], label: "Math: ClockTime (sundial_peak)" },
  { landId: "desert", placeId: "sunset_tent", boardTestIds: ["fraction-bar"], label: "Math: FractionBar (sunset_tent)" },
  { landId: "mountains", placeId: "summit_market", boardTestIds: ["coin-tray"], label: "Math: CoinTray (summit_market)" },
  { landId: "space", placeId: "comet_slide", boardTestIds: ["coordinate-grid"], label: "Math: CoordinateGrid (comet_slide)" },
  { landId: "waterfall", placeId: "rhyme_rocks", boardTestIds: ["rhyme-match"], label: "Reading: RhymeMatch (rhyme_rocks)" },
  { landId: "waterfall", placeId: "drum_ledge", boardTestIds: ["syllable-drum"], label: "Reading: SyllableDrum (drum_ledge)" },
  { landId: "waterfall", placeId: "box_bridge", boardTestIds: ["sound-boxes"], label: "Reading: SoundBoxes (box_bridge)" },
  { landId: "canyon", placeId: "push_park", boardTestIds: ["science-lab"], label: "Science: ScienceLab (push_park)" },
];

async function dismissStoryIfOpen(page: Page): Promise<void> {
  const later = page.getByTestId("story-later");
  if ((await later.count()) > 0 && (await later.first().isVisible())) {
    await later.first().click();
    await expect(page.getByTestId("story-moment")).toHaveCount(0);
  }
}

async function openPlace(page: Page, landId: string, placeId: string): Promise<void> {
  if (landId === "jungle") {
    const regionBtn = page.getByTestId(`region-${placeId}`);
    if (!(await regionBtn.isVisible())) {
      await page.getByTestId("toggle-jungle-zone").click();
      await expect(regionBtn).toBeVisible();
    }
    await regionBtn.click();
    return;
  }
  await page.getByTestId("globe-button").click();
  await expect(page.getByTestId("world-view")).toBeVisible();
  await page.getByTestId(`land-${landId}`).click();
  await expect(page.getByTestId("land-view")).toHaveAttribute("data-land", landId);
  await dismissStoryIfOpen(page);
  await page.getByTestId(`area-${placeId}`).click();
}

async function expectBoardVisible(page: Page, testIds: readonly string[], label: string): Promise<void> {
  const selector = testIds.map((id) => `[data-testid="${id}"]`).join(", ");
  await expect(page.locator(selector).first(), label).toBeVisible({ timeout: 10_000 });
}

async function expectNoViewportOverflow(page: Page, label: string): Promise<void> {
  const issues = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const out: string[] = [];
    if (document.documentElement.scrollWidth > vw + 2) {
      out.push(`horizontal overflow: scrollWidth=${document.documentElement.scrollWidth} > vw=${vw}`);
    }
    const back = document.querySelector('[data-testid="activity-back"]');
    const sound = document.querySelector('[data-testid="sound-button"]');
    if (back && sound) {
      const a = back.getBoundingClientRect();
      const b = sound.getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox >= 4 && oy >= 4) out.push(`activity-back overlaps sound-button (${Math.round(ox)}x${Math.round(oy)})`);
    }
    for (const btn of document.querySelectorAll('[data-testid="activity-back"], [data-testid="sound-button"]')) {
      const r = btn.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) {
        out.push(`${btn.getAttribute("data-testid")} offscreen [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}] vs ${vw}x${vh}`);
      }
    }
    return out;
  });
  expect(issues, label).toEqual([]);
}

test.describe("PK-5 open world and signature activity mechanics", () => {
  test("world map shows all 14 open lands with PK-G5 badges and zero being-painted marks", async ({ page }) => {
    const consoleErrors: string[] = [];
    const cspViolations: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", (e) => {
        (window as unknown as { __csp: string[] }).__csp ??= [];
        (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
      });
    });

    await openWorldMap(page);
    await page.getByTestId("globe-button").click();
    await expect(page.getByTestId("world-view")).toBeVisible();

    for (const [landId, expectedBadge] of Object.entries(EXPECTED_LANDS)) {
      const tile = page.getByTestId(`land-${landId}`);
      await expect(tile, `land-${landId}`).toBeVisible();
      await expect(tile, `land-${landId} built`).toHaveAttribute("data-built", "true");
      await expect(page.getByTestId(`grade-band-${landId}`), `grade-band-${landId}`).toHaveText(expectedBadge);
      const aria = (await tile.getAttribute("aria-label")) ?? "";
      expect(aria.toLowerCase(), `land-${landId} aria`).not.toContain("being painted");
    }
    await expect(page.locator('[data-built="false"]')).toHaveCount(0);

    const csp = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
    cspViolations.push(...csp);
    expect(consoleErrors).toEqual([]);
    expect(cspViolations).toEqual([]);
  });

  for (const vp of [
    { name: "desktop-1280x800", width: 1280, height: 800 },
    { name: "mobile-360x640", width: 360, height: 640 },
  ]) {
    test(`representative Math, Reading, and Science areas render signature boards cleanly at ${vp.name}`, async ({ page }) => {
      test.setTimeout(90_000);
      const consoleErrors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") consoleErrors.push(m.text());
      });
      await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (e) => {
          (window as unknown as { __csp: string[] }).__csp ??= [];
          (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
        });
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await openWorldMap(page);

      for (const area of REPRESENTATIVE_AREAS) {
        await openPlace(page, area.landId, area.placeId);
        await expectBoardVisible(page, area.boardTestIds, `${vp.name} ${area.label}`);
        await expectNoViewportOverflow(page, `${vp.name} ${area.label}`);
        await page.getByTestId("activity-back").click();
        await dismissStoryIfOpen(page);
        if (area.landId === "jungle") {
          await expect(page.getByTestId("world-map")).toBeVisible();
        } else {
          await expect(page.getByTestId("land-view")).toBeVisible();
        }
      }

      const csp = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
      expect(consoleErrors, `${vp.name} console errors`).toEqual([]);
      expect(csp, `${vp.name} CSP violations`).toEqual([]);
    });
  }
});
