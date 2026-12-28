import { expect, type Request, test } from "@playwright/test";
import { completeActivityByKeyboard, openWorldMap, passGate, startNumberMeadow } from "./helpers";

// Let the service worker run here: its precache fetches are requests too.
test.use({ serviceWorkers: "allow" });

test.describe("privacy: nothing leaves the device", () => {
  test("a full play-through makes only same-origin requests and breaks no CSP rule", async ({
    page,
    context,
    baseURL,
  }) => {
    if (!baseURL) throw new Error("baseURL is not set");
    const appOrigin = new URL(baseURL).origin;

    // Every request the browser makes for this context, page and service worker alike.
    const requested: string[] = [];
    // Network requests still in flight. blob: reads are left out: the narration's audio element streams
    // its in-memory blob with range reads for as long as it buffers, which never leaves the browser
    // and would keep "networkidle" from ever settling.
    const inFlight = new Set<Request>();
    context.on("request", (request) => {
      requested.push(request.url());
      if (!request.url().startsWith("blob:")) inFlight.add(request);
    });
    context.on("requestfinished", (request) => inFlight.delete(request));
    context.on("requestfailed", (request) => inFlight.delete(request));

    // Count CSP violations from the first script onwards.
    await page.addInitScript(() => {
      const bag: string[] = [];
      (window as unknown as { __cspViolations: string[] }).__cspViolations = bag;
      document.addEventListener("securitypolicyviolation", (event) => {
        bag.push(`${event.violatedDirective} blocked ${event.blockedURI}`);
      });
    });

    // Play: map, one full activity, back to the map, World map, Coral Reef (moving land pack), grown-ups, settings.
    await startNumberMeadow(page);
    await completeActivityByKeyboard(page);
    await page.getByTestId("activity-back").click();
    await expect(page.getByTestId("world-map")).toBeVisible();
    await page.getByTestId("globe-button").click();
    await expect(page.getByTestId("world-view")).toBeVisible();
    await page.getByTestId("land-reef").click();
    await expect(page.getByTestId("land-view")).toBeVisible();
    await page.getByTestId("signpost-jungle").click();
    await expect(page.getByTestId("world-map")).toBeVisible();
    await passGate(page);
    await page.getByTestId("parent-open-settings").click();
    await expect(page.getByTestId("settings")).toBeVisible();

    // Let the service worker finish installing and precaching before counting.
    await page.evaluate(async () => {
      await navigator.serviceWorker?.ready;
    });
    // Then wait until no network request has been in flight for half a second, so the last precache
    // fetches are counted.
    await expect(async () => {
      expect(inFlight.size, "network requests in flight").toBe(0);
      await page.waitForTimeout(500);
      expect(inFlight.size, "network requests in flight").toBe(0);
    }).toPass({ timeout: 20_000 });

    expect(requested.length, "the play-through made requests").toBeGreaterThan(0);
    // The service worker really ran, so the claim "its requests were counted too" is tested, not assumed.
    expect(
      requested.some((url) => new URL(url).pathname === "/sw.js"),
      "the service worker script was requested",
    ).toBe(true);
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
      "service worker registrations",
    ).toBeGreaterThan(0);
    const foreign = requested.filter((url) => {
      // data: and blob: URLs never leave the browser; everything else must be this origin.
      if (url.startsWith("data:") || url.startsWith("blob:")) return false;
      return new URL(url).origin !== appOrigin;
    });
    expect(foreign, "requests to any origin other than the app's own").toEqual([]);

    const violations = await page.evaluate(
      () => (window as unknown as { __cspViolations: string[] }).__cspViolations,
    );
    expect(violations, "securitypolicyviolation events").toEqual([]);
  });

  test("the page declares a Content-Security-Policy that closes connect-src", async ({ page }) => {
    await openWorldMap(page);
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    expect(policy, "CSP meta tag").not.toBeNull();
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
  });
});
