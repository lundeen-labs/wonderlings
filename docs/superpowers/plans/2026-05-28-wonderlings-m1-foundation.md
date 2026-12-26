# Wonderlings — Milestone 1: Headless Foundation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete, fully unit-tested headless engine for Wonderlings — content model + validation, skill graph, adaptive mastery (BKT), spaced-repetition fact scheduler, and local persistence — with no rendering layer.

**Architecture:** Pure-TypeScript domains under `Applications/Wonderlings/`, each with one responsibility and a Vitest suite. Content is typed data validated by Zod; mastery is a skill DAG with per-skill Bayesian Knowledge Tracing and an item selector targeting ~80% predicted success; fact fluency uses SM-2; state persists to IndexedDB with JSON export/restore. No PixiJS, no React components exercised — that is Milestone 2.

**Tech Stack:** TypeScript (strict), Vite 7, React 19 (scaffolded, unused this milestone), Tailwind v4, Vitest 4, Zod, idb, fake-indexeddb (tests).

**Spec:** `docs/superpowers/specs/2026-05-28-wonderlings-design.md` (§7 content model, §8 mastery, §14 persistence, §16 structure, §18 testing).

**Conventions for every task:** run commands from the project root `E:\source\repos\Apps\Mathlings`. Tests are colocated (`*.test.ts` next to source). Commit after each task with a conventional-commit message.

---

### Task 1: Scaffold project + tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/index.css`
- Create: `src/smoke.test.ts`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "wonderlings",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "19.0.0",
    "react-dom": "19.0.0",
    "zod": "3.24.1",
    "idb": "8.0.0"
  },
  "devDependencies": {
    "@types/react": "19.0.0",
    "@types/react-dom": "19.0.0",
    "@vitejs/plugin-react": "4.3.4",
    "@tailwindcss/vite": "4.0.0",
    "tailwindcss": "4.0.0",
    "typescript": "5.7.2",
    "vite": "7.0.0",
    "vitest": "4.0.0",
    "fake-indexeddb": "6.0.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "exactOptionalPropertyTypes": false
  },
  "include": ["src", "core", "content", "mastery", "persistence"]
}
```

- [ ] **Step 3: Create `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "noEmit": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Create `vite.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: "node",
    include: ["{src,core,content,mastery,persistence}/**/*.test.ts"],
  },
});
```

- [ ] **Step 5: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Wonderlings</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Create `src/index.css`**

```css
@import "tailwindcss";
```

- [ ] **Step 7: Create `src/App.tsx`**

```tsx
export default function App() {
  return <main className="p-8 text-2xl">Wonderlings — engine online</main>;
}
```

- [ ] **Step 8: Create `src/main.tsx`**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 9: Create the smoke test `src/smoke.test.ts`**

```ts
import { describe, it, expect } from "vitest";

describe("toolchain", () => {
  it("runs vitest", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 10: Install dependencies**

Run: `npm install`
Expected: completes; `node_modules/` populated; `package-lock.json` written.

- [ ] **Step 11: Run the smoke test (verify the toolchain works)**

Run: `npm test`
Expected: PASS — 1 test passed (`src/smoke.test.ts`).

- [ ] **Step 12: Verify the dev server boots, then stop it**

Run: `npm run dev` (let it print the local URL, confirm no errors), then stop with Ctrl-C.
Expected: Vite prints `Local: http://localhost:5173/` with no errors.

- [ ] **Step 13: Commit**

```bash
git add package.json package-lock.json tsconfig.json tsconfig.node.json vite.config.ts index.html src/
git commit -m "chore: scaffold Vite + React 19 + Tailwind v4 + Vitest toolchain"
```

> After install, pin exact versions in `package.json` (remove any `^`/`~` introduced by npm) per the version-pinning standard, and commit the lockfile.

---

### Task 2: Core types and constants

**Files:**
- Create: `core/types.ts`
- Create: `core/constants.ts`
- Test: `core/constants.test.ts`

- [ ] **Step 1: Write the failing test `core/constants.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { MASTERY_THRESHOLD, SUCCESS_BAND, BKT_DEFAULTS, SM2_DEFAULTS } from "./constants";

describe("constants", () => {
  it("mastery threshold is a high probability", () => {
    expect(MASTERY_THRESHOLD).toBeGreaterThan(0.9);
    expect(MASTERY_THRESHOLD).toBeLessThanOrEqual(1);
  });

  it("success band is inside (0,1) and ordered", () => {
    expect(SUCCESS_BAND.min).toBeGreaterThan(0);
    expect(SUCCESS_BAND.max).toBeLessThan(1);
    expect(SUCCESS_BAND.min).toBeLessThan(SUCCESS_BAND.max);
  });

  it("BKT params are valid probabilities", () => {
    for (const p of Object.values(BKT_DEFAULTS)) {
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });

  it("SM-2 ease floor is below the initial ease", () => {
    expect(SM2_DEFAULTS.minEase).toBeLessThan(SM2_DEFAULTS.initialEase);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run core/constants.test.ts`
Expected: FAIL — cannot resolve `./constants`.

- [ ] **Step 3: Create `core/types.ts`**

```ts
export type SkillId = string;
export type Op = "+" | "-";
export type AudioRef = string;
export type CpaLevel = "concrete" | "pictorial" | "abstract";

export type Expr = number | { left: number; op: Op; right: number };

export interface ActivityBase {
  id: string;
  skills: SkillId[];
  cpa: CpaLevel;
  promptAudio: AudioRef;
  misconceptionTags?: string[];
}

export type Activity =
  | (ActivityBase & { type: "ten_frame_build"; target: number; frames: 1 | 2 })
  | (ActivityBase & { type: "number_line_jump"; start: number; target: number; step?: number })
  | (ActivityBase & { type: "make_ten"; addend: number })
  | (ActivityBase & { type: "base_ten_compose"; value: number })
  | (ActivityBase & { type: "balance_equation"; left: Expr; right: Expr; missing: "left" | "right" })
  | (ActivityBase & { type: "compare_quantity"; a: number; b: number })
  | (ActivityBase & { type: "fact_recall"; fact: [number, Op, number] });

export type ActivityType = Activity["type"];
```

- [ ] **Step 4: Create `core/constants.ts`**

```ts
export const MASTERY_THRESHOLD = 0.95;

export const SUCCESS_BAND = { min: 0.75, max: 0.85 } as const;

export const BKT_DEFAULTS = {
  pInit: 0.2,
  pTransit: 0.15,
  pSlip: 0.1,
  pGuess: 0.2,
} as const;

export const SM2_DEFAULTS = {
  initialEase: 2.5,
  minEase: 1.3,
  firstIntervalDays: 1,
  secondIntervalDays: 6,
} as const;
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run core/constants.test.ts`
Expected: PASS — 4 tests.

- [ ] **Step 6: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add core/types.ts core/constants.ts core/constants.test.ts
git commit -m "feat(core): activity types and engine constants"
```

---

### Task 3: Content schema (Zod) + type-consistency

**Files:**
- Create: `content/schema.ts`
- Test: `content/schema.test.ts`

- [ ] **Step 1: Write the failing test `content/schema.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { parseActivity, safeParseActivity, type ActivityParsed } from "./schema";
import type { Activity } from "../core/types";

const validMakeTen = {
  id: "make_ten:7",
  type: "make_ten",
  addend: 7,
  skills: ["fluency.make_ten"],
  cpa: "concrete",
  promptAudio: "make_ten.7",
};

describe("activitySchema", () => {
  it("accepts a valid make_ten activity", () => {
    expect(() => parseActivity(validMakeTen)).not.toThrow();
  });

  it("rejects an unknown activity type", () => {
    const res = safeParseActivity({ ...validMakeTen, type: "nope" });
    expect(res.success).toBe(false);
  });

  it("rejects a make_ten with addend out of range", () => {
    const res = safeParseActivity({ ...validMakeTen, addend: 99 });
    expect(res.success).toBe(false);
  });

  it("rejects an activity with no skills", () => {
    const res = safeParseActivity({ ...validMakeTen, skills: [] });
    expect(res.success).toBe(false);
  });

  it("accepts a balance_equation with a nested expression", () => {
    const res = safeParseActivity({
      id: "balance:3+4",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 4 },
      right: 7,
      missing: "right",
      skills: ["equality.relation"],
      cpa: "pictorial",
      promptAudio: "balance.3.4",
    });
    expect(res.success).toBe(true);
  });

  it("inferred schema type and the hand-written Activity union are mutually assignable", () => {
    const fromSchema: Activity = {} as ActivityParsed;
    const toSchema: ActivityParsed = {} as Activity;
    void fromSchema;
    void toSchema;
    expect(true).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run content/schema.test.ts`
Expected: FAIL — cannot resolve `./schema`.

- [ ] **Step 3: Create `content/schema.ts`**

```ts
import { z } from "zod";
import type { Activity } from "../core/types";

const cpa = z.enum(["concrete", "pictorial", "abstract"]);
const op = z.enum(["+", "-"]);

const base = {
  id: z.string().min(1),
  skills: z.array(z.string().min(1)).min(1),
  cpa,
  promptAudio: z.string().min(1),
  misconceptionTags: z.array(z.string()).optional(),
};

const exprSchema = z.union([
  z.number().int(),
  z.object({ left: z.number().int(), op, right: z.number().int() }),
]);

export const activitySchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("ten_frame_build"), target: z.number().int().min(0).max(20), frames: z.union([z.literal(1), z.literal(2)]) }),
  z.object({ ...base, type: z.literal("number_line_jump"), start: z.number().int(), target: z.number().int(), step: z.number().int().optional() }),
  z.object({ ...base, type: z.literal("make_ten"), addend: z.number().int().min(1).max(9) }),
  z.object({ ...base, type: z.literal("base_ten_compose"), value: z.number().int().min(0).max(100) }),
  z.object({ ...base, type: z.literal("balance_equation"), left: exprSchema, right: exprSchema, missing: z.enum(["left", "right"]) }),
  z.object({ ...base, type: z.literal("compare_quantity"), a: z.number().int(), b: z.number().int() }),
  z.object({ ...base, type: z.literal("fact_recall"), fact: z.tuple([z.number().int(), op, z.number().int()]) }),
]);

export type ActivityParsed = z.infer<typeof activitySchema>;

// Compile-time guarantee that the schema and the hand-written type agree.
const _typeCheck: Activity = {} as ActivityParsed;
void _typeCheck;

export function parseActivity(input: unknown): ActivityParsed {
  return activitySchema.parse(input);
}

export function safeParseActivity(input: unknown) {
  return activitySchema.safeParse(input);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run content/schema.test.ts`
Expected: PASS — 6 tests.

- [ ] **Step 5: Typecheck (confirms the `_typeCheck` and mutual-assignability assertions hold)**

Run: `npm run typecheck`
Expected: no errors. If the schema drifts from `Activity`, this fails here. Note: Vitest's `expectTypeOf().toEqualTypeOf()` is intentionally avoided here — Zod's inferred discriminated union and the hand-written intersection union are mutually assignable but not representationally identical, so strict type-equality reports a false mismatch.

- [ ] **Step 6: Commit**

```bash
git add content/schema.ts content/schema.test.ts
git commit -m "feat(content): Zod activity schema with type-consistency check"
```

---

### Task 4: Content generators

**Files:**
- Create: `content/generators.ts`
- Test: `content/generators.test.ts`

- [ ] **Step 1: Write the failing test `content/generators.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import {
  makeTenItems,
  tenFrameBuildItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
} from "./generators";
import { activitySchema } from "./schema";

function assertAllValid(items: unknown[]) {
  for (const item of items) expect(() => activitySchema.parse(item)).not.toThrow();
}

function assertUniqueIds(items: { id: string }[]) {
  const ids = items.map((i) => i.id);
  expect(new Set(ids).size).toBe(ids.length);
}

describe("generators", () => {
  it("makeTenItems covers addends 1..9, all valid, unique ids", () => {
    const items = makeTenItems();
    expect(items).toHaveLength(9);
    assertAllValid(items);
    assertUniqueIds(items);
  });

  it("tenFrameBuildItems covers targets 1..20 with correct frame count", () => {
    const items = tenFrameBuildItems();
    expect(items).toHaveLength(20);
    assertAllValid(items);
    assertUniqueIds(items);
    const t13 = items.find((i) => i.id === "ten_frame_build:13");
    expect(t13).toBeDefined();
    if (t13 && t13.type === "ten_frame_build") expect(t13.frames).toBe(2);
  });

  it("factRecallItems are all additions within 20 and valid", () => {
    const items = factRecallItems();
    assertAllValid(items);
    assertUniqueIds(items);
    for (const item of items) {
      if (item.type === "fact_recall") {
        const [a, , b] = item.fact;
        expect(a + b).toBeLessThanOrEqual(20);
      }
    }
  });

  it("baseTenItems cover two-digit values and are valid", () => {
    const items = baseTenItems();
    assertAllValid(items);
    assertUniqueIds(items);
    for (const item of items) {
      if (item.type === "base_ten_compose") {
        expect(item.value).toBeGreaterThanOrEqual(11);
        expect(item.value).toBeLessThanOrEqual(99);
      }
    }
  });

  it("balanceEquationItems are valid equalities", () => {
    const items = balanceEquationItems();
    assertAllValid(items);
    assertUniqueIds(items);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run content/generators.test.ts`
Expected: FAIL — cannot resolve `./generators`.

- [ ] **Step 3: Create `content/generators.ts`**

```ts
import type { Activity } from "../core/types";

export function makeTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let addend = 1; addend <= 9; addend++) {
    items.push({
      id: `make_ten:${addend}`,
      type: "make_ten",
      addend,
      skills: ["fluency.make_ten"],
      cpa: "concrete",
      promptAudio: `make_ten.${addend}`,
    });
  }
  return items;
}

export function tenFrameBuildItems(): Activity[] {
  const items: Activity[] = [];
  for (let target = 1; target <= 20; target++) {
    items.push({
      id: `ten_frame_build:${target}`,
      type: "ten_frame_build",
      target,
      frames: target > 10 ? 2 : 1,
      skills: target <= 10 ? ["number_sense.cardinality"] : ["place_value.teen"],
      cpa: "concrete",
      promptAudio: `build.${target}`,
    });
  }
  return items;
}

export function factRecallItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 0; a <= 10; a++) {
    for (let b = 0; b <= 10; b++) {
      if (a + b > 20) continue;
      items.push({
        id: `fact:${a}+${b}`,
        type: "fact_recall",
        fact: [a, "+", b],
        skills: ["fluency.add_within_20"],
        cpa: "abstract",
        promptAudio: `fact.${a}.add.${b}`,
      });
    }
  }
  return items;
}

export function baseTenItems(): Activity[] {
  const items: Activity[] = [];
  for (let value = 11; value <= 99; value++) {
    items.push({
      id: `base_ten:${value}`,
      type: "base_ten_compose",
      value,
      skills: ["place_value.two_digit"],
      cpa: "concrete",
      promptAudio: `compose.${value}`,
    });
  }
  return items;
}

export function balanceEquationItems(): Activity[] {
  const items: Activity[] = [];
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      items.push({
        id: `balance:${a}+${b}`,
        type: "balance_equation",
        left: { left: a, op: "+", right: b },
        right: a + b,
        missing: "right",
        skills: ["equality.relation"],
        cpa: "pictorial",
        promptAudio: `balance.${a}.${b}`,
      });
    }
  }
  return items;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run content/generators.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add content/generators.ts content/generators.test.ts
git commit -m "feat(content): item generators for the five v1 activity families"
```

---

### Task 5: Content registry + validation

**Files:**
- Create: `content/index.ts`
- Test: `content/index.test.ts`

- [ ] **Step 1: Write the failing test `content/index.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { CONTENT, validateContent } from "./index";

describe("content registry", () => {
  it("is non-empty", () => {
    expect(CONTENT.length).toBeGreaterThan(0);
  });

  it("passes schema + uniqueness validation", () => {
    expect(() => validateContent(CONTENT)).not.toThrow();
  });

  it("validateContent throws on a duplicate id", () => {
    const dup = [CONTENT[0], CONTENT[0]];
    expect(() => validateContent(dup)).toThrow(/Duplicate/);
  });

  it("validateContent throws on a schema-invalid item", () => {
    const bad = [{ id: "x", type: "make_ten", addend: 999, skills: ["s"], cpa: "concrete", promptAudio: "a" }] as never;
    expect(() => validateContent(bad)).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run content/index.test.ts`
Expected: FAIL — cannot resolve `./index`.

- [ ] **Step 3: Create `content/index.ts`**

```ts
import type { Activity } from "../core/types";
import { activitySchema } from "./schema";
import {
  tenFrameBuildItems,
  makeTenItems,
  factRecallItems,
  baseTenItems,
  balanceEquationItems,
} from "./generators";

export const CONTENT: Activity[] = [
  ...tenFrameBuildItems(),
  ...makeTenItems(),
  ...factRecallItems(),
  ...baseTenItems(),
  ...balanceEquationItems(),
];

export function validateContent(items: Activity[]): void {
  const ids = new Set<string>();
  for (const item of items) {
    activitySchema.parse(item);
    if (ids.has(item.id)) throw new Error(`Duplicate activity id: ${item.id}`);
    ids.add(item.id);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run content/index.test.ts`
Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add content/index.ts content/index.test.ts
git commit -m "feat(content): assemble and validate the v1 content set"
```

---

### Task 6: Skill DAG

**Files:**
- Create: `mastery/dag.ts`
- Test: `mastery/dag.test.ts`

- [ ] **Step 1: Write the failing test `mastery/dag.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { SKILL_DAG, prerequisitesOf, isUnlocked, hasCycle } from "./dag";

describe("skill DAG", () => {
  it("every prerequisite id exists as a node", () => {
    for (const node of Object.values(SKILL_DAG)) {
      for (const pre of node.prerequisites) {
        expect(SKILL_DAG[pre]).toBeDefined();
      }
    }
  });

  it("has no cycles", () => {
    expect(hasCycle(SKILL_DAG)).toBe(false);
  });

  it("a root skill (no prerequisites) is always unlocked", () => {
    expect(isUnlocked("number_sense.count", new Set())).toBe(true);
  });

  it("a skill is locked until all prerequisites are mastered", () => {
    expect(isUnlocked("fluency.add_within_20", new Set())).toBe(false);
    expect(isUnlocked("fluency.add_within_20", new Set(["fluency.make_ten"]))).toBe(true);
  });

  it("prerequisitesOf returns the declared prerequisites", () => {
    expect(prerequisitesOf("fluency.make_ten")).toEqual(["number_sense.cardinality"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run mastery/dag.test.ts`
Expected: FAIL — cannot resolve `./dag`.

- [ ] **Step 3: Create `mastery/dag.ts`**

```ts
import type { SkillId } from "../core/types";

export interface SkillNode {
  id: SkillId;
  label: string;
  prerequisites: SkillId[];
  gateway?: boolean;
}

export const SKILL_DAG: Record<SkillId, SkillNode> = {
  "number_sense.count": { id: "number_sense.count", label: "Counting & cardinality", prerequisites: [], gateway: true },
  "number_sense.cardinality": { id: "number_sense.cardinality", label: "Cardinality", prerequisites: ["number_sense.count"] },
  "number_sense.compare": { id: "number_sense.compare", label: "Compare quantities", prerequisites: ["number_sense.cardinality"] },
  "fluency.make_ten": { id: "fluency.make_ten", label: "Make ten", prerequisites: ["number_sense.cardinality"] },
  "fluency.add_within_20": { id: "fluency.add_within_20", label: "Add within 20", prerequisites: ["fluency.make_ten"], gateway: true },
  "place_value.teen": { id: "place_value.teen", label: "Teen numbers as ten + ones", prerequisites: ["number_sense.cardinality"] },
  "place_value.two_digit": { id: "place_value.two_digit", label: "Two-digit place value", prerequisites: ["place_value.teen"], gateway: true },
  "equality.relation": { id: "equality.relation", label: "Equal sign as a relation", prerequisites: ["fluency.add_within_20"], gateway: true },
};

export function prerequisitesOf(id: SkillId): SkillId[] {
  return SKILL_DAG[id]?.prerequisites ?? [];
}

export function isUnlocked(id: SkillId, masteredIds: ReadonlySet<SkillId>): boolean {
  return prerequisitesOf(id).every((p) => masteredIds.has(p));
}

export function hasCycle(dag: Record<SkillId, SkillNode>): boolean {
  const visiting = new Set<SkillId>();
  const done = new Set<SkillId>();

  function visit(id: SkillId): boolean {
    if (done.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    for (const pre of dag[id]?.prerequisites ?? []) {
      if (visit(pre)) return true;
    }
    visiting.delete(id);
    done.add(id);
    return false;
  }

  return Object.keys(dag).some((id) => visit(id));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run mastery/dag.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add mastery/dag.ts mastery/dag.test.ts
git commit -m "feat(mastery): K-2 skill DAG with prerequisite and cycle checks"
```

---

### Task 7: Bayesian Knowledge Tracing

**Files:**
- Create: `mastery/bkt.ts`
- Test: `mastery/bkt.test.ts`

- [ ] **Step 1: Write the failing test `mastery/bkt.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { initBkt, updateBkt, isMastered, type BktState } from "./bkt";
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";

describe("BKT", () => {
  it("init uses the prior", () => {
    expect(initBkt().pKnown).toBeCloseTo(BKT_DEFAULTS.pInit, 10);
  });

  it("a correct answer raises pKnown", () => {
    const before = initBkt();
    const after = updateBkt(before, true);
    expect(after.pKnown).toBeGreaterThan(before.pKnown);
  });

  it("an incorrect answer lowers the knowledge estimate relative to a correct one", () => {
    const start = initBkt();
    const afterRight = updateBkt(start, true);
    const afterWrong = updateBkt(start, false);
    expect(afterWrong.pKnown).toBeLessThan(afterRight.pKnown);
  });

  it("repeated correct answers cross the mastery threshold", () => {
    let state: BktState = initBkt();
    for (let i = 0; i < 25; i++) state = updateBkt(state, true);
    expect(isMastered(state)).toBe(true);
    expect(state.pKnown).toBeGreaterThanOrEqual(MASTERY_THRESHOLD);
  });

  it("pKnown stays within [0,1]", () => {
    let state = initBkt();
    for (const correct of [true, false, true, true, false]) {
      state = updateBkt(state, correct);
      expect(state.pKnown).toBeGreaterThanOrEqual(0);
      expect(state.pKnown).toBeLessThanOrEqual(1);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run mastery/bkt.test.ts`
Expected: FAIL — cannot resolve `./bkt`.

- [ ] **Step 3: Create `mastery/bkt.ts`**

```ts
import { BKT_DEFAULTS, MASTERY_THRESHOLD } from "../core/constants";

export interface BktParams {
  pInit: number;
  pTransit: number;
  pSlip: number;
  pGuess: number;
}

export interface BktState {
  pKnown: number;
}

export function initBkt(params: BktParams = BKT_DEFAULTS): BktState {
  return { pKnown: params.pInit };
}

export function updateBkt(state: BktState, correct: boolean, params: BktParams = BKT_DEFAULTS): BktState {
  const { pSlip, pGuess, pTransit } = params;
  const p = state.pKnown;

  const numerator = correct ? p * (1 - pSlip) : p * pSlip;
  const denominator = correct
    ? p * (1 - pSlip) + (1 - p) * pGuess
    : p * pSlip + (1 - p) * (1 - pGuess);

  const posterior = denominator === 0 ? p : numerator / denominator;
  const pKnownNext = posterior + (1 - posterior) * pTransit;

  return { pKnown: Math.min(1, Math.max(0, pKnownNext)) };
}

export function isMastered(state: BktState, threshold = MASTERY_THRESHOLD): boolean {
  return state.pKnown >= threshold;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run mastery/bkt.test.ts`
Expected: PASS — 5 tests.

- [ ] **Step 5: Commit**

```bash
git add mastery/bkt.ts mastery/bkt.test.ts
git commit -m "feat(mastery): Bayesian Knowledge Tracing update and mastery check"
```

---

### Task 8: Item selection

**Files:**
- Create: `mastery/select.ts`
- Test: `mastery/select.test.ts`

- [ ] **Step 1: Write the failing test `mastery/select.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { predictSuccess, selectNextItem, type MasteryState } from "./select";
import type { Activity } from "../core/types";

const item = (id: string, skill: string): Activity => ({
  id,
  type: "make_ten",
  addend: 5,
  skills: [skill],
  cpa: "concrete",
  promptAudio: "a",
});

describe("item selection", () => {
  it("predictSuccess increases with pKnown", () => {
    const low = predictSuccess({ pKnown: 0.1 });
    const high = predictSuccess({ pKnown: 0.9 });
    expect(high).toBeGreaterThan(low);
  });

  it("returns null when there are no candidates", () => {
    expect(selectNextItem([], {})).toBeNull();
  });

  it("picks the item whose predicted success is closest to the band midpoint (0.8)", () => {
    const candidates = [item("easy", "s_easy"), item("target", "s_target"), item("hard", "s_hard")];
    // pKnown chosen so predicted success is ~0.99 / ~0.80 / ~0.30
    const mastery: MasteryState = {
      s_easy: { pKnown: 0.99 },
      s_target: { pKnown: 0.857 },
      s_hard: { pKnown: 0.15 },
    };
    const chosen = selectNextItem(candidates, mastery);
    expect(chosen?.id).toBe("target");
  });

  it("uses the BKT prior for skills with no recorded state", () => {
    const chosen = selectNextItem([item("x", "unseen")], {});
    expect(chosen?.id).toBe("x");
  });
});
```

> The `s_target` pKnown of 0.857 yields predicted success `0.857*(1-0.1) + 0.143*0.2 ≈ 0.80`, the band midpoint.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run mastery/select.test.ts`
Expected: FAIL — cannot resolve `./select`.

- [ ] **Step 3: Create `mastery/select.ts`**

```ts
import type { Activity, SkillId } from "../core/types";
import { BKT_DEFAULTS, SUCCESS_BAND } from "../core/constants";
import type { BktParams, BktState } from "./bkt";

export type MasteryState = Record<SkillId, BktState>;

export function predictSuccess(state: BktState, params: BktParams = BKT_DEFAULTS): number {
  return state.pKnown * (1 - params.pSlip) + (1 - state.pKnown) * params.pGuess;
}

export function selectNextItem(
  candidates: Activity[],
  mastery: MasteryState,
  params: BktParams = BKT_DEFAULTS,
): Activity | null {
  if (candidates.length === 0) return null;
  const target = (SUCCESS_BAND.min + SUCCESS_BAND.max) / 2;

  let best: Activity | null = null;
  let bestDist = Infinity;
  for (const candidate of candidates) {
    const preds = candidate.skills.map((s) =>
      predictSuccess(mastery[s] ?? { pKnown: params.pInit }, params),
    );
    const mean = preds.reduce((a, b) => a + b, 0) / preds.length;
    const dist = Math.abs(mean - target);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run mastery/select.test.ts`
Expected: PASS — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add mastery/select.ts mastery/select.test.ts
git commit -m "feat(mastery): item selection targeting the desirable-difficulty band"
```

---

### Task 9: SM-2 fact scheduler

**Files:**
- Create: `mastery/facts.ts`
- Test: `mastery/facts.test.ts`

- [ ] **Step 1: Write the failing test `mastery/facts.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { initFact, reviewFact, dueFacts } from "./facts";
import { SM2_DEFAULTS } from "../core/constants";

const T0 = 1_000_000_000_000;
const DAY = 86_400_000;

describe("SM-2 fact scheduler", () => {
  it("init makes a fact due immediately at the initial ease", () => {
    const f = initFact("fact:7+6", T0);
    expect(f.dueAt).toBe(T0);
    expect(f.ease).toBe(SM2_DEFAULTS.initialEase);
    expect(f.repetitions).toBe(0);
  });

  it("first good review schedules one day out", () => {
    const f = reviewFact(initFact("f", T0), 5, T0);
    expect(f.repetitions).toBe(1);
    expect(f.intervalDays).toBe(1);
    expect(f.dueAt).toBe(T0 + 1 * DAY);
  });

  it("second good review schedules six days out", () => {
    let f = reviewFact(initFact("f", T0), 5, T0);
    f = reviewFact(f, 5, f.dueAt);
    expect(f.repetitions).toBe(2);
    expect(f.intervalDays).toBe(6);
  });

  it("third good review multiplies the interval by ease", () => {
    let f = reviewFact(initFact("f", T0), 5, T0);
    f = reviewFact(f, 5, f.dueAt);
    const beforeEase = f.ease;
    f = reviewFact(f, 5, f.dueAt);
    expect(f.intervalDays).toBe(Math.round(6 * beforeEase));
  });

  it("a lapse (grade < 3) resets repetitions and shortens the interval", () => {
    let f = reviewFact(initFact("f", T0), 5, T0);
    f = reviewFact(f, 5, f.dueAt);
    f = reviewFact(f, 1, f.dueAt);
    expect(f.repetitions).toBe(0);
    expect(f.intervalDays).toBe(SM2_DEFAULTS.firstIntervalDays);
  });

  it("ease never drops below the floor", () => {
    let f = initFact("f", T0);
    for (let i = 0; i < 10; i++) f = reviewFact(f, 0, f.dueAt);
    expect(f.ease).toBeGreaterThanOrEqual(SM2_DEFAULTS.minEase);
  });

  it("dueFacts returns only facts due at or before now", () => {
    const due = initFact("due", T0);
    const later = reviewFact(initFact("later", T0), 5, T0); // due T0 + 1 day
    expect(dueFacts([due, later], T0).map((f) => f.factId)).toEqual(["due"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run mastery/facts.test.ts`
Expected: FAIL — cannot resolve `./facts`.

- [ ] **Step 3: Create `mastery/facts.ts`**

```ts
import { SM2_DEFAULTS } from "../core/constants";

const DAY = 86_400_000;

export interface FactState {
  factId: string;
  repetitions: number;
  intervalDays: number;
  ease: number;
  dueAt: number;
}

export function initFact(factId: string, now: number): FactState {
  return {
    factId,
    repetitions: 0,
    intervalDays: 0,
    ease: SM2_DEFAULTS.initialEase,
    dueAt: now,
  };
}

// grade is the SM-2 quality of recall, 0..5. Below 3 is a lapse.
export function reviewFact(state: FactState, grade: number, now: number): FactState {
  let { repetitions, intervalDays, ease } = state;

  if (grade < 3) {
    repetitions = 0;
    intervalDays = SM2_DEFAULTS.firstIntervalDays;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = SM2_DEFAULTS.firstIntervalDays;
    else if (repetitions === 2) intervalDays = SM2_DEFAULTS.secondIntervalDays;
    else intervalDays = Math.round(intervalDays * ease);

    ease = ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));
    ease = Math.max(SM2_DEFAULTS.minEase, ease);
  }

  return { ...state, repetitions, intervalDays, ease, dueAt: now + intervalDays * DAY };
}

export function dueFacts(states: FactState[], now: number): FactState[] {
  return states.filter((s) => s.dueAt <= now);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run mastery/facts.test.ts`
Expected: PASS — 7 tests.

- [ ] **Step 5: Commit**

```bash
git add mastery/facts.ts mastery/facts.test.ts
git commit -m "feat(mastery): SM-2 spaced-repetition scheduler for fact fluency"
```

---

### Task 10: IndexedDB persistence

**Files:**
- Create: `persistence/db.ts`
- Test: `persistence/db.test.ts`

- [ ] **Step 1: Write the failing test `persistence/db.test.ts`**

```ts
import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import {
  openWonderlingsDB,
  putMastery,
  getMastery,
  putFact,
  getAllFacts,
  putSetting,
  getSetting,
} from "./db";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/db", () => {
  it("round-trips a mastery record", async () => {
    const db = await openWonderlingsDB();
    await putMastery(db, "fluency.make_ten", { pKnown: 0.42 });
    const got = await getMastery(db, "fluency.make_ten");
    expect(got).toEqual({ skill: "fluency.make_ten", pKnown: 0.42 });
    db.close();
  });

  it("stores and lists facts", async () => {
    const db = await openWonderlingsDB();
    await putFact(db, { factId: "fact:7+6", repetitions: 1, intervalDays: 1, ease: 2.5, dueAt: 0 });
    const all = await getAllFacts(db);
    expect(all).toHaveLength(1);
    expect(all[0].factId).toBe("fact:7+6");
    db.close();
  });

  it("stores settings under an explicit key", async () => {
    const db = await openWonderlingsDB();
    await putSetting(db, "calmMode", true);
    expect(await getSetting(db, "calmMode")).toBe(true);
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run persistence/db.test.ts`
Expected: FAIL — cannot resolve `./db`.

- [ ] **Step 3: Create `persistence/db.ts`**

```ts
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { SkillId } from "../core/types";
import type { BktState } from "../mastery/bkt";
import type { FactState } from "../mastery/facts";

export interface WonderlingsDB extends DBSchema {
  mastery: { key: SkillId; value: { skill: SkillId } & BktState };
  facts: { key: string; value: FactState };
  settings: { key: string; value: unknown };
  collection: { key: string; value: { id: string; unlockedAt: number } };
}

const DB_NAME = "mathlings";
const DB_VERSION = 1;

export function openWonderlingsDB(): Promise<IDBPDatabase<WonderlingsDB>> {
  return openDB<WonderlingsDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore("mastery", { keyPath: "skill" });
      db.createObjectStore("facts", { keyPath: "factId" });
      db.createObjectStore("settings");
      db.createObjectStore("collection", { keyPath: "id" });
    },
  });
}

export async function putMastery(db: IDBPDatabase<WonderlingsDB>, skill: SkillId, state: BktState): Promise<void> {
  await db.put("mastery", { skill, ...state });
}

export function getMastery(db: IDBPDatabase<WonderlingsDB>, skill: SkillId) {
  return db.get("mastery", skill);
}

export async function putFact(db: IDBPDatabase<WonderlingsDB>, fact: FactState): Promise<void> {
  await db.put("facts", fact);
}

export function getAllFacts(db: IDBPDatabase<WonderlingsDB>): Promise<FactState[]> {
  return db.getAll("facts");
}

export async function putSetting(db: IDBPDatabase<WonderlingsDB>, key: string, value: unknown): Promise<void> {
  await db.put("settings", value, key);
}

export function getSetting(db: IDBPDatabase<WonderlingsDB>, key: string) {
  return db.get("settings", key);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run persistence/db.test.ts`
Expected: PASS — 3 tests.

- [ ] **Step 5: Commit**

```bash
git add persistence/db.ts persistence/db.test.ts
git commit -m "feat(persistence): IndexedDB store for mastery, facts, settings, collection"
```

---

### Task 11: Export / restore

**Files:**
- Create: `persistence/transfer.ts`
- Test: `persistence/transfer.test.ts`

- [ ] **Step 1: Write the failing test `persistence/transfer.test.ts`**

```ts
import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, putMastery, putFact, getMastery } from "./db";
import { exportSnapshot, importSnapshot } from "./transfer";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("persistence/transfer", () => {
  it("exports then restores state into a fresh database", async () => {
    const db1 = await openWonderlingsDB();
    await putMastery(db1, "fluency.make_ten", { pKnown: 0.6 });
    await putFact(db1, { factId: "fact:7+6", repetitions: 2, intervalDays: 6, ease: 2.6, dueAt: 123 });
    const snap = await exportSnapshot(db1);
    db1.close();

    await deleteDB("mathlings");
    const db2 = await openWonderlingsDB();
    await importSnapshot(db2, snap);

    expect(await getMastery(db2, "fluency.make_ten")).toEqual({ skill: "fluency.make_ten", pKnown: 0.6 });
    db2.close();
  });

  it("rejects an unsupported snapshot version", async () => {
    const db = await openWonderlingsDB();
    await expect(importSnapshot(db, { version: 2 } as never)).rejects.toThrow(/version/);
    db.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run persistence/transfer.test.ts`
Expected: FAIL — cannot resolve `./transfer`.

- [ ] **Step 3: Create `persistence/transfer.ts`**

```ts
import type { IDBPDatabase } from "idb";
import type { WonderlingsDB } from "./db";

export interface Snapshot {
  version: 1;
  mastery: WonderlingsDB["mastery"]["value"][];
  facts: WonderlingsDB["facts"]["value"][];
  collection: WonderlingsDB["collection"]["value"][];
}

export async function exportSnapshot(db: IDBPDatabase<WonderlingsDB>): Promise<Snapshot> {
  return {
    version: 1,
    mastery: await db.getAll("mastery"),
    facts: await db.getAll("facts"),
    collection: await db.getAll("collection"),
  };
}

export async function importSnapshot(db: IDBPDatabase<WonderlingsDB>, snap: Snapshot): Promise<void> {
  if (snap.version !== 1) throw new Error(`Unsupported snapshot version: ${(snap as { version: number }).version}`);
  const tx = db.transaction(["mastery", "facts", "collection"], "readwrite");
  await Promise.all([
    ...snap.mastery.map((m) => tx.objectStore("mastery").put(m)),
    ...snap.facts.map((f) => tx.objectStore("facts").put(f)),
    ...snap.collection.map((c) => tx.objectStore("collection").put(c)),
    tx.done,
  ]);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run persistence/transfer.test.ts`
Expected: PASS — 2 tests.

- [ ] **Step 5: Commit**

```bash
git add persistence/transfer.ts persistence/transfer.test.ts
git commit -m "feat(persistence): JSON snapshot export and restore"
```

---

### Task 12: Engine integration smoke test

**Files:**
- Create: `core/engine.test.ts`

This task adds no new source — it proves the domains compose into a working engine and enforces the cross-domain invariant that **every skill referenced by content exists in the skill DAG**.

- [ ] **Step 1: Write the failing test `core/engine.test.ts`**

```ts
import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { CONTENT } from "../content/index";
import { SKILL_DAG } from "../mastery/dag";
import { initBkt, updateBkt, isMastered } from "../mastery/bkt";
import { selectNextItem, type MasteryState } from "../mastery/select";
import { openWonderlingsDB, putMastery, getMastery } from "../persistence/db";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("engine integration", () => {
  it("every skill referenced by content exists in the skill DAG", () => {
    const missing: string[] = [];
    for (const item of CONTENT) {
      for (const skill of item.skills) {
        if (!SKILL_DAG[skill]) missing.push(`${item.id} -> ${skill}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("a session of correct answers masters a skill and survives a reload", async () => {
    const skill = "fluency.make_ten";
    const candidates = CONTENT.filter((c) => c.skills.includes(skill));
    expect(candidates.length).toBeGreaterThan(0);

    let mastery: MasteryState = { [skill]: initBkt() };

    // Simulate answering correctly until mastered (cap iterations to avoid an infinite loop).
    for (let i = 0; i < 50 && !isMastered(mastery[skill]); i++) {
      const next = selectNextItem(candidates, mastery);
      expect(next).not.toBeNull();
      mastery = { ...mastery, [skill]: updateBkt(mastery[skill], true) };
    }
    expect(isMastered(mastery[skill])).toBe(true);

    const db1 = await openWonderlingsDB();
    await putMastery(db1, skill, mastery[skill]);
    db1.close();

    const db2 = await openWonderlingsDB();
    const reloaded = await getMastery(db2, skill);
    expect(reloaded?.pKnown).toBeCloseTo(mastery[skill].pKnown, 10);
    db2.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails (or surfaces a real invariant violation)**

Run: `npx vitest run core/engine.test.ts`
Expected: FAIL initially because the file is new and imports must resolve; if the skill-coverage assertion fails, fix the offending generator's `skills` or add the node to `SKILL_DAG` — do not weaken the test.

- [ ] **Step 3: Make it pass**

No new code is expected if Tasks 4–10 are correct. If the cross-domain invariant fails, reconcile content skill ids with `SKILL_DAG` (every id used in `content/generators.ts` must be a node in `mastery/dag.ts`).

- [ ] **Step 4: Run the full suite**

Run: `npm test`
Expected: PASS — all suites green.

- [ ] **Step 5: Typecheck**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add core/engine.test.ts
git commit -m "test(core): headless engine integration + content/DAG invariant"
```

---

### Task 13: Domain READMEs + milestone close

**Files:**
- Create: `core/README.md`
- Create: `content/README.md`
- Create: `mastery/README.md`
- Create: `persistence/README.md`

- [ ] **Step 1: Create `core/README.md`**

```markdown
# core

Shared types and constants. No dependencies on other domains.

- `types.ts` — `Activity` discriminated union, `SkillId`, `Op`, `Expr`, `CpaLevel`.
- `constants.ts` — mastery threshold, success band, BKT and SM-2 defaults.
- `engine.test.ts` — cross-domain integration test (composes content + mastery + persistence).
```

- [ ] **Step 2: Create `content/README.md`**

```markdown
# content

The curriculum as typed data.

- `schema.ts` — Zod schema for `Activity`, with a compile-time consistency check against `core/types`.
- `generators.ts` — programmatic item families (ten-frame, make-ten, fact recall, base-ten, balance).
- `index.ts` — assembled `CONTENT` set + `validateContent` (schema + id uniqueness).

Depends on: `core`.
```

- [ ] **Step 3: Create `mastery/README.md`**

```markdown
# mastery

Adaptive progression.

- `dag.ts` — K-2 skill graph, prerequisites, unlock and cycle checks.
- `bkt.ts` — Bayesian Knowledge Tracing per skill.
- `select.ts` — next-item selection targeting ~80% predicted success.
- `facts.ts` — SM-2 spaced-repetition scheduler for fact fluency.

Depends on: `core`.
```

- [ ] **Step 4: Create `persistence/README.md`**

```markdown
# persistence

Local-first storage. No accounts, no PII.

- `db.ts` — IndexedDB (`idb`) stores: mastery, facts, settings, collection.
- `transfer.ts` — JSON snapshot export / restore (the backup path in the absence of accounts).

Depends on: `core`, `mastery` (types only).
```

- [ ] **Step 5: Final milestone verification**

Run: `npm test && npm run typecheck && npm run build`
Expected: tests pass, no type errors, production build succeeds.

- [ ] **Step 6: Commit**

```bash
git add core/README.md content/README.md mastery/README.md persistence/README.md
git commit -m "docs: domain READMEs; close Milestone 1 (headless foundation)"
```

---

## Self-Review

**1. Spec coverage (M1 portions):**
- §7 content model (discriminated union, Zod, generators) → Tasks 2–5. ✓
- §8 mastery (skill DAG, BKT, item selection at ~80%, SM-2 fact scheduler, gateway nodes) → Tasks 6–9. ✓ (Diagnostic-feedback *delivery* is a rendering concern → M2; the `misconceptionTags` data field is carried now in `core/types` + schema.)
- §14 persistence (local-first IndexedDB, export/restore) → Tasks 10–11. ✓
- §16 structure (domain-driven flat, READMEs) → Tasks 1, 13. ✓
- §18 testing (Vitest unit, content validation, pedagogy invariant "skills ⊆ DAG", integration) → every task + Task 12. ✓
- Deferred to later milestones (correctly out of M1 scope): rendering, manipulatives, ActivityPlayer, audio, a11y, parental gate, PixiJS, Playwright/axe, the no-timer Playwright assertion (the data model already has no time-limit field, so the invariant holds by construction in M1).

**2. Placeholder scan:** No "TBD"/"TODO"/"handle edge cases". Every code step shows complete code; every run step shows the exact command and expected result. The only forward-looking note (pin exact versions post-install) is a concrete instruction, not a placeholder.

**3. Type consistency (checked across tasks):**
- `Activity` (Task 2) is the single type used by `schema.ts`, `generators.ts`, `index.ts`, `select.ts`, `engine.test.ts`. ✓
- `BktState { pKnown }` defined in `bkt.ts` (Task 7) and consumed unchanged by `select.ts` (Task 8), `db.ts` (Task 10), `transfer.ts` (Task 11), `engine.test.ts` (Task 12). ✓
- `FactState` defined in `facts.ts` (Task 9), consumed by `db.ts` and `transfer.ts`. ✓
- `WonderlingsDB` (Task 10) drives `Snapshot` (Task 11). ✓
- Mastery store value is `{ skill } & BktState` everywhere (`putMastery`, `getMastery`, tests assert `{ skill, pKnown }`). ✓
- Function names stable across tasks: `openWonderlingsDB`, `putMastery`/`getMastery`, `putFact`/`getAllFacts`, `exportSnapshot`/`importSnapshot`, `initBkt`/`updateBkt`/`isMastered`, `selectNextItem`/`predictSuccess`, `initFact`/`reviewFact`/`dueFacts`. ✓

No issues found.

---

## Milestone handoff

On M1 completion the next plan is **M2 — First playable slice** (`ActivityPlayer` + renderer registry + interaction kernel + `TenFrame` in PixiJS + minimal shell wired to this engine). Re-enter `writing-plans` for M2 once M1 is green.
