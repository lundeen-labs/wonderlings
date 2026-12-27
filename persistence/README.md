# persistence

Local-first storage. No accounts, no PII.

- `db.ts`, `db.test.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection, attempts, profile.
- `transfer.ts`, `transfer.test.ts` — JSON snapshot export / restore (the backup path in the absence of accounts).
- `migration.test.ts` — opens real v1, v2 and v3 databases and imports real v1, v2 and v3 backups (`fixtures/`), checking every old row is kept.
- `fixtures/` — those real old saves (see its README).
- `transferSchemas.ts` — the Zod (`zod/mini`) schemas for every snapshot version the restore reads.

Depends on: `core`, `mastery` (types only).

## Progress Log

### 2026-12-10
- Synced co-located `db.test.ts` and `transfer.test.ts` into `persistence/README.md`.
