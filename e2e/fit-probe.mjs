// Measures whether every Wonderlings screen fits a phone without scrolling, in portrait and landscape.
//
// Usage: node e2e/fit-probe.mjs [baseURL]   (default http://127.0.0.1:4173, a `vite preview` of dist/)
// For each viewport it walks the map, the first activity of every place, the same activity after a
// wrong answer (hint panel open), the World map, two land pages (Coral Reef, Word Waterfall), free play, the
// collection and the grown-up gate, and prints how many
// pixels the page overflows vertically and horizontally and whether the Done button is fully visible.
// Exit code 1 when anything overflows, so it can gate a change.
import { chromium } from "@playwright/test"; // headless browser

const BASE = process.argv[2] ?? "http://127.0.0.1:4173"; // the app under test
const VIEWPORTS = [ // visible CSS pixel areas (browser bars already subtracted)
  { name: "phone-portrait-small", width: 360, height: 560 }, // small Android with Chrome's bars
  { name: "iphone-portrait", width: 390, height: 664 }, // iPhone 14 in Safari
  { name: "phone-portrait-large", width: 430, height: 800 }, // large phone
  { name: "phone-landscape-small", width: 640, height: 320 }, // small phone, landscape
  { name: "iphone-landscape", width: 844, height: 340 }, // iPhone 14 landscape in Safari
  { name: "phone-landscape-large", width: 932, height: 400 }, // large phone landscape
];
const REGIONS = ["number_meadow", "fact_forest", "place_valley", "balance_bay"]; // the four places (rewards/catalog.ts REGIONS)

/** Overflow in pixels of the page and whether the Done button (if any) sits fully inside the viewport. */
async function measure(page) {
  return page.evaluate(() => {
    const root = document.scrollingElement ?? document.documentElement; // the page's scroller
    const done = [...document.querySelectorAll("button")].find((b) => /^\s*✓?\s*Done\s*$/.test(b.textContent ?? "")); // the Done button
    const r = done?.getBoundingClientRect(); // where it is on screen
    return {
      overflowY: Math.max(0, root.scrollHeight - window.innerHeight), // pixels you would have to scroll down
      overflowX: Math.max(0, root.scrollWidth - window.innerWidth), // pixels you would have to scroll sideways
      // Content cut off inside the fixed one-screen frame (unreachable without scrolling, so it counts as a failure).
      clipped: (() => { const el = document.querySelector('[data-testid="screen"]'); return el ? Math.max(0, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth) : 0; })(),
      done: done ? (r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth ? "visible" : `off-screen (bottom ${Math.round(r.bottom)} of ${window.innerHeight})`) : "none",
    };
  });
}

/** Buttons on map screens that must answer a tap at their centre: stations, land tiles, area cards, signposts and the globe. */
const TAPPABLE = '[data-testid^="region-"], [data-testid="globe-button"], [data-testid^="signpost-"], [data-testid^="land-"][type="button"], button[data-testid^="area-"]';

/** The tappable buttons something else covers: a tap at the button's centre would land on another element. */
async function blockedOn(page) {
  return page.evaluate((sel) => [...document.querySelectorAll(sel)] // every tappable button on screen
    .filter((el) => !el.disabled && getComputedStyle(el).visibility !== "hidden") // a disabled, hidden paging arrow cannot be tapped, so it is not checked
    .filter((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !hit || !el.contains(hit); }) // something else answers a tap at its centre
    .map((el) => el.getAttribute("data-testid")), TAPPABLE); // named by test id
}

/** Which of these screens is up: waits for the first of them, so an absent first-launch screen costs no timeout. */
async function upNow(page, ids) {
  await page.locator(ids.map((id) => `[data-testid="${id}"]`).join(", ")).first().waitFor({ timeout: 15_000 });
  for (const id of ids) if (await page.getByTestId(id).isVisible()) return id;
  return null;
}

/** Open the map: on a first launch measure the warm-up, then skip it and the prologue (keyboard, so overlap cannot block it). */
async function openMap(page, rows, vp) {
  await page.goto(BASE); // the app's home
  // Each first-launch screen is waited for only while it can still come; once the map is up the walk stops at once
  // (three fixed 4 s waits per reload made `npm run check:fit` run past 500 s; 2026-12-27).
  let screen = await upNow(page, ["name-skip", "placement-skip", "story-later", "world-map"]);
  if (screen === "name-skip") { // first launch only
    await page.waitForTimeout(800); // let it settle
    rows?.push({ vp: vp.name, screen: "name", ...(await measure(page)) }); // the grown-up's name screen must fit too
    await page.getByTestId("name-skip").press("Enter"); // go on without a name
    await page.getByTestId("grade-skip").waitFor(); // the grade question comes next, with or without a name
    rows?.push({ vp: vp.name, screen: "grade", ...(await measure(page)) });
    await page.getByTestId("grade-skip").press("Enter"); // go on without a grade
    screen = await upNow(page, ["placement-skip", "story-later", "world-map"]);
  }
  if (screen === "placement-skip") { // first launch only
    await page.waitForTimeout(1200); // let it settle
    rows?.push({ vp: vp.name, screen: "warm-up", ...(await measure(page)) });
    await page.getByTestId("placement-skip").press("Enter"); // skip it
    screen = await upNow(page, ["story-later", "world-map"]);
  }
  if (screen === "story-later") await page.getByTestId("story-later").press("Enter"); // the prologue, first visit only
  await page.getByTestId("world-map").waitFor(); // the map is up
}

const rows = []; // one result per screen and viewport
const browser = await chromium.launch(); // headless Chromium
for (const vp of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); // phone-like
  const page = await context.newPage();
  await openMap(page, rows, vp);
  const blocked = await blockedOn(page); // stations, the globe and the Jungle's signposts
  rows.push({ vp: vp.name, screen: "map", ...(await measure(page)), blocked: blocked.join(" ") || "-" }); // the home screen
  await page.getByTestId("globe-button").press("Enter"); // the World map
  await page.getByTestId("world-view").waitFor();
  await page.waitForTimeout(700); // the screen slides in
  rows.push({ vp: vp.name, screen: "world map", ...(await measure(page)), blocked: (await blockedOn(page)).join(" ") || "-" }); // the World map
  for (const land of ["reef", "waterfall"]) { // two land pages: four arrows each, waterfall with a corner arrow
    if (!(await page.getByTestId("world-view").count())) { await page.getByTestId("globe-button").press("Enter"); await page.getByTestId("world-view").waitFor(); } // back to the World map
    await page.getByTestId(`land-${land}`).press("Enter"); // open the land
    await page.getByTestId("land-view").waitFor();
    await page.waitForTimeout(900); // the trip and the slide-in finish
    rows.push({ vp: vp.name, screen: `land ${land}`, ...(await measure(page)), blocked: (await blockedOn(page)).join(" ") || "-" }); // the land's page
  }
  await openMap(page); // back to the Jungle map
  for (const region of REGIONS) { // first activity of each place, then with a hint showing
    await page.getByTestId(`region-${region}`).press("Enter"); // keyboard: a covered station is reported by the map check, not here
    await page.getByTestId("board").waitFor();
    await page.waitForTimeout(1200); // let the entrance animation settle (cards slide in)
    rows.push({ vp: vp.name, screen: `${region}`, ...(await measure(page)) });
    const done = page.getByRole("button", { name: /done/i }).first(); // answer without doing anything: a miss
    if (await done.count()) {
      await done.press("Enter"); // keyboard: the measurement is the point even if it is off-screen
      await page.waitForTimeout(900); // the hint panel opens
      rows.push({ vp: vp.name, screen: `${region} + hint`, ...(await measure(page)) });
    }
    await openMap(page); // back to the map
  }
  for (const [, label] of [["sandbox", "free play"], ["collection", "jungle friends"], ["journal", "my journal"], ["parent", "grown-ups"]]) { // other screens
    const opener = page.getByRole("button", { name: new RegExp(label, "i") }).first();
    if (!(await opener.count())) continue;
    await opener.press("Enter"); await page.waitForTimeout(1200); // open it and let the cards finish sliding in
    rows.push({ vp: vp.name, screen: label, ...(await measure(page)) });
    await openMap(page); // views are in-app state: reload to the map
  }
  await context.close();
}
await browser.close();
const bad = rows.filter((r) => r.overflowY > 0 || r.overflowX > 0 || r.clipped > 2 || r.done.startsWith("off") || (r.blocked && r.blocked !== "-")); // what fails
console.table(rows);
if (bad.length) { console.log("Failing screens:"); console.table(bad); } // the rows to fix, repeated at the end
console.log(`${bad.length} of ${rows.length} screens need scrolling or hide Done`);
process.exit(bad.length ? 1 : 0);
