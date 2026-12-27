# Engine, folders and libraries

How the web app is put together: what each folder does, how the engine works, and the exact library ids for looking up
current documentation. Moved word for word out of `CLAUDE.md` on 2026-12-27. Parts describe the app as it was when they
were written (the activity kinds have grown from 7 to 14 since), so check a number in the code before relying on it.

## Tech stack (exact-pinned)

TypeScript (strict, ESM) · React 19.2.6 · Vite 7.3.3 · Tailwind v4.3.0 (CSS-first `@theme`) · PixiJS 8.18.1 + `@pixi/react` 8.0.5 + Howler.js 2.2.4 · `idb` 8.0.3 (IndexedDB) · Zod 4.6.7 (imported as `zod/mini`, the smaller functional API: write `z.optional(x)`, `x.check(z.minimum(0))`, not `x.optional()` / `.min(0)`) · `vite-plugin-pwa` ^1.3.0 (manifest + service worker, M5) · Vitest 4.1.7 + happy-dom + `@testing-library/react` 16 · Playwright 1.58.1 + `@axe-core/playwright` (e2e in `e2e/`) · Biome 2.2.4 · Knip · Lighthouse CI. Narration is a pre-rendered Kokoro sprite played by Howler, falling back to on-device Web Speech voices; chimes use Web Audio. Capacitor wrap planned post-v1 for App/Play stores.

**Test setup:** Vitest config lives in `vite.config.ts` (single shared config, not a separate `vitest.config.ts`) — `happy-dom` env, `globals: true` (globals are available, but by repo convention every test file still imports `{ describe, it, expect, vi }` from `"vitest"` explicitly — match that), `vitest.setup.ts` wires `@testing-library/jest-dom` matchers + a default `window.matchMedia` stub (individual tests override it to drive `prefers-reduced-motion` / calm-mode). `fake-indexeddb` backs the `persistence/` tests; PixiJS-backed renderers test the DOM/keyboard path via a `testHarness` prop (and `PixiBackend` is `lazy()`-imported so tests never load `@pixi/react`). `e2e/` is excluded from the unit run (reserved for the Playwright suite). Test files are co-located with source (`*.test.ts[x]` next to the module). Full suite: **1605 tests / 156 files** (2026-12-27, after joining main and `claude/cool-mayer-anbxg7`).

## Structure (domain-driven flat, ≤2 levels)

| Domain | Responsibility | Depends on |
|---|---|---|
| `core/` | `Activity` discriminated union, `SkillId`/`Op`/`Expr`/`CpaLevel`, engine constants; `engine.test.ts` integration smoke | — |
| `content/` | Zod `activitySchema` (+ type-consistency check), item `generators`, assembled+validated `CONTENT` | core |
| `mastery/` | skill DAG, Bayesian Knowledge Tracing (BKT), item selection (~80% band, Elo-difficulty-aware), `retention` (forgetting/decay → spaced review), DSR/FSRS-lite `facts` scheduler, online Elo `calibration` | core |
| `persistence/` | IndexedDB store (`db.ts`, guarded migration ladder, v2, `byDue` + `attempts` log w/ `byTs`/`bySkill`) + versioned JSON export/restore (`transfer.ts`, v2 + v1-migrating) | core, mastery (types) |
| `player/` | the **activity engine spine** — interaction kernel (`Answer`/`gradeAnswer`, now populating `misconceptionTag` via `diagnose`), renderer `registry`, the pure lifecycle reducer (`lifecycle.ts` — `presenting→awaitingAttempt→{celebrating→advancing \| hinting}`), `useActivityMachine` (owns the celebration-timer + chimes + the single `onComplete`), `diagnose` (wrong-answer → misconception tag), `hints` (`ladderStep` + `selectHint`), `cpa` (`effectiveLevel`), `feedback/` (`FeedbackBeat`, `HintPanel`, `CorrectionPanel`), and `ActivityPlayer` (phase-driven: renderer + beat + graduated hints + correction + drop-to-concrete). | core, a11y, content, interaction |
| `interaction/` | **backend-agnostic direct-manipulation runtime** (the "game engine" — spec §6/§112). `geometry` + `pointer` FSM + `arena` (deterministic tap/drag/pan) + `scene` (Entity/SnapTarget/behaviors) + `snap` (magnetic + group-of-ten) + `tween` (single reduced-motion/calm gate) + `useInteraction` (binds a Scene to backends + one rAF) + `backends/` (`DomBackend` = always-mounted accessible mirror; `PixiBackend` = lazy GPU skin, `aria-hidden`, self-guards WebGL). ~96 tests. | core, player (Answer type) |
| `manipulatives/` | seven renderers, all on the new runtime where it adds value — `TenFrame`, `NumberLine`, `BaseTenBlocks` (group-of-ten regrouping), `BalanceScale` (weights on a pan; reduced-motion beam fixed), `MakeTen` (locked pre-fills + drag the complement) are thin **scene adapters** (`useInteraction` + always-mounted `DomBackend` + lazy `PixiBackend`; `testHarness` forces the DOM/keyboard path; legacy `Pixi*.tsx` deleted). `Counters` (compare = choice) + `FactRecall` (number pad) stay DOM-only by design. | player, a11y, interaction, scenes |
| `scenes/` | per-renderer **scene builders** for the runtime — `buildTenFrameScene` / `buildNumberLineScene` (axis-constrained marker, tick snaps) / `buildBaseTenScene` (rod+unit zones, group-of-ten collapse) / `buildBalanceScene` (weights on the missing pan) / `buildMakeTenScene` (locked addend + child-added complement). Each `(activity, cpaLevel) → Scene` with a pure `deriveAnswer` that round-trips to `gradeAnswer` (guarded by `scene-derive` tests). | core, interaction, player (types), manipulatives (layout) |
| `rewards/` | Wonderling `catalog` (8 creatures + `REGIONS`) + deterministic `award` (earn on mastery) + `CollectionView` | core, mastery |
| `settings/` | `Settings` model + Zod-validated load/save + `SettingsView` (calm / reduce-motion / sound) | persistence |
| `worldmap/` | `WorldMapView` home — regions = skill clusters with per-region mastery progress | rewards, mastery |
| `parent/` | parental `gate` (a×b challenge) + `ParentalGate` + `ParentArea` (export / restore-from-file) + play-together cards (`coplay.ts`, `CoPlayCards`) | rewards |
| `sandbox/` | no-fail free play: 5 boards on the Stage, live count caption, Clear, never graded or persisted | game, scenes, interaction |
| `placement/` | silent first-launch warm-up (3-6 gateway items, adaptive) seeding BKT below the CPA step | mastery, persistence, game |
| `a11y/` | `@theme` tokens, self-hosted Atkinson font (`fonts/atkinson-regular.woff2` + `OFL.txt`), `useReducedMotion`, calm-mode (`html[data-calm]`) | — |
| `audio/` | narration: `lines.ts` (`allNarrationLines`, hash ids) + `sprite.ts` (Howler sprite player, lazy) with an on-device-only Web Speech fallback; synthesized chimes via Web Audio; all behind `AUDIO_FEATURE_ENABLED` | core (types) |
| `shell/` | view-state `App` (home/activity/collection/parent/settings, gate-guarded) + `session` loop (hydrate→**interleave new-learning + spaced-review**→grade→persist→**award**→log-attempt→advance, region-scopable, never dead-ends) | every domain |
| `src/` | thin entry — `main.tsx` (StrictMode root) → `App.tsx` (re-export shim) → `shell/App`; `index.css` is the Tailwind + `@theme` token entry | shell |
| `docs/` | spec, plans (M1–M5), research, deployment checklist | — |

## Engine summary

- **Content model:** every activity is typed data — a discriminated union on `type` (7 kinds: ten_frame_build, number_line_jump, make_ten, base_ten_compose, balance_equation, compare_quantity, fact_recall). Zod-validated at build + load (Zod + invariant closure on `misconceptionTags`/hint coverage). Generators produce item families; one renderer engine plays them all (the registry keys on `Activity["type"]`). Adding a new activity kind = one union variant + one renderer + one `registerRenderer` line (spatial renderers add one `scenes/*` scene builder on the `interaction/` runtime).
- **Interaction runtime (`interaction/` + `player/` spine):** spatial manipulatives are thin scene adapters over a backend-agnostic runtime — a child drags entities (counters/marker/rods/weights) with magnetic snapping; an always-mounted accessible `DomBackend` mirror makes every on-canvas object keyboard/screen-reader addressable, with a lazy `aria-hidden` `PixiBackend` GPU skin. `ActivityPlayer` runs a lifecycle state machine: attempt → graded `Answer` → **held celebration beat** → advance, with a graduated hint ladder + misconception correction + CPA fallback between a miss and the retry.
- **Mastery:** a K-2 prerequisite skill DAG with four hard gateway checkpoints (number sense → fact fluency → place value → equality). Per-skill BKT tracks P(known); item selection targets predicted success in [0.75, 0.85], blended with online **Elo** item-difficulty. Mastery/unlock is sticky (pKnown); a separate time-decayed **retrievability** (`mastery/retention.ts`) governs spaced review, so a mastered skill resurfaces without re-locking downstream skills. Fact fluency runs on a per-fact **DSR/FSRS-lite** track (`mastery/facts.ts`), wired into the session. Every graded answer appends to the on-device **`attempts`** trace, which is the substrate for both the Elo calibration and the review schedule (continuous learning — the engine and the learner both keep improving, and the loop never dead-ends at mastery).
- **Persistence:** local-first IndexedDB (no accounts, no PII); versioned JSON snapshot export/restore is the backup path.

## Dev tooling — MCP servers & pinned docs

This stack is bleeding-edge (Tailwind v4 CSS-first, React 19, PixiJS v8 + `@pixi/react` v8, Vitest 4) where
model recall is unreliable. **Reach for these connected MCP servers by default** instead of trusting memory:

- **context7** — current docs for any stack lib. Use *before* writing `@pixi/react` v8, Tailwind v4 `@theme`,
  or Vitest 4 config. Resolve once, then query with the pinned ID below (append `/<version>` to narrow).
- **chrome-devtools** — `lighthouse_audit`, `performance_start_trace`, `take_memory_snapshot`, a11y/console/
  network. Powers the deployment-checklist verification gates (Phase 4 a11y, Phase 6 perf, Phase 8 smoke).
- **playwright** — drives a real browser for the spec-mandated E2E + `@axe-core/playwright` suite (M2+).
- **serena** — semantic TS symbol nav + safe rename/find-refs across domains (use for cross-cutting refactors).
- Optional: **mermaid**/**excalidraw** (visualize the skill DAG), **aikido**/**sonatype-guide** (`npm audit`/CVE).
- N/A — this is local-first, no server: skip all DB (mongodb/prisma/supabase/postgres), cloud (AWS/Azure/
  Firebase), and commerce (shopify/stripe) MCPs. `vercel`/`cloudflare` only matter once a static host is picked.

**Pinned context7 library IDs** (verified, High source reputation):

| Library | Pin (in `package.json`) | context7 ID |
|---|---|---|
| React | 19.2.6 | `/facebook/react` (has `/v19_2_0`) |
| Vite | 7.3.3 | `/vitejs/vite` (has `/v7.3.1`) |
| Tailwind CSS (v4) | 4.3.0 | `/tailwindlabs/tailwindcss.com` |
| PixiJS | v8 (M2) | `/pixijs/pixijs` (has `/v8.16.0`) · website: `/pixijs/pixijs.com` |
| @pixi/react | v8 (M2) | `/pixijs/pixi-react` |
| Howler.js | M2 | `/goldfire/howler.js` |
| Zod | 4.6.7 (`zod/mini`) | `/colinhacks/zod` (v4; the app imports `zod/mini`) |
| idb | 8.0.3 | `/jakearchibald/idb` |
| Vitest | 4.1.7 | `/vitest-dev/vitest` (has `/v4.1.6`) |
| Playwright | M2 | `/microsoft/playwright` (has `/v1.58.2`) |
| Capacitor | post-v1 | `/ionic-team/capacitor-docs` |
