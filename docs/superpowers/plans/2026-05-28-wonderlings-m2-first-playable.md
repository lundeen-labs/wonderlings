# Wonderlings M2 — First Playable Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **Docs-first:** This stack is bleeding-edge. Before writing `@pixi/react` v8, Tailwind v4 `@theme`, or Vitest 4 config, query **context7** with the pinned IDs in the project `CLAUDE.md` ("Dev tooling" section). Do not invent PixiJS v8 / `@pixi/react` v8 API from memory.

**Goal:** Turn the headless M1 engine into a playable single-activity loop — a child sees a ten-frame, drags counters to build a target number, hears narration, gets "not yet"/celebration feedback, and the mastery engine advances — with the renderer-registry + interaction-kernel seam that every later manipulative plugs into.

**Architecture:** A single `<ActivityPlayer>` pulls the next item from a DAG-aware selector, looks up a renderer by `Activity["type"]` in a registry, mounts it, and bridges its `onAnswer` through a feedback bus into a BKT update + persistence write. The first renderer (`TenFrame`) is a StrictMode-safe `@pixi/react` v8 canvas. A minimal shell boots a session and mounts the player. Engine-correctness blockers from the 2026-05-28 audit are fixed first (Task 0) because the player depends on correct selection.

**Tech Stack:** TypeScript strict · React 19 · Vite 7 · Tailwind v4 (`@theme`) · `@pixi/react` v8 + `pixi.js` v8 · Howler.js · Zod 3 · `idb` 8 · Vitest 4 (happy-dom) · Playwright + `@axe-core/playwright`.

**Dependency graph (for pipeline/parallel execution):**
- **Wave A (parallel, zero file overlap):** Task 0a (select), 0c (db migration), 0d (bkt), 0e (content validation), Task 1 (a11y tokens), Task 2 (test infra). Task 0b→0f are sequential (both touch `transfer.ts`).
- **Wave B (after A):** Task 3 (kernel types), Task 4 (registry) — independent of each other.
- **Wave C (after B):** Task 5 (ActivityPlayer, needs 3+4+0a), Task 6 (TenFrame, needs 3+1).
- **Wave D (after C):** Task 7 (shell wiring, needs 4+5+6), Task 8 (E2E golden path, needs 7).

---

## Task 0a: DAG-aware item selection (audit C1 — Critical)

**Files:**
- Modify: `mastery/select.ts`
- Modify: `mastery/select.test.ts`

Selection currently ignores the skill DAG — it can serve locked, un-prerequisited, or already-mastered skills (spec §157 mandates "among unlocked, non-mastered skills"). Filter candidates through `isUnlocked` + non-mastered before scoring to the [0.75, 0.85] band.

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { selectNextItem } from "./select";
import { isMastered } from "./bkt";
import { MASTERY_THRESHOLD } from "../core/constants";

// minimal candidate stand-ins: { id, skills }
const item = (id: string, skills: string[]) => ({ id, skills });

describe("selectNextItem DAG-awareness", () => {
  it("never selects an item whose skill is locked (prereq unmastered)", () => {
    const candidates = [item("locked", ["place_value.two_digit"]), item("open", ["number_sense.count"])];
    const masteredSkills = new Set<string>(); // nothing mastered → only root skills unlocked
    const pKnown = new Map([["number_sense.count", 0.2], ["place_value.two_digit", 0.2]]);
    const picked = selectNextItem(candidates, pKnown, masteredSkills);
    expect(picked?.id).toBe("open");
  });

  it("never selects an item all of whose skills are already mastered", () => {
    const candidates = [item("done", ["number_sense.count"]), item("next", ["number_sense.cardinality"])];
    const mastered = new Set(["number_sense.count"]);
    const pKnown = new Map([["number_sense.count", 0.99], ["number_sense.cardinality", 0.2]]);
    const picked = selectNextItem(candidates, pKnown, mastered);
    expect(picked?.id).toBe("next");
  });

  it("returns null when no candidate is playable", () => {
    const candidates = [item("done", ["number_sense.count"])];
    const mastered = new Set(["number_sense.count"]);
    const pKnown = new Map([["number_sense.count", 0.99]]);
    expect(selectNextItem(candidates, pKnown, mastered)).toBeNull();
  });
});
```

- [ ] **Step 2: Run to verify fail** — `npm test -- mastery/select` → FAIL (signature mismatch / locked item selected).

- [ ] **Step 3: Implement.** Read the current `select.ts` first; preserve the closest-to-target scoring. Add `dag` filtering. Reference shape (adapt to the actual current signature — read the file):

```ts
import { isUnlocked } from "./dag";
import { predictSuccess } from "./bkt";
import { SUCCESS_BAND } from "../core/constants"; // [0.75, 0.85] — read constants.ts for the exact export name

export function selectNextItem<T extends { id: string; skills: string[] }>(
  candidates: readonly T[],
  pKnown: ReadonlyMap<string, number>,
  mastered: ReadonlySet<string>,
): T | null {
  const playable = candidates.filter((c) =>
    c.skills.every((s) => isUnlocked(s, mastered)) &&   // all prereqs met
    !c.skills.every((s) => mastered.has(s)),            // not fully mastered
  );
  if (playable.length === 0) return null;
  const target = (SUCCESS_BAND[0] + SUCCESS_BAND[1]) / 2; // 0.8
  let best: T | null = null;
  let bestDist = Infinity;
  for (const c of playable) {
    const p = Math.min(...c.skills.map((s) => predictSuccess(pKnown.get(s) ?? 0)));
    const dist = Math.abs(p - target);
    if (dist < bestDist) { bestDist = dist; best = c; }
  }
  return best;
}
```

- [ ] **Step 4: Run** — `npm test -- mastery/select` → PASS. Also `npm run typecheck`.

- [ ] **Step 5: Commit** — `git commit -m "fix(mastery): DAG-aware item selection — exclude locked + mastered skills (audit C1)"`

---

## Task 0b: Snapshot shape validation on import (audit C2 — Critical)

**Files:**
- Modify: `persistence/transfer.ts`
- Modify: `persistence/transfer.test.ts`

`importSnapshot` only checks `version === 1`; malformed records write verbatim. Add a Zod `snapshotSchema` and `parse()` before opening the write txn. **Runs before Task 0f** (both touch `transfer.ts`).

- [ ] **Step 1: Write failing test**

```ts
it("rejects a malformed version-1 snapshot with no partial write", async () => {
  const db = await openWonderlingsDB();
  await putMastery(db, { skill: "number_sense.count", pKnown: 0.5 });
  const before = await db.getAll("mastery");
  const bad = { version: 1, mastery: [{ pKnown: "not-a-number" }], facts: [], collection: [] };
  await expect(importSnapshot(db, bad as any)).rejects.toThrow();
  expect(await db.getAll("mastery")).toEqual(before); // unchanged — no partial write
});
```

- [ ] **Step 2: Run to verify fail** — `npm test -- persistence/transfer` → FAIL (bad data accepted).

- [ ] **Step 3: Implement.** Read `transfer.ts` + `core/types.ts` first to match record shapes. Add:

```ts
import { z } from "zod";

const snapshotSchema = z.object({
  version: z.literal(1),
  mastery: z.array(z.object({ skill: z.string(), pKnown: z.number().min(0).max(1) })).strict().array().or(
    z.array(z.object({ skill: z.string(), pKnown: z.number().min(0).max(1) }))
  ),
  facts: z.array(z.object({
    factId: z.string(), ease: z.number(), intervalDays: z.number(), repetitions: z.number(), dueAt: z.number(),
  })),
  collection: z.array(z.object({ id: z.string(), unlockedAt: z.number() })),
}); // adjust each record shape to the ACTUAL FactState/Mastery/collection types in core — read them.

export async function importSnapshot(db: WonderlingsDB, raw: unknown): Promise<void> {
  const snap = snapshotSchema.parse(raw); // throws ZodError before any write
  const tx = db.transaction(["mastery", "facts", "collection"], "readwrite");
  await Promise.all([tx.objectStore("mastery").clear(), tx.objectStore("facts").clear(), tx.objectStore("collection").clear()]);
  const puts: Promise<unknown>[] = [];
  for (const m of snap.mastery) puts.push(tx.objectStore("mastery").put(m));
  for (const f of snap.facts) puts.push(tx.objectStore("facts").put(f));
  for (const c of snap.collection) puts.push(tx.objectStore("collection").put(c));
  await Promise.all(puts);
  await tx.done;
}
```

(Note: clearing stores before put makes restore a true replace — also closes audit M6.)

- [ ] **Step 4: Run** — `npm test -- persistence/transfer` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(persistence): validate snapshot shape before import; replace-not-merge (audit C2)"`

---

## Task 0c: IndexedDB migration ladder (audit H-pers4 — High)

**Files:**
- Modify: `persistence/db.ts`
- Modify: `persistence/db.test.ts`

`upgrade()` unconditionally `createObjectStore`s all stores → a future `DB_VERSION` bump throws `ConstraintError` and locks out returning users. Guard each create behind `oldVersion`.

- [ ] **Step 1: Write failing test**

```ts
it("upgrading to a higher version does not throw on an existing DB", async () => {
  const db1 = await openWonderlingsDB();      // creates at current DB_VERSION
  db1.close();
  // simulate a future bump by reopening with version+1 via the same upgrade path
  await expect(openWonderlingsDB()).resolves.toBeDefined();
});
```

(Also add a direct test of the guarded upgrade by opening with an explicit higher version through `idb`'s `openDB` if the helper exposes it.)

- [ ] **Step 2: Run** — `npm test -- persistence/db` → currently PASS for v1; the regression risk is on bump. Add a test that opens at `DB_VERSION + 1`.
- [ ] **Step 3: Implement** — read `db.ts`, change the upgrade signature to guard:

```ts
openDB<WonderlingsSchema>(DB_NAME, DB_VERSION, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) {
      db.createObjectStore("mastery", { keyPath: "skill" });
      const facts = db.createObjectStore("facts", { keyPath: "factId" });
      facts.createIndex("byDue", "dueAt");          // audit H-pers3: range-query due facts
      db.createObjectStore("collection", { keyPath: "id" });
      db.createObjectStore("settings");
    }
    // future: if (oldVersion < 2) { ... }
  },
});
```

- [ ] **Step 4: Run** — `npm test -- persistence/db` → PASS; `npm run typecheck`.
- [ ] **Step 5: Commit** — `git commit -m "fix(persistence): guarded IDB migration ladder + byDue index (audit H-pers4/H-pers3)"`

---

## Task 0d: BKT must not reward wrong answers (audit H2 — High)

**Files:**
- Modify: `mastery/bkt.ts`
- Modify: `mastery/bkt.test.ts`

An incorrect answer raises P(known) for any prior < ~0.176 (unconditional transit term). Gate learning to correct responses so a wrong answer is monotone non-increasing.

- [ ] **Step 1: Write failing test**

```ts
it("a wrong answer never increases pKnown, even from a low prior", () => {
  for (const p of [0.0, 0.05, 0.1, 0.15, 0.2, 0.5, 0.9]) {
    expect(updateBkt(p, false)).toBeLessThanOrEqual(p + 1e-9);
  }
});
it("a correct answer never decreases pKnown", () => {
  for (const p of [0.0, 0.2, 0.5, 0.9]) {
    expect(updateBkt(p, true)).toBeGreaterThanOrEqual(p - 1e-9);
  }
});
```

- [ ] **Step 2: Run** — `npm test -- mastery/bkt` → FAIL (low-prior wrong rises).
- [ ] **Step 3: Implement** — read `bkt.ts`; gate the transit term to correct responses:

```ts
export function updateBkt(pKnown: number, correct: boolean, p = BKT_DEFAULTS): number {
  const { pSlip, pGuess, pTransit } = p;
  const num = correct ? pKnown * (1 - pSlip) : pKnown * pSlip;
  const den = correct
    ? pKnown * (1 - pSlip) + (1 - pKnown) * pGuess
    : pKnown * pSlip + (1 - pKnown) * (1 - pGuess);
  const posterior = den === 0 ? pKnown : num / den;
  const learn = correct ? pTransit : 0;            // <-- no learning on wrong
  const next = posterior + (1 - posterior) * learn;
  return Math.min(1, Math.max(0, next));
}
```

- [ ] **Step 4: Run** — `npm test -- mastery/bkt` → PASS. Remove/fix the old misleading "incorrect lowers vs correct" test if it asserted the wrong contract.
- [ ] **Step 5: Commit** — `git commit -m "fix(mastery): BKT no longer learns from wrong answers (audit H2)"`

---

## Task 0e: Content semantic validation + strict schemas, run at load (audit H1/M1/M2 — High/Med)

**Files:**
- Modify: `content/schema.ts`
- Modify: `content/index.ts`
- Modify: `content/schema.test.ts`, `content/index.test.ts`

Add `.strict()` to each variant (typos error, not silently strip), validate `balance_equation` actually balances inside `validateContent`, and invoke `validateContent(CONTENT)` at module load so the build fails on bad content.

- [ ] **Step 1: Write failing tests**

```ts
// schema.test.ts
it("rejects unknown keys (typos)", () => {
  expect(() => activitySchema.parse({ ...validMakeTen, addnd: 3 })).toThrow();
});
// index.test.ts
it("validateContent rejects an unbalanced balance_equation", () => {
  const bad = [{ id: "b1", skills: ["equality.relation"], cpa: "concrete", promptAudio: "a",
    type: "balance_equation", left: { left: 3, op: "+", right: 4 }, right: 99, missing: "right" }];
  expect(() => validateContent(bad as any)).toThrow();
});
```

- [ ] **Step 2: Run** — `npm test -- content` → FAIL.
- [ ] **Step 3: Implement** — read `schema.ts` + `index.ts`. Add `.strict()` to each object variant. In `validateContent`, after Zod parse, add an invariant pass:

```ts
function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : e.op === "+" ? evalExpr(e.left) + evalExpr(e.right) : evalExpr(e.left) - evalExpr(e.right);
}
export function validateContent(items: unknown): Activity[] {
  const parsed = z.array(activitySchema).parse(items);
  for (const a of parsed) {
    if (a.type === "balance_equation") {
      const known = a.missing === "right" ? a.left : a.right;
      const other = a.missing === "right" ? a.right : a.left;
      // the SOLVABLE side must be a single unknown; the KNOWN side must evaluate, and a valid item
      // requires the equation to be satisfiable — assert both sides evaluate to the same value when both concrete.
      if (typeof other !== "object" || /* missing side is the literal answer */ false) { /* shape ok */ }
      if (evalExpr(a.left as Expr) !== evalExpr(a.right as Expr) && /* both sides fully concrete */ typeof a.left !== "object" === false) {
        // refine: only enforce when both sides are fully numeric/expr (no free variable)
      }
    }
  }
  return parsed;
}
```

> Execution note: the exact balance invariant depends on how `missing` encodes the unknown. Read `core/types.ts` `Expr`/`balance_equation` first and implement the precise rule: *the equation with the missing side filled by its intended answer must balance.* Pin the rule with the failing test above.

Then at the bottom of `content/index.ts`:

```ts
export const CONTENT: Activity[] = validateContent(RAW_CONTENT); // throws at import on bad content
```

- [ ] **Step 4: Run** — `npm test -- content` → PASS; `npm run build` (proves load-time validation doesn't break the build).
- [ ] **Step 5: Commit** — `git commit -m "fix(content): strict schemas + balance invariant + load-time validation (audit H1/M1/M2)"`

---

## Task 0f: Settings in export/restore (audit H-pers2 — High)

**Files:**
- Modify: `persistence/transfer.ts` (after Task 0b)
- Modify: `persistence/transfer.test.ts`

`settings` store is dropped from backup → calm-mode/reduce-motion/audio/parental-gate lost on restore.

- [ ] **Step 1: Write failing test**

```ts
it("round-trips settings", async () => {
  const db = await openWonderlingsDB();
  await putSetting(db, "calmMode", true);
  const snap = await exportSnapshot(db);
  const db2 = await openWonderlingsDB(); await db2.clear("settings"); // fresh
  await importSnapshot(db2, snap);
  expect(await getSetting(db2, "calmMode")).toBe(true);
});
```

- [ ] **Step 2: Run** — FAIL (settings absent from snapshot).
- [ ] **Step 3: Implement** — extend `Snapshot` with `settings: { key: string; value: unknown }[]`; in `exportSnapshot` capture keys+values from the keyless store (`getAllKeys()` + `getAll()`); in `importSnapshot` add `settings` to the schema (as optional for back-compat), clear + `put(value, key)`. Keep `version: 1` (additive, optional).
- [ ] **Step 4: Run** — `npm test -- persistence` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "fix(persistence): settings included in export/restore (audit H-pers2)"`

---

## Task 1: a11y foundation — tokens, fonts, reduce-motion, calm mode (audit H-ui8)

**Files:**
- Create: `a11y/README.md`, `a11y/motion.ts`, `a11y/motion.test.ts`
- Create: `a11y/fonts/` (self-hosted Atkinson Hyperlegible woff2 — **not** Google Fonts CDN)
- Modify: `src/index.css`

- [ ] **Step 1: Write failing test for the motion hook**

```ts
// a11y/motion.test.ts  (needs happy-dom — depends on Task 2)
import { renderHook } from "@testing-library/react";
import { useReducedMotion } from "./motion";
it("reads prefers-reduced-motion", () => {
  window.matchMedia = (q) => ({ matches: q.includes("reduce"), media: q, addEventListener(){}, removeEventListener(){}, onchange:null, addListener(){}, removeListener(){}, dispatchEvent(){return false;} }) as any;
  const { result } = renderHook(() => useReducedMotion());
  expect(result.current).toBe(true);
});
```

- [ ] **Step 2: Run** — FAIL (no `useReducedMotion`).
- [ ] **Step 3: Implement** `a11y/motion.ts`:

```ts
import { useEffect, useState } from "react";
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
```

- [ ] **Step 4:** Author `src/index.css` (query context7 `/tailwindlabs/tailwindcss.com` for v4 `@theme` syntax):

```css
@import "tailwindcss";
@theme {
  --color-bg: #fbf9f4;           /* off-white, not pure white (spec §11) */
  --color-ink: #1f2933;          /* AA contrast on bg */
  --color-correct: #2f8f5b;      /* always paired with a check icon, never color-alone */
  --color-retry: #b25f00;        /* "not yet", paired with an arrow icon */
  --font-sans: "Atkinson Hyperlegible", system-ui, sans-serif;
  --text-base: 1.125rem;         /* ≥18px */
}
@font-face {
  font-family: "Atkinson Hyperlegible";
  src: url("/a11y/fonts/atkinson-regular.woff2") format("woff2");
  font-weight: 400; font-display: swap;
}
@layer base {
  html { font-family: var(--font-sans); color: var(--color-ink); background: var(--color-bg); line-height: 1.5; }
  html, body { overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
  *, ::before, ::after { -webkit-user-select: none; user-select: none; }
  @media (prefers-reduced-motion: reduce) { *, ::before, ::after { animation-duration: .001ms !important; transition-duration: .001ms !important; } }
  html[data-calm="true"] { /* muted palette + no surprise effects */ --color-correct: #4a5568; --color-retry: #4a5568; }
}
```

- [ ] **Step 5: Commit** — `git commit -m "feat(a11y): theme tokens, self-hosted font, reduce-motion hook, calm-mode hook (audit H-ui8)"`

---

## Task 2: Test infrastructure for the UI layer (audit H-ui1/2/3)

**Files:**
- Modify: `vite.config.ts`
- Create: `vitest.setup.ts`
- Modify: `package.json` (devDeps), `tsconfig.json` (include)

- [ ] **Step 1:** Install DOM env + RTL: `npm i -D happy-dom @testing-library/react @testing-library/jest-dom @testing-library/user-event` (pin exact versions after install per the version-pinning rule).
- [ ] **Step 2:** Update `vite.config.ts` `test` block (query context7 `/vitest-dev/vitest` v4 for exact config keys):

```ts
test: {
  environment: "happy-dom",
  globals: true,
  setupFiles: ["./vitest.setup.ts"],
  include: ["**/*.test.{ts,tsx}"],
  exclude: ["node_modules/**", "dist/**"],
},
```

- [ ] **Step 3:** `vitest.setup.ts`: `import "@testing-library/jest-dom/vitest";` + a default `window.matchMedia` stub.
- [ ] **Step 4:** Update `tsconfig.json` `include` to a root glob (e.g. `["**/*.ts", "**/*.tsx"]`) with `exclude: ["node_modules", "dist"]`, so new domains (`player/`, `manipulatives/`, `shell/`, `a11y/`, `audio/`) are typechecked.
- [ ] **Step 5: Run** — `npm test` (engine suite still green under happy-dom) + `npm run typecheck`. Commit: `git commit -m "test: happy-dom env + glob test/typecheck includes for UI layer (audit H-ui1/2/3)"`

---

## Task 3: Interaction kernel types + feedback bus (`player/`)

**Files:**
- Create: `player/kernel.ts`, `player/kernel.test.ts`, `player/README.md`

Defines the contract every renderer implements and the feedback the player emits. No Pixi here — pure types + a tiny feedback reducer.

- [ ] **Step 1: Write failing test**

```ts
import { gradeAnswer } from "./kernel";
it("grades a correct ten_frame_build answer", () => {
  const item = { id: "t1", type: "ten_frame_build", target: 7, frames: 1, skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a" } as const;
  expect(gradeAnswer(item, { kind: "count", value: 7 }).correct).toBe(true);
  expect(gradeAnswer(item, { kind: "count", value: 6 }).correct).toBe(false);
});
```

- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** `player/kernel.ts`:

```ts
import type { Activity } from "../core/types";

export type Answer =
  | { kind: "count"; value: number }
  | { kind: "position"; value: number }
  | { kind: "choice"; value: "a" | "b" | "equal" }
  | { kind: "compose"; tens: number; ones: number };

export interface Grade { correct: boolean; misconceptionTag?: string; }

export interface RendererProps {
  activity: Activity;
  reducedMotion: boolean;
  onAnswer: (answer: Answer) => void;   // renderer calls when the child commits
}

export function gradeAnswer(activity: Activity, answer: Answer): Grade {
  switch (activity.type) {
    case "ten_frame_build":
      return { correct: answer.kind === "count" && answer.value === activity.target };
    case "make_ten":
      return { correct: answer.kind === "count" && answer.value === 10 - activity.addend ? false : answer.kind === "count" && answer.value + activity.addend === 10 };
    case "compare_quantity": {
      const want = activity.a > activity.b ? "a" : activity.a < activity.b ? "b" : "equal";
      return { correct: answer.kind === "choice" && answer.value === want };
    }
    case "base_ten_compose":
      return { correct: answer.kind === "compose" && answer.tens * 10 + answer.ones === activity.value };
    case "number_line_jump":
      return { correct: answer.kind === "position" && answer.value === activity.target };
    case "fact_recall":
      return { correct: answer.kind === "count" && answer.value === (activity.fact[1] === "+" ? activity.fact[0] + activity.fact[2] : activity.fact[0] - activity.fact[2]) };
    case "balance_equation":
      return { correct: answer.kind === "count" }; // M3 fills exact balance grading
    default: { const _x: never = activity; return _x; }
  }
}
```

- [ ] **Step 4: Run** — `npm test -- player/kernel` → PASS; typecheck (exhaustive switch).
- [ ] **Step 5: Commit** — `git commit -m "feat(player): interaction-kernel answer types + gradeAnswer"`

---

## Task 4: Renderer registry (`player/registry.ts`)

**Files:**
- Create: `player/registry.ts`, `player/registry.test.ts`

Maps `Activity["type"]` → a React renderer component. Lookup is total over the union; a missing renderer returns a safe fallback (spec §17).

- [ ] **Step 1: Write failing test**

```ts
import { getRenderer, registerRenderer } from "./registry";
it("returns the registered renderer for a type", () => {
  const Dummy = () => null;
  registerRenderer("ten_frame_build", Dummy);
  expect(getRenderer("ten_frame_build")).toBe(Dummy);
});
it("returns null for an unregistered type", () => {
  expect(getRenderer("balance_equation")).toBeNull();
});
```

- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**

```ts
import type { ComponentType } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "./kernel";

type ActivityType = Activity["type"];
const registry = new Map<ActivityType, ComponentType<RendererProps>>();
export function registerRenderer(type: ActivityType, c: ComponentType<RendererProps>) { registry.set(type, c); }
export function getRenderer(type: ActivityType): ComponentType<RendererProps> | null { return registry.get(type) ?? null; }
```

- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(player): renderer registry keyed on Activity type"`

---

## Task 5: ActivityPlayer (`player/ActivityPlayer.tsx`)

**Files:**
- Create: `player/ActivityPlayer.tsx`, `player/ActivityPlayer.test.tsx`

Glue: takes the current `Activity`, mounts its renderer, on `onAnswer` grades → emits feedback → calls back `onComplete(grade)` so the session loop can update BKT + persist + select the next item. Uses a stubbed renderer in the test (no Pixi).

- [ ] **Step 1: Write failing test**

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActivityPlayer } from "./ActivityPlayer";
import { registerRenderer } from "./registry";

it("grades the answer and reports completion", async () => {
  const item = { id: "t1", type: "ten_frame_build", target: 7, frames: 1, skills: ["number_sense.count"], cpa: "concrete", promptAudio: "a" } as const;
  registerRenderer("ten_frame_build", ({ onAnswer }) => (
    <button onClick={() => onAnswer({ kind: "count", value: 7 })}>commit</button>
  ));
  const onComplete = vi.fn();
  render(<ActivityPlayer activity={item} reducedMotion onComplete={onComplete} />);
  await userEvent.click(screen.getByText("commit"));
  expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true }));
});
```

- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** — renders the registry component, shows a feedback line ("Not yet — try again" with retry icon / "Yes!" with check, color+icon per a11y), and on correct calls `onComplete(grade)`. Plays `promptAudio` via the audio module (stub `playAudio` import for now; real Howler wiring is M5). On wrong: graduated retry (no auto-solve), per spec §8/§11.

- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(player): ActivityPlayer grades + feedback + completion callback"`

---

## Task 6: TenFrame PixiJS renderer (`manipulatives/TenFrame`)

**Files:**
- Create: `manipulatives/TenFrame.tsx`, `manipulatives/TenFrame.test.tsx`, `manipulatives/README.md`
- Install: `npm i pixi.js@8 @pixi/react@8 howler` + `npm i -D @types/howler` (pin exact after install)

> **Query context7 `/pixijs/pixi-react` and `/pixijs/pixijs` first.** The audit flagged the StrictMode double-mount landmine (H-ui12): `@pixi/react` v8's `<Application>` must own the canvas lifecycle; do **not** call `Application.init()` manually in an effect without a ref guard + teardown.

- [ ] **Step 1: Write failing behavior test** (test the *answer logic*, not the GPU canvas — render with a test seam that exposes `commit`):

```tsx
it("emits a count answer equal to filled cells", async () => {
  const onAnswer = vi.fn();
  render(<TenFrame activity={tenFrameItem(7)} reducedMotion onAnswer={onAnswer} testHarness />);
  // testHarness renders DOM tap-targets per cell instead of the Pixi canvas
  for (let i = 0; i < 7; i++) await userEvent.click(screen.getByTestId(`cell-${i}`));
  await userEvent.click(screen.getByText("done"));
  expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 7 });
});
```

- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** — `<Application>` boundary from `@pixi/react`; a 2×5 (or 2×10 for `frames:2`) grid of cells; tap/drag a counter into a cell to fill it; `reducedMotion` → snap instantly (no tween); a "done" affordance commits `{ kind: "count", value: filledCount }`. Provide a `testHarness` prop that renders accessible DOM cells (also the WebGL-unavailable DOM fallback, spec §17). Wrap the Pixi subtree in an error boundary that swaps to the DOM fallback.

- [ ] **Step 4: Run** — `npm test -- manipulatives/TenFrame` → PASS.
- [ ] **Step 5: Commit** — `git commit -m "feat(manipulatives): TenFrame Pixi renderer + DOM fallback + StrictMode-safe lifecycle"`

---

## Task 7: Minimal shell — boot a session, play one activity end-to-end (`shell/`)

**Files:**
- Create: `shell/session.ts`, `shell/session.test.ts`, `shell/App.tsx`, `shell/README.md`
- Modify: `src/App.tsx` (mount `shell/App`), register `TenFrame` at startup

`shell/session.ts` is the loop: load `CONTENT`, hydrate mastery from persistence, `selectNextItem` (DAG-aware) → render via `ActivityPlayer` → on complete `updateBkt` + persist + select next. `shell/App.tsx` mounts it and reads `useReducedMotion`.

- [ ] **Step 1: Write failing session test**

```ts
import { createSession } from "./session";
it("advances to a next item after a correct answer", async () => {
  const s = await createSession();             // loads CONTENT + persistence
  const first = s.current();
  expect(first).not.toBeNull();
  await s.submit({ correct: true });           // updates BKT + persists + selects next
  expect(s.current()).not.toBe(first);         // moved on (or null if all mastered)
});
```

- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** `session.ts` (compose engine + persistence; register `TenFrame` renderer), then `shell/App.tsx` rendering the current activity through `ActivityPlayer`, and point `src/App.tsx` at it.
- [ ] **Step 4: Run** — `npm test -- shell/` PASS; `npm run dev` and manually confirm a ten-frame renders and accepts a build. `npm run build`.
- [ ] **Step 5: Commit** — `git commit -m "feat(shell): session loop wiring TenFrame end-to-end (M2 playable)"`

---

## Task 8: E2E golden path + axe (`e2e/`)

**Files:**
- Install: `npm i -D @playwright/test @axe-core/playwright` (+ `npx playwright install chromium`)
- Create: `playwright.config.ts`, `e2e/play.spec.ts`

- [ ] **Step 1: Write the E2E** — boot the dev/preview server; assert a ten-frame is visible, drag/tap to build the target, assert the celebrate feedback appears and the next activity loads; run `@axe-core/playwright` → zero serious/critical; assert no element declares a countdown timer (no-timer invariant, spec §261).
- [ ] **Step 2: Run** — `npx playwright test` → PASS.
- [ ] **Step 3: Commit** — `git commit -m "test(e2e): pre-reader golden path + axe on the M2 slice"`

---

## Milestone close

- [ ] Full suite green: `npm test`, `npm run typecheck`, `npm run build`, `npx playwright test`.
- [ ] Update `CLAUDE.md` (M2 done; new domains `player/`, `manipulatives/`, `a11y/`, `shell/`; new deps; structure table), the deployment-checklist Phase-0 boxes that are now closed, and each new domain `README.md`.
- [ ] Commit: `docs: close Milestone 2 (first playable slice)`.

## Self-review notes (spec coverage)
- §6 architecture (shell · ActivityPlayer · registry · kernel · manipulatives · engine · persistence) → Tasks 3–7 ✓
- §7 content model (adding a kind = variant + renderer) → registry (Task 4) + kernel switch (Task 3) ✓
- §8 mastery (DAG-aware selection, BKT, threshold) → Task 0a/0d ✓
- §9 TenFrame (Pixi, snap, reduce-motion) → Task 6 ✓
- §11 a11y (tokens, fonts, reduce-motion, color+icon, calm) → Task 1 ✓
- §17 error handling (WebGL→DOM fallback) → Task 6 fallback ✓
- §18 testing (unit + content invariants + pedagogy + E2E + axe) → Tasks 0e, 8 ✓
- Deferred to M3: NumberLine, BaseTenBlocks, BalanceScale, Counters + their activity types & full balance grading; M4: home/world-map, settings, parental gate, Wonderlings collection; M5: Howler narration, full a11y/captions/switch-access, PWA install, polish.
