/**
 * Curriculum wave 0 in the real built app (docs/curriculum/architecture.md §5.3 exit checks), restored from
 * eaaadd12 without its companion animal: every station on the Jungle map is open on a fresh profile, exactly one
 * place glows as the suggestion (a ring at its guide's feet, no words, never a lock), and the map shows no counter
 * or progress number. Hammock Hollow serving its own activity is covered by jungle-areas.spec.ts.
 */
import { expect, test } from "@playwright/test";
import { openWorldMap } from "./helpers"; // opens the Jungle map on a fresh profile

test("every place is open, one place glows as the suggestion, and no station card shows a counter", async ({ page }) => {
  await openWorldMap(page); // a fresh profile on the Jungle map
  const stations = page.getByTestId(/^region-/); // the stations drawn on this part of the map
  expect(await stations.count()).toBeGreaterThan(0);
  for (const station of await stations.all()) await expect(station).not.toHaveAttribute("aria-disabled", "true"); // every station tappable
  await expect(page.getByTestId("suggested-place")).toHaveCount(1); // one suggestion ring
  await expect(page.locator("[data-suggested='true']")).toHaveAttribute("data-testid", "region-number_meadow"); // counting first on a fresh profile
  for (const card of await page.getByTestId(/^topic-/).all()) expect(await card.innerText()).not.toMatch(/\d+\s*\/\s*\d+|\b0\d\b|%/); // no "0/3", "01" or percentages
});
