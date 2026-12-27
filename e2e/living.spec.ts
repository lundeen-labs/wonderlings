import { expect, test } from "@playwright/test";
import { openWorldMap } from "./helpers";

// The map is a living painting (game/environment/LivingPainting.tsx): its water ripples and its leaves
// sway on the GPU. Two frames a second apart must differ; with reduced motion they must not.
async function changedShare(page: import("@playwright/test").Page): Promise<number> {
  const backdrop = page.getByTestId("living-painting");
  await expect(backdrop).toHaveAttribute("data-live", "true");
  // Only the painting is measured: the stations, title, buttons, signposts and globe laid over it are hidden.
  // The signposts' animals blink even under reduced motion (game/characters/motionGate.ts: "blinks continue").
  await page.addStyleTag({ content: '[data-testid="journey"], [data-testid="signposts"], [data-testid="globe-button"], header, nav { visibility: hidden !important; }' });
  const a = await backdrop.screenshot();
  await page.waitForTimeout(1000);
  const b = await backdrop.screenshot();
  return page.evaluate(
    async ([x, y]) => {
      const load = async (b64: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d");
        if (!g) throw new Error("no 2d context");
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, c.width, c.height).data;
      };
      const [p, q] = await Promise.all([load(x), load(y)]);
      let changed = 0;
      for (let i = 0; i < p.length; i += 4) {
        if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 24) changed++;
      }
      return changed / (p.length / 4);
    },
    [a.toString("base64"), b.toString("base64")],
  );
}

test.describe("the living painting", () => {
  test("the map's painting moves", async ({ page }) => {
    // The suite runs with reduced motion for deterministic snapshots; this test turns motion back on.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await openWorldMap(page);
    // A phone held sideways shows the painting's short crop, where the water and leaves are a smaller share of the
    // frame: 1.3% of pixels change in a second at 667 x 375 against 2-4% on a tablet or desktop (measured 2026-12-27).
    // Still moving is well above the reduced-motion floor checked below, so a phone needs 0.8%, larger screens 2%.
    const phone = (page.viewportSize()?.height ?? 800) <= 500;
    expect(await changedShare(page)).toBeGreaterThan(phone ? 0.008 : 0.02);
  });

  test("with reduced motion it holds still", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openWorldMap(page);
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
    await expect(page.getByTestId("world-map")).toBeVisible();
    expect(await changedShare(page)).toBe(0);
  });
});
