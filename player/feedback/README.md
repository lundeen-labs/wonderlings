# Player Feedback UI

Presentational feedback overlays rendered by `ActivityPlayer` for celebration pauses, misconception-specific corrections, and graduated hint ladders.

## Inventory

- `FeedbackBeat.tsx` — Short celebration beat indicator positioned smoothly near the primary control without blocking board pieces.
- `CorrectionPanel.tsx`, `CorrectionPanel.test.tsx` — Displays diagnostic misconception feedback (`Correction`) paired with non-color cues.
- `HintPanel.tsx`, `HintPanel.test.tsx` — Renders graduated hint prompts (`ResolvedHint`) without auto-solving on first miss.
- `WorkedTwin.tsx` — After a second miss, the hint panel works a different, similar question under "Let's do one like it" (step 3); the plain hint panel on every other rung.
- `WorkedSteps.tsx` — A new skill's worked round (step 3): one question like the child's worked one step at a time ("Next"), then "Your turn", in the words row before the first try; the animal acting it out waits for step 4.
- `CalmBreath.tsx`, `CalmBreath.test.tsx` — The slow breath after a third miss, offered by name by the place's own guide (no animal is drawn on the card).

## Progress Log

### 2026-12-27
- Added `WorkedTwin.tsx` (step 3 miss ladder).

### 2026-12-10
- Added folder README and UI component inventory for `player/feedback/`.
