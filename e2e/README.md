# End-to-End Playwright & Accessibility Suite

Browser-level Playwright specifications verifying play flows, responsive phone/tablet fit, `@axe-core/playwright` zero-violation accessibility, offline PWA sound caching, visual snapshots, and zero third-party network traffic (COPPA).

## Inventory

- **Specs**: `a11y.spec.ts`, `features.spec.ts`, `gameplay-mechanics.spec.ts`, `jungle-areas.spec.ts`, `living.spec.ts`, `mobile-layout.spec.ts`, `no-cover.spec.ts`, `physics.spec.ts`, `play.spec.ts`, `privacy.spec.ts`, `reef.spec.ts`, `sound-offline.spec.ts`, `sound.spec.ts`, `treetops.spec.ts`, `visual.spec.ts`.
- **Helpers & Fixtures**: `helpers.ts`, `fit-probe.mjs`, `soundFixture.ts`, `visual-still.css`.

## Progress Log

### 2026-12-30
- Expanded `visual.spec.ts` to lock deterministic golden visual baselines for all 9 Jungle screens on `desktop-chromium` (`world-map`, `canopy-map`, `activity`, `jungle-lily-pond`, `jungle-tower-cliffs`, `jungle-seesaw-river`, `jungle-jaguar-rocks`, `jungle-toucan-treetops`, `jungle-hammock-hollow`), visually inspected by eye and verified clean against a second non-updating run.

### 2026-12-29
- Updated `no-cover.spec.ts` to confirm the active place's grounded guide figure stays visible (`>= 1`) across all 8 responsive sizes while still never covering any control or overlapping the words column and board.

### 2026-12-28
- Added `gameplay-mechanics.spec.ts` verifying all 14 open lands with PK–G5 grade-band badges (zero `"being painted"` marks) and representative Math, Reading, and Science areas (`balance_bay`, `kelp_forest`, `sundial_peak`, `sunset_tent`, `summit_market`, `comet_slide`, `rhyme_rocks`, `drum_ledge`, `box_bridge`, `push_park`) render each animal's exact signature activity type with zero console/CSP errors and zero viewport overlaps at `360×640` and `1280×800`; updated `mobile-layout.spec.ts` to opt into `reducedMotion: "no-preference"` for the moving-land WebGL2 test now that `settings.playMotion` defaults to `false`.
- Added `mobile-layout.spec.ts` enforcing 0 overlaps / 0 off-screen / 0 blocked taps across all 6 viewports (`360x640` through `1280x800`), painted Coral Reef maps, and `data-motion-engine="godot-webgl2"` activation on Jungle Trail and Tinker Canyon; updated `a11y.spec.ts`, `features.spec.ts`, `physics.spec.ts`, `privacy.spec.ts`, and `helpers.ts` after removing Free play, Jungle Friends, and My Journal from the home screen.

### 2026-12-10
- Updated `living.spec.ts` ("with reduced motion it holds still") and `visual.spec.ts` to seed `playMotion: false` in IndexedDB alongside `reducedMotion: "reduce"` so default-live `DEFAULT_SETTINGS.playMotion = true` still allows deterministic snapshot/freeze verification.
- Updated `jungle-areas.spec.ts`, `treetops.spec.ts`, and `no-cover.spec.ts` to click `toggle-jungle-zone` before selecting Canopy & Glade stations (`jaguar_rocks`, `toucan_treetops`, `hammock_hollow`).
- Added folder README and complete Playwright E2E inventory for `e2e/`.
