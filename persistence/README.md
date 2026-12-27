# persistence

Local-first storage. No accounts, no PII.

- `db.ts`, `db.test.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection, attempts, profile.
- `transfer.ts`, `transfer.test.ts` — JSON snapshot export / restore (the backup path in the absence of accounts).
- `transferSchemas.ts` — the Zod (`zod/mini`) schemas for every snapshot version the restore reads.

Depends on: `core`, `mastery` (types only).

## Progress Log

### 2026-12-10
- Synced co-located `db.test.ts` and `transfer.test.ts` into `persistence/README.md`.
