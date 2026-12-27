# Local Child Profile

Device-local first-launch name onboarding and optional grown-up microphone greeting recorder. Zero accounts, zero cloud sync, and zero PII leave the device (COPPA compliant).

## Inventory

- `profile.ts`, `profile.test.ts` — Name sanitization, 20-character cap, and validation rules.
- `nameLines.ts` — Spoken greeting templates integrating the child's name locally.
- `NameView.tsx`, `NameView.test.tsx` — One-time grown-up name prompt UI.
- `grades.ts` — the grade choices in words (Kindergarten to 5th grade, "Not sure" = 1st), `gradeLabel`, `childLabel` ("Child 2" for a child with no name).
- `GradeView.tsx`, `GradeView.test.tsx` — the grown-up's grade question (seven 56 px buttons), on first launch after a saved name and when adding a child.
- `AddChildView.tsx`, `AddChildView.test.tsx` — a grown-up adds a child: the name screen, then the grade, then "Play now as {name}?" (which plays as the id the save returned).
- `WhoIsPlaying.tsx`, `WhoIsPlaying.test.tsx` — "Who is playing?" at launch when there are 2+ children: names (or "Child 2") and a hear button; no grade, level or progress. The question is said aloud on arrival (on-device voice) when sound is on; on a short screen the cards sit two to a row with the speaker beside the name, so six children fit a sideways phone (e2e `profiles.spec.ts`).
- `NameRecorder.tsx`, `NameRecorder.test.tsx` — Optional grown-up local voice recording control with unit-tested mock microphone coverage.

## Progress Log

### 2026-12-10
- Added folder README and module inventory for `profile/`.
