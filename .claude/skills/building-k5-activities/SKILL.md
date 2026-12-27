---
name: building-k5-activities
description: Builds one activity of the Wonderlings kindergarten-to-5th-grade plan from its row to a tested, playable place in the web app and the Godot game. Use when adding, building, changing or finishing an activity, a board, a skill or a grade for any animal or land.
---

# Building one activity from the K-5 plan

Build one row at a time, all the way to playable. TypeScript is where an activity is defined; the Godot game gets
its data from an export and its board in GDScript.

## 1. Read the row, fresh

The K-5 plan is the Claude Doc https://claude.ai/artifact/5GJrDVDJMJ7JowNq4jVhf5, tabs "Build brief" and "Build brief:
activities". Read it from the link each time, because the wording was rewritten after the first copies. A session that
can't open it reads the export in the Wonderlings chat's shared folder, `/mnt/project-files/k5-plan/` (`build-brief.md`,
`acts.md`), and says so. Search it by skill id and grade: one id can have a row in two grades. A place has an id of its
own in the code, like `fact_forest` for Lily Pond (`game/guides.ts`).

Write down before any code: land, place, animal, grade, skill id, standards, board, what the animal does, the "child
thinks" question, and what the research says to change. Then check:

- **Skill id**: reuse the existing id when one fits (`mastery/dag.ts`, `story/skills.ts`). Children's saves are keyed
  on it: never rename one that shipped, and ask Tyler if you think you must.
- **Board**: does an existing kind already do this (`Activity` in `core/types.ts`)? A new item family on an old board
  is a day less work than a new board, and the plan asks for few new ones.
- **Animal**: the place's own animal teaches, in its own voice. No companion travels with the child.

## 2. Copy the footprint of a finished one

**New questions on a board that exists** (most rows): follow `number_line_jump` with ids starting `leap-`, which works in
both games. List its files with `git grep -l 'leap-'`. You need the item generator in its own `content/` module, listed
in `content/index.ts`; the animal's words and hints (in that module too, because `game/story.ts` is at its size limit);
the skill and its place; and for a new field also `core/types.ts`, `content/schema.ts` and `to_godot` in
`godot/test/test_parity.gd`.

**A new kind of activity:** `number_bond` (Zen, Hammock Hollow) is a complete example for the web app only.
`git grep -l number_bond -- '*.ts' '*.tsx'` lists everywhere a kind has to be known. Do the same files in this order:
type and schema, item generator, answer key and grading, scene or board, wrong-answer tags with their corrections and
hints, the animal's words, the skill and its place, the loader in `RENDERER_LOADERS`. The type checker and the content
tests name most of what you forgot. They don't notice a missing Godot board: an unknown kind quietly opens the fact board.

**Places without Godot data:** `scripts/godot-data.ts` leaves out every item that carries a `place` (Hammock Hollow,
Jaguar Rocks, Toucan Treetops and the other lands). Until that changes, an activity there is web only: say so.

Then Godot: `npm run godot:data`, items in `godot/scripts/core/content.gd`, words, answer key and grading in
`story.gd`, a board in `godot/scripts/board/`, its case in `ActivityScreen.make_board`, and its moves in
`godot/tools/finger.gd`, so that `play.sh` can play it with real touches.

## 3. Rules every activity keeps

- The first miss never shows the answer. The animal reacts to what the child does, not to whether it is right.
- No timers, streaks, leaderboards, random or counted rewards. Praise what the child did.
- Three tiers for each idea: objects, then pictures, then numbers.
- Every piece and button works by touch, drag and keyboard, is at least 56 px, and never relies on colour alone.
- Everything on the screen is spoken. Run `npm run narration:lines`, then add the new lines to
  `scripts/narration/pending.json` until they are rendered; `audio/lines.test.ts` names the ones you missed.
- The animal and its words never cover a piece, an answer or a button.
- What the board shows matches the words: if the animal asks for coconuts, the pieces are coconuts.

## 4. Prove it works

Copy this list and finish it:

```
- [ ] Answer key: every generated item has one right answer, checked by a second method, not by the generator
- [ ] Wrong answers: each mistake a child can make here has its own correction, and the Godot hints say the same (no test compares hints)
- [ ] npm test -- content/ mastery/ player/ game/ manipulatives/ scenes/ audio/ scripts/     npm run verify before the last push
- [ ] bash godot/tools/verify.sh --tests-only
- [ ] bash godot/tools/play.sh --only <place> --item <part of your item ids>     looked at every picture; without --item it plays older questions
- [ ] the same with --size 844x390 and --size 1024x768: nothing cut off or covered
- [ ] npm run dev: looked at the web board too, where a browser is available
- [ ] Grade fits: the numbers, words and steps match the row's standard, and nothing asks for a later grade's skill
- [ ] READMEs of the folders you changed, docs/history.md, and the art the activity still needs
```

Anything you can see wrong in the pictures goes back to step 2. Then `wl-math-curriculum` checks the learning,
`wl-reviewer` the code and `wl-art-reviewer` the screens (`.claude/agents/`).
