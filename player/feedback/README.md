# Player Feedback UI

Presentational feedback overlays rendered by `ActivityPlayer` for celebration pauses, misconception-specific corrections, and graduated hint ladders.

## Inventory

- `FeedbackBeat.tsx` — Short celebration beat indicator positioned smoothly near the primary control without blocking board pieces.
- `CorrectionPanel.tsx`, `CorrectionPanel.test.tsx` — Displays diagnostic misconception feedback (`Correction`) paired with non-color cues.
- `HintPanel.tsx`, `HintPanel.test.tsx` — Renders graduated hint prompts (`ResolvedHint`) without auto-solving on first miss.
- `CalmBreath.tsx` — Spoken calming breath support shown after a third miss; uses the place's own guide outside the Jungle.
- `ConsequenceBanner.tsx` — Brief, skippable consequence readout (`describeConsequence`) showing the outcome of a committed answer before praise or hints.

## Progress Log

### 2026-12-29
- Switched `HintPanel.tsx` to a compact horizontal flex row (`shrink-0` replay button aligned beside the caption; worked steps full-width below) and tightened `CorrectionPanel.tsx` padding/shadow with `shrink-0` replay so stacked wrong-answer banners never push `Done` off-screen at `1280×800`.

### 2026-12-28
- Extracted `CalmBreath.tsx` (with spoken breathing instruction and zero cross-land Zen bleed) and added `ConsequenceBanner.tsx` (`describeConsequence`) for the optional skippable consequence beat.

### 2026-12-10
- Added folder README and UI component inventory for `player/feedback/`.
