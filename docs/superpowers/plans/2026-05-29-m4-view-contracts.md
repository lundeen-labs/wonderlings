# M4 View Contracts (shared reference for the four M4 view agents)

You are building one M4 surface for the Wonderlings K-2 math app. M4 turns the engine into a product:
home/world-map, settings, parental gate, export/restore, and the Wonderlings collection.

## Architecture rule (binding)

**Views are presentational.** They receive data + callbacks as props and render accessible UI. They do
**NOT** import the database, `persistence/*`, or navigate themselves — the shell (built separately in
Phase 3) owns all state, persistence, navigation, and gate-guarding. This keeps every view a pure unit
testable with `@testing-library/react` + `vi.fn()` callbacks, exactly like the manipulative renderers.

Read these for context (do not edit them):
- `core/types.ts` (`SkillId`), `mastery/select.ts` (`MasteryState = Record<SkillId, {pKnown}>`),
  `mastery/bkt.ts` (`isMastered`), `mastery/dag.ts` (`SKILL_DAG`), `core/constants.ts` (`MASTERY_THRESHOLD`)
- `rewards/catalog.ts` (`WONDERLINGS`, `REGIONS`, `Wonderling`, `Region`) — already built
- `manipulatives/TenFrame.tsx` + `manipulatives/Counters.tsx` — the house style for an accessible component
- `a11y/` `@theme` tokens: CSS vars `--color-ink`, `--color-bg`, `--color-correct`, `--color-retry`

## Shared a11y / style rules (every view)

- Color is never the only cue: pair color with text/icon/aria. Tap targets ≥44px. High contrast.
- Toggle controls use `role="switch"` + `aria-checked`. Status/feedback uses `role="status"` or `aria-live="polite"`.
- No timers, no countdowns, no auto-advance. Warm, simple, pre-reader-friendly copy.
- Tailwind utility classes or inline styles both fine; match the chunky, friendly weight of the renderers.

## Test idiom (mirror `manipulatives/TenFrame.test.tsx` / `Counters.test.tsx`)

```ts
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
```
Assert: callbacks fire with the right args on interaction; the rendered data matches the props
(progress counts, owned/locked states, etc.). Run `npm test -- <your path>` until green.

## Process rules (pipeline)

- Create todos; build tests + implementation; do not stop until your tests pass + `npm run typecheck` is clean for your files.
- **Touch ONLY the files your task lists.** Do NOT edit `shell/*`, `rewards/catalog.ts`, `rewards/award.ts`,
  `rewards/index.ts`, `persistence/*`, or any other agent's files.
- **Do NOT `git commit`** and **do NOT run `npm install`**. The parent serializes commits and owns the shell wiring.
- Report: files created, test count + pass status, and the exact prop interface you implemented.

Build production-quality, fully working components — no skeletons, no TODOs.
