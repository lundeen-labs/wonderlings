# Wonderlings research roadmap: build plan (2026-10-15)

Source: `docs/research/2026-10-15-tooling-and-competitors.md` (93 verified items). This plan builds
every item the research ranked "adopt" that can be built and verified on this machine. Branch:
`feat/research-roadmap`.

## Introduction

**Problem.** Wonderlings promises no data collection, accessibility first, voice first and a
concrete-to-abstract (CPA) progression. Today the first two are untested in a real browser, the
voice is switched off, and the CPA ladder stops at "concrete" (`TODO(cpa)` in all five scenes).

**Objective.** Turn each promise into code plus a check that fails the build when it breaks.

**Done is measured by:** every gate below green locally, and the CI workflow file running the same
gates on every push.

## Work packages

| # | Package | What lands | Gate that closes it |
|---|---|---|---|
| WP1 | Pipelines and guarantees | GitHub Actions CI (typecheck, unit, lint, build, bundle budget, Playwright + axe, Lighthouse CI); Dependabot; Biome (accessibility rules); Knip; build-time CSP `connect-src 'self'`; e2e suite: axe on every screen, keyboard play, zero third-party requests, visual snapshots | `npm run verify` and `npm run e2e` green |
| WP2 | Learning surface | Pictorial and abstract CPA tiers for all five spatial activities; `hintHighlight` overlay on the Stage | `npm test` green, new scene tests round-trip `deriveAnswer` to `gradeAnswer` at every tier |
| WP3 | Product features | No-fail sandbox per manipulative; parent "play together" cards; silent placement on first launch that seeds mastery | `npm test` green, new view tests |
| WP4 | Offline narration | Kokoro-82M pre-rendered clips for every line the app can say, packed as a Howler sprite; narration plays the sprite and falls back to on-device Web Speech voices only | sprite manifest covers 100% of lines (test), audio kill switch unchanged |
| WP5 | Godot parity and CI | TypeScript to JSON export of the skill graph and story copy; GUT parity test; Godot CI job pinned to 4.7.2 | `bash godot/tools/verify.sh` green, parity test green |

Out of scope here, because they need hardware or people: the store-path bake-off on real
TalkBack and VoiceOver devices, and playtests with children.

## Pipeline: what runs on every push

```mermaid
flowchart LR
  push([git push]) --> ci{{GitHub Actions: ci.yml}}
  ci --> tc[typecheck]
  ci --> unit[vitest: unit + component]
  ci --> lint[Biome lint: a11y rules]
  ci --> build[vite build + CSP inject]
  build --> budget[bundle budget]
  build --> e2e[Playwright + axe<br/>keyboard play<br/>zero third-party requests<br/>visual snapshots]
  build --> lh[Lighthouse CI<br/>a11y and perf assertions]
  push --> gd{{godot.yml}}
  gd --> gut[GUT tests + parity with TS export]
  push --> dep{{Dependabot weekly}}
```

## Build workflow: how the packages are built

```mermaid
flowchart TD
  F[Foundation: dev tools, npm scripts, this plan] --> WP1 & WP2 & WP3 & WP4 & WP5
  WP1[WP1 pipelines] --> R1[adversarial review + fix]
  WP2[WP2 CPA + hint overlay] --> R2[adversarial review + fix]
  WP3[WP3 sandbox, co-play, placement] --> R3[adversarial review + fix]
  WP4[WP4 Kokoro narration] --> R4[adversarial review + fix]
  WP5[WP5 Godot parity + CI] --> R5[adversarial review + fix]
  R1 & R2 & R3 & R4 & R5 --> M[merge into feat/research-roadmap]
  M --> V[full gate: verify + e2e + GUT + browser check]
  V --> P[push]
```

Each package is built in its own git worktree from the same base commit, so the five run in
parallel without touching each other's files.

## CPA ladder (WP2)

```mermaid
stateDiagram-v2
  [*] --> Concrete: authored level
  Concrete --> Pictorial: skill mastery above 70%
  Pictorial --> Abstract: skill mastery above 70%
  Abstract --> Pictorial: 2 misses
  Pictorial --> Concrete: 2 misses, or "Show me with blocks"
  Abstract --> Concrete: 4 misses
```

| Tier | What the child sees | How they answer |
|---|---|---|
| Concrete | Story pieces: berries, towers, frogs, weights | Drag or tap pieces into place |
| Pictorial | The same layout drawn as plain dots, sticks and marks | Same moves, on drawings |
| Abstract | The number sentence only (for example `6 + ? = 10`) | Pick the numeral on a large number pad |

Every tier produces the same `Answer` shape, so `gradeAnswer`, diagnosis and the hint ladder are
unchanged.

## Narration pipeline (WP4)

```mermaid
flowchart LR
  gen[content generators<br/>+ story, praise, hints] -->|extract| lines[lines.json<br/>every distinct line]
  lines -->|transform: Kokoro-82M on GPU| wav[per-line WAV]
  wav -->|ffmpeg concat + encode| sprite[public/audio/narration.webm + .mp3]
  sprite -->|load| howler[Howler sprite player]
  howler -->|line missing| ws[Web Speech, on-device voices only]
```

Narration stays behind `AUDIO_FEATURE_ENABLED` (off since 2026-10-14). Turning it on is one line.

## Step-by-step

1. Foundation: install `@playwright/test`, `@axe-core/playwright`, Biome, Knip and Lighthouse CI; add
   the npm scripts; write this plan. Gate: `npm ci` clean.
2. Run the five packages in parallel worktrees. Each implementer commits only after its own gate is green.
3. One adversarial reviewer per package tries to break it (wrong answers at a tier, a request
   leaking off-device, a missing narration line, a parity drift) and fixes what it finds.
4. Merge the five branches, resolve conflicts, then run the full gate: `npm run verify`,
   `npm run e2e`, `bash godot/tools/verify.sh`, and a check in Chrome.
5. Push `feat/research-roadmap`.

## Results (2026-10-16)

Every package is built, reviewed by an adversarial pass, merged and gated. The live board in
`notebooks/research_landscape.py` (Build plan section) reads `2026-10-15-roadmap-status.json`.

| Gate | Result |
|---|---|
| `npm run verify` | tsc clean; vitest 727 passed (75 files, up from 509); Biome 0 diagnostics; build ok; bundle budget met at 87% |
| `npm run e2e` | 46 of 46 on Windows and on Linux (Playwright Docker image); axe 0 violations on 11 screens |
| GitHub Actions | `ci.yml` and `godot.yml` both green on real runners |
| `npm run lhci` | performance 98, accessibility 100, best practices 100, SEO 100 |
| `bash godot/tools/verify.sh` | GUT 37 of 37, 3,017 asserts, 4 windowed autoplays |
| Chrome play-through | warm-up, drag to place, free play caption; 1 host contacted, service worker active |

What review and integration changed, in brief:

- The narration sprite (93 MiB, 2,959 lines, 2.66 hours) is not committed. `narration.json` is
  tracked and `npm run narration:build` re-renders the audio (cached, idempotent). Binary history in git
  cannot be removed later without rewriting it.
- The service worker precaches no audio while the audio switch is off, and only the WebM when it is on.
- The lockfile is generated by npm 10, so Node 22 in CI and npm 11 locally both accept it.
- The bundle budget was re-baselined on the merged build (+15% headroom), with Howler named.
- Pip now stands below the active map card instead of on its title.
- The manifest icons were never committed because a screenshot ignore rule matched them; they now ship.
- `@xmldom/xmldom` 0.8.15 clears the only production advisory (0 remaining with `--omit=dev`).
