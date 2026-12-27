---
name: building-k5-activities
description: Builds one activity of the Wonderlings kindergarten-to-5th-grade plan from its row to a tested, playable place in the web app and the Godot game. Use when adding, building, changing or finishing an activity, a board, a skill or a grade for any animal or land.
---

# Building one activity from the K-5 plan

Build one row at a time, all the way to playable. TypeScript is where an activity is defined; the Godot game gets
its data from an export and its board in GDScript.

## 1. Read the row, fresh

Find the row by its skill id in the activity list the game reads: `git grep -l '<skill id>'`. If the repository has
no such list yet, open the K-5 plan, https://claude.ai/artifact/5GJrDVDJMJ7JowNq4jVhf5, tabs "Build brief" and "Build
brief: activities". Read them from the link each time. Earlier copies have old wording.

Write down before any code: land, place, animal, grade, skill id, standards, board, what the animal does, the "child
thinks" question, and what the research says to change. Then check:

- **Skill id**: reuse the existing id when one fits (`mastery/dag.ts`, `story/skills.ts`). Children's saves are keyed
  on it: never rename one that shipped, and ask Tyler if you think you must.
- **Board**: does an existing kind already do this (`Activity` in `core/types.ts`)? A new item family on an old board
  is a day less work than a new board, and the plan asks for few new ones.
- **Animal**: the place's own animal teaches, in its own voice. No companion travels with the child.

## 2. Copy the footprint of a finished one

`number_bond` (Zen, Hammock Hollow) is a complete example. List everywhere a kind has to be known:

```bash
git grep -l number_bond -- '*.ts' '*.tsx'
```

For a new kind, do the same files in this order: type and schema, item generator, answer key and grading, scene or
board, wrong-answer tags with their corrections and hints, the animal's words, the skill and its place, the loader in
`RENDERER_LOADERS`. For new items on an old board, only the generator, words, skill and place change. The type checker
and the content tests name most of what you forgot. They don't notice a missing Godot board.

Then Godot: `npm run godot:data`, items in `godot/scripts/core/content.gd`, words, answer key and grading in
`story.gd`, a board in `godot/scripts/board/`, its case in `ActivityScreen.make_board`, and how to solve it in
`_solve` (`godot/scripts/ui/main.gd`), which `play.sh` uses.

## 3. Rules every activity keeps

- The first miss never shows the answer. The animal reacts to what the child does, not to whether it is right.
- No timers, streaks, leaderboards, random or counted rewards. Praise what the child did.
- Three tiers for each idea: objects, then pictures, then numbers.
- Every piece and button works by touch, drag and keyboard, is at least 56 px, and never relies on colour alone.
- Everything on the screen is spoken. New lines join the pending narration batch (`audio/lines.test.ts`).
- The animal and its words never cover a piece, an answer or a button.
- What the board shows matches the words: if the animal asks for coconuts, the pieces are coconuts.

## 4. Prove it works

Copy this list and finish it:

```
- [ ] Answer key: every generated item has one right answer, checked by a second method, not by the generator
- [ ] Wrong answers: each tag the items declare can happen, and has its own correction
- [ ] npm test -- content/ mastery/ player/ game/ manipulatives/ scenes/     then npm run verify before the last push
- [ ] bash godot/tools/verify.sh --tests-only
- [ ] bash godot/tools/play.sh --only <place>              looked at every picture
- [ ] bash godot/tools/play.sh --only <place> --size 844x390    and 1024x768: nothing cut off or covered
- [ ] Grade fits: the numbers, words and steps match the row's standard, and nothing asks for a later grade's skill
- [ ] READMEs of the folders you changed, docs/history.md, and the art the activity still needs
```

Anything you can see wrong in the pictures goes back to step 2. Then `wl-math-curriculum` checks the learning,
`wl-reviewer` the code and `wl-art-reviewer` the screens (`.claude/agents/`).
