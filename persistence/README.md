# persistence

Local-first storage. No accounts, no PII.

- `db.ts`, `db.test.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection, attempts, profile, nameAudio, rewardsOwned, choices, and (v4) learner, levels, children, device. `DB_NAME` stays `"mathlings"`; it is the device database and child 1's.
- `learnerTypes.ts` — the v4 row shapes: `LearnerRow` (grade picked, read-aloud, held lands), `LevelRow`, `ChildRow` (no name; a random `uid` a restore matches on).
- `children.ts`, `children.test.ts` — the children on the device: `ensureFirstChild` (child 1 = "mathlings"), `addChild` (a new `mathlings.child.<id>` database), `newChildUid` / `nextChildId` / `nextChildOrder`, `listChildren`, `getActiveChild` / `setActiveChild`, `openChildDB`. No delete.
- `learner.ts`, `learner.test.ts` — a child's learner row (`getLearner` / `putLearner`, merged so unknown fields survive), levels (`getLevels` / `putLevel`, any skill id) and `playedGrade` ("not sure" plays as 1st).
- `transfer.ts`, `transfer.test.ts` — one child's JSON snapshot: `exportSnapshot` (the v3 body) and `importSnapshot` / `writeChild` (restore one child's database; unknown skill ids kept).
- `migration.test.ts` — opens real v1, v2 and v3 databases and imports real v1, v2 and v3 backups (`fixtures/`), checking every old row is kept.
- `fixtures/` — those real old saves (see its README).
- `transferSchemas.ts` — the Zod (`zod/mini`) schemas for every snapshot version the restore reads (v1 to v4; v4's learner row is loose so later fields pass).
- `transferDevice.ts`, `transferDevice.test.ts` — the whole device's backup, snapshot v4: `exportBackup` (every child, the device's sound, who was playing) and `importBackup` (v4 matches children by `uid`: a known uid replaces that child, an unknown one is added as a new child, so another tablet's child-2 never overwrites this one's; a blank new-install child may take the file's child with its id; never deleting one; v1-v3 go into the playing child only).

Depends on: `core`, `mastery` (types only).

## Progress Log

### 2026-12-10
- Synced co-located `db.test.ts` and `transfer.test.ts` into `persistence/README.md`.
