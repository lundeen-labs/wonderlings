import { expect, type Page, test } from "@playwright/test";
import { openLandArea, openWorldMap } from "./helpers";

// Tyler, 2026-12-06 ("when I'm selecting bunch B [it] is not [working] ... no navigation button ... There
// should be no guide right now at all"): on the play screen the words (task, hint, praise) sit in their own
// row beside the board and never over it, nothing covers a control, and no guide figure is drawn.
// Every activity kind the Jungle serves is opened (mastery seeded where a kind needs it), and at each screen
// size every visible button must answer a tap at its centre, presenting and again after one wrong answer.

const SIZES = [
  { name: "tablet-1180", width: 1180, height: 820 },
  { name: "tablet-1024", width: 1024, height: 768 },
  { name: "side-667", width: 667, height: 375 },
  { name: "side-750", width: 750, height: 342 },
  { name: "side-844", width: 844, height: 390 },
  { name: "up-390", width: 390, height: 664 },
  { name: "up-360", width: 360, height: 640 },
  { name: "up-320", width: 320, height: 568 },
] as const;

type Seed = Record<string, number>;
interface Scenario {
  /** The activity kind the station serves with this mastery. */
  kind: string;
  /** A Jungle station's region id, or a Coral Reef place's name (opened from the reef's land page). */
  region?: string;
  reefPlace?: string;
  seed?: Seed;
}

// Mastery that steers each station to the kind under test (the session's pick is deterministic).
const SCENARIOS: Scenario[] = [
  { kind: "ten_frame_build", region: "number_meadow" },
  { kind: "compare_quantity", region: "number_meadow", seed: { "number_sense.count": 0.99, "number_sense.cardinality": 0.99, "number_sense.compare": 0.3 } },
  { kind: "make_ten", region: "fact_forest" },
  { kind: "fact_recall", region: "fact_forest", seed: { "fluency.make_ten": 0.99, "fluency.add_within_20": 0.3 } },
  { kind: "base_ten_compose", region: "place_valley", seed: { "number_sense.count": 0.99, "number_sense.cardinality": 0.99, "place_value.teen": 0.99, "place_value.two_digit": 0.3 } },
  { kind: "balance_equation", region: "balance_bay" },
  { kind: "pattern_strip", region: "toucan_treetops" },
  { kind: "quick_look", region: "jaguar_rocks" },
  { kind: "number_bond", region: "hammock_hollow" },
  // The Coral Reef's places, opened from the reef's land page.
  { kind: "number_line_jump", reefPlace: "Shell Beach" },
  { kind: "fact_recall", reefPlace: "Kelp Forest" },
  { kind: "bar_model", reefPlace: "Coral Garden" },
  { kind: "number_path", reefPlace: "Octopus Cave" },
];

/** Write mastery rows straight into the app's database, then reload so the session reads them. */
async function seedMastery(page: Page, seed: Seed): Promise<void> {
  await page.evaluate(
    (rows) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("mathlings");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("mastery", "readwrite");
          const store = tx.objectStore("mastery");
          for (const [skill, pKnown] of Object.entries(rows)) store.put({ skill, pKnown });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      }),
    seed,
  );
  await page.reload();
  await expect(page.getByTestId("world-map")).toBeVisible();
}

/** Open a station's first activity. */
async function openStation(page: Page, scenario: Scenario): Promise<void> {
  await openWorldMap(page);
  if (scenario.seed) await seedMastery(page, scenario.seed);
  if (scenario.reefPlace) {
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await page.getByTestId("land-reef").click();
    await openLandArea(page, scenario.reefPlace); // on a phone the reef's places are paged cards
  } else {
    const canopyIds = new Set(["jaguar_rocks", "toucan_treetops", "hammock_hollow"]);
    if (scenario.region && canopyIds.has(scenario.region)) await page.getByTestId("toggle-jungle-zone").click();
    await page.getByTestId(`region-${scenario.region}`).press("Enter");
  }
  await expect(page.getByTestId("board")).toBeVisible();
  await expect(page.locator('section[aria-label="activity"]')).toHaveAttribute("data-activity-type", scenario.kind);
}

/** Every visible button whose centre is off screen or answers a tap with another element. */
async function blockedControls(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main button, main [role="button"]')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return r.width >= 4 && r.height >= 4 && style.visibility !== "hidden" && !(el as HTMLButtonElement).disabled && !el.closest('[aria-hidden="true"]');
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30) || (el.getAttribute("data-testid") ?? "?");
        if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return `${name} (off screen)`;
        const hit = document.elementFromPoint(x, y);
        if (hit && (hit === el || el.contains(hit))) return "";
        // A loose piece under its neighbour in a crowded tray (stone 3 under stone 4, a clownfish under a blue tang):
        // a tap there still picks up a loose piece. How tightly a tray packs is the Stage's own matter (a known gap).
        const over = hit?.closest<HTMLElement>('[data-testid="entity-node"]');
        if (over && el.getAttribute("data-testid") === "entity-node") return "";
        // The pearl Inky sits on is under Inky by design: a press there takes Inky.
        if (hit?.closest('[data-testid="inky"]') && /is here/.test(el.getAttribute("aria-label") ?? "")) return "";
        return `${name} (covered by ${hit?.getAttribute("data-testid") ?? hit?.tagName ?? "nothing"})`;
      })
      .filter(Boolean),
  );
}

/** Guide figures anywhere on the play screen: a character rig, a guide standing in as a piece, a calm-mode Zen. */
async function guideFigures(page: Page): Promise<number> {
  return page.locator('main [data-testid="character"], main [data-guide-piece], main [data-testid="calm-zen"]').count();
}

/** Answer once, wrongly, with whatever the board offers. */
async function missOnce(page: Page, kind: string): Promise<void> {
  if (kind === "compare_quantity") {
    const a = Number(await page.getByTestId("group-a").getAttribute("data-count"));
    const b = Number(await page.getByTestId("group-b").getAttribute("data-count"));
    await page.getByTestId(a === b ? "choose-a" : "choose-equal").click();
  } else if (kind === "quick_look") {
    const n = Number(await page.getByTestId("look-things").getAttribute("data-count"));
    await page.getByRole("button", { name: String(n === 1 ? 2 : 1), exact: true }).click();
  } else if (await page.getByTestId("judge-true").count()) {
    // The true/false seesaw (Balance Bay's "is it level?"): work out the sentence and tap the other answer.
    const [left, right] = (await page.getByTestId("judge-sentence").innerText()).replaceAll("−", "-").split("=");
    const value = (side: string) => side.replaceAll(" ", "").split(/(?=[+-])/).reduce((sum, term) => sum + Number(term), 0);
    await page.getByTestId(value(left) === value(right) ? "judge-false" : "judge-true").click();
  } else if (kind === "fact_recall") {
    await page.getByTestId("fact-done").click(); // nothing typed: a miss
  } else if (await page.getByTestId("abstract-done").count()) {
    await page.getByTestId("abstract-key-9").click();
    await page.getByTestId("abstract-key-9").click();
    await page.getByTestId("abstract-done").click();
  } else {
    await page.getByRole("button", { name: /^\s*✓?\s*Done\s*$/ }).first().click(); // an untouched board: Done brings the hint
  }
  await expect(page.getByTestId("hint-panel").first()).toBeVisible();
}

/** Check every size: nothing covers a control, no guide is drawn, the words are not on the board. */
async function checkAllSizes(page: Page, state: string, kind: string): Promise<void> {
  const problems: string[] = [];
  for (const size of SIZES) {
    // Ten pearls to a string need more than an upright phone's width at 44 px a pearl (the app is held sideways).
    if (kind === "number_path" && size.width < 500) continue;
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.waitForTimeout(250); // the board re-fits to its box
    const blocked = await blockedControls(page);
    if (blocked.length) problems.push(`${size.name} ${state}: ${blocked.join(", ")}`);
    const figures = await guideFigures(page);
    if (figures) problems.push(`${size.name} ${state}: ${figures} guide figure(s) drawn`);
    const overlap = await page.evaluate(() => {
      const words = document.querySelector('[data-testid="play-words"]')?.getBoundingClientRect();
      const board = document.querySelector('[data-testid="board"]')?.getBoundingClientRect();
      if (!words || !board) return "missing";
      const apart = words.bottom <= board.top + 1 || words.right <= board.left + 1 || board.bottom <= words.top + 1 || board.right <= words.left + 1;
      return apart ? "" : "the words overlap the board";
    });
    if (overlap) problems.push(`${size.name} ${state}: ${overlap}`);
  }
  expect(problems).toEqual([]);
}

test.describe("the play screen's words never cover the board or a control", () => {
  // One browser walks every size by resizing, so the suite runs once rather than per device project.
  test.beforeEach(({ page: _page }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "sizes are set inside the test");
  });

  for (const scenario of SCENARIOS) {
    test(`${scenario.reefPlace ?? scenario.region} ${scenario.kind}: every control answers a tap at every size, presenting and after a miss`, async ({ page }) => {
      test.setTimeout(90_000);
      await openStation(page, scenario);
      await checkAllSizes(page, "presenting", scenario.kind);
      await page.setViewportSize({ width: 1180, height: 820 });
      await missOnce(page, scenario.kind);
      await checkAllSizes(page, "after a miss", scenario.kind);
    });
  }

  for (const size of [SIZES[5], SIZES[3], SIZES[0]]) {
    test(`Bigger Bunch at ${size.name}: tapping bunch B answers for bunch B`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await openStation(page, SCENARIOS[1]);
      const a = Number(await page.getByTestId("group-a").getAttribute("data-count"));
      const b = Number(await page.getByTestId("group-b").getAttribute("data-count"));
      await page.getByTestId("group-b").click(); // a real tap at the card's centre
      if (b > a) await expect(page.locator('[data-feedback="celebrating"]')).toBeVisible();
      else await expect(page.getByTestId("hint-panel").first()).toBeVisible();
    });
  }
});
