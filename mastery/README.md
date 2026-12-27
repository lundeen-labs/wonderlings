# mastery

Adaptive progression.

- `dag.ts`, `dag.test.ts` — K-2 skill graph, prerequisites, unlock and cycle checks.
- `bkt.ts`, `bkt.test.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts`, `select.test.ts` — next-item selection targeting ~80% predicted success.
- `facts.ts`, `facts.test.ts` — SM-2 / FSRS-lite spaced-repetition scheduler for fact fluency.
- `retention.ts`, `retention.test.ts` — forgetting/decay curves for spaced review resurfacing.
- `calibration.ts`, `calibration.test.ts` — online Elo item/student difficulty calibration.
- `evidence.ts`, `evidence.test.ts` — local learning-evidence helpers without PII.
- `pick.ts`, `pick.test.ts` — the suggested place (fringe 50%, review 30%, variety 20%) and the on-ramp offer after a run of first-try misses (architecture §3.3; restored from wave 0 without Newton).
- `ladder.ts`, `ladder.test.ts` — the endless staircase (Kaernbach 1991 weighted up-down, settling near 80% first-try success): endless ids, the hidden tier, the stretch and warm-up levels, and a monotone level that never drops (restored from acf9defc as written).
- `strategy.ts`, `strategy.test.ts` — strategy evidence: a strategy skill gains a right answer only by its efficient route (no board derives a tag yet).

Depends on: `core`.

## Progress Log

### 2026-12-27
- Restored from acf9defc: `ladder.ts`; `calibration.ts` buckets endless ids by place, kind and tier (`calibrationKey`, `eloTierNudge`); `select.ts` breaks equal-distance ties by fewer missing prerequisites, then uniformly at random (`rand`).

### 2026-12-10
- Synced `mastery/README.md` inventory (`retention.ts`, `calibration.ts`, `evidence.ts`, and all 7 co-located `.test.ts` files).
