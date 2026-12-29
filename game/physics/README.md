# Game Physics Engine

Deterministic fixed-timestep (120 Hz) rigid-body and lever physics driving playful manipulative interactions when reduced motion and calm mode are off.

## Inventory

- `clock.ts` — Converts wall-clock frame timestamps into fixed-step physics ticks (`advanceTo`).
- `ballistic.ts` — Shared ballistic flight math and gravity constants.
- `lever.ts` — Damped pan-balance lever torque simulation.
- `world.ts` — Rigid-body board world (`DT`, `GRAVITY`, `STEP_HZ`, settling, collisions).
- `physics.test.ts` — Unit tests verifying fixed timestep invariants, lever damping, and settling.

## Progress Log

### 2026-12-28
- Added optional `puff` flag on `flight` motions in `world.ts` so `hopAlong` number-line hops emit `LAND_PUFF` splashes on each touchdown without adding bounce (`physics.test.ts`).

### 2026-12-10
- Added folder README and complete inventory for `game/physics/`.
