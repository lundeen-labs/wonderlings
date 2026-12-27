# persistence

Local-first storage. No accounts, no PII.

- `db.ts`, `db.test.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection, attempts, profile, nameAudio, rewardsOwned, choices, and (v4) learner, levels, children, device. `DB_NAME` stays `"mathlings"`; it is the device database and child 1's.
- `learnerTypes.ts` — the v4 row shapes: `LearnerRow` (grade picked, read-aloud, held lands), `LevelRow`, `ChildRow` (no name).
- `children.ts`, `children.test.ts` — the children on the device: `ensureFirstChild` (child 1 = "mathlings"), `addChild` (a new `mathlings.child.<id>` database), `listChildren`, `getActiveChild` / `setActiveChild`, `openChildDB`. No delete.
- `learner.ts`, `learner.test.ts` — a child's learner row (`getLearner` / `putLearner`, merged so unknown fields survive), levels (`getLevels` / `putLevel`, any skill id) and `playedGrade` ("not sure" plays as 1st).
- `transfer.ts`, `transfer.test.ts` — JSON snapshot export / restore (the backup path in the absence of accounts).
- `migration.test.ts` — opens real v1, v2 and v3 databases and imports real v1, v2 and v3 backups (`fixtures/`), checking every old row is kept.
- `fixtures/` — those real old saves (see its README).
- `transferSchemas.ts` — the Zod (`zod/mini`) schemas for every snapshot version the restore reads.

Depends on: `core`, `mastery` (types only).

## Progress Log

### 2026-12-10
- Synced co-located `db.test.ts` and `transfer.test.ts` into `persistence/README.md`.
