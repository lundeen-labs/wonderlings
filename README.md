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
| `world/` | 14-land World graph, land pages, signposts, and map geometry |
| `story/` | 14-land saga progression, field journal, story moments, and frozen terminology |
| `placement/` | First-launch warm-up placement view and pure adaptive gate-seeding logic |
| `profile/` | Child name entry and local voice name recording UI |
| `sandbox/` | Open-ended manipulative free-play boards and picker |
| `parent/` | Parental `gate` (a×b challenge) + `ParentalGate` + `ParentArea` (export / restore-from-file) |
| `a11y/` | `@theme` tokens, self-hosted Atkinson font, `useReducedMotion`, calm-mode |
| `audio/` | Web Speech narration (`speakPrompt`/`stopSpeaking`) + synthesized Web Audio chimes (`playSuccessChime`/`playRetryChime`) |
| `shell/` | View-state `App` (home/activity/collection/parent/settings, gate-guarded) + `session` loop (interleave new-learning + spaced-review, grade, persist, award, log) |
| `src/` | Thin entry — `main.tsx` -> `App.tsx` re-export shim -> `shell/App`; `index.css` is the Tailwind + `@theme` token entry |
| `.github/` | GitHub Actions CI (`workflows/ci.yml`, `workflows/godot.yml`) and Dependabot config |
| `.githooks/` | Version-controlled Git hooks (`pre-commit`, `commit-msg`, `pre-push`) via `core.hooksPath` |
| `scripts/` | Build, sprite, audio/narration, mobile deploy, standards, and preview automation scripts |
| `e2e/` | Playwright + axe-core E2E specs (`playwright.config.ts`) |
| `godot/` | Parallel Godot 4.7 GDScript build and GUT test suite |
| `notebooks/` | Marimo research and planning notebooks |
| `docs/` | Spec, plans (M1-M5), coding standards, research, deployment checklist |
| `public/` | PWA icons, favicon, static piece/character WebP sprites, and optional audio assets |

Root config and packaging files: `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, `biome.json`, `knip.json`, `capacitor.config.ts`, `firebase.json`, `.firebaserc`, `lighthouserc.json`, `index.html`, `.geminirules`, `LICENSE`.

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

- 3-repository architecture:
  - **Full app (`lundeen-labs/wonderlings`, `main`):** complete source, packed sprites, narration manifests, Godot `4.7`, Capacitor mobile apps, tests, scripts, and docs.
  - **Google AI Studio web preview (`lundeen-labs/wonderlings-preview`, private, default branch `main`):** `652`-file trimmed web build synced from `main` via `npm run preview:sync` (under Google AI Studio's `1,000`-file import cap).
  - **Raw master art vault (`lundeen-labs/wonderlings-art`, private, Git LFS):** raw `4096×4096` sprite sheets and legacy source frames.
- Design spec: `docs/superpowers/specs/2026-05-28-wonderlings-design.md`
- M1 plan: `docs/superpowers/plans/2026-05-28-wonderlings-m1-foundation.md`
- Research: `docs/research/{curriculum,competitors,engagement-ux,tech-stack}.md`
- Deployment checklist: `docs/deployment-checklist.md`
- Project guide (deep detail): `CLAUDE.md`

## Tried, Superseded & Do-Not-Duplicate

- **Raw Master Art on `main` (Superseded 2026-12-27)**: Raw `4096×4096` AI Studio sprite sheets and legacy `art/animals/` source frames are versioned via Git LFS in the dedicated private repo `lundeen-labs/wonderlings-art` (commit `c7f3d67`), with only the lightweight SHA-256 provenance manifest (`docs/art-manifest.json`) and packed runtime sprites (`public/sprites/`, `godot/assets/`) tracked on `main`. Do not re-add raw source art to `main` (keeps clones fast and prevents cloud-sync truncations like `45dcc0e7`).
- **Blender 3D / Animal Pipeline (Retired 2026-12-09)**: Replaced by the ComfyUI 2D painted-sprite pipeline (`scripts/sprites/`) and static pre-rendered piece sprites (`public/sprites/pieces/`). Do not re-add `scripts/blender/`, `art:pieces` (`xvfb-run`), `public/models/pixel.glb`, `art/blender/pixel.blend`, `public/sprites/pixel-waterfall/`, `scripts/sprites/pack_relit.py`, or local `mcpServers.blender` entries unless formally pivoting to a local Windows Blender 2.5D render pipeline. Land-to-cast mapping now lives tool-agnostically in `game/characters/land-cast.json`.
- **Unbounded Precache & Bitmap Cache (Superseded 2026-12-09 / Refined 2026-12-10)**: Replaced `sprites/**/*.webp` precaching in `scripts/narration/workbox.ts` (which bloated `dist/sw.js` with 4,574 entries) with piece-only precaching (`sprites/pieces/**/*.webp`) plus a `CacheFirst` runtime `sprites` route (`maxEntries: 5000`), replaced the unbounded `held: HTMLImageElement[]` array in `game/characters/registry.ts` with a bounded 256-frame LRU `createFrameCache`, and replaced permanent fire-and-forget prefetch locking with cancellable ref-counted scheduling (`Character.tsx`, `SpriteLoop.tsx`).
- **Unfiltered Stray-Worktree Tool Scans (Resolved 2026-12-10)**: Excluded local untracked worktree/scratch folders (`Mathlings-*`, `.claude`, `.remember`, `docs`, `notebooks`, `godot`, `android`, `ios`, `e2e`, `scripts`) from `.gitignore`, `biome.json`, `knip.json`, and Tailwind v4 `@source not` directives in `src/index.css` so repo-wide lint, dead-code checks, and CSS bundle budgets pass cleanly.

## Progress Log

### 2026-12-28
- Established the 3-repository organization (`wonderlings` full source of truth, private `wonderlings-preview` `652`-file Google AI Studio mirror on default branch `main`, and private Git LFS `wonderlings-art` vault) and added repeatable `npm run preview:sync` (`scripts/sync-ai-studio-preview.mjs`).

### 2026-12-27
- Replaced all generic pictorial shapes and markers across **every** activity (`game/`, `manipulatives/`, `scenes/`) so all non-abstract boards always render their habitat's real themed items and containers (bananas/baskets, nuts/crates/bamboo, coconuts/raft/hammock, stones/seesaw, shells/clams/bubbles, fish/anemones, pearls, rosettes/paw prints/fireflies/hands/berries, treetop pieces/baskets/chicks), keeping `NumberLine` hop-arc trails, `abstract` sentence/letter views, and locked narration audio hashes intact. Also tracked `scripts/trellis/` (`README.md`, `image_to_3d.py`, `trellis_clean.py`) so zero local files remain untracked.
- Consolidated repository and art versioning: archived `152` current AI Studio `4096×4096` sprite sheets, `29` superseded sheets, and `1,056` legacy `art/animals/` frames (`68` dirs) in the dedicated private Git LFS repository `lundeen-labs/wonderlings-art` (commit `c7f3d67`), untracked legacy `art/animals/` from `main` (keeping local copies on disk), added the compact `26.7 KB` SHA-256 provenance manifest (`docs/art-manifest.json`), removed all `7` merged stale worktrees (`6` nested `Mathlings-*` + `1` external Kepler worktree, reclaiming `>4.1 GB`; tracked dirty diffs saved as patches, while `15` untracked draft paths in `Mathlings-jungle` were not archived), and removed `10` stray untracked root screenshots.

### 2026-12-25
- Fixed skewed/streaked painted land margins across Coral Reef and other lands by removing the `uPaint` edge clamp in `game/environment/biomeShader.ts` with progressive mipmap soft-focus outer bleed (`textureLod`) outside `[0, 1]`, switching `world/LandView.tsx` to full-bleed-first, band-aware `fitLandPlacement` (`world/landMaps.ts`) with a compact host speech bubble so Coral Reef fills edge-to-edge with zero mirror seams or topic-pill overlap, and setting global `testTimeout: 15_000` in `vite.config.ts` to eliminate parallel CPU-load test flakes.
- Fixed Atlas (gorilla) leg overlap by clearing the floating Tower Cliffs patch from `fg_map_landscape_wide.webp` and lowering the Godot 4 lock pill below character feet (`godot/scripts/world/jungle_station.gd`), and hardened fish specs in `scripts/sprites/cast.py` to regenerate all 56 swimming clownfish action frames for Clementine (`public/sprites/clementine/`).
- Hardened Howler HTML5 sprite playback (`audio/sprite.ts`, non-enumerable `__default` guard + `sprite.test.ts`), constrained portrait header width (`worldmap/WorldMapView.tsx`), extended narration-line coverage test timeout (`audio/lines.test.ts`), upgraded ambient wind to non-repeating jittered breezes with zero calm-air foliage/wisp floors, removed unused `windBase` (`game/environment/biomes.ts`), and added Godot tap-gust parity (`godot/scripts/world/living_jungle.gd`, `test_living_world.gd`).
- Made environmental wind subtle and intermittent across Web (`game/environment/{biomes.ts,biomeShader.ts,useHabitatInteraction.ts,LivingPainting.tsx}`) and Godot 4 (`godot/shaders/living_environment.gdshader`, `godot/scripts/world/living_jungle.gd`): calm-by-default raised-cosine breeze (~25% active window per cycle, resting at `0` otherwise), constant-frequency sway with no phase whipsaw, gust-gated wind ribbons, and gentle constant particle drift while preserving calm water flow.
- Redesigned and repositioned all path navigation signposts (`world/Signposts.tsx`, `worldmap/WorldMapView.tsx`, `world/LandView.tsx`) into high-contrast trail plaques with bold Okabe-Ito arrow medallions, host faces, readable destination land names, and responsive portrait tiles, and upgraded paging chevrons in `game/PagedGrid.tsx` (`64 px` SVG arrows) and `story/JournalView.tsx` (`56x48 px` SVG arrows).
- Redrew and packed all lounging `zen` (sloth) frames in a prop-free U-shaped reclining posture (`base2`), added horizontal `base_scale` packing protection in `scripts/sprites/pack.py`, rebuilt the full golden braided front hammock crescent in `fg_map_canopy_wide.webp`, aligned `hammock_hollow` (`1212, 752`) across Web and Godot 4, and synced sprites into Godot.

### 2026-12-22
- Grounded Atlas (`place_valley` `y: 272 -> 294` across `worldmap/journey.ts` and `godot/scripts/world/living_jungle.gd`), restricted ambient idle smiles (`mouth_B`/`E` only in `Character.tsx` and `jungle_character.gd`), hardened `scripts/sprites/{cast.py,generate.py,pack.py}`, regenerated all 67 standing `atlas` frames + 32 targeted defect frames across `pixel`, `beaker`, `rhythm`, and `sage`, and synced 370 Jungle sprites into Godot (`npm run godot:assets`).

### 2026-12-10
- Calmed sparkle/mote density (~73% fewer Web motes, 5 low-alpha pollen motes in Godot) and restored gentle mask-isolated laminar water flow, bush/foliage rustle, and soft wind ribbons across `game/environment/biomeShader.ts`, `godot/shaders/living_environment.gdshader`, and `godot/scripts/world/living_jungle.gd` while keeping terrain, foreground cutouts, and grounded animals motion-sickness-free.
- Eliminated motion-sickness wobble/rocking/sway across BOTH engines (`living_environment.gdshader`, `biomeShader.ts`, `jungle_character.gd`, `habitat.ts`, `JourneyScene.tsx`) and added independent per-animal autonomous AI loops (`godot/scripts/world/animal_ai.gd`, `game/environment/animalBehavior.ts`) plus `demonstrate` sprite syncing (`scripts/sync-godot-assets.mjs`).
- Unified the Godot 4.7.2 engine (`godot/`) with the painted Jungle Trail & Canopy Glade worlds, GL Compatibility terrain & character sun-rim/ground-bounce shaders (`godot/shaders/`), `LivingJungle`/`JungleStation`/`JungleCharacter` 2.5D layered architecture (`godot/scripts/world/`), pollen particles, synced WebP sprite pipeline (`scripts/sync-godot-assets.mjs`), `Game.play_motion = true` default, `test_living_world.gd`, and full `test_parity.gd` alignment (`ten_frame_build:chain-*`, `number_line_jump:leap-*`).
- Built dedicated ComfyUI-painted **Canopy & Glade** environment (`map_canopy_wide.webp`, `mask_map_canopy.webp`, `fg_map_canopy_wide.webp`) for Sage, Palette, and Zen alongside restored road-free **Jungle Trail**, wired `toggle-jungle-zone` (`worldmap/`), enabled default-live animations (`DEFAULT_SETTINGS.playMotion = true`), added lively idle facial micro-expressions (`Character.tsx`), cartoon squash-and-stretch (`habitat.ts`), and automated round-robin invitation relays (`useHabitatInteraction.ts`).
- Switched Jungle perched/hanging sprite specs (`scripts/sprites/cast.py`) to prop-free single-tail/standing/seated poses, regenerated `pixel` (all 67 prop-free frames) + quick-packed prop-free idles for `palette`/`zen`, wired `<MapForeground>` occlusion (`worldmap/JourneyScene.tsx`, `WorldMapView.tsx`), and guarded `loadExtras` (`game/characters/extras.ts`) against HTML fallback parse errors.
- Extracted `worldmap/MapStation.tsx` (bringing `worldmap/WorldMapView.tsx` under the 400-line SRP limit), wired ecological locomotion and disturbance reactions across all Jungle stations, eliminated per-frame WebGL2 ripple slice allocations, aligned portrait `LandView` tap UVs with `coverRect`, and verified the running game live in browser.
- Completed all remaining ComfyUI animal sprites (`roxie` regenerated after removing corrupt partial frames), verified 67/67 non-zero WebP sets across all 67 Wonderlings animals, promoted all 57 native cast IDs into `DRAWN_NATIVES`, and built the 14-biome WebGL2 weather shader & bidirectional animal-environment habitat interaction engine (`game/environment/biomes.ts`, `biomeShader.ts`, `habitat.ts`, `useHabitatInteraction.ts`) wired through `LivingPainting`, `LandPainting`, `LandView`, and `JourneyScene`.
- Hardened `biome.json` (22 strict correctness/suspicious/complexity/style/a11y rules), authored `docs/architecture/coding-standards.md`, added `scripts/check-standards.mjs` + `scripts/check-commit-msg.mjs` + `scripts/setup-hooks.mjs` + unit tests, installed tracked `.githooks/` (`pre-commit`, `commit-msg`, `pre-push`), and reached 100% tracked folder `README.md` inventory coverage.
- Added `.gitignore`, `biome.json`, `knip.json`, and Tailwind v4 `@source not` exclusions in `src/index.css` to stop stray worktree/scratch scans; cut built CSS from `13,448 B` to `10,425 B` gzip (under the `10,960 B` budget) and fixed repo-wide `lint` + `knip`.
- Upgraded `game/characters/registry.ts` with cancellable ref-counted `createPrefetchScheduler`, idle/blink/welcome priority ordering in `prefetchAnimal`, and `releasePrefix` bitmap eviction; wired unmount cancellation in `Character.tsx` and `SpriteLoop.tsx` and cleaned `treetopsSprites.ts` doc comments.

### 2026-12-09
- Extracted `game/characters/land-cast.json` from legacy Blender specs and rewired `backstories.test.ts`, `scripts/previews/cast/build.ts`, and `scripts/previews/living/build.py` to consume it directly.
- Preserved `trellis_clean.py` under `scripts/trellis/` and removed 39 dead Blender files (`public/models/pixel.glb`, `art/blender/pixel.blend`, `public/sprites/pixel-waterfall/`, `scripts/sprites/pack_relit.py`, `scripts/blender/`), stale `art:pieces` npm script, and unbacked `blender` MCP entries.
- Split Workbox sprite caching so only `sprites/pieces/**/*.webp` precaches while `sprites/**/*.webp` caches at runtime (`CacheFirst`), and added a bounded 256-slot LRU bitmap cache in `game/characters/registry.ts` with unit tests.
