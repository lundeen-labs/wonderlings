# Wonderlings: project guide

**What:** A web + tablet PWA (Progressive Web App) that teaches **K-2 math** by letting kids *manipulate the concept itself* (ten-frames, number lines, base-ten blocks, balance scale), with an adaptive mastery engine underneath and a pet/avatar reward layer (the "Wonderlings"). No timers, no streaks, no ads. **Accounts and a subscription are planned (Tyler, 2026-12-10), not designed yet; engine work comes first.** Any account must be a grown-up's account holding child profiles, with verifiable parental consent (COPPA). The game is growing to kindergarten
to 5th grade with reading and science, and its engine for that is the Godot 4.7 build in `godot/`.

**This file holds only what every session needs, and `npm run standards` keeps it under 16 KB.** What changed, when and
why is in [docs/history.md](docs/history.md), with Tyler's own words. How the engine and folders work is in
[docs/architecture/engine-and-domains.md](docs/architecture/engine-and-domains.md). Search those two for your topic
before you change it: `grep -n -i "seesaw" docs/history.md docs/architecture/engine-and-domains.md`.

## Start here

```bash
bash scripts/cloud/setup.sh                   # cloud computer: npm packages + Godot 4.7.2 (12 s; 0 s when done already)
npm run dev                                   # the web app at http://localhost:5173
npm test -- mastery/                          # one folder's tests; npm test -- -t "name" for one test; npm test for all
npm run verify                                # everything the web app must pass before a push
bash godot/tools/verify.sh --tests-only       # Godot: every script compiles, then the unit tests (20 s)
bash godot/tools/play.sh                      # SEE the Godot game: plays every place and land, saves pictures (20 s)
bash godot/tools/play.sh --only reef --size 844x390 --movie     # one place or land, phone size, with a film
```

Single-repository cloud sessions run the setup by themselves (`.claude/settings.json`). Project chat threads don't: run
it first. On Tyler's PC: `npm install`, Godot from winget, and from another folder prefix npm with
`npm --prefix "E:/source/repos/Apps/Mathlings" <script>`.

**Skills** (`.claude/skills/`; read the `SKILL.md` if your tool doesn't load them): `painting-animal-sheets` to paint or
check an animal, `building-k5-activities` to build one activity of the K-5 plan, `reviewing-lands` to judge a finished
land. **Team roles and how work reaches `main`:** `.claude/rules/team.md` and `.claude/agents/`.

## What holds now

Decisions that old code, old docs or a fresh idea could make you break. The dated entry in `docs/history.md` has the why.

- **Names kept as `mathlings` on purpose**, or children lose their saves and families their install: the IndexedDB name
  (`DB_NAME`), app id `com.lundeenlabs.mathlings` and Java package, Android key alias and `MATHLINGS_ANDROID_*`, the
  Firebase project, the PC folder. Everything else says Wonderlings. List: `docs/product/rename-wonderlings.md`.
- **Never rename a skill id that shipped**, and never delete or overwrite a save: saves are keyed on skill ids.
- **Every animal has its own one place** (Tyler: *"give Zen and Journey their own single place"*). No companion travels
  with the child, Newton included. Hints and corrections come from the animal of the place being played
  (`hintVoiceFor`), story and World-map lines from the narrator. An animal is never a stand-in icon.
- **Words and animals never cover the board.** `SHOW_PLAY_GUIDES` is off since an animal covered the answers on a phone.
  The K-5 plan brings the place's animal back, only in a clear spot. Gate: `e2e/no-cover.spec.ts`.
- **Every number belongs to its place** (Tyler: *"make the numbers and activity part of the environment… bubbles or
  clams or fish."*). A new place adds its own look in `game/padArt.tsx`.
- **Every area is open** (`ALL_AREAS_OPEN`). An item outside the Jungle carries `place`.
- **Keep the chibi look**, no Adobe, and never run the full 5,739-picture PC repaint queue.
- **Two engines, one source:** TypeScript is right, Godot follows. After changing skills, items or copy run
  `npm run godot:data`, then fix the GDScript until `test_parity.gd` passes. Blind and low-vision children use the web
  app: Godot's web export has no screen-reader support.
- **Voices and the two answer chimes are on; music and other sound effects are off:** `SOUNDSCAPE_FEATURE_ENABLED`
  stays false until Tyler has listened to every land. Animals have cartoon voices (Tyler: *"way more animated and cute,
  not actual human like"*) and only the narrator sounds human. Voices are slowed down when rendered: a new
  `NARRATION_RATE` needs a re-render, and never call `howl.rate()` on the sprite. New spoken lines join the batch in
  `scripts/narration/pending.json`.
- **Short screens** (a sideways phone, 500 px tall or less) have one definition: `SHORT_SCREEN_QUERY` and the `short:`
  Tailwind variant.
- **Every board is its own lazy chunk** (`RENDERER_LOADERS`), so the first download stays in its budget.

## Non-negotiables

No timers · no punitive streaks · no leaderboards · no loot/variable-ratio rewards · process praise, not ability praise · CPA (Concrete-Pictorial-Abstract) progression per concept · mastery-gated, never coverage-gated · COPPA-clean (no child PII, no third-party ads/analytics) · voice-first for pre-readers · accessibility-first (dyslexia fonts, color+icon, reduce-motion, calm mode). **Accounts:** a grown-up's only, with child profiles
and verifiable parental consent. Engine work comes first.

## Tech stack

Exact versions are in `package.json`. The ones whose current syntax is easy to get wrong: Tailwind 4 (CSS-first
`@theme`), React 19, PixiJS 8 with `@pixi/react` 8, Vitest 4, and Zod 4 imported as `zod/mini` (write `z.optional(x)` and
`x.check(z.minimum(0))`, not `x.optional()` or `.min(0)`). Look them up with context7 (ids in `engine-and-domains.md`)
instead of trusting memory. The app is local-first with no server: no database, cloud or shop connectors.
Regenerate the lockfile with npm 10 (Node 22): npm 11 lockfiles fail `npm ci`.

**Tests** sit beside the code as `*.test.ts[x]`, import `{ describe, it, expect, vi }` from `"vitest"`, and share the one
config in `vite.config.ts` (`happy-dom`, `fake-indexeddb`). Pixi boards are tested through their DOM side (`testHarness`).
`e2e/` is Playwright with axe. Some cloud computers can't download its browser: say "e2e not run", don't work around it. Its picture comparisons
(`visual.spec.ts`) were made on Windows and fail on Linux.

**Folders** are the domains, two levels deep at most, 400 lines a file at most. `core/` depends on nothing, `mastery/` on
core, `persistence/` on those two, screens on everything below them; only `src/` imports `shell/`. Each folder's README
lists every file in it, and `npm run standards` checks that. It reads only files git knows, so run it after `git add`.
Full rules: [docs/architecture/coding-standards.md](docs/architecture/coding-standards.md).

**Content:** every activity is typed data, a union on `type` in `core/types.ts`, checked by Zod and played by one
renderer per kind. **Learning:** a prerequisite graph with four gateways, Bayesian Knowledge Tracing per skill, questions
picked for 75 to 85% success, spaced review that never locks anything again.

## Commit rule (Tyler, 2026-12-07)

Tyler: *"I don't see a reason to leave them uncommitted ever."* Never end a turn with uncommitted changes in this repository, whoever or whatever made them (you, a workflow, a subagent). Commit and push to the session's branch every time:
- **Checks passed:** a normal commit message.
- **Checks not run or failing:** commit anyway, with a subject starting `wip:` and a body that says exactly which checks ran, which passed and which failed or were skipped. A later commit finishes the work; never hold files back to wait for one.
- **`[skip ci]`** goes in every commit message, merges included: Tyler wants no GitHub Actions used on any repository.
- **Never commit** secrets (`.env`, credentials, `.claude/settings.local.json`) or build output that `.gitignore` already excludes; say so instead.
- A workflow still editing the same files is no reason to wait: commit what is on disk now, and the workflow's own commit lands on top.

## Working rules: log, document, design (Tyler, 2026-12-07)

Tyler: *"You logging everything should already be automatic … consistently update Readmes … we will always follow SOLID principles and reusable methodologies, and always implement the most optimal methods that'll get us to our goal."* These hold for every piece of work in this repository, without being asked:

- **Log automatically.** At the end of every piece of work, add dated rows to the Master tracker (Claude Doc "Master tracker"; or `/mnt/project-files/tracker/` where reachable): what was done (Done), what was found with its number (Research log), what was decided (Decisions), what is left (Open). Add a dated entry at the top of `docs/history.md` for anything that changes how the app or a pipeline works; this file changes only when a rule or command every session needs does. Before starting, search the tracker, `docs/history.md` and this file for the topic and reuse what is there.
- **Keep READMEs current.** Every change updates the README or PIPELINE doc of the folder it touches (`scripts/*/README.md` or `PIPELINE.md`, `audio/README.md`, `docs/previews/README.md`, `godot/README.md`, ...) in the same commit: what it does, how to run it, what was measured, what is known to be missing. A new folder with commands gets a README.
- **SOLID and reuse.** One responsibility per module; extend through data and small interfaces (a new land, animal or activity kind is a new data row, a registry entry, or a `satisfies Record<…>` table entry, not an edited switch); depend on types, not concrete modules; no copy-paste: when a second caller needs the same logic, move it into a shared module first (examples already in the repo: `RENDERER_LOADERS`, `pieceSkin`, `numberLookFor`, `fitBox`, `scripts/blender/animals/kit.py`).
- **Done means it looks right (Tyler, 2026-12-08).** *"If the animal still looks wrong after an agent finishes, then the agent isn't finished."* No piece of art, animation or screen is handed back with a known visual problem logged as a gap: the agent (or session) keeps fixing and re-checking by eye until it looks right, and the lead checks the result and sends it back if not. A fix that needs a shared file goes to the lead, who makes it and returns the work.
- **Most direct route to the goal.** Pick the method that reaches Tyler's stated goal with the least waste, measure it, and say what was measured. When two methods are close, name the trade-off in one line and take the one that keeps the app free, local-first and accessible.

## Visualize every explanation

Every explanation ships with an **interactive** visualization built in the same reply — controls
Tyler can drag, step, scrub or toggle, with the picture recomputing live from them. Never a static
image where a control would do. It is a **marimo notebook** reading from **DuckDB**, never an
HTML artifact (standing, 2026-09-11): `mo.ui.slider` / `dropdown` / `range_slider` / `altair_chart`
wired to cells that re-run, with the numbers landing in a DuckDB table or view so they can still be
queried after the reply is gone. Okabe-Ito palette, never red/green for meaning. Skip it only when the reply carries no explanation
(a yes/no, a single number, "committed and pushed").

Sigma/summation notation and formulas get the same treatment: rendered with KaTeX/MathJax, terms
expanded, index steppable, each term lighting up in the sum and the running total as he moves it.

Every statistical analysis is visualized and **every data column gets its own graphic** — a
small-multiples grid, each panel labelled with the column's full name, controls to re-bin/sort/
filter/log-scale. The eight-number distribution rule still holds; the plot is in addition to it.

Every symbol in a formula is defined in plain words beside it — glyph, full-word name, what it
holds, units, current value — so the formula reads left to right in English.

**Never publish an Artifact or write a standalone `.html` for analysis** — a page cannot be
queried, re-run or joined to anything.
Full rule: `~/.claude/CLAUDE.md` → *Visualize every explanation*.
