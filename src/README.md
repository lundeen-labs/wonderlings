# App Entry & Styling Root

Thin Vite/React entry points, native Capacitor shell bootstrapping, and the Tailwind CSS v4 entry stylesheet.

## Inventory

- `main.tsx` — React DOM mount entry.
- `App.tsx` — Root app wrapper mounting `ErrorBoundary`, requesting persistent storage on boot, and rendering `shell/App`.
- `ErrorBoundary.tsx`, `ErrorBoundary.test.tsx` — Calm child-safe React error boundary with one-tap reload recovery.
- `index.css` — Tailwind CSS v4 entry (`@theme`, custom variants, accessibility reduced-motion/calm rules, animation keyframes, and explicit `@source not` exclusions for non-app directories).
- `native.ts` — Native platform integration (`src/native.test.ts` covers behavior).
- `nativeShell.ts` — Native safe-area/status-bar shell wrapper.
- `smoke.test.ts` — Entry smoke test.
- `vite-env.d.ts` — Vite client type declarations.

## Tried, Superseded & Do-Not-Duplicate

- **Implicit Workspace CSS Scanning (Superseded 2026-12-10)**: Without `@source not` exclusions in `index.css` and `.gitignore` exclusions for local worktrees (`Mathlings-*/`, `.remember/`), Tailwind CSS v4 scanned copy directories and bloated `index-*.css` to `71,114 B` raw (`13,448 B` gzip, failing the `10,960 B` CSS budget). Keep non-app folders explicitly excluded via `@source not`.

## Progress Log

### 2026-12-28
- Wrapped root `shell/App` in `ErrorBoundary.tsx` (with `ErrorBoundary.test.tsx`) and triggered boot-time `requestPersistentStorage()` inside `App.tsx`.

### 2026-12-10
- Added `@source not` exclusions in `src/index.css` for non-app folders (`Mathlings-*`, `.claude`, `.remember`, `docs`, `notebooks`, `godot`, `android`, `ios`, `e2e`, `scripts`), shrinking built CSS back under the `10,960 B` gzip budget (`10,425 B`, 95%).
