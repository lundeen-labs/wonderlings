# Manipulative Scene Adapters

Pure builder functions translating `(activity, cpaLevel)` pairs into backend-agnostic `Scene` graphs (`Entity[]`, `SnapTarget[]`, tray layouts) and `deriveAnswer` reducers consumed by `interaction/useInteraction.ts`.

## Inventory

- `tier.ts` — CPA tier presentation helpers (`Concrete` vs `Pictorial` scene styling).
- **Math Scenes**: `tenFrameScene.ts`, `tenFrameScene.test.ts`, `numberLineScene.ts`, `numberLineScene.test.ts`, `baseTenScene.ts`, `baseTenScene.test.ts`, `balanceScene.ts`, `balanceScene.test.ts`, `makeTenScene.ts`, `makeTenScene.test.ts`, `numberPathScene.ts`, `numberBondScene.ts`, `barModelScene.ts`, `addThreeScene.ts`.
- **Treetops & Parity**: `patternStripScene.ts`, `sortBinsScene.ts`, `treetopsScenes.test.ts`, `sceneDerive.test.ts`.
- **Simulation tables**: `sim/` (`physics.ts`, the deterministic outcome tables of the science boards; see `sim/README.md`).

## Progress Log

### 2026-12-10
- Added folder README and complete adapter inventory for `scenes/`.
