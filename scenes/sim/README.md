# scenes/sim

Deterministic outcome tables for the physical-science boards: the same setup always gives the same outcome,
with no physics engine and no clock. NGSS boundaries are built in (small/medium/big pushes, warmer/cooler only).

## Inventory

- `physics.ts`, `physics.test.ts` — roll distance and direction for Roll and Push, shade and warmth for Sun, Shade and Warm, and what the torch lights in Dark Cave Torch.

## Progress Log

### 2026-12-27
- Restored from 41cf21ba; read by `content/scienceKinds.ts` and the science boards, not yet wired into the session.
