# persistence/fixtures

Real old saves for the migration tests: every database version and snapshot version a shipped build wrote.
Each holds a skill id no build knows (`future.skill`), which every migration must keep.

- `oldDatabases.ts` — builders for IndexedDB v1, v2, v3 and v4 (the v1 and v2 upgrade bodies copied from git history:
  `9a5d928` and `1ca5eea9`), plus `dumpStores` and `openAsIs` to compare every row before and after an upgrade.
- `snapshot-v1.json` — a v1 backup (SM-2 facts, settings), from the builders in `transfer.test.ts`.
- `snapshot-v2.json` — a v2 backup (DSR facts, the attempt log).
- `snapshot-v3.json` — a v3 backup written by `exportSnapshot` from the v3 database before the v4 bump: the name,
  the recording (base64), owned rewards and choices.

- `snapshot-v4.json` — a v4 device backup (one child with a learner row and a level, no checks).
- `snapshot-v5.json` — a v5 device backup (step 3): a check row, an attempt with its `kind`, a level with its `peak`.

Used by `persistence/migration.test.ts`.
