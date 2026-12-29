# scenes/sim/

Pure, deterministic science simulation lookup tables and NGSS assessment-boundary helpers consumed by `manipulatives/ScienceLab.tsx`. Zero React, zero DOM, zero RNG, and zero external dependencies beyond `core/types.ts`.

## Inventory

- `scienceSim.ts` — `SIM_CATALOG` metadata, `simulateScienceRun` deterministic outcome lookup for all 11 science sims (`push_pull`, `ramp_target`, `sun_shade`, `heat_change`, `light_beam`, `sound_signal`, `plant_needs`, `fair_plant_test`, `weather_forecast`, `sky_cycle`, `erosion_defense`), `evaluateFairTest` control-of-variables check, and `checkNgssCopy` / `containsTemperatureNumber` / `containsDaylightHours` boundary guards.
- `scienceSim.test.ts` — Unit tests covering determinism, NGSS assessment boundaries, fair-test validation, and erosion soil-loss percentages for all 11 sims.

## Progress Log

### 2026-12-28
- Created `scenes/sim/scienceSim.ts`, `scenes/sim/scienceSim.test.ts`, and `scenes/sim/README.md` for all 11 K–5 science inquiry simulations with deterministic outcomes and explicit NGSS boundary checks (relative warmth with no numeric degrees, relative daylight with no hours, single-variable fair tests, and visual soil-loss percentages for erosion defense).
