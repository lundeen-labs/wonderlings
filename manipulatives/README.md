# manipulatives/

Concept-as-mechanic renderers — the visual surfaces a child *manipulates* to answer
an activity. Each renderer implements the single `RendererProps` contract from
`player/kernel.ts` and never grades itself; it only commits an `Answer` upward.

## The contract

```ts
interface RendererProps {
  activity: Activity;        // the item to play (discriminated union on `type`)
  reducedMotion: boolean;    // honoured per a11y/motion.ts — gates tweens, never logic
  onAnswer: (answer: Answer) => void; // commit the child's response
}
```

`ActivityPlayer` mounts the renderer registered for `activity.type`, calls
`gradeAnswer` on each commit, and shows color+icon feedback. Renderers stay free of
correctness logic.

## TenFrame

Renders `ten_frame_build` activities (`{ target; frames: 1 | 2 }`). A ten-frame is a
2×5 grid (10 cells); `frames: 2` stacks two frames (20 cells) for teen numbers. The
child taps an empty cell to fill it and taps a filled cell to empty it (toggle), then
presses **Done** to commit `{ kind: "count", value: <filledCount> }`.

Extra prop: `testHarness?: boolean` — forces the DOM path (see below).

### Two render paths, one interaction model

`useTenFrameState` holds the `boolean[]` of filled cells plus `toggle`/`commit`.
Both paths drive that same hook, so behaviour is pixel- and answer-identical:

- **Pixi path (default)** — `PixiTenFrame.tsx`. `@pixi/react` v8: `extend({ Container, Graphics })`
  registers the classes as `pixiContainer` / `pixiGraphics` JSX; cells are drawn with the
  v8 `Graphics` chain (`g.roundRect(...).fill(...).stroke(...)`, **not** v7 `beginFill`);
  taps use `eventMode="static"` + `onPointerTap`.
- **DOM fallback path** — accessible `<button data-testid="cell-N" aria-pressed>` cells.
  Used when `testHarness` is true **or** WebGL is unavailable. A React error boundary
  (`WebGLBoundary`) wraps the Pixi subtree and renders the DOM grid as its fallback
  (spec §17), so the same DOM path is both the unit-test seam and the real no-WebGL fallback.
  The Pixi module is `lazy()`-imported, so the DOM/test path never loads
  `@pixi/react` / `react-reconciler`.

### StrictMode lifecycle

We never call `Application.init()` in a bare `useEffect`. `@pixi/react`'s `<Application>`
component owns the Pixi `Application` lifecycle (init on mount, destroy on unmount), which
is what makes the canvas safe under React 19 StrictMode's intentional double-mount — the
context7 `/pixijs/pixi-react` v8 docs show the canvas owned declaratively by `<Application>`,
with no manual init/destroy effect to double-fire. Any per-cell resource is keyed to a ref
inside the component and cleaned up by React, not by a hand-rolled effect.

### `reducedMotion`

Per `a11y/motion.ts`, `reducedMotion` makes fills instant (no scale/alpha entrance tween).
It gates animation only — the committed answer is identical with it on or off.

## NumberLine

Renders `number_line_jump` (`{ start; target; step? }`). A horizontal line of integer ticks
`0..MAX` (`MAX = max(10, target)`) with a marker that starts at `start`. The child taps a tick to
hop the marker there, then presses **Done** to commit `{ kind: "position", value: <marker tick> }`.
`gradeAnswer` checks `value === target`. Dual-path (Pixi `PixiNumberLine.tsx` + DOM ticks);
`numberLineLayout.ts` holds `asNumberLine` + axis/tick geometry (`tickX`, `canvasSize`).

## BaseTenBlocks

Renders `base_ten_compose` (`{ value }`, 11–99). **Ported to the `interaction/` runtime** (thin
adapter copying the TenFrame reference): the child *drags* **ten-rods** into a **tens zone** and
**unit-cubes** into a **ones zone** (`scenes/baseTenScene.ts` builds the two `SnapTarget`s + tray).
The ones zone is capacity-10, so when it fills with ten units the runtime regroups them
(`collapseGroupOfTen`) into one rod, which the adapter relocates into the tens zone — the
place-value carry IS the manipulative. **Done** commits `{ kind: "compose", tens, ones }` where
`tens` = rods in the tens zone and `ones` = units in the ones zone; the regroup keeps `tens*10 + ones`
invariant so the value is conserved across a carry. `gradeAnswer` checks `tens*10 + ones === value`.
The accessible DOM mirror (`interaction/backends/DomBackend.tsx`) is always mounted; the Pixi skin is
`lazy()`-loaded and skipped under `testHarness`. `baseTenLayout.ts` is retained for rod/cube/tray
geometry; the legacy `PixiBaseTenBlocks.tsx` + stepper path were removed.

## BalanceScale

Renders `balance_equation` (`{ left; right; missing }`). Ported to the new `interaction/`
direct-manipulation runtime — a thin adapter over `scenes/balanceScene.ts` (`buildBalanceScene`).
The non-missing side is shown as a labelled static read-out (e.g. `3 + 4 (7)`); the child **drags
weights from a tray onto the missing pan** (one high-capacity `weight` snap, `PAN_SNAP_ID`) instead
of the old `+`/`−` stepper. The committed answer is the pan's occupant count, so `gradeAnswer`
(`value === evalExpr(activity[missing])`) is unchanged. A separate `aria-live="polite"` read-out reads
"needs more" / "balanced" / "too many" (never color alone). The beam tilt now runs through `tilt()`
from `interaction/tween.ts`, which is **reduced-motion-gated** (set-the-target-and-done in one step) —
fixing the legacy bug where the beam animated regardless of the reduced-motion preference. **Done**
(`data-testid="balance-done"`) commits `{ kind: "count", value: <weights on the pan> }`.
The accessible DOM mirror (`interaction/backends/DomBackend.tsx`) is always mounted (pan snap +
draggable weight buttons + ArrowUp-to-pan keyboard placement); the Pixi skin is `lazy()`-loaded and
skipped under `testHarness`. `balanceLayout.ts` is retained for `asBalance`, a local `evalExpr`, and
beam/pan geometry; the legacy `PixiBalanceScale.tsx` was removed.

## Counters

Renders `compare_quantity` (`{ a; b }`). Two groups of counter dots side by side; the child picks
which group has more (or that they're the same) via three buttons. **DOM-only** (no Pixi) — a single
choice, so it commits immediately on tap (no Done): `{ kind: "choice", value: "a" | "b" | "equal" }`.
`gradeAnswer` resolves the expected choice from `a` vs `b`. Each group renders exactly its count as
dots paired with a visible number + per-group aria-label.

## Layout

`layout.ts` holds the ten-frame geometry (`COLS`, `ROWS`, `CELL`, `cellLayout`, `canvasSize`) and
`asTenFrame`. Each spatial manipulative has its own `*Layout.ts` (`numberLineLayout`, `baseTenLayout`,
`balanceLayout`) holding its union-narrow + Pixi geometry, so the Pixi and DOM paths can't drift and
no two manipulatives share mutable geometry.

## Complete Component & Test Inventory

- **Boards**: `TenFrame.tsx`, `TenFrame.test.tsx`, `NumberLine.tsx`, `NumberLine.test.tsx`, `BaseTenBlocks.tsx`, `BaseTenBlocks.test.tsx`, `BalanceScale.tsx`, `BalanceScale.test.tsx`, `Counters.tsx`, `Counters.test.tsx`, `MakeTen.tsx`, `MakeTen.test.tsx`, `FactRecall.tsx`, `FactRecall.test.tsx`, `FactRecall.theme.test.tsx`, `NumberPath.tsx`, `NumberPath.test.tsx`, `numberPathLayout.ts`, `PatternStrip.tsx`, `PatternStrip.test.tsx`, `SortBins.tsx`, `SortBins.test.tsx`, `BarModel.tsx`, `BarModel.test.tsx`, `AddThree.tsx`, `NumberBond.tsx`, `NumberBond.test.tsx`, `QuickLook.tsx`, `QuickLook.test.tsx`, `AbstractPad.tsx`, `AbstractPad.test.tsx`, `abstractSentence.ts`, `abstractSentence.test.ts`, `BoardConfetti.tsx`, `BoardConfetti.test.tsx`, `ClockTime.tsx`, `ClockTime.test.tsx`, `ShapeForge.tsx`, `ShapeForge.test.tsx`, `ArrayGrid.tsx`, `ArrayGrid.test.tsx`, `FractionBar.tsx`, `FractionBar.test.tsx`, `CoinTray.tsx`, `CoinTray.test.tsx`, `CoordinateGrid.tsx`, `CoordinateGrid.test.tsx`, `RhymeMatch.tsx`, `RhymeMatch.test.tsx`, `SyllableDrum.tsx`, `SyllableDrum.test.tsx`, `SoundSort.tsx`, `SoundSort.test.tsx`, `SoundBoxes.tsx`, `SoundBoxes.test.tsx`, `WordBuild.tsx`, `WordBuild.test.tsx`, `SentenceBuild.tsx`, `SentenceBuild.test.tsx`, `ScienceLab.tsx`, `ScienceLab.test.tsx`, `ScienceSort.tsx`, `ScienceSort.test.tsx`.

## Progress Log

### 2026-12-29
- Seated Seesaw River's live painted log beam across the mossy boulder's fulcrum posts (`sm:pl-12 sm:pt-[clamp(48px,8vh,88px)]`, verified live before and after hints) and removed the unused `top` prop from `TimberPad`.
- Lowered `BoardConfetti.tsx` to `z-10` (behind `PlayWords` `z-20`), backed `AbstractPad.tsx`'s equation on a crisp translucent card (`bg-white/90`), centered `BalanceScale.tsx`'s Seesaw River layout without fragile top padding so hints never detach the log from its painted posts, and turned `TimberPad` into a clean beam-end cradle with no dangling vertical post.
- Added vertical flex wrappers in `BaseTenBlocks.tsx` / `NumberBond.tsx` (compact narrow `bond-count` pill) and responsive Seesaw River padding in `BalanceScale.tsx` aligned with `river_stage_base.webp`'s mossy boulder posts (paired with `balance_equation` in `WIDE_BOARDS`).
- Upgraded Seesaw River in `BalanceScale.tsx` to pivot the real painted wooden log plank (`prop_river_log.webp`) directly over `river_stage_base.webp`'s mossy boulder fulcrum with painted river stone weights, removing duplicate generic SVG seesaw/boulder/river-bed/wicker-pan/PixelOnLog art (and removing wrong PixelOnLog overlays from `snow`/`baobab`).
- Upgraded all remaining spatial and standalone boards (`BarModel`, `AddThree`, `PatternStrip`, `SortBins`, `Counters`, `NumberLine`, `BaseTenBlocks`, `MakeTen`, `FactRecall`, `ClockTime`, `ShapeForge`, `ArrayGrid`, `FractionBar`, `CoinTray`, `CoordinateGrid`, `RhymeMatch`, `SyllableDrum`, `SoundSort`, `SoundBoxes`, `WordBuild`, `SentenceBuild`, `ScienceLab`, `ScienceSort`) to translucent `activitySurfaceStyle(...)` environment overlays; fixed `digraph_docks` container copy to `"dock crate"`.

### 2026-12-28
- Fixed `ClockTime.tsx` visual/accessibility defects from screenshot review (shortened hour/minute hands to clear numerals, added high-contrast pill backing on `Hour`/`Minute` legend, and replaced spoiling `read`-mode `aria-label`); fixed Biome a11y rules across `ArrayGrid.tsx`, `BoardConfetti.tsx`, `ClockTime.tsx`, `CoinTray.tsx`, `CoordinateGrid.tsx`, `FactRecall.tsx`, and `NumberLine.tsx`.
- Added `RhymeMatch.tsx`, `SyllableDrum.tsx`, `SoundSort.tsx`, `SoundBoxes.tsx`, `WordBuild.tsx`, `SentenceBuild.tsx`, `ScienceLab.tsx`, and `ScienceSort.tsx` with co-located Vitest suites covering PK–Grade 5 reading and science inquiry mechanics (`choice`, `count`, `sequence`, `sort`, `simRun`), semantic `<fieldset>` groups, Okabe-Ito color+shape+text coding, zero-microphone tap-to-hear `speakText`, and `reducedMotion`/`calmMode` gating.
- Added `BoardConfetti.tsx` reduced-motion-safe Okabe-Ito burst overlay (still badge under `reducedMotion`/`calmMode`) for non-Stage boards.
- Added 6 new PK–Grade 5 math manipulatives (`ClockTime.tsx`, `ShapeForge.tsx`, `ArrayGrid.tsx`, `FractionBar.tsx`, `CoinTray.tsx`, `CoordinateGrid.tsx`) with co-located Vitest suites matching `gradeAnswer` contracts in `player/kernel.ts`.
- Upgraded `BalanceScale.tsx` + `balanceLayout.ts` (true/false `judge` mode, `*`/`/` expression eval via `core/math.ts`, `clam`/`snow`/`baobab`/`river` theming, Pixel glow synced to resting angle), `FactRecall.tsx` (`+`/`-`/`*`/`/`, `onUntouchedDone`, stale-entry auto-clear, keyboard input, `hintHighlight`), `Counters.tsx` (`mode="numerals"`, custom labels, `hintHighlight`), `AbstractPad.tsx` + `abstractSentence.ts` (`×`/`÷`, `bridge` tier, `array_grid`/`coin_tray`, extended `bar_model`/`base_ten_compose`), `BaseTenBlocks.tsx` (`hundreds` and `decimals` modes), and `NumberLine.tsx` (`fractions`, `decimals`, and `length` scaled modes).

### 2026-12-27
- Updated `TenFrame` and `BaseTenBlocks` labels/docstrings to young bamboo shoots, removed dead `plain = false` branches from `SortBins`, and updated stale pictorial comments across `FactRecall`, `PatternStrip`, and `QuickLook`.
- Eliminated generic pictorial shapes across every board (`TenFrame`, `MakeTen`, `NumberLine`, `BaseTenBlocks`, `BalanceScale`, `NumberPath`, `BarModel`, `AddThree`, `NumberBond`, `QuickLook`, `PatternStrip`, `SortBins`, and `FactRecall` `FactPicture`) so all non-abstract activities always render their habitat's real themed items and containers while keeping `NumberLine` hop-arc trails and `abstract` numeric/letter tiers intact.

### 2026-12-10
- Synced complete board, layout helper, and test file inventory in `manipulatives/README.md`.
