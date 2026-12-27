# End-to-End Playwright & Accessibility Suite

Browser-level Playwright specifications verifying play flows, responsive phone/tablet fit, `@axe-core/playwright` zero-violation accessibility, offline PWA sound caching, visual snapshots, and zero third-party network traffic (COPPA).

## Inventory

- **Specs**: `a11y.spec.ts`, `features.spec.ts`, `fit.spec.ts` (the fit guard: every screen at the 8 fit sizes, `npm run check:fit` / `e2e:fit`), `jungle-areas.spec.ts`, `living.spec.ts`, `no-cover.spec.ts`, `openWorld.spec.ts` (every station open, one suggested place, no counters), `physics.spec.ts`, `play.spec.ts`, `privacy.spec.ts`, `profiles.spec.ts` (add a child, "who is playing?" on reload with axe, each child's own settings, switch from the map), `profilesFit.spec.ts` (the one-time grade question and an older backup's which-child and confirm steps at the 8 fit sizes), `reef.spec.ts`, `sound-offline.spec.ts`, `sound.spec.ts`, `treetops.spec.ts`, `visual.spec.ts`.
- **Helpers & Fixtures**: `helpers.ts`, `fitAudit.ts` (measures one screen: cut off, covered, small targets, clipped text), `fit-probe.mjs` (the older no-scrolling probe, `npm run check:fit:probe`), `soundFixture.ts`, `visual-still.css`.

## Progress Log

### 2026-12-27
- Added `profiles.spec.ts`; `sound.spec.ts` and `sound-offline.spec.ts` skip the grade question that now follows a saved name on first launch.

### 2026-12-10
- Updated `living.spec.ts` ("with reduced motion it holds still") and `visual.spec.ts` to seed `playMotion: false` in IndexedDB alongside `reducedMotion: "reduce"` so default-live `DEFAULT_SETTINGS.playMotion = true` still allows deterministic snapshot/freeze verification.
- Updated `jungle-areas.spec.ts`, `treetops.spec.ts`, and `no-cover.spec.ts` to click `toggle-jungle-zone` before selecting Canopy & Glade stations (`jaguar_rocks`, `toucan_treetops`, `hammock_hollow`).
- Added folder README and complete Playwright E2E inventory for `e2e/`.
