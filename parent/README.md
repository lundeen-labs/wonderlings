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
| `ParentArea.tsx` | Default export `ParentArea`. Export button (→ `onExport`), file input (`.json,application/json`, → `onRestoreFile(file)`), backup-reminder copy, Back button (→ `onBack`), and the map suggestion's reason when given (`pickReason`, `data-testid="pick-reason"`). Props: `{ onExport, onRestoreFile, onBack, story?, mastered?, pickReason? }`. |
| `ChildrenCard.tsx`, `ChildrenCard.test.tsx` | The hub's Children card: every child with their grade ("Not picked yet" for the existing child), "Play as {name}", "Change grade" (the grade buttons from `profile/GradeView`) and "Add a child". No delete control. Props: `{ kids, activeId, onAdd, onPlayAs, onChangeGrade }`. |
| `GradeQuestion.tsx`, `GradeQuestion.test.tsx` | The hub's one-time question for a child who already plays without a grade: the grade buttons (`profile/GradeView`) with "Not now", and a line saying every bit of progress stays. Props: `{ kid, index, onAnswer }` (null = not now). |
| `RestoreChooser.tsx`, `RestoreChooser.test.tsx` | An older one-child backup's two questions: which child it is for (each child by name or "Child N", or "A new child"), then a confirm step naming that child; nothing is replaced until "Yes". Props: `{ kids, onConfirm, onCancel }`. |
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
