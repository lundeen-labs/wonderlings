# Manipulative Scene Adapters

Pure builder functions translating `(activity, cpaLevel)` pairs into backend-agnostic `Scene` graphs (`Entity[]`, `SnapTarget[]`, tray layouts) and `deriveAnswer` reducers consumed by `interaction/useInteraction.ts`.

## Inventory

- `tier.ts` — CPA tier presentation helpers (`Concrete` vs `Pictorial` scene styling).
- **Math Scenes**: `tenFrameScene.ts`, `tenFrameScene.test.ts`, `numberLineScene.ts`, `numberLineScene.test.ts`, `baseTenScene.ts`, `baseTenScene.test.ts`, `balanceScene.ts`, `balanceScene.test.ts`, `makeTenScene.ts`, `makeTenScene.test.ts`, `numberPathScene.ts`, `numberBondScene.ts`, `barModelScene.ts`, `addThreeScene.ts`.
- **Treetops & Parity**: `patternStripScene.ts`, `sortBinsScene.ts`, `treetopsScenes.test.ts`, `sceneDerive.test.ts`.
- **Subfolders**: `sim/` — deterministic science simulation kernel (`scienceSim.ts`, `scienceSim.test.ts`, `README.md`) powering all 11 Next Generation Science Standards (NGSS) inquiry simulations.

## Progress Log

### 2026-12-29
- Aligned `unitHomesBounds()` padding in `baseTenScene.ts` to `Math.max(UNIT, 34) / 2` matching `unitHomes()` and concrete tray piece dimensions.
- Widened Seesaw River (`balanceScene.ts`: `WEIGHT_R = 16`, `TRAY_PER_ROW = 6`, `TRAY_PITCH = 58`, row pitch `56`) and Tower Cliffs (`baseTenScene.ts`: `BUILD_W >= 560`, `TRAY_PITCH = 56`, concrete bamboo shoots `>= 34 px`, row pitch `56`) trays so every piece has an unoccluded `56 px` hitbox and remains ArrowUp-reachable.

### 2026-12-28
- Added `sim/` subfolder (`scienceSim.ts`, `scienceSim.test.ts`, `README.md`) for deterministic, zero-RNG science inquiry simulation state evaluation.
- Hardened `balanceScene.ts` weight-supply clamping for larger Grade 3–4 or non-finite expression values while keeping the single-pan `Stage` contract intact.

### 2026-12-27
- Renamed `layout: "chain"` slot labels in `tenFrameScene.ts` from `"link N"` to `"basket space N"` and updated doc comments to vertical banana baskets.
- Kept full themed habitat piece dimensions on both `concrete` and `pictorial` tiers across `tier.ts`, `balanceScene.ts`, and `baseTenScene.ts` (removed shrinking dot/stick sizing and unused `DOT_R` / `STICK_W` constants).

### 2026-12-10
- Added folder README and complete adapter inventory for `scenes/`.
