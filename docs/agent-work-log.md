# Agent work log

Dated entries for Zoho Projects, project "wonderlings", task list "Agent work log", task **MA1-T65**. This session has
no Zoho Projects connection, so each finished step is written here to be copied over as a comment on MA1-T65.

Branch: `claude/cool-mayer-anbxg7` (draft PR lundeen-labs/Mathlings#35).

## 2026-12-25

- **MA1-T67 done: animation list published for review.** A private claude.ai page lists all 67 animals (land, home
  place, idle routine with its beats and timing, signature action with its prop and beats) and all 14 lands (6 ambient
  loops each, background moments). Each of the 81 items has Approve / Needs change and a note; "Copy review notes"
  gives a text summary to paste back. Built by `scripts/docs/animation-review/build.py` from
  `docs/product/chibi-spec.json`. Hold in force: no new art until this list is approved.
- **MA1-T68 done: Gemini prompt pack.** `docs/product/gemini-prompts.md` (written by
  `scripts/sprites/gemini_prompts.py`, checked by `npm run sprites:test`): one prompt per animal base picture (67) and
  per land map (14), each with the chibi style rules, the shape (1:1 or 16:9), the size the kit uses (1024 x 1024,
  1664 x 928) and the background (flat white for animals, edge to edge for maps), plus where to save a Gemini picture so
  the kit can use it. The repository had no Gemini workflow before this; nothing calls Gemini and no key is used.
  Two prompt fixes made on the way, for the GPU kit too: the Jungle map prompt had doubled full stops, and the shared
  land style forced warm-brown outlines on lands whose look names another colour (reef teal, sky periwinkle, polar
  plum, mountains navy, space indigo).
- **Curriculum: charted skill graph aligned with the land-alignment audit.** Applied the audit's fixes to the lands
  and Jungle places that are charted but not yet playable (`story/skills.ts`, `story/lands.ts`): removed
  `subtraction.take_away_10` and `patterns.growing`; Shell Beach is "Parts & Whole"; `add_100` and the new
  `subtract_tens` sit at Octopus Cave; `add_subtract_1000` split into `add_1000` (Pine Hollow, "Adding to 1000") and
  `subtract_1000` (Snow Lodge, the Mountains' single gateway); new `skip_count.hundreds` and `expanded_form` at
  Switchback Trail; all length at Kite Ridge (`two_units`, `estimate`); Balloon Port skip counts by 5s and 10s only;
  times facts at Baobab Bridge, Termite Towers division only; `heat_change` at Materials Market; new
  `science.life.change_home` and `body_parts`; 13 standards that had no home got one; a "PK" grade for subitize, match
  and patterns. Kindergarten skills no longer depend on the now-Grade-1 `reading.pa.segment`. Docs
  (architecture.md, world-design.md, expansion-plan.md, land-alignment.md with 55+ "Fixed 2026-12-25" tags) match.
  Live Jungle content, narration, Godot data (export covers live skills only) unchanged. Not done (need art, a
  decision or new activities): reordering places inside a land, renaming Banana Grove / Echo Library, new boards and
  generators, the live Jungle's unowned standards. Checks: typecheck, 1147 tests, lint, knip, Godot data drift guard.

## 2026-12-25 · MA1-T65 · Review page now plays every animation (MA1-T67 follow-up)

Asked for: "I need to see the actual animations not just contextual ideas." The review page (same link, "Animation review list") now plays a moving preview beside every Approve / Needs change control. Earlier marks still load.

- **Lands, real art:** all 84 ambient loops of all 14 lands run the app's living-painting motion on each land's real painted map (`scripts/sprites/preview.py lands`). Each preview names the motion it shows; loops the app has no motion for yet (clouds, island bob, gears, aurora, snowfall) show the whole map with today's motion, labelled "the whole painting with today's motion".
- **Animals with art (14):** newton, beaker, rhythm, atlas, pixel, palette, zen, echo, sage, journey, shelly, otto, clementine, inky. Their real current sprite is moved through each idle-routine and signature beat by code ("motion sketch on the real sprite"), plus a "Painted moves" tab with their real existing clips (welcome, celebrate, demonstrate).
- **Animals without art (53):** a code-drawn chibi stand-in in the animal's colours, labelled "Stand-in", moved through the same beats.
- **Not real yet:** no animal's idle routine or signature action is painted. That needs new frames, which stay on hold until the list is approved.
- Built by `scripts/docs/animation-review/build.py <out> --previews <dir>`; beat-to-motion map in `scripts/docs/animation-review/sketch.json` (build refuses to run if it drifts from `docs/product/chibi-spec.json`).
