# manipulatives/science

The six science boards (Wave C). Each board draws one science item from `content/scienceKinds.ts`, lets the
child set it up by tap or keyboard, and reports the final setup as a `ScienceAnswer`; it never grades
(`gradeScience` does). Outcomes come from `content/scienceTables.ts` and `scenes/sim/physics.ts`. Not yet
wired into the player or the session.

## Inventory

- `types.ts` — `ScienceBoardProps` and `ItemOf<kind>`.
- `shared.tsx` — prop picture path, child-facing names, tile style, polite live region and the shared sort board.
- `index.ts`, `index.test.tsx` — the boards by name, `SCIENCE_BOARDS` (typed per kind) and `scienceBoardFor(item)`.
- **Boards**: `NeedsGarden.tsx` + `NeedsGarden.test.tsx` (needs_provider), `HabitatHills.tsx` + `HabitatHills.test.tsx` (habitat_sort), `PushPark.tsx` + `PushPark.test.tsx` (push_pull), `WarmLedge.tsx` + `WarmLedge.test.tsx` (sun_shade), `MaterialsMarket.tsx` + `MaterialsMarket.test.tsx` (material_sort), `GlowCave.tsx` + `GlowCave.test.tsx` (light_dark_see).

Pictures: `public/sprites/props/*.webp` (choices in `scripts/sprites/cutouts.json`).

## Progress Log

### 2026-12-27
- Restored from 41cf21ba; the board table is typed per kind instead of `any`.
