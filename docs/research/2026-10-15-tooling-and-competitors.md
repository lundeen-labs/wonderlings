# Wonderlings: tooling, pipelines and competitor landscape (2026-10-15)

Interactive version, which ranks all 93 items with adjustable weights:
`notebooks/research_landscape.py` (served with `marimo run --port 2730`). Data:
`docs/research/2026-10-15-landscape.json`.

## Introduction

**Problem.** Which tools, pipelines and competitor ideas would most improve Wonderlings next, and
which ones would break its promises (no accounts, no data collection, no timers, no streaks, voice
first, accessibility first)?

**Context.** There were four research strands: competitors, kids-game design and regulation, web
tooling, and Godot plus content pipelines. Each strand had an adversarial verifier that checked its
riskiest claims against primary sources. The verifiers rejected 25 claims and added 16 items the
researchers had missed. Every rejected claim's correction is stored on its row in the dataset.

**Objective.** Produce a ranked and evidence-checked list of what to adopt, trial or avoid.

## Body

### Data

There are 93 items: 38 adopt, 29 trial, 20 avoid and 6 already in the repo. Each item has an impact
score from 1 to 5, an effort size (S, M or L), its cost, its privacy risk and the sources cited.
Star ratings, prices and vendor efficacy claims come from App Store pages and aggregators fetched on
2026-10-15. They vary by region.

### Key findings

1. **The highest-value gap is real-browser testing.** Add a Playwright and `@axe-core/playwright`
   suite (drag, keyboard and the accessibility tree on `game/Stage.tsx`) with visual snapshots, and
   run it on every push in GitHub Actions. The repo has no `.github/` folder today. Vitest Browser
   Mode has been stable since Vitest 4.0 and can share the Playwright install.
2. **Voice first needs consistent, offline narration.** Pre-render every prompt with Kokoro-82M
   (Apache-2.0) into a Howler audio sprite, then switch `AUDIO_FEATURE_ENABLED` back on. Web Speech
   voices vary by device. If any Web Speech fallback remains, filter it to
   `voice.localService === true`.
3. **The evidence points to finishing CPA, but treat it carefully.** Zearn (Tier 1 in Evidence for
   ESSA: 3 studies, average effect +0.09, RAND RCT +0.11 on MAP) and ST Math (Tier 1: 4 studies,
   346,248 students, average +0.07) support concrete-to-abstract visual sequencing. Both are
   **grades 3-6 evidence, not K-2**. The pictorial and abstract tiers (`TODO(cpa)`) are still the
   best-grounded next learning feature.
4. **What to copy from competitors.** These ideas cost nothing in data:
   - Khan Academy Kids: one guide character per skill family, and read-aloud.
   - DragonBox and Endless Numbers: a no-fail sandbox per manipulative.
   - Bedtime Math: co-play prompts for parents. Its Science 2015 RCT had 587 first graders, with the
     largest gains for children of maths-anxious parents.
   - Numberblocks: the "a number is a block structure" metaphor, plus a subitising activity.
   - Todo Math and SplashLearn: a silent placement step to seed BKT.
5. **What to avoid.**
   - Prodigy: a battle loop with upsell, and data linked to identity for marketing. An FTC
     complaint was filed in 2021; no outcome was found.
   - Kahoot!/DragonBox: identity-linked data and a subscription wall.
   - Duolingo: streaks and hearts. Duolingo Math's 2026 status could not be confirmed.
   - Khan Kids' App Store label lists analytics identifiers, which makes Wonderlings' zero-analytics
     posture a real differentiator.
6. **Store path.** Keep React as the primary, accessible build. Godot's AccessKit screen-reader
   support is desktop-only and experimental (since 4.5), and its mobile support is unverified. Before
   choosing a store route, compare a TWA (PWABuilder or Bubblewrap), a Capacitor 8 wrap (needs Node
   22+, minSdk 24, Android API 36) and a Godot Android export on TalkBack and VoiceOver. Apple Kids
   Category rules (1.3 and 5.1.4) and Google Families allow a zero-analytics, zero-ads app. Links out
   need a parental gate.
7. **Godot CI.** Use `chickensoft-games/setup-godot` pinned to 4.7.2 with the official export
   templates. Keep GUT; GdUnit4 offers nothing worth a migration now. Share the skill graph, items
   and story copy from TypeScript as exported JSON with a parity test, so the logic is not written
   twice.
8. **Cheap quality wins.** Add Biome with its accessibility rules on, Knip, Lighthouse CI with bundle
   budgets, and Dependabot or OSV-Scanner. Add a CSP of `connect-src 'self'` plus a Playwright test
   that fails on any third-party request. Together they turn "no data collection" from a claim into
   a test.
9. **Rejected after checking.**
   - Chromatic, Sentry or any hosted crash reporting: on-device error logs only.
   - XState: the lifecycle reducer already does the job.
   - GSAP, Spine, Lottie, Changesets, Oxlint, Dialogic and Rive for Godot.
   - Rive for Pip is a trial at most. Exporting to production needs a paid plan (about $9 a month,
     billed annually). The free route is SVG with the existing tween module or Motion 12.

### Discrepancy: uncommitted Firebase work in the tree

The working tree carries uncommitted changes to `shell/App.tsx`, `package.json` and
`package-lock.json`, plus the untracked files `src/firebase.ts` and `firebase.json`. Together they
sign every child in anonymously (a persistent uid) and write mastery, collection and settings to
Firestore under `users/<uid>/progress`. Two things are wrong with it:

- It conflicts with the no-accounts and COPPA-clean non-negotiables. The amended COPPA Rule has been
  in force since 2026-04-22.
- That path has three segments, which is a collection path, so `doc()` would throw at runtime. The
  config is still placeholder values, so nothing is live.

This analysis left the files untouched because they are not its work.

## Conclusions

**Insight.** The largest gains come from making Wonderlings' existing promises testable and audible.
New features matter less. The competitor field is crowded with paywalls and identity-linked data,
so Wonderlings' free and data-free posture, together with its depth of manipulatives and mastery, is
the differentiator.

**Recommended order.**
1. Playwright plus axe plus visual snapshots in GitHub Actions, with Vitest Browser Mode in the same
   job.
2. A CSP with `connect-src 'self'` and a zero-third-party-requests test.
3. Pre-rendered Kokoro narration as an audio sprite, then audio back on.
4. The CPA pictorial and abstract tiers, plus the `hintHighlight` overlay.
5. A no-fail sandbox per manipulative, a parent co-play card and a silent placement step.
6. Godot CI with JSON parity, then the store-path bake-off on TalkBack and VoiceOver.
7. Playtests with 5 to 8 children per age band, measured with the on-device attempts log only.

## Tool installed alongside this research: REA

The REA "Reverse Engineer Anything" MCP is installed with Ghidra 12.1.4 as its native engine. Use it
only on your own builds:

- inspect the Godot `.wasm` and `.pck`
- dump APK or AAB permissions before a Families submission
- audit what the PWA bundle ships

Do not use it to clone competitor apps.
