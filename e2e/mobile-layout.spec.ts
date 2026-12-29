import { expect, type Page, test } from "@playwright/test";
import { openWorldMap } from "./helpers";

const VIEWPORTS = [
  { name: "portrait-360x640", width: 360, height: 640 },
  { name: "portrait-390x844", width: 390, height: 844 },
  { name: "landscape-667x375", width: 667, height: 375 },
  { name: "landscape-844x390", width: 844, height: 390 },
  { name: "tablet-1180x820", width: 1180, height: 820 },
  { name: "desktop-1280x800", width: 1280, height: 800 },
] as const;

interface AuditResult {
  overlaps: string[];
  offscreen: string[];
  blocked: string[];
  removedPresent: string[];
  hasLandMap: boolean;
  hasLandAreas: boolean;
}

async function auditCurrentScreen(page: Page): Promise<AuditResult> {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const items: { id: string; el: Element; r: { l: number; t: number; r: number; b: number }; interactive: boolean }[] = [];
    const pushEl = (id: string, el: Element | null, interactive = false) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      items.push({ id, el, r: { l: r.left, t: r.top, r: r.right, b: r.bottom }, interactive });
    };

    pushEl("header", document.querySelector("header"), false);
    pushEl("globe-button", document.querySelector('[data-testid="globe-button"]'), true);
    pushEl("sound-button", document.querySelector('[data-testid="sound-button"]'), true);
    pushEl("land-host", document.querySelector('[data-testid="land-host"]'), false);

    for (const el of document.querySelectorAll('[data-testid^="signpost-"]')) {
      pushEl(el.getAttribute("data-testid") ?? "signpost", el, true);
    }
    for (const el of document.querySelectorAll('nav[aria-label="More"] button')) {
      pushEl(el.getAttribute("data-testid") ?? "nav-btn", el, true);
    }
    for (const el of document.querySelectorAll('[data-testid^="region-"]')) {
      const id = el.getAttribute("data-testid") ?? "region";
      const charWrap = el.querySelector('[data-testid="character"]')?.parentElement?.parentElement;
      pushEl(id, charWrap ?? el, true);
      const topic = document.querySelector(`[data-testid="topic-${id.replace("region-", "")}"]`);
      if (topic) pushEl(`topic-${id.replace("region-", "")}`, topic, false);
    }
    for (const el of document.querySelectorAll('[data-testid^="area-"]')) {
      const tid = el.getAttribute("data-testid") ?? "";
      if (tid.startsWith("area-label-")) {
        pushEl(tid, el, false);
      } else {
        const charWrap = el.querySelector('[data-testid="character"]')?.parentElement?.parentElement;
        pushEl(tid, charWrap ?? el, true);
      }
    }
    for (const el of document.querySelectorAll('[data-testid^="land-"]')) {
      const tid = el.getAttribute("data-testid") ?? "";
      if (["land-view", "land-map", "land-backdrop", "land-host", "land-subject", "land-areas"].includes(tid)) continue;
      pushEl(tid, el, true);
    }

    const overlaps: string[] = [];
    const offscreen: string[] = [];
    const blocked: string[] = [];
    for (const it of items) {
      if (it.r.l < -1 || it.r.t < -1 || it.r.r > vw + 1 || it.r.b > vh + 1) {
        offscreen.push(`${it.id} [${Math.round(it.r.l)},${Math.round(it.r.t)},${Math.round(it.r.r)},${Math.round(it.r.b)}] vs ${vw}x${vh}`);
      }
      if (it.interactive) {
        const cx = Math.max(1, Math.min(vw - 1, (it.r.l + it.r.r) / 2));
        const cy = Math.max(1, Math.min(vh - 1, (it.r.t + it.r.b) / 2));
        const hit = document.elementFromPoint(cx, cy);
        if (!hit || (!it.el.contains(hit) && !hit.contains(it.el))) {
          const btnParent = it.el.closest("button");
          if (!hit || !btnParent || (!btnParent.contains(hit) && !hit.contains(btnParent))) {
            blocked.push(`${it.id} hit=${hit?.tagName ?? "null"}`);
          }
        }
      }
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const ox = Math.min(a.r.r, b.r.r) - Math.max(a.r.l, b.r.l);
        const oy = Math.min(a.r.b, b.r.b) - Math.max(a.r.t, b.r.t);
        if (ox >= 4 && oy >= 4) {
          overlaps.push(`${a.id} x ${b.id} (${Math.round(ox)}x${Math.round(oy)})`);
        }
      }
    }
    const removedPresent = ["open-sandbox", "open-collection", "open-journal", "jungle-host"].filter((id) =>
      Boolean(document.querySelector(`[data-testid="${id}"]`)),
    );
    return {
      overlaps,
      offscreen,
      blocked,
      removedPresent,
      hasLandMap: Boolean(document.querySelector('[data-testid="land-map"]')),
      hasLandAreas: Boolean(document.querySelector('[data-testid="land-areas"]')),
    };
  });
}

test.describe("responsive painted maps and WebGL2 moving-land engine", () => {
  test("zero overlaps, zero clipping, zero blocked taps, and painted Reef across 6 viewports", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openWorldMap(page);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);

      if ((await page.getByTestId("world-map").getAttribute("data-zone")) !== "trail") {
        await page.getByTestId("toggle-jungle-zone").click();
        await page.waitForTimeout(150);
      }
      const trail = await auditCurrentScreen(page);
      expect(trail, `${vp.name} jungle-trail`).toMatchObject({ overlaps: [], offscreen: [], blocked: [], removedPresent: [] });

      await page.getByTestId("toggle-jungle-zone").click();
      await page.waitForTimeout(150);
      const canopy = await auditCurrentScreen(page);
      expect(canopy, `${vp.name} canopy-glade`).toMatchObject({ overlaps: [], offscreen: [], blocked: [], removedPresent: [] });

      await page.getByTestId("globe-button").click();
      await expect(page.getByTestId("world-view")).toBeVisible();
      await expect(page.getByTestId("trip")).toHaveCount(0);
      await page.waitForTimeout(150);
      const world = await auditCurrentScreen(page);
      expect(world, `${vp.name} world-map`).toMatchObject({ overlaps: [], offscreen: [], blocked: [], removedPresent: [] });

      await page.getByTestId("land-reef").click();
      await expect(page.getByTestId("land-view")).toBeVisible();
      await expect(page.getByTestId("trip")).toHaveCount(0);
      await page.waitForTimeout(150);
      const reef = await auditCurrentScreen(page);
      expect(reef, `${vp.name} coral-reef`).toMatchObject({
        overlaps: [],
        offscreen: [],
        blocked: [],
        removedPresent: [],
        hasLandMap: true,
        hasLandAreas: false,
      });

      await page.getByTestId("signpost-jungle").click();
      await expect(page.getByTestId("world-map")).toBeVisible();
      await expect(page.getByTestId("trip")).toHaveCount(0);
      await page.waitForTimeout(150);
    }
  });

  test("activates Godot-parity WebGL2 moving-land engine on Jungle Trail and Tinker Canyon", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openWorldMap(page);
    await expect(page.getByTestId("living-painting")).toHaveAttribute("data-motion-engine", "godot-webgl2", { timeout: 10_000 });

    await page.getByTestId("globe-button").click();
    await expect(page.getByTestId("world-view")).toBeVisible();
    await page.getByTestId("land-canyon").click();
    await expect(page.getByTestId("land-view")).toHaveAttribute("data-land", "canyon");
    await expect(page.getByTestId("living-painting")).toHaveAttribute("data-motion-engine", "godot-webgl2", { timeout: 10_000 });
    expect(errors).toEqual([]);
  });
});
