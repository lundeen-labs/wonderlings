# Wonderlings — Design Spec

- **Date:** 2026-05-28
- **Status:** Design approved. Pending implementation plan (next step: `writing-plans`).
- **Author:** Brainstormed via `superpowers:brainstorming`, grounded in four research reports (see §20).

---

## 1. Product summary

Wonderlings is a **free, no-accounts, web + tablet** Progressive Web App (PWA) that teaches **K-2 mathematics** by letting children *manipulate the concept itself* — ten-frames, number lines, base-ten blocks, and a balance scale — rather than drilling abstract symbols. An adaptive **mastery engine** sits underneath every activity, and a gentle layer of collectible creatures (the **Wonderlings**) provides reward without manipulation.

The product's wedge, identified in the competitive research (§20), is the **empty quadrant**: conceptual-depth leaders (DragonBox, Zearn, ST Math) are unengaging; engagement leaders (Prodigy, Boddle, SplashLearn) are conceptually shallow and use ethically questionable monetization. **No competitor owns depth + delight + kid-safe ethics simultaneously.** Wonderlings targets that intersection. The "free, no accounts, no ads, no data collection" stance is not a constraint — it is the #1 differentiator the research flagged, and the brand.

## 2. Goals & non-goals

### v1 goals

- Teach the **K-2 band** deeply: number sense, addition/subtraction fact fluency, two-digit place value, and equality-as-relation.
- Every concept is taught through a **direct-manipulation manipulative** (the math *is* the interaction), faded along a Concrete-Pictorial-Abstract (CPA) progression.
- An **adaptive mastery engine** selects the next item to keep predicted success in the 0.75–0.85 band and gates progression on mastery, never on coverage.
- **Pre-reader-first** UX: voice narration mandatory, icon-driven, no reliance on reading.
- **COPPA-clean by construction**: no accounts, no child Personally Identifiable Information (PII), no third-party ads/analytics/trackers, progress stored locally.
- Production-quality polish on web + tablet (the device class children actually use).

### v1 non-goals (deferred, with reasons)

| Deferred item | Target | Why deferred |
|---|---|---|
| Grades 3–5 (multiplication, fractions, decimals) | v2+ | Scope discipline; prove the engine on K-2 first. Grade 3 is the hardest band (two new systems at once) and deserves its own design pass. |
| Accounts / cloud sync | v1.1+ | Adds COPPA surface area and a backend. Local-first ships faster and keeps the data stance clean. |
| Parent insight dashboard | v1.1 | High-value (research gap #4) but depends on accumulated local data; build the learning loop first. |
| App Store / Google Play builds (Capacitor wrap) | post-v1 | Web ships review-free now; the same web build wraps into native later with no rewrite. |
| Multi-child / classroom / teacher licensing | v2+ | Requires accounts, rosters, FERPA review. Out of scope for a free local v1. |
| Monetization (flat family unlock) | post-v1 | Architecture stays monetization-ready; the free/local v1 is the wedge. |

## 3. Target users & context

- **Primary user:** a child aged ~5–8 (Kindergarten through Grade 2), often pre-reading or early-reading.
- **Secondary user:** a parent/guardian, who sets up the device, passes the parental gate, and (later) reads insight.
- **Device context:** tablet (iPad / Android tablet) is the dominant form factor for this age; desktop/laptop browser and Chromebook are also supported. Touch-first, with mouse as a fallback.
- **Usage pattern:** short sessions (~10–15 min for this age), frequently interrupted, often unsupervised mid-session. The app must be safe to hand to a child with no adult watching.

## 4. Pedagogical foundation

Sourced from `docs/research/curriculum.md` and `docs/research/engagement-ux.md`.

### 4.1 K-2 skill spine (Common Core State Standards for Mathematics, CCSS-M)

| Grade | Age | Headline skills |
|---|---|---|
| K | 5–6 | Count to 100; one-to-one correspondence + cardinality; compare quantities; add/subtract within 5; decompose ≤10; 11–19 as "ten and some ones" (place-value seed); name 2-D/3-D shapes. |
| 1 | 6–7 | Add/subtract within 20 (counting-on, make-ten); fluent within 10; two-digit place value ("ten as a unit"); equal sign as a *relation*; halves/fourths. |
| 2 | 7–8 | Fluent +/− within 20, all addition facts from memory; place value within 1000; +/− within 100 fluent; arrays (multiplication readiness). |

### 4.2 The four gateway skills (hard checkpoints)

Math is strictly vertical; an un-mastered prerequisite poisons everything downstream. v1 protects four gateways as hard gates:

1. **Number sense** — counting, cardinality, comparison, decomposition ≤10.
2. **Fact fluency** — make-ten strategy, +/− within 20, recall from memory (frees working memory for reasoning).
3. **Place value** — two-digit "ten as a unit," within 100.
4. **Equality** — `=` as a relation ("the same as"), *not* "the answer goes here." This single misconception is a documented algebra-readiness blocker and is mis-taught by most apps; owning it is a differentiator.

### 4.3 Pedagogical principles (every activity must honor)

- **CPA progression** — each concept opens **Concrete** (draggable manipulatives) → **Pictorial** → **Abstract** (symbols), faded with overlap, droppable back to concrete on demand.
- **Mastery learning** — model the curriculum as a fine-grained prerequisite graph; advance on demonstrated mastery, not coverage.
- **Spaced retrieval for fluency** — automaticity needs spacing, not mastery-gating; facts use a per-fact spaced-repetition scheduler.
- **Productive struggle** — graduated hints; never auto-solve on first hesitation; errors are information.
- **Diagnostic, specific feedback** — name the misconception ("you compared the wrong digit"), not just "wrong." **Process praise, never ability praise** (Dweck): praise effort/strategy, never "you're so smart."
- **Bind each concept to the model that embodies its structure** — ten-frame (subitizing/make-ten), number line (the unifying object across the whole K-5 arc), base-ten blocks (place value), balance scale (equality).
- **Engineer misconception failures** deliberately where useful (e.g., a balance that won't balance until both sides are equal).

## 5. Product approach (A+B)

**Concept-as-mechanic core (A) on top of an adaptive mastery engine (B), with a thin reward layer.**

- **A — concept-as-mechanic:** the interaction *is* the math. To show 13, the child builds it on a ten-frame or composes a ten-rod and three units; to solve `7 + 6`, the child drags counters to "make ten" then adds the rest. The manipulation teaches the structure; symbols are introduced only after the concrete model is fluent.
- **B — adaptive mastery engine:** under every activity, a skill graph tracks per-skill mastery and selects the next item at the right difficulty. Fact fluency runs on a separate spaced-repetition track.
- **Thin reward layer:** collectible **Wonderlings** (creatures) and customization act as a *currency sink*, plus non-contingent surprise delights. Deliberately thin to avoid the **overjustification effect** (extrinsic rewards collapsing intrinsic interest — more severe in children). **No timers, no punitive streaks, no leaderboards, no loot boxes / variable-ratio rewards.**

## 6. System architecture

```
┌──────────────────────────────────────────────────────────┐
│  App Shell  (React 19 + Tailwind v4 + Framer Motion)       │
│  routing · home/world-map · settings · parental gate · a11y│
└───────────────┬──────────────────────────┬────────────────┘
                │                           │
     ┌──────────▼──────────┐    ┌───────────▼────────────┐
     │  Activity Player     │    │  Mastery Engine         │
     │  <ActivityPlayer>    │◄───┤  skill DAG · BKT        │
     │  renderer registry   │    │  item selection (~80%)  │
     │  interaction kernel  │───►│  fact scheduler (SM-2)  │
     └──────────┬──────────┘    └───────────┬────────────┘
                │                            │
     ┌──────────▼──────────┐     ┌───────────▼───────────┐
     │  Manipulatives       │     │  Persistence          │
     │  PixiJS v8 (canvas)  │     │  local-first IndexedDB │
     │  + DOM/SVG + Framer  │     │  export/restore, no PII│
     │  Howler.js audio     │     └───────────────────────┘
     └──────────┬──────────┘
                │
     ┌──────────▼──────────┐
     │  Content (typed data)│
     │  activity JSON + Zod │
     └─────────────────────┘
```

- **App shell** — routes: home/world-map, activity, parent area (behind gate), settings. Framer Motion handles shell-level transitions only (not in-activity animation).
- **Activity Player** — a single `<ActivityPlayer>` component drives every activity. A **renderer registry** maps activity `type` → renderer component. A shared **interaction kernel** provides drag/snap/hit-test, graduated hints, and a feedback bus that every renderer reuses. Each renderer chooses its backend behind one interface: **PixiJS** for dense/animated manipulative scenes, **DOM/SVG + Framer Motion** for simple ones.
- **Manipulatives** — reusable, CPA-aware concept objects (§9).
- **Mastery engine** — skill graph + per-skill mastery + item selection + fact scheduler (§8).
- **Content** — every activity is typed data, Zod-validated at build and load (§7).
- **Persistence** — local-first IndexedDB; export/restore (§14).

The seam between the DOM app shell and the GPU/canvas activity surface is deliberate: each tool does what it is best at, and a renderer can be swapped (Pixi ↔ DOM) without touching content or the engine.

## 7. Content model (the scaling moat)

Every activity is a **discriminated union on `type`**, declarative only (parameters, no embedded logic):

```ts
type SkillId = string; // node id in the skill DAG
type Op = "+" | "-";
type AudioRef = string; // id into the Howler sprite manifest
type CpaLevel = "concrete" | "pictorial" | "abstract";

interface ActivityBase {
  id: string;
  skills: SkillId[];          // every item is tagged with the skill(s) it exercises
  cpa: CpaLevel;
  promptAudio: AudioRef;      // mandatory: pre-readers
  misconceptionTags?: string[]; // drives diagnostic feedback
}

type Activity =
  | (ActivityBase & { type: "ten_frame_build";  target: number; frames: 1 | 2 })
  | (ActivityBase & { type: "number_line_jump";  start: number; target: number; step?: number })
  | (ActivityBase & { type: "make_ten";          addend: number })
  | (ActivityBase & { type: "base_ten_compose";  value: number })          // place value
  | (ActivityBase & { type: "balance_equation";  left: Expr; right: Expr; missing: "left" | "right" })
  | (ActivityBase & { type: "compare_quantity";  a: number; b: number })
  | (ActivityBase & { type: "fact_recall";       fact: [number, Op, number] }); // fluency, SM-2 scheduled
```

- **Adding a new activity kind = add one union variant + register one renderer.** No engine changes.
- **Zod schemas** mirror the union and validate content at build time (fails the build on bad content) and at load time.
- **Generators** parameterize item families (e.g., all make-ten facts, all two-digit compositions ≤100) so authoring ~150–200 items is a handful of generators plus a few hand-authored specials — activity #200 is a data row, not a sprint.
- Content lives in the `content/` domain as typed modules; audio is referenced by sprite id, never inlined.

## 8. Mastery engine

- **Skill DAG (Directed Acyclic Graph):** nodes are fine-grained skills; edges are prerequisites. The four gateways (§4.2) are hard gates — a child cannot enter a gated region until its prerequisites are mastered.
- **Per-skill mastery — Bayesian Knowledge Tracing (BKT):** maintain P(known) per skill, updated on each response with the standard BKT parameters (P(init), P(transit), P(slip), P(guess)). A skill is "mastered" when P(known) exceeds a threshold (default 0.95). A simpler decay-weighted accuracy estimator is the fallback if BKT tuning proves unstable on sparse local data.
- **Item selection:** among unlocked, non-mastered skills, pick the next item whose *predicted* success is in [0.75, 0.85] (desirable difficulty — hard enough to learn, easy enough to stay motivated).
- **Fact fluency — SM-2 (SuperMemo-2) per fact:** each arithmetic fact is a separate spaced-repetition item with its own interval/ease; due facts surface in `fact_recall` activities. Fluency is *scheduled*, not mastery-gated, because automaticity is a spacing problem.
- **Diagnostic feedback:** on a wrong answer, match `misconceptionTags` to a specific spoken/visual correction and drop back to a more concrete CPA level; never auto-solve on the first attempt (graduated hints instead).

## 9. Manipulatives catalog (v1)

Each is a reusable component with concrete/pictorial/abstract states, keyboard + pointer input, and reduce-motion-aware animation.

| Manipulative | Teaches | Backend |
|---|---|---|
| `TenFrame` | subitizing, decomposition ≤10, make-ten | PixiJS (drag counters, snap to cells) |
| `NumberLine` | counting-on, +/−, comparison; the unifying object | PixiJS (drag/jump marker, tick snapping) |
| `BaseTenBlocks` | two-digit place value, "ten as a unit", regrouping | PixiJS (drag rods/units, group-of-ten snap) |
| `BalanceScale` | equality as a relation | PixiJS (physics-flavored tilt until equal) |
| `Counters` | one-to-one correspondence, cardinality | DOM/SVG + Framer (simple, accessible) |

## 10. Activity types (v1)

Mapped to the discriminated union (§7), covering the four gateways: `ten_frame_build`, `number_line_jump`, `make_ten`, `base_ten_compose`, `balance_equation`, `compare_quantity`, `fact_recall`. v1 targets 6–8 activity types and ~150–200 generated + authored items.

## 11. UX & accessibility (K-2)

Sourced from `docs/research/engagement-ux.md`.

- **Voice-first (mandatory):** every prompt has Howler audio; icons over words; a "read to me" affordance everywhere. The full golden path is completable by a non-reader.
- **Motor/attention:** touch targets ≥ 20mm; 2–3 primary choices on screen; one obvious action; sessions ~10–15 min with clean stop points.
- **Encouraging error handling:** "not yet" + retry, never a red-X or buzzer. Process praise only.
- **Accessibility:**
  - Typography: Atkinson Hyperlegible or Lexend, ≥ 18px, 1.5 line-height, off-white background.
  - **Never encode state by color alone** — always color + icon/shape. Web Content Accessibility Guidelines (WCAG) 4.5:1 contrast minimum.
  - Honor `prefers-reduced-motion` (gates PixiJS tweens to instant state changes).
  - Captions for all voiced audio; screen-reader and switch-access paths for core flows.
  - A **calm / low-stim mode** (reduced animation, muted palette, no surprise effects) for sensory-sensitive children.

## 12. Reward / meta layer

- **Wonderlings** are collectible creatures, each themed to a concept (e.g., a ten-frame creature, a number-line creature). Collecting and customizing them is the only persistent reward and acts as a **currency sink**.
- Currency ("stars") is earned for **effort and mastery**, not speed. No variable-ratio drops, no loot boxes.
- A light **world map** provides spatial cohesion (regions ≈ skill clusters) without a heavy narrative.
- **Explicitly excluded:** daily-streak guilt mechanics, countdown timers, competitive leaderboards, any child-reachable purchase.

## 13. Privacy & compliance

Sourced from `docs/research/engagement-ux.md` (web-verified May 2026).

- **No accounts, no child PII, zero third-party ads / analytics / trackers** — first-party only. COPPA-clean by construction (the 2025 COPPA rule is in force as of Apr 2026).
- **Parental gate** (a short math problem an adult solves) before: settings, export/restore, any external link, and any future purchase.
- Progress is 100% local; export/restore is user-initiated and produces a local JSON file — no server, no transmission.
- **Re-verify before any public launch** (flagged by research, not v1 blockers): exact COPPA verifiable-parental-consent method details if PII is ever added; per-country GDPR-K consent ages if distributed in the EU/UK; FERPA/state student-privacy law if the school path is ever pursued; current Apple "Kids" category and Google "Designed for Families / Teacher Approved" policy text at submission time.

## 14. Persistence

- **Local-first IndexedDB** via the `idb` library: mastery state (per-skill BKT params), fact-scheduler state (per-fact SM-2), collected Wonderlings, settings.
- **Export / restore:** one tap (behind the parental gate) writes/reads a JSON snapshot to the device — anonymous, no PII, the backup mechanism in the absence of accounts.
- **iOS Safari eviction:** iOS PWAs can have storage evicted after ~7 days idle. Mitigations: keep the stored payload tiny; prompt for export periodically; surface a clear "back up your Wonderlings" affordance. The eventual Capacitor iOS build uses native storage and removes eviction entirely. Web and Android tablets are unaffected.

## 15. Tech stack (pinned)

| Concern | Choice |
|---|---|
| Language | TypeScript (strict), ESM |
| UI framework | React 19 |
| Build/dev | Vite 7 |
| Styling | Tailwind v4 |
| Shell animation | Framer Motion |
| Activity canvas | PixiJS v8 (`@pixi/react` v8 — requires React 19) |
| Audio | Howler.js (audio sprites for narration) |
| Local storage | `idb` (IndexedDB) |
| Validation | Zod (content schemas) |
| Unit tests | Vitest |
| E2E tests | Playwright + `@axe-core/playwright` |
| Native wrap (later) | Capacitor |

Exact patch versions are pinned at scaffold time per the version-pinning standard; PixiJS v8 + `@pixi/react` v8 are the floor (v8 is the React-19-compatible line).

## 16. Project structure (domain-driven flat, ≤ 2 levels)

```
Applications/Wonderlings/
  shell/          entry, routing, home/world-map, settings, parental gate
  player/         ActivityPlayer, renderer registry, interaction kernel, feedback bus
  manipulatives/  TenFrame, NumberLine, BaseTenBlocks, BalanceScale, Counters (Pixi + DOM)
  mastery/        skill DAG, BKT, item selection, SM-2 fact scheduler
  content/        typed activity defs + Zod schemas + generators
  audio/          Howler setup, sprite manifest, narration assets
  persistence/    IndexedDB (idb), export/restore
  a11y/           tokens, fonts, reduce-motion, captions, calm mode
  core/           shared types (SkillId, Activity union), constants
  docs/           this spec, research, BLUEPRINT.md
```

Each domain directory carries a `README.md` stating its purpose, public interface, and dependencies. No `utils/` catch-all — shared code lives in `core/`.

## 17. Error handling

- **Content load failure** → render a safe fallback activity; log locally (no transmission).
- **WebGL unavailable** → renderer registry falls back to the DOM/SVG backend for that activity type.
- **IndexedDB unavailable / evicted** → run an in-memory session and surface an "export your progress" prompt (the iOS-Safari case).
- **Audio autoplay blocked** → unlock on first tap; show visual instructions until audio is available.

## 18. Testing strategy (tests are the quality gate)

- **Vitest unit:** BKT update math, item-selection difficulty bounds, SM-2 interval/ease progression, content generators, Zod accept/reject cases.
- **Content validation (build-failing):** every activity passes Zod + invariants — referenced skill exists in the DAG, audio refs resolve in the sprite manifest, accepted-answer spec is well-formed.
- **Pedagogy invariants:** gateway gates enforced; no item exercises a skill while that skill's prerequisites are still unknown; **no-timer invariant** — no activity may declare a hard time limit.
- **Playwright E2E:** the pre-reader audio-only golden path completes an activity by drag; the parental gate blocks a child; export → restore round-trips progress exactly; `prefers-reduced-motion` disables PixiJS tweens.
- **Accessibility:** `@axe-core/playwright` on every screen, plus contrast and touch-target-size assertions.

## 19. Open decisions deferred to later versions

- **Parent insight dashboard** (v1.1): what to surface (diagnosis + a screen-free suggested action, per research gap #4) once local data accumulates.
- **Monetization** (post-v1): a single flat, parent-purchased family unlock behind the parental gate — no child-directed upsell. Architecture is already monetization-ready.
- **Grade 3–5 bands** (v2+): multiplication/division and fractions each warrant their own concept-as-mechanic design pass; the number line carries forward as the unifying model.
- **Standards remapping** (when scaling): CCSS-M is the backbone, but Texas/Florida/Virginia sequence differently — keep skills as remappable modules.

## 20. References (research, in `docs/research/`)

- `curriculum.md` — K-5 CCSS-M skill spine, learning progressions, gateway skills, evidence-based pedagogy.
- `competitors.md` — 18 K-5 math products profiled; the depth-vs-engagement gap and ranked opportunities.
- `engagement-ux.md` — gamification that works vs. backfires, age-band UX, accessibility, COPPA/store-policy compliance.
- `tech-stack.md` — stack comparison and the data-driven content architecture rationale.
