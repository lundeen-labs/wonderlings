# Wonderlings

A free, no-accounts, web + tablet PWA (Progressive Web App) that teaches **K-2 math** by letting kids manipulate the concept itself — ten-frames, number lines, base-ten blocks, balance scales — over an adaptive mastery engine, with a pet/avatar reward layer (the "Wonderlings"). No timers, no streaks, no ads, no data collection.

## What it is

Every activity is typed data played by one renderer engine. A child drags entities (counters, a marker, rods, weights) with magnetic snapping; an always-mounted accessible DOM mirror makes every on-canvas object keyboard- and screen-reader-addressable, with a lazy PixiJS GPU skin layered on top. Underneath, a prerequisite skill DAG with Bayesian Knowledge Tracing decides what to teach next, a forgetting model resurfaces mastered skills for spaced review, and a per-fact DSR/FSRS-lite scheduler drives fact fluency. The loop never dead-ends at mastery — it interleaves new learning with due reviews. Everything is local-first (IndexedDB), with versioned JSON export/restore as the backup path.

## Tech stack

| Concern | Tool | Version |
|---|---|---|
| Language | TypeScript (strict, ESM) | 5.9.3 |
| UI | React / React DOM | 19.2.6 |
| Build / dev server | Vite | 7.3.3 |
| Styling | Tailwind CSS (CSS-first `@theme`) + `@tailwindcss/vite` | 4.3.0 |
| Canvas / GPU | PixiJS + `@pixi/react` | 8.18.1 / 8.0.5 |
| Audio (future sprite path) | Howler.js | 2.2.4 |
| Persistence | `idb` (IndexedDB) | 8.0.3 |
| Validation | Zod | 3.25.76 |
| PWA | `vite-plugin-pwa` | ^1.3.0 |
| Unit test | Vitest + happy-dom | 4.1.7 / 20.9.0 |
| Test utils | `@testing-library/react` + `jest-dom` + `user-event` | 16.3.2 / 6.9.1 / 14.6.1 |
| IndexedDB test backend | `fake-indexeddb` | 6.2.5 |

Audio narration and feedback chimes are synthesized at runtime via the platform **Web Speech API** (`SpeechSynthesis`) and **Web Audio API** (oscillators) — no audio files ship. A formal Playwright + `@axe-core/playwright` E2E suite is planned but not yet installed (`e2e/` is reserved and excluded from the unit run). Capacitor wrap for App/Play stores is planned post-v1.

## Project structure

Domain-driven flat — each domain lives at the repo root (not under `src/`), max 2 levels deep, with `*.test.ts[x]` co-located next to source. `src/` is a thin entry shim only.

| Domain | Responsibility |
|---|---|
| `core/` | `Activity` discriminated union, `SkillId`/`Op`/`Expr`/`CpaLevel`, engine constants |
| `content/` | Zod `activitySchema`, item generators, assembled + validated `CONTENT` |
| `mastery/` | Skill DAG, Bayesian Knowledge Tracing, item selection (Elo-difficulty-aware), `retention` (forgetting/decay), DSR/FSRS-lite `facts` scheduler, online Elo `calibration` |
| `persistence/` | IndexedDB store (`db.ts`, guarded migration ladder, v2, `attempts` log) + versioned JSON export/restore (`transfer.ts`) |
| `player/` | Activity engine spine — `gradeAnswer`, renderer registry, pure lifecycle reducer, `useActivityMachine` (celebration beat + chimes), `diagnose` (misconception tags), graduated `hints`, `cpa`, `feedback/`, `ActivityPlayer` |
| `interaction/` | Backend-agnostic direct-manipulation runtime — `geometry`, `pointer` FSM, `arena`, `scene` (Entity/SnapTarget), magnetic `snap`, gated `tween`, `useInteraction`, `backends/` (`DomBackend` mirror + lazy `PixiBackend`) |
| `manipulatives/` | Seven renderers: `TenFrame`, `NumberLine`, `BaseTenBlocks`, `BalanceScale`, `MakeTen` (scene adapters), `Counters` + `FactRecall` (DOM-only) |
| `scenes/` | Per-renderer scene builders for the runtime, each `(activity, cpaLevel) -> Scene` with a pure `deriveAnswer` |
| `rewards/` | Wonderling `catalog` (8 creatures + `REGIONS`), deterministic `award` (earn on mastery), `CollectionView` |
| `settings/` | `Settings` model + Zod-validated load/save + `SettingsView` (calm / reduce-motion / sound) |
| `worldmap/` | `WorldMapView` home — regions = skill clusters with per-region mastery progress |
| `parent/` | Parental `gate` (a×b challenge) + `ParentalGate` + `ParentArea` (export / restore-from-file) |
| `a11y/` | `@theme` tokens, self-hosted Atkinson font, `useReducedMotion`, calm-mode |
| `audio/` | Web Speech narration (`speakPrompt`/`stopSpeaking`) + synthesized Web Audio chimes (`playSuccessChime`/`playRetryChime`) |
| `shell/` | View-state `App` (home/activity/collection/parent/settings, gate-guarded) + `session` loop (interleave new-learning + spaced-review, grade, persist, award, log) |
| `src/` | Thin entry — `main.tsx` -> `App.tsx` re-export shim -> `shell/App`; `index.css` is the Tailwind + `@theme` token entry |
| `docs/` | Spec, plans (M1-M5), research, deployment checklist |
| `public/` | PWA icons + favicon (`favicon.ico`, `apple-touch-icon.png`, `wonderlings-icon-{192,512}.png`) |

## Getting started

```bash
npm install          # once
npm run dev          # Vite dev server at http://localhost:5173
npm run build        # tsc --noEmit && vite build (production bundle -> dist/)
npm run preview      # serve the production build locally
npm run typecheck    # tsc --noEmit
```

From another directory, prefix with `npm --prefix "E:/source/repos/Apps/Mathlings" <script>`.

## Testing

```bash
npm test                    # vitest run (full suite, one pass)
npm run test:watch          # vitest watch mode
npm test -- mastery/        # scoped to a path
npm test -- -t "name"       # run tests matching a name substring
```

Vitest config lives inside `vite.config.ts` (single shared config — no separate `vitest.config.ts`): `happy-dom` env, `globals: true`, `setupFiles: ["./vitest.setup.ts"]`, include `**/*.test.{ts,tsx}`, exclude `node_modules`, `dist`, `e2e`. `vitest.setup.ts` wires `@testing-library/jest-dom` matchers plus a default `window.matchMedia` stub (tests override it to drive `prefers-reduced-motion` / calm-mode). `fake-indexeddb` backs the `persistence/` tests; PixiJS renderers test the DOM/keyboard path via a `testHarness` prop, with `PixiBackend` lazy-imported so tests never load `@pixi/react`.

**Current test status:** 60 test files (verified), 476 tests passing per the latest game-engine-rebuild docs. By repo convention every test file imports `{ describe, it, expect, vi }` from `"vitest"` explicitly even though globals are enabled — match that.

## Status

Active development toward v1 (band = K-2).

| Milestone | State |
|---|---|
| M1 — headless foundation (content + mastery + persistence) | done |
| M2 — first playable slice (ActivityPlayer + registry + `TenFrame` + session loop) | done (E2E pending) |
| M3 — all manipulatives (NumberLine, BaseTenBlocks, BalanceScale, Counters) | done |
| M4 — app shell (world map, collection, settings, gated parent area) | done, live-verified |
| M5 — audio + PWA + abstract renderers | in progress |
| Game-engine rebuild (interaction runtime + player spine + scene adapters) | done (E2E pending) |

The interaction layer was rebuilt (2026-06-06) on top of the untouched learning engine: a backend-agnostic `interaction/` runtime, a `player/` lifecycle spine that holds a celebration beat before advancing, a graduated hint ladder that never auto-solves the first miss, misconception diagnosis (16 tags), and CPA fallback. All five spatial renderers are thin `scenes/` adapters with real drag-to-snap.

**Open items:** formal Playwright + `@axe-core/playwright` E2E suite; real CPA pictorial/abstract visual variants (currently concrete-only, `// TODO(cpa)`); `hintHighlight` DOM overlay; `WebGLBoundary` extraction to a shared module; Framer Motion shell transitions and celebration polish. The working tree carries M5 + the game-engine rebuild ahead of the last commit (`9a5d928`) on branch `main`.

## Non-negotiables

No timers, no punitive streaks, no leaderboards, no loot/variable-ratio rewards. Process praise, not ability praise. CPA (Concrete-Pictorial-Abstract) progression per concept. Mastery-gated, never coverage-gated. COPPA-clean — no child PII, no third-party ads or analytics. Voice-first for pre-readers; accessibility-first (dyslexia-friendly Atkinson font, color + icon redundancy, reduce-motion, calm mode).

## Key docs

- Design spec: `docs/superpowers/specs/2026-05-28-wonderlings-design.md`
- M1 plan: `docs/superpowers/plans/2026-05-28-wonderlings-m1-foundation.md`
- Research: `docs/research/{curriculum,competitors,engagement-ux,tech-stack}.md`
- Deployment checklist: `docs/deployment-checklist.md`
- Project guide (deep detail): `CLAUDE.md`
