import { expect, type Page, test } from "@playwright/test";
import { passGate } from "./helpers";
import { instrumentSound, readSoundCounters, routeSoundFixture } from "./soundFixture";

/*
 * Music and sound effects (docs/plans/specs/audio-music-sfx.md section 4.2), in a real browser with the web's
 * autoplay rule on (Chromium's document-user-activation-required): nothing sounds before the child's first tap, the first tap unlocks, Sound off silences
 * everything, Music can be turned off apart from the rest, calm mode drops the tune, the duck comes and goes
 * with a line, a hidden page suspends, the name screen is silent, and the mixer survives map -> land -> activity
 * -> back. The music is the e2e fixture (e2e/soundFixture.ts: quiet sine tones in MUSIC's manifest schema), the
 * level checks read the engine's own probes (`?soundprobe=1`). Nobody hears any of this: Tyler must listen.
 *
 * The soundscape is off for families until Tyler signs it off (core/constants.ts SOUNDSCAPE_FEATURE_ENABLED), so
 * every test opens the app with the grown-up's listening preview, `?soundscape=1`.
 */

const HOME = "/?soundscape=1&soundprobe=1";

// Chrome's own autoplay rule, made explicit: no media and no Web Audio before the page's first user activation.
// (The older "user-gesture-required" value leaves same-origin Web Audio ungated, so it cannot test the unlock.)
test.use({ launchOptions: { args: ["--autoplay-policy=document-user-activation-required"] } });

const html = (page: Page) => page.locator("html");

/** A probe reading in dBFS (the engine writes -Infinity for silence). */
async function rms(page: Page, bus: "master" | "music" | "sfx"): Promise<number> {
  const value = await html(page).getAttribute(`data-sound-rms-${bus}`);
  return value === null ? Number.NaN : Number(value);
}

/** Several probe readings over a while (the motif breathes, so one reading is not enough). */
async function readings(page: Page, bus: "master" | "music" | "sfx", count = 8): Promise<number[]> {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    await page.waitForTimeout(260);
    out.push(await rms(page, bus));
  }
  return out;
}

/** A neutral tap on the Jungle map's title (no control under it): the child's first touch. */
async function neutralTap(page: Page): Promise<void> {
  const box = await page.getByTestId("world-map").boundingBox();
  if (!box) throw new Error("no map on screen");
  await page.mouse.click(box.x + 8, box.y + box.height - 8);
}

/**
 * First launch with the preview on: a grown-up saves the name "Mia", the warm-up is skipped, the narrator's prologue
 * closes. Leaves the Jungle map on screen, unlocked (those were taps), with the land's music playing.
 */
async function firstLaunch(page: Page): Promise<void> {
  await page.goto(HOME);
  await page.getByTestId("name-input").fill("Mia");
  await page.getByTestId("name-save").press("Enter"); // on the name screen no context is made
  await page.getByTestId("grade-skip").press("Enter"); // a saved name asks the grade next: the first gesture outside the name screen
  await page.getByTestId("placement-skip").press("Enter");
  await expect(page.getByTestId("world-map")).toBeVisible();
  await expect(page.getByTestId("story-moment")).toHaveAttribute("data-beat", "prologue");
  await page.getByTestId("story-later").press("Enter");
  await expect(page.getByTestId("story-moment")).toHaveCount(0);
  await expect(html(page)).toHaveAttribute("data-sound-unlocked", "true");
  await expect(html(page)).toHaveAttribute("data-sound-scene", "land:jungle");
  await expect(html(page)).toHaveAttribute("data-sound-music", "playing", { timeout: 5000 });
}

const errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  await instrumentSound(page);
  await routeSoundFixture(page);
});

test.afterEach(() => {
  expect(errors).toEqual([]); // the engine never throws into the page
});

test.describe("music and sound effects", () => {
  test("nothing sounds before the first tap; the tap unlocks, the land's music starts and the held greeting is said", async ({ page, context }) => {
    await firstLaunch(page); // a grown-up set the child up on this device
    await page.close();

    // The next launch: the Jungle map opens straight away and the narrator tries to say "Welcome back, Mia!".
    const next = await context.newPage();
    next.on("pageerror", (error) => errors.push(error.message));
    await instrumentSound(next);
    await routeSoundFixture(next);
    await next.goto(HOME);
    // Idle: nobody touches the screen. Nothing may be evaluated in the page meanwhile: Playwright runs its page
    // scripts and assertions as a user gesture, which would hand the page the very permission under test.
    await next.waitForTimeout(3000);
    const before = await readSoundCounters(next);
    expect(before.running).toBe(0); // no AudioContext running
    expect(before.starts).toBe(0); // no buffer source started
    expect(before.playsResolved).toBe(0); // no media element played
    expect(before.playCalls).toBeGreaterThan(0); // the greeting was asked for, and the browser refused it
    await expect(html(next)).toHaveAttribute("data-sound-unlocked", "false"); // no tap, so no unlock
    await expect(next.getByTestId("world-map")).toBeVisible();

    if (test.info().project.use.hasTouch) await next.getByTestId("world-map").tap({ position: { x: 8, y: 8 } });
    else await neutralTap(next);
    await expect(html(next)).toHaveAttribute("data-sound-unlocked", "true");
    await expect(html(next)).toHaveAttribute("data-sound-context", "running");
    await expect(html(next)).toHaveAttribute("data-sound-scene", "land:jungle");
    await expect(html(next)).toHaveAttribute("data-sound-music", "playing", { timeout: 5000 });
    await expect.poll(async () => (await readSoundCounters(next)).playsResolved, { timeout: 5000 }).toBeGreaterThan(0); // the held greeting
    await expect.poll(() => rms(next, "master"), { timeout: 5000 }).toBeGreaterThan(-70);
  });

  test("Sound off silences music and effects within a moment, and Sound on brings them back", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "levels are measured on the desktop project");
    await firstLaunch(page);
    await expect.poll(() => rms(page, "master"), { timeout: 5000 }).toBeGreaterThan(-70);
    await page.getByTestId("sound-button").click();
    await page.getByTestId("volume-mute").click();
    await page.waitForTimeout(800); // the master fades in 20 ms; the probe reads every 250 ms
    expect(Math.max(...(await readings(page, "master", 3)))).toBeLessThan(-90);
    await page.getByTestId("volume-mute").click(); // sound back on
    await expect.poll(() => rms(page, "master"), { timeout: 5000 }).toBeGreaterThan(-70);
  });

  test("Music off keeps the music silent on the map, and on again plays it (the grown-ups' settings)", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "levels are measured on the desktop project");
    // Two trips through the gate and settings, each with a 1.5 s level reading: about 30 s on a slow machine, the
    // default budget, so it gets 60 s (no-cover.spec.ts gives its walks 90 s). No step or level check is loosened.
    test.setTimeout(60_000);
    await firstLaunch(page);
    await passGate(page);
    await expect(html(page)).toHaveAttribute("data-sound-scene", "quiet"); // the grown-ups' area: music fades out
    await page.getByTestId("parent-open-settings").click();
    await expect(page.getByTestId("toggle-music")).toHaveAttribute("aria-checked", "true");
    await page.getByTestId("toggle-music").click();
    await expect(page.getByTestId("toggle-music")).toHaveAttribute("aria-checked", "false");
    await expect(page.getByTestId("toggle-effects")).toHaveAttribute("aria-checked", "true"); // effects stay on
    await page.getByTestId("settings-back").click();
    await page.getByTestId("parent-back").click();
    await expect(html(page)).toHaveAttribute("data-sound-scene", "land:jungle");
    await expect(html(page)).toHaveAttribute("data-sound-music", "off");
    await page.waitForTimeout(1500);
    expect(Math.max(...(await readings(page, "music", 3)))).toBeLessThan(-90);

    await passGate(page);
    await page.getByTestId("parent-open-settings").click();
    await page.getByTestId("toggle-music").click(); // on again
    await page.getByTestId("toggle-effects").click(); // effects off: the music must not care
    await expect(page.getByTestId("toggle-effects")).toHaveAttribute("aria-checked", "false");
    await page.getByTestId("settings-back").click();
    await page.getByTestId("parent-back").click();
    await expect(html(page)).toHaveAttribute("data-sound-music", "playing", { timeout: 5000 });
    await expect.poll(() => rms(page, "music"), { timeout: 5000 }).toBeGreaterThan(-70);
    const sfxBefore = Number((await html(page).getAttribute("data-sound-sfx")) ?? "0");
    await page.getByRole("button", { name: "World map" }).first().click(); // a tap with effects off
    await page.waitForTimeout(300);
    expect(Number((await html(page).getAttribute("data-sound-sfx")) ?? "0")).toBe(sfxBefore); // no effect started
  });

  test("calm mode drops the tune and lowers the bed on a land page", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "levels are measured on the desktop project");
    await firstLaunch(page);
    await expect(html(page)).toHaveAttribute("data-sound-motif", "on");
    await expect(html(page)).toHaveAttribute("data-sound-ducked", "false", { timeout: 10_000 }); // the narrator's greeting is over
    await page.waitForTimeout(2500); // the duck's release and the first fade-in settle
    const normal = await readings(page, "music");
    await passGate(page);
    await page.getByTestId("parent-open-settings").click();
    await page.getByTestId("toggle-calm").click();
    await page.getByTestId("settings-back").click();
    await page.getByTestId("parent-back").click();
    await expect(html(page)).toHaveAttribute("data-sound-motif", "off");
    await page.waitForTimeout(2500); // the calm trim settles
    const calm = await readings(page, "music");
    // The quietest normal moment (the tune resting) is still 4 dB above the loudest calm moment.
    expect(Math.min(...normal) - Math.max(...calm)).toBeGreaterThanOrEqual(4);
  });

  test("a guide's line ducks the music while it is spoken and lets it back after", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "timings are measured on the desktop project");
    await firstLaunch(page);
    await page.getByTestId("region-number_meadow").click();
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-sound-scene", "area:jungle/number_meadow");
    await expect(html(page)).toHaveAttribute("data-sound-ducked", "false", { timeout: 10_000 }); // the prompt has been said
    await page.getByTestId("say-again").click(); // "say it again", in the place guide's voice
    await expect(html(page)).toHaveAttribute("data-sound-ducked", "true", { timeout: 200 });
    await expect(html(page)).toHaveAttribute("data-sound-ducked", "false", { timeout: 15_000 }); // after the line (a device voice may take its full guard)
  });

  test("a hidden page suspends the sound and stops the narration; shown again it resumes", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "one project is enough for the page lifecycle");
    await firstLaunch(page);
    await expect(html(page)).toHaveAttribute("data-sound-context", "running");
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(html(page)).toHaveAttribute("data-sound-context", "suspended");
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(html(page)).toHaveAttribute("data-sound-context", "running");
  });

  test("the name screen is silent: the context is closed for the microphone, and the next tap after it unlocks again", async ({ page }) => {
    test.skip(test.info().project.name !== "desktop-chromium", "one project is enough for the name screen");
    await firstLaunch(page);
    await passGate(page);
    await page.getByTestId("parent-open-name").click();
    await expect(page.getByTestId("name-view")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-sound-scene", "silent");
    await expect(html(page)).toHaveAttribute("data-sound-context", "none");
    await expect(html(page)).toHaveAttribute("data-sound-music", "off");
    await page.getByTestId("name-skip").click(); // back to the grown-ups, unchanged
    await page.getByTestId("parent-back").click();
    await expect(html(page)).toHaveAttribute("data-sound-scene", "land:jungle");
    await neutralTap(page);
    await expect(html(page)).toHaveAttribute("data-sound-context", "running");
    await expect(html(page)).toHaveAttribute("data-sound-music", "playing", { timeout: 5000 });
  });

  test("the mixer survives map -> World -> land -> activity -> back, every scene playing its own music", async ({ page }) => {
    await firstLaunch(page);
    await page.getByRole("button", { name: "World map" }).first().click(); // the globe
    await expect(html(page)).toHaveAttribute("data-sound-scene", "world");
    await expect(html(page)).toHaveAttribute("data-sound-music", "playing", { timeout: 5000 });
    await page.getByTestId("land-reef").click();
    await expect(page.getByTestId("land-view")).toHaveAttribute("data-land", "reef");
    await expect(html(page)).toHaveAttribute("data-sound-scene", "land:reef");
    await expect(html(page)).toHaveAttribute("data-sound-music", "playing", { timeout: 5000 });
    await page.getByRole("button", { name: /^Shell Beach: Math/ }).click();
    await expect(page.getByTestId("board")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-sound-scene", "area:reef/shell_beach");
    await expect(html(page)).toHaveAttribute("data-sound-music", "playing");
    await page.getByTestId("activity-back").click();
    await expect(page.getByTestId("land-view")).toHaveAttribute("data-land", "reef");
    await expect(html(page)).toHaveAttribute("data-sound-scene", "land:reef");
    await expect(html(page)).toHaveAttribute("data-sound-context", "running");
    await expect(html(page)).toHaveAttribute("data-sound-music", "playing");
    if (test.info().project.name === "desktop-chromium") await expect.poll(() => rms(page, "music"), { timeout: 5000 }).toBeGreaterThan(-70);
  });
});
