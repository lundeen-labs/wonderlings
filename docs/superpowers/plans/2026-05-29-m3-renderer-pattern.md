# M3 Renderer Pattern (shared reference for all four manipulative agents)

You are building one new activity renderer for the Wonderlings K-2 math app. Every M3
renderer clones the **exact** pattern already shipped by `manipulatives/TenFrame.tsx`.
Read these real files first — they are the canonical pattern, do not deviate from it:

- `manipulatives/TenFrame.tsx` — dual-path component (Pixi default + DOM fallback + `testHarness`)
- `manipulatives/PixiTenFrame.tsx` — the `@pixi/react` v8 WebGL path
- `manipulatives/layout.ts` — shared geometry + `asTenFrame` union-narrowing helper
- `manipulatives/TenFrame.test.tsx` — the test idiom you must mirror
- `player/kernel.ts` — the contract (`RendererProps`, `Answer`, `Grade`, `gradeAnswer`)
- `a11y/motion.ts` — `useReducedMotion` (you receive `reducedMotion` as a prop; do not call the hook)

## The contract (from `player/kernel.ts`) — do not change it

```ts
export type Answer =
  | { kind: "count"; value: number }
  | { kind: "position"; value: number }
  | { kind: "choice"; value: "a" | "b" | "equal" }
  | { kind: "compose"; tens: number; ones: number };

export interface RendererProps {
  activity: Activity;       // discriminated union on `type`
  reducedMotion: boolean;   // gates tweens ONLY — never affects the committed answer
  onAnswer: (answer: Answer) => void;
}
```

`ActivityPlayer` grades every committed `Answer` with `gradeAnswer` and shows feedback.
**Renderers never grade themselves** — they only commit the right `Answer` shape upward.

## Hard rules (every renderer)

1. **Default export** a component implementing `RendererProps` plus an optional
   `testHarness?: boolean` prop (a `*Props extends RendererProps` interface), exactly like `TenFrameProps`.
2. **Narrow the union** in a `*Layout.ts` helper (`asNumberLine`, `asBaseTen`, `asBalance`) that
   `throw`s if it receives the wrong `activity.type` — mirror `asTenFrame`. Counters narrows inline (no layout file).
3. **One shared interaction hook** drives both paths (like `useTenFrameState`) so the Pixi and DOM
   paths are answer-identical. The hook holds local UI state and a `commit()` that calls `onAnswer`.
4. **Pixi path** (NumberLine / BaseTenBlocks / BalanceScale only): a `lazy()`-imported `Pixi*.tsx`
   default-exported module wrapped in the **same** `WebGLBoundary` error boundary + `<Suspense>` as
   TenFrame, with the DOM grid as the fallback. Use `@pixi/react` v8: `extend({ Container, Graphics, ... })`,
   draw with the v8 `Graphics` chain (`g.roundRect(...).fill(...).stroke(...)` / `g.moveTo().lineTo().stroke()`),
   taps via `eventMode="static"` + `onPointerTap`. **Never** call `Application.init()` in an effect —
   the `<Application>` component owns the lifecycle (StrictMode-safe). If unsure about a v8 API, query
   context7 `/pixijs/pixi-react` before guessing — model recall on @pixi/react v8 is unreliable.
5. **DOM fallback path** = accessible native controls (`<button>` with `aria-label`, `aria-pressed`
   where stateful). It is BOTH the unit-test seam (`testHarness`) AND the real no-WebGL fallback.
   Set `testHarness` → render DOM path directly (no Pixi import), like TenFrame.
6. **Color is never the only cue** (spec §11): pair every color with text/icon/aria state.
7. **No timers, no countdown, no auto-advance, no buzzer.** The child commits when ready.
8. Tailwind v4 theme tokens exist as CSS vars (`--color-ink`, `--color-bg`, `--color-correct`,
   `--color-retry`); inline styles or utility classes are both fine. Match TenFrame's visual weight
   (chunky, high-contrast, large tap targets ≥44px).

## Test idiom (mirror `TenFrame.test.tsx`)

```ts
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
```

Tests target the **DOM path** via `testHarness`. Assert: (a) building the correct interaction and
committing calls `onAnswer` exactly once with the exact expected `Answer`; (b) a wrong build commits
a different value (so grading downstream will mark it retry); (c) `reducedMotion` does not change the
committed answer. Run `npm test -- manipulatives/<YourFile>` until green.

## Process rules (pipeline execution)

- Create todos before starting; mark each complete as you go; do not stop until your file's tests pass.
- **Touch ONLY your own files** (listed in your task). Do NOT edit `shell/App.tsx`, `content/*`,
  `player/*`, `manipulatives/layout.ts`, `manipulatives/TenFrame*`, or any shared file.
- **Do NOT `git commit`** and **do NOT run `npm install`** (deps are already installed). The parent
  serializes commits and owns registration.
- When done, report: the files you created, your test count + pass status, and the one-line
  `registerRenderer("<type>", <Component>)` registration the parent should add to `shell/App.tsx`.
```

This reference is the contract. Build production-quality, fully working renderers — no skeletons, no TODOs.
