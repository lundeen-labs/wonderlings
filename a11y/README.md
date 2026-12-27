# a11y — accessibility foundation

The accessibility primitives for Wonderlings. Spec §11 makes these
**non-negotiable**: a dyslexia-friendly font, large readable type, honored
`prefers-reduced-motion`, a calm/low-stim mode, and a correct/retry palette
where **color is never the only signal** (always paired with an icon).

## Public interface

### `useReducedMotion(): boolean` — `motion.ts`

React hook. Reads `(prefers-reduced-motion: reduce)` via `window.matchMedia`,
initializes from `.matches`, and live-subscribes to the `change` event
(unsubscribes on unmount). SSR-safe — returns `false` when `window` /
`matchMedia` is unavailable. Use it to skip JS-driven animation (PixiJS tweens,
Howler-synced motion) when the OS asks for reduced motion. The CSS in
`src/index.css` already neutralizes CSS animations/transitions; this hook covers
the imperative (canvas/JS) paths the stylesheet can't reach.

```tsx
const reduced = useReducedMotion();
// e.g. instant placement instead of an animated drop:
ticker.speed = reduced ? Infinity : 1;
```

### Theme tokens — `src/index.css` `@theme`

Tailwind v4 CSS-first tokens, usable as utilities (`bg-bg`, `text-ink`,
`text-correct`, `text-retry`, `font-sans`) and as `var(--…)` in custom CSS:

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#fbf9f4` | off-white page background (not pure white) |
| `--color-ink` | `#1c1a17` | body ink — ~15:1 on bg (AAA) |
| `--color-correct` | `#2e7d32` | success — **pair with a check icon** |
| `--color-retry` | `#b45309` | try-again — **pair with an arrow icon** |
| `--font-sans` | Atkinson Hyperlegible → system-ui | global font stack |
| `--text-base` | `1.125rem` / line-height `1.5` | >= 18px base type for early readers |

### `data-calm` hook — `src/index.css` `@layer base`

Set `<html data-calm="true">` to enter calm / low-stim mode: the correct/retry
palette is muted to soft, low-chroma tones. Meaning is preserved because the
icons still carry it. Toggle this from the settings/parental layer (M4).

### Base layer behavior

`@layer base` also sets the html font/color/bg/line-height, disables
`overscroll-behavior` + the tap highlight, applies `user-select: none` to
interactive surfaces (buttons, canvas, svg, `.no-select`), enforces >= 44px touch
targets, and forces animation/transition durations to ~0 under
`prefers-reduced-motion: reduce`.

## Fonts

Self-hosted only — see [`fonts/README.md`](./fonts/README.md). Drop
`atkinson-regular.woff2` into `fonts/`; until then the stack falls back to
`system-ui` via `font-display: swap`.

## Dependencies

- **react** — `useReducedMotion` uses `useEffect` / `useState`.
- **tailwindcss v4** — CSS-first `@theme` / `@layer base`, compiled by
  `@tailwindcss/vite`.

No third-party network dependencies (COPPA-clean by construction).

## Complete File Inventory

- `motion.ts`, `motion.test.tsx` — Reduced-motion hook and matchMedia listener tests; `useDocumentFlags` mirrors calm mode and the motion choice onto `<html>` (`data-calm`, `data-reduce-motion`, `data-motion`).
- `themes.css`, `themes.test.ts` — Multi-theme CSS custom property tokens and validation tests.
- `fonts/` — Self-hosted Atkinson Hyperlegible fonts and OFL license (`OFL.txt`).

## Progress Log

### 2026-12-10
- Synced `a11y/README.md` inventory (`motion.test.tsx`, `themes.css`, `themes.test.ts`).
