# Wonderlings Coding Standards & SOLID Architecture

Authoritative engineering standards for Wonderlings (`TypeScript 5.9 ESM + React 19 + PixiJS 8 + Tailwind CSS v4 + Vite 7 + Capacitor 8`). Enforced locally by `.githooks/`, CLI gate `npm run standards`, `npm run lint`, `npm run typecheck`, `npm run knip`, and CI (`.github/workflows/ci.yml`).

---

## 1. Domain-Driven Flat Architecture (DDFA)

All application source lives in **22 root-level domains** (maximum depth 2, except the grandfathered `game/characters/backstories/` data folder):

- **Pure Foundations**: `core/` (domain types, activity discriminated unions, constants), `a11y/` (accessibility tokens, fonts, motion/calm hooks)
- **Learning & Storage Engines**: `mastery/` (DAG, BKT, spaced retention, FSRS-lite facts, Elo calibration), `persistence/` (versioned IndexedDB store, JSON export/restore), `content/` (Zod schemas, item generators, hint library)
- **Interaction & Gameplay Mechanics**: `interaction/` (backend-agnostic pointer FSM, magnetic snap, DOM mirror + lazy `PixiBackend`), `player/` (grading kernel, renderer registry, hint ladder, activity lifecycle), `manipulatives/` (concrete/pictorial/abstract activity boards), `scenes/` (scene builders + `deriveAnswer`), `game/` (stage wrapper, physics engine, sprite scheduling/LRU cache, piece sprites)
- **World, Story & Presentation**: `story/` (lands, places, curriculum progression), `rewards/` (catalog, deterministic mastery awards, collection view), `world/` (14-land graph, land views), `worldmap/` (world map + jungle journey map), `audio/` (sound engine, narration sprite playback, procedural SFX)
- **App Chrome, Profile & Gates**: `profile/` (child display name + local voice recording), `placement/` (initial warm-up probe), `sandbox/` (open-ended free-play balance/blocks/lines), `settings/` (reduce-motion, calm, sound), `parent/` (multiplicative gate + export/restore hub), `shell/` (root view state machine + adaptive session orchestrator), `src/` (thin DOM/native boot shim + Tailwind CSS v4 entry)

### Layout & Naming Rules
- **Domain depth**: Keep subdirectories to `<= 2` levels (`<domain>/<sub>/`).
- **Test co-location**: Place unit/component tests directly alongside source as `<module>.test.ts` or `<module>.test.tsx`, importing `{ describe, it, expect, vi }` explicitly from `"vitest"`.
- **Single Vite/Vitest config**: Keep test configuration inside root `vite.config.ts` (`happy-dom`, explicit exclusions for worktrees/builds).

---

## 2. SOLID Principles (Automated + Code Review)

1. **Single Responsibility (SRP)**
   - Separate pure arithmetic/grading (`core/`, `scenes/`, `mastery/`), React UI views, Canvas/PixiJS drawing (`interaction/backends/`), and persistence (`persistence/`).
   - **File size ratchet**: Non-test application `.ts`/`.tsx` modules must stay at **<= 400 lines**. Existing legacy files above 400 lines are locked to explicit per-file ceilings in `scripts/check-standards.mjs` and may only shrink over time.
2. **Open/Closed (OCP)**
   - Extend behavior via discriminated unions, `satisfies Record<...>` lookup tables, and registry registration (`player/registry.ts`, `RENDERER_LOADERS`, `pieceSprite`, `land-cast.json`), rather than adding scattered `switch` branches across orchestrators.
3. **Liskov Substitution (LSP)**
   - All manipulative renderers implement `RendererProps`; all interaction backends honor the `InteractionBackend` contract (`DomBackend` and `PixiBackend` remain interchangeable, ensuring keyboard/SR parity); cache adapters honor `FrameCache<T>`.
4. **Interface Segregation (ISP)**
   - Export small, purpose-scoped TypeScript interfaces (`FrameCache<T>`, `CharacterProps`, `PieceSprite`, `Scene`). Components accept only the state slice and callbacks they render.
5. **Dependency Inversion (DIP — Enforced by `scripts/check-standards.mjs`)**
   - `core/` and `a11y/` depend on **zero** other application domains.
   - `mastery/` depends only on `core/`.
   - `persistence/` depends only on `core/` and `mastery/`.
   - Headless/core domains (`core`, `a11y`, `mastery`, `persistence`, `content`, `interaction`, `scenes`) **never** import top-level UI shells (`shell`, `worldmap`, `world`, `parent`, `settings`, `sandbox`, `placement`, `profile`).
   - Only `src/` imports `shell/`, and no domain imports `src/`.

---

## 3. Language, Accessibility, Security & Tooling Rules

- **TypeScript Strictness (`tsconfig.json`)**: `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, verbatim ESM.
- **Biome v2 (`biome.json`)**: Accessibility rules (`a11y: "error"`), correctness (`noUnusedImports`, `noUnreachable`, `noConstAssign`, `noSelfAssign`, `noGlobalObjectCalls`, `noUnreachableSuper`, `noUnsafeFinally`, `noUnsafeOptionalChaining`), suspicious (`noExplicitAny` in all non-test code, `noDebugger`, `noDoubleEquals`, `noDuplicateCase`, `noDuplicateObjectKeys`, `noDuplicateParameters`, `noShadowRestrictedNames`, `noImplicitAnyLet`, `noEmptyInterface`, `noWith`), complexity (`noUselessCatch`, `noUselessSwitchCase`, `noExtraBooleanCast`), and style (`useConst`).
- **COPPA & Zero-Telemetry Non-Negotiable**: Strictly client-side (IndexedDB only). Never introduce analytics, error trackers, advertising SDKs, or external telemetry endpoints (`scripts/check-standards.mjs` rejects known tracker domains).
- **Accessibility & Determinism**: Pair colors with icons/shapes (Okabe-Ito palettes); gate motion via `prefers-reduced-motion`, `<html data-reduce-motion>`, and `<html data-calm>`; maintain DOM mirrors under PixiJS canvases. Keep bundle sizes within `scripts/check-bundle-budget.mjs`.
- **Dead Code Zero-Tolerance**: `npm run knip` must exit `0` with zero unused files, exports, or types.

---

## 4. Mandatory Folder `README.md` Contract

Every first-party tracked directory across the repository must maintain a `README.md` containing:
1. `# <Title>` and a concise overview of the folder's responsibility.
2. Complete **inventory** listing every tracked file and direct subfolder inside that directory (`scripts/check-standards.mjs` verifies each filename and subfolder name appears in the folder's `README.md`).
3. **`## Tried, Superseded & Do-Not-Duplicate`** noting retired experiments, superseded designs, and guardrails when relevant.
4. **`## Progress Log`** with dated `### YYYY-MM-DD` entries when changes land in that folder.

---

## 5. Git Workflow & Automated Hooks (`.githooks/`)

Hooks are version-controlled under `.githooks/` and enabled via `npm run hooks:install` (also triggered on `npm install` via `prepare`, setting `git config core.hooksPath .githooks`):
- **`pre-commit`**: Runs `node scripts/check-standards.mjs`, `npx biome lint` on staged code/config files, and `npm run typecheck`.
- **`commit-msg`**: Enforces Conventional Commits (`<type>(<scope>): <description>`) via `scripts/check-commit-msg.mjs`.
- **`pre-push`**: Runs the full gate chain (`typecheck`, `lint`, `knip`, `standards`, `build`, `budget`).

---

## Progress Log

### 2026-12-28
- Codified the Documented Research & Product Plan Implementation Mandate across `.geminirules`, `CLAUDE.md`, and `.claude/rules/team.md`: agents must consult and implement the researched specs in `docs/product/`, `docs/curriculum/`, `docs/plans/specs/`, and `docs/research/`.
- Recorded standing product invariants: **Pre-K through Grade 5 (`PK`, `K`, `1`, `2`, `3`, `4`, `5`)** scope with visible grade badges per land and area, strict **1-Animal = 1-Signature-Activity-Type** (no board switching or cross-animal play-screen appearances), and mandatory `[skip ci]` in every commit message.
