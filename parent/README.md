# parent/

The COPPA-sensitive grown-up surface: a **parental gate** plus the **parent area**
(export / restore UI). Both are presentational — they render accessible UI and fire
callbacks. They own no app state, never import `persistence/*` or the database, and
never navigate; the shell guards entry, owns state, and wires the actual JSON
snapshot read/write (`persistence/transfer.ts`).

## Files

| File | Responsibility |
|---|---|
| `gate.ts` | Pure gate logic. `makeGateChallenge(rng?)` builds a single-digit `a × b` (a, b in 3..9) challenge; `checkGate(challenge, input)` trims + `parseInt` base-10 and compares to the product. `rng` defaults to `Math.random` and is injectable for deterministic tests. |
| `ParentalGate.tsx` | Default export `ParentalGate`. "Ask a grown-up" framing + the challenge, a numeric input, Submit (correct → `onPass`) and Cancel (`onCancel`). A wrong answer shows an `aria-live="polite"` retry message and keeps the same challenge. Challenge is generated once via lazy `useState`. Props: `{ onPass: () => void; onCancel: () => void }`. |
| `ParentArea.tsx` | Default export `ParentArea`. Export button (→ `onExport`), file input (`.json,application/json`, → `onRestoreFile(file)`), backup-reminder copy, Back button (→ `onBack`), `WorldKey`, and `LearningPath`. Props: `{ onExport, onRestoreFile, onBack, story, mastered }`. |
| `WorldKey.tsx` | Extracted `WorldKey` component showing all 3 subjects, 14 lands (with grade bands), 64 open areas, and Pre-K through Grade 5 breakdown computed from `story/lands.ts` and `story/gradeCatalog.ts`. |
| `coplay.ts`, `CoPlayCards.tsx`, `coplay.test.tsx` | Printable/guided off-screen co-play prompt cards for grown-ups and children (`coplay.test.tsx` tests rendering). |

## Why a gate (spec §203)

The gate guards settings, export/restore, and any external link. It is a friction
barrier, not security: a single-digit product is trivial for an adult but blocks a
pre-reader from tapping through.

## Why export/restore matters (spec §210/§211)

No accounts means a versioned JSON snapshot is the only backup path. On iOS Safari,
local storage can be evicted after ~7 days idle, so the parent area gently nudges
periodic backup. The snapshot is anonymous progress data — no PII.

## DOM contract (depended on by tests + shell wiring)

- `ParentalGate`: container `data-testid="parental-gate"`; rendered question text;
  `<input data-testid="gate-input" inputMode="numeric">` with an aria-label;
  `<button data-testid="gate-submit">`; `<button data-testid="gate-cancel">`;
  `data-testid="gate-error"` (`role="status"`, `aria-live="polite"`) shown only after a miss.
- `ParentArea`: container `data-testid="parent-area"`; `<button data-testid="export-btn">`;
  `<input data-testid="restore-input" type="file">`; `<button data-testid="parent-back">`.

## Tests

`npm test -- parent/` — `gate.test.ts`, `ParentalGate.test.tsx`, `ParentArea.test.tsx`.

## Progress Log

### 2026-12-28
- Extracted `WorldKey.tsx` from `ParentArea.tsx` with all 14 lands, 64 open areas, land grade bands, and a PK–Grade 5 breakdown table across Math, Reading, and Science; updated `LearningPath` to remove `"being built"` dead copy (`ParentArea.test.tsx`).
