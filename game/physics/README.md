# Game Physics Engine

Deterministic fixed-timestep (120 Hz) rigid-body and lever physics driving playful manipulative interactions when reduced motion and calm mode are off.

## Inventory

- `clock.ts` — Converts wall-clock frame timestamps into fixed-step physics ticks (`advanceTo`).
- `ballistic.ts` — Shared ballistic flight math and gravity constants.
- `lever.ts` — Damped pan-balance lever torque simulation.
- `world.ts` — Rigid-body board world (`DT`, `GRAVITY`, `STEP_HZ`, settling, collisions).
- `swing.ts` — Pendulum swing from knot to knot on the vine (`swingAlong`).
- `tuning.ts` — The feel's numbers (springs, bounce, squash, stretch, wobble, flight limits), read by `world.ts` as `FEEL`.
- `physics.test.ts` — Unit tests verifying fixed timestep invariants, lever damping, and settling.

## Progress Log

### 2026-12-27
- Moved the tuning constants out of `world.ts` into `tuning.ts` and put back main's layout for the vine swing additions (one case label per line, the swing case on its own lines, `swingAlong` as a function), which had been joined to fit the old ceiling.

### 2026-12-10
- Added folder README and complete inventory for `game/physics/`.
