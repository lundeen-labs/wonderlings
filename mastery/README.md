# mastery

Adaptive progression.

- `dag.ts`, `dag.test.ts` — PK–5 cycle-free skill graph covering all 14 lands across math, reading, and science.
- `bkt.ts`, `bkt.test.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts`, `select.test.ts` — next-item selection targeting ~80% predicted success with optional `intraPlaceSkills` prerequisite gating under `bypassLocks`.
- `facts.ts`, `facts.test.ts` — SM-2 / FSRS-lite spaced-repetition scheduler for fact fluency.
- `retention.ts`, `retention.test.ts` — forgetting/decay curves for spaced review resurfacing.
- `calibration.ts`, `calibration.test.ts` — online Elo item/student difficulty calibration.
- `evidence.ts`, `evidence.test.ts` — local learning-evidence helpers without PII.

Depends on: `core`.

## Progress Log

### 2026-12-28
- Promoted all skills across all 14 lands (math, reading, science) into `SKILL_DAG` in `dag.ts` with optional `grade` and `subject` metadata.
- Added optional `intraPlaceSkills` parameter in `select.ts` (and test coverage in `select.test.ts`) so intra-place prerequisites stay enforced even when `bypassLocks` opens all areas.

### 2026-12-10
- Synced `mastery/README.md` inventory (`retention.ts`, `calibration.ts`, `evidence.ts`, and all 7 co-located `.test.ts` files).
