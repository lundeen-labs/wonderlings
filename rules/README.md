# rules

The level and practice rules (step 3 of the 2026-12-27 plan): pure functions, no React and no IndexedDB, shared
with Godot through `npm run godot:data` (`godot/data/rules.json` and `godot/data/rule_cases.json`).

- `constants.ts`, `constants.test.ts` — the one constants file: every number the rules use, each with an `E`/`O`/`E+O`/`kept` tag and a reason; `core/constants.ts` re-exports the names that lived there. Imports nothing.
- `cases.json` — the shared rule cases both engines run (copied to `godot/data/rule_cases.json` by `npm run godot:data`).

Depends on: `core`, `mastery` (types), `content` (types). `core` may read `constants.ts` only.

## Progress Log

### 2026-12-27
- New domain: the constants file.
