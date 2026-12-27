import { expect, test } from "@playwright/test";

/*
 * Offline after the first visit (docs/plans/specs/audio-music-sfx.md section 4.2, test 8; review 2026-11-29):
 * the real build, the real service worker and MUSIC's real files. On a first launch the Jungle's music starts
 * seconds before the service worker takes control (its precache is about 20 MB), so the files it fetched never
 * reached the worker's "music" cache and the home land played nothing offline. The loader now asks for them
 * again through the worker once it controls the page (audio/musicLoader.ts recache). This checks the cache holds
 * the Jungle's stems and that, offline, a reload plays the Jungle's music again. Nobody hears it: Tyler must listen.
 *
 * Desktop only: one browser is enough for the cache, and the precache is large.
 */

test.use({
  serviceWorkers: "allow",
  launchOptions: { args: ["--autoplay-policy=document-user-activation-required"] },
});

test("the home land's music plays offline after the first visit", async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "one browser is enough for the cache");
  test.setTimeout(120_000);
  const html = page.locator("html");

  await page.goto("/?soundscape=1");
  await page.getByTestId("name-input").fill("Mia");
  await page.getByTestId("name-save").press("Enter");
  await page.getByTestId("grade-skip").press("Enter"); // a saved name asks the grade next: the first gesture outside the name screen
  await page.getByTestId("placement-skip").press("Enter");
  await page.getByTestId("story-later").press("Enter");
  await expect(html).toHaveAttribute("data-sound-scene", "land:jungle");
  await expect(html).toHaveAttribute("data-sound-music", "playing", { timeout: 15_000 });

  // The worker takes control once its precache is in, then the Jungle's stems are asked for again through it.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 90_000 });
  const cachedJungle = () =>
    page.evaluate(async () => {
      if (!(await caches.has("music"))) return [];
      const keys = await (await caches.open("music")).keys();
      return keys.map((r) => new URL(r.url).pathname).filter((p) => p.includes("/audio/music/jungle/"));
    });
  await expect.poll(async () => (await cachedJungle()).filter((p) => /\/(bed|motif|ambience)\.[0-9a-f]{8}\.webm$/.test(p)).length, { timeout: 20_000 }).toBe(3);

  // A new session with no network: the map, then a tap, then the Jungle's music.
  await context.setOffline(true);
  await page.reload();
  const map = page.getByTestId("world-map");
  await expect(map).toBeVisible({ timeout: 15_000 });
  const box = await map.boundingBox();
  if (!box) throw new Error("no map on screen");
  await page.mouse.click(box.x + 8, box.y + box.height - 8); // a neutral tap: the unlock
  await expect(html).toHaveAttribute("data-sound-unlocked", "true");
  await expect(html).toHaveAttribute("data-sound-scene", "land:jungle");
  await expect(html).toHaveAttribute("data-sound-music", "playing", { timeout: 15_000 });
  await context.setOffline(false);
});
