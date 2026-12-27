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

## 2026-12-26 · MA1-T65 · Wonderlings rename

Asked for: "Rename mathings to Wonderlings everywhere". Mathling(s) became Wonderling(s) in titles, on-screen text, narration text, docs, package and project names; the land is now "Wonderlings Jungle" and the world "The Wonderlings World".
- Saved progress keeps working: the IndexedDB database stays named `mathlings`; the Godot save moves to `user://wonderlings_save.json` and the old save (old file name and the old `app_userdata/Mathlings/` folder) is copied over once and never deleted (GUT tests).
- Kept on purpose, each with its reason in `docs/product/rename-wonderlings.md`: the app id `com.lundeenlabs.mathlings` and Android signing key alias, the Firebase project, the GitHub repo name and links, the PC folder `E:\source\repos\Apps\Mathlings`, the Drive folder, the Zoho project name.
- Narration: 9 spoken lines changed (4 World signposts, 5 prologue variants). They play in the device voice until the next GPU narration render; guarded as one batch in `audio/lines.test.ts`.
- Needs a separate step: e2e `world-map-*` screenshots need re-baselining (`npm run e2e:update`, Windows and Linux).

## 2026-12-26 · MA1-T66 · Godot 4 plays every idle routine and signature action

Engine decision: Godot 4. `godot/scripts/ui/animal_actor.gd` (`AnimalActor`) plays any of the 67 animals: painted frames from `godot/data/sprites.json` when they exist, else a code-drawn chibi stand-in moving through each beat. The idle routine plays every `every_s` seconds; the signature plays on a tap and in the celebration beat; reduced motion keeps it still. Data: `npm run godot:data` now writes `godot/data/animals.json`. Also fixed two Godot parity failures (Barrel of Monkeys, Leap Frog). GUT 61/61 (was 36/38).

## 2026-12-26 · MA1-T65 · Sprite queue ready to run on the PC in one go

The art hold is lifted. `scripts\sprites\repaint_chibi.ps1 -All` runs check, maps, bases, an automatic base choice per animal, frames (every sequence including the idle routine and signature), pack, and the Godot import (`scripts/sprites/godot_import.py`), resumable. 5,739 GPU jobs: maps 60, bases 268 (67 × 4), frames 5,411 (540 routine, 650 signature). Waits for the PC: every painting, the pack, the Godot import, looking over the automatic choices, choosing land maps by hand, adding the 53 new ids to `DRAWN_NATIVES`. Nothing has been painted yet.

## 2026-12-26 · MA1-T65 · K-5 groundwork report (read-only)

Tyler widened the game to K-5. Before the grade-by-grade plan, a read-only report of how lands, skills, grades, difficulty, saves and the two engines work today, on this branch and on main: `docs/plans/2026-12-26-k5-current-state.md`. Nothing in the game changed. Building new grades waits for the plan.

## 2026-12-27 · MA1-T65 · Step 0: the join (`claude/wonderlings-integration`)

Branch `claude/wonderlings-integration`, made from main 39bc31cc. It holds main, the Dec 10 commits main had dropped, `claude/cool-mayer-anbxg7`, the curriculum waves, the moving lands (949639c) and the answer-key test (b6d5cd7d).

- **Restored:**
  - Dec 10 (5074c9e3 132dc184 46115650 7a41fa11 5ad91b2f): no companion, Clean-Up Creek, one idea per place, Butterfly Meadow, Parrot Perch, Zod 4.
  - Waves aec42123 41cf21ba 6f5d2651 eaaadd12 b5c8dee4 acf9defc: vine swing, reading/science groundwork (not wired in), a right board answers by itself, answer keys and on-ramp, the 24-item floor, endless levels.
  - Dropped extras 9f392cb6, abf8bf80, the pre-push gate, chibi preview slot, frame-manifest builder.
- **Settled:**
  - Main's live skills are kept.
  - Main's 176 subtraction facts serve again at Kelp Forest under their old ids.
  - 38 number-line hops are waiting and 50 plain-sum seesaw ids are retired. Their ids still load, and old right answers still count toward the skill.
  - Godot merges both legacy saves (highest mastery, all earned items, newer settings) and deletes neither.
  - `.github` is removed (Nov 3 "Yes, delete them").
  - Packed lines are undone by splits: `story/castGuides.ts`, `story/scienceLands.ts`, `game/useStageFit.ts`, `game/physics/tuning.ts`, `game/poseStyle.ts`. Ceilings were only lowered.
- **Checks:**
  - verify (typecheck, 2009 vitest / 193 files, Biome, knip, standards, build, budget) passes.
  - sprites:test 69 and GUT 83/83 pass.
  - godot:data and narration drift: none.
  - e2e: 11 failures. Each one was re-run on main 39bc31cc or on the branch before the fixes and failed there too, or is a known gap (stale activity snapshot, phone Reef land page, phone seesaw stones, painting-moves threshold, flaky sound timing).
  - check:fit timed out.
- **Waits on Tyler:**
  - win32 world-map snapshots;
  - whether Godot maps may show one picture per animal until the repaint;
  - Beaker's hanging pose (art still in git at acf9defc);
  - Reef/Waterfall land pages on sideways phones.

## 2026-12-27 · MA1-T65 · Step 1: one activity list (`claude/wonderlings-integration`)

The 204 activities of the plan's table are one typed list that the web app and Godot both read. Nothing plays from it yet; step 5 wires the Jungle.

- **The list:** `story/activities/`, one file per land (the Jungle in two), one field per line. Each row: id `place.gGrade`, land, place, the place's own animal, grade, skill, standards, boards, what the animal does (Dec 26 wording), what the child thinks about, research change, builds-on, evidence, plus `covers`, `homeSkill` and `extra`. The table itself is kept word for word in `docs/curriculum/k5-activities.psv`, and a test compares every row to it field by field.
- **Also new:** `core/grade.ts` (grades PK, K, 1-5), the 357 Washington 2026 codes with their national codes where the plan gives one, the 29 boards (15 new), the 78 research findings, and the importer `scripts/curriculum/import-activities.ts`.
- **Ids:** 83 rows keep an existing id, 5 reuse one, 1 is renamed (`base_ten.fluency_1000`, because `base_ten.add_subtract_1000` is retired), 39 new reading and science ids get their subject prefix, 76 new ids are kept as proposed. 55 existing ids are attached through `covers`, so all 141 ids a save may hold have a home. No id was changed or deleted.
- **Recorded, not moved:** `PENDING_MOVES` lists the 20 skills the code keeps at another place than the table's home (2 play today); `PENDING_SUBJECT` holds Starlit Space (math on the map, science in the table). Tests fail if either goes stale.
- **Changed:** two charted grades follow the table (`measurement.compare_length` 1 to K, `reading.phon.word_chain` K to 1).
- **Godot:** `godot/data/activities.json` (exported by `npm run godot:data`, drift-guarded), read by `ActivityData` (`godot/scripts/world/activities.gd`), with `test_activities.gd`.
- **Checks:** verify:fast passes (2043 vitest / 200 files, types, Biome, knip, standards, build, budget); GUT 91/91; godot:data and narration drift: none.
- **Waits on Tyler:** the id choices that cannot be undone once shipped (the `reading.`/`science.` prefixes, `base_ten.fluency_1000`, `division.missing_factor` for the Seesaw River 3rd-grade row, `multiplication.add_groups` beside the arrays on 2.OA.4).

## 2026-12-27 · MA1-T65 · Step 2: child profiles and saves (`claude/wonderlings-integration`)

Several children per device, each with their own grade, levels, attempts, settings and story. Nothing in an old save is dropped.

- **Web storage:** IndexedDB v4 (name still `mathlings`) adds `learner` (grade, read-aloud, held lands; unknown fields kept), `levels` (one row per skill, empty by default), `children` (ids and database names, no names) and `device` (active child, device-wide sound). Child 1 is the existing database; later children get `mathlings.child.<id>`. Sound settings are copied lazily to the device; everything else stays per child.
- **Backups:** snapshot v4 holds every child; v1, v2 and v3 files still restore, into the playing child. A v4 restore adds missing children and never deletes one.
- **Web UI:** first launch asks the grade after a saved name (Skip keeps "not picked"); with 2+ children the app opens on "Who is playing?" (names or "Child 2", a hear button, nothing about grade or progress); the grown-ups' hub lists children, adds one (name, grade, "Play now?"), changes grade and plays as another; the map shows Switch with 2+ children. No delete control. Adding a child is silent like the name screen (the microphone may be on).
- **Godot:** save v2 with a `profiles` list (`core/save_file.gd`, `SaveFile`). A v1 save, or the merged pair of legacy Mathlings saves, becomes profile `child-1`; skills and Wonderling ids this build does not know stay in the save, other top-level keys go into the profile's `extra`, the v1 file is copied once as `.v1.json`, and a save from a later version is played but never written over. A picker opens with 2+ profiles; the grown-ups' area adds and switches children.
- **Migration tested:** real fixtures of IndexedDB v1 (9a5d928 schema), v2 (1ca5eea9) and v3, each opened at v4 with every row kept and unknown skill ids kept; snapshots v1, v2, v3 imported, v4 round trip; older files into child 2 leave child 1 byte-equal. Godot: the v1 Wonderlings save, both legacy files merged, a v1 with unknown skill and key, a v2 with a missing active id, a future v3.
- **Checks:** `npm run verify` passes (2098 vitest / 211 files, types, Biome, knip, standards, build, budget); GUT 101/101 (10 scripts); `godot:data` and `narration:lines`: no drift. e2e: 126 passed, 48 skipped, 13 failed; the same 13 fail on the step 1 tree in this container (sound unlock and calm levels, privacy timeout, two visual snapshots, phone reef/physics/living). `check:fit` timed out here (its probe skips the name, so the new grade screen is not on its path).
- **Waits on Tyler:** what "held lands" means; calm and motion per child or per device (per child now); asking the grade of the existing child (not asked; "Not picked yet" in the hub); Switch on the map as well as in the hub; deleting a child (no control); the Godot picker shows "Child 1/2" (the Godot save holds no names).

## 2026-12-27 · MA1-T65 · Step 2 review fixes (`claude/wonderlings-integration`)

- **Restore across tablets:** each child row has a random `uid` (backfilled once), carried in snapshot v4. A restore replaces only the child with the same uid; another tablet's child-2 is added as a new child (next free id) instead of overwriting this tablet's child-2. A blank new-install child may take the file child with its id. List rows are written after every child database. An older (v1-v3) backup's sound settings now come back to the device. Backup names are counted in code points, as `checkName` counts them.
- **Web UI:** the grade is asked on first launch even when the name is skipped; "Who is playing?" is said aloud on arrival (device voice) and fits a sideways phone with up to six children (two cards a row, speaker beside the name; e2e at 667x375 and 640x320); the map's Switch button has a two-faces icon and an aria-label; "Play now" after adding a child uses the id the save returned. `shell/ProfileScreens.tsx` and `shell/useChildName.ts` come out of `App.tsx` (ceiling 772 to 739).
- **Godot:** an unreadable save is copied to `<name>.broken-<time>.json` before anything writes; saves go through a `.tmp` file renamed over the save; v2 unknown top-level keys stay at the top; Add a child asks the grade first (nothing is added until one is picked).
- **Curriculum:** Seesaw River 3rd grade keeps its own new `equality.times_unknown` (3.OA.4); `division.missing_factor` stays at Termite Towers (covers of `termite_towers.g3`), so that pending move is gone (19 remain). The table's "builds on" is checked against every row; `PENDING_ROLES` tracks the four Space roster roles; board modes tidied.
- **Waits on Tyler:** where the PK matching and pattern skills live (Toucan Treetops K `covers` them for saves only); which child a pre-profile (v1-v3) backup goes to (the playing child now, no confirm step); whether the map's Switch should sit behind the grown-ups' gate.

## 2026-12-27 · MA1-T65 · Step 3: level and practice rules, and review fixes (`claude/wonderlings-integration`)

Levels, the warm-up, the check schedule and the 1-in-5 shares run in both engines from one set of numbers (`rules/constants.ts`) and 199 shared cases (`rules/cases.json`, copied to `godot/data/rule_cases.json`). Commits 0c4bc56d..16c1b174, then the review fixes ea4042f0..ceabda50.

- **Built:** half-grade levels K.0-5.5 per skill with a saved peak (a drop is never shown); the six-question math warm-up; learned step one (95%, 4 different first-try rights, one from the hardest third) and step two (checks at 7, 21 and 56 days, replacing the 14-day half-life; old saves keep their dates); at most 1 review or check in 5; implicit review; a thinking line on about 1 practice question in 5 (K-1 form, on screen only); a second miss works a different, similar question. IndexedDB v5 (`checks`), snapshot v5; Godot profiles gain `levels`, `checks`, `subject_start`, `warmup_done`.
- **Review fixes:**
  - Restoring an older backup clears this device's check rows (they were left behind and fought the restored mastery).
  - The warm-up climbs at most half a grade above its own questions (`WARMUP_CEILING_ABOVE_ITEMS`); a kindergartner who got every question right was placed at 5.5, now at 1.5.
  - The second-miss twin never repeats the same worked steps and asks for another number when one exists (57 items were twinned with themselves).
  - The level window carries over between visits (built from the attempt log), a level this build cannot read is left as it is, and climbing back to a former peak is not a level-up.
  - A failed check records `failedAt`; only right answers after it count towards step one again (one right answer used to re-hold the skill). Godot's step one now uses the same range rule.
  - Due checks stay one in five at a finished place, with stretch practice between.
  - A skill ever held keeps its stamp and stars after a failed check (web map and Godot region stars).
  - A thinking answer feeds BKT, the range and checks; only the level never moves (`rules/feeds.ts`).
  - `putLearner` merges the per-subject maps.
  - Shared cases now cover step one, the failed-check P(known), `solvedSince`, the feeds table, worked rounds and a 56-day miss.
- **Simulated children** (`rules/sim.test.ts`, the capped warm-up, steepness 1.0-1.6): K-2 92.75% settle within 15 questions after the warm-up, 4.0% under 70% first try, 56.5% at their exact level. K-5: 70.7% settle, 2.2% under 70%. No warm-up or math content exists above 2nd grade, so the 9-in-10 gate covers K-2.
- **Checks:** `npm run verify` passes (2371 vitest / 221 files, types, Biome, knip, standards, build, budget); GUT 133/133 (14 scripts); `godot:data` and `narration:lines`: no drift; e2e play, a11y, profiles and features (the warm-up runs inside them): 70 passed, 8 skipped, 0 failed.
- **Waits on Tyler:**
  - The web does not yet use offers after a miss, CPA stage order, the closest activity, the underneath skill, practice rounds, the land's level display or the 2nd-5th thinking forms; worked rounds are off.
  - Check spacing: 21 and 56 days after the last check, or after step one.
  - Warm-up and math items above 2nd grade, for the K-5 settling gate.
  - Whether the thinking line should be spoken (it is on screen only, and pre-readers cannot read it), and whether the place's line fits every board it is shown on.
  - Steepness 0.8 settles only 88.9%.

## 2026-12-27 — main (46ab9d05) merged into the integration branch

Tyler approved the merge: the moving-lands fixes (fa6b9bab..34d8037d), #40 (the Wonderlings agent team) and #41 (the second answer-key check).

- **Conflicts:**
  - `godot/assets/lands/jungle/land.json`: main's, as asked (the lands' art is main's work).
  - `CLAUDE.md`: both notes kept in the moving-lands paragraph (this branch's "Joined into" note, then main's later reviews).
  - `content/README.md`, `godot/test/README.md`, `scripts/sprites/README.md`: both sides kept; every file in each folder is listed once (`test_land_art.gd` and the `godot_land_*.py` tools added beside this branch's files).
  - `content/answerKeys.test.ts`: this branch's copy. It is main's #41 file (b6d5cd7d, identical) with every check kept and widened to the waiting, retired, true/false and endless items, so nothing main checks is weakened.
- **Main's answer-key file run against this branch** (a type error and 5 failing tests, 4 causes, all this branch's content, none a wrong key):
  - Type error in `breakKey`: this branch added the `truth` answer (true/false seesaws); main's switch had no case for it.
  - 31 `balance:tf:*` true/false seesaws: main read them as missing-pan items. They need their own reader (both pans written and counted, the stones paired off, the id's sentence).
  - 66 seesaws with sentence ids (`balance:?+1=2`, `balance:2=1+?`, `balance:2+4=3+?`): main's `IDS` table had no rule; the id is now solved as the sentence it is, and the pans are read from both labels.
  - 19 Banana Grove vines ("Swing me to one more!/one less!"): new wording, two `WORDS` rules.
  - `balance:3+3:l` by hand, and the broken-key tests: the item is retired on this branch (`RETIRED_CONTENT`), and the tf items threw in `asBalance`; the by-hand table and the pools now cover every item a save can name.
- **Solid ground (main's `test_land_art.gd`):**
  - Slide Rapids and Rhyme Rocks go back to main's measured stages (1300,575 and 310,640). The branch's 710s came from the curriculum wave's cherry-pick (28a12f78), drawn on older art: on today's painting 1300,710 is the water at the slide's foot, and 310,710 is the rock's front edge. Pros of main's: the otter is on the rock top and Dash on the rock's flat, measured with the shadow; con: the web cards sit higher, checked by the land e2e below.
  - Clean-Up Creek (900,700, on the grass between the pond and the dock) gets its ground outline in `godot/test/data/solid_ground.json`, measured by eye on the painting with the 38 x 7 shadow inside it.
- **Checks after the merge:** `verify:fast` passes (vitest 2371 / 221 files, types, Biome, Knip, standards, build, budget); GUT 144/144 (15 scripts); `godot:data` and `narration:lines` leave no drift. e2e (openWorld, no-cover, living, reef, jungle-areas, treetops, visual; 3 devices): 41 passed, 6 failed. Five are the known ones (visual "a started activity" desktop and iPad, phone "painting moves", phone Shell Beach and Coral Garden). The sixth, no-cover "place_valley base_ten_compose" on desktop (Place Valley opens Number Meadow's number line), fails the same way at b7921966 before the merge, so the merge did not cause it; it is left for the Fit phase.

## 2026-12-27 · MA1-T65 · Tyler's profile answers (`claude/wonderlings-integration`)

Tyler answered the six profile questions. Commits a02660c3, 671ce99d, a3b62801, 0ac69ee6, 27daa707 and the docs/e2e commit after them.

- **1. Skill ids: kept.** No file under `mastery/`, `content/`, `core/` or `rules/` changed since the merge (75cce4ef), `godot/data/skills.json` is byte-identical, and no removed line names a skill id.
- **2. An older (v1-v3, one-child) backup asks which child, then confirms** (web, a3b62801). `importBackup(…, into)` writes into the chosen child or a new one; `backupKind` tells a one-child backup from an every-child (v4-v5) one, which still restores everything as before.
  - It always asks, even with one child on the device: "a new child" is always a real choice, and a grown-up who restores by mistake gets a second look before anything is replaced. Con: one more tap when there is only one child.
  - The confirm names the child ("Replace Mia's progress with this backup?" / "Add this backup as a new child?") and has Back; nothing is written before Confirm. A new child's database is written first and the device-list row last, so a failed restore leaves no half child in the list. The child playing now is untouched unless picked; the device's sound follows the backup only when the playing child was picked.
  - A file that is not a backup says so and changes nothing. **Godot has no restore**, so this is web-only.
- **3. Deleting a child: left out.** Recorded as a launch blocker in `docs/plans/2026-11-29-longevity-plan.md` §4.1 (behind the grown-ups' gate, with a confirm that names the child).
- **4. A child who already plays and has no grade is asked once** (web 0ac69ee6, Godot 27daa707).
  - **Where:** the first time a grown-up opens the grown-ups' area, not at launch. Pros: the child usually starts the app, so a gate at launch would stop play or hand the question to a child; the grown-up is already in the area and past the gate. Con: a family that never opens the area is never asked, which is fine because step 3's inferred start is the fallback.
  - It is a card at the top of the area that blocks nothing; "Not now" or an answer marks `gradeAsked` (web learner row) / `grade_asked` (Godot profile), so it never comes back. Every bit of progress stays; the grade only sets where new places start. A child added with a grade, or one whose grade was skipped on first launch, counts as asked. Only a child with progress (mastery or answers) and no grade is asked.
- **5. Godot child names** (27daa707).
  - The name lives only in that child's profile (`name`), never in the device block, `extra`, sync or logs (GUT checks the save holds it once). Older saves get `name: null` and show "Child 1", "Child 2"… until a grown-up names them: nothing is written in place of a name, so a real name and the placeholder can never be confused, and it stays reversible.
  - The rules are the web's: `scripts/godot-names.ts` exports the longest length, blocked words, refusal sentences and 19 shared cases to `godot/data/names.json`; GUT runs every case through `ChildName.check`, and a vitest drift test keeps the file current.
  - Adding a child asks the name, then the grade; nobody is added before the grade. Each child row has "Change name". The picker shows each name ("Play as Mia" for screen readers).
  - Fit: the Godot canvas is 1280x800 stretched, so a 64 px button is 20-31 CSS px on a phone. `UiTheme.tap_scale` grows the picker and the grown-ups' area so every target is at least 56 CSS px, and both scroll. Screenshotted under xvfb at the 8 sizes (390x844, 320x568, 844x390, 667x375, 640x320, 820x1180, 1180x820, 1440x900; `-- --profiles --shot=`): nothing cut off or overlapping. The children now come before the settings so the grade question is the first thing seen. The rest of the Godot screens wait for the Fit phase.
- **6. Held lands = lands finished** (web a02660c3, Godot 671ce99d). The map's finished rule (an open land whose every live place's skills are mastered or earned), with the six `ready.*` extras left out of every place. `heldLands` only grows and keeps ids it does not know. Old saves fill it lazily from existing progress: web at boot and at a switch (not awaited: nothing on the first screen reads it, and awaiting it made two load-sensitive e2e boots miss their 5 s and 15 s waits with two workers) and after every answer (awaited, so a land finished by that answer is held before the next pick); Godot at load, at a switch and after every answer. `godot/data/lands.json` now carries each land's status and each place's skills and `charted` flag.
- **Settled (recorded as Tyler accepted them):** the map's Switch child needs no gate; calm mode is per child; the pre-K pattern and matching skills stay for saves only; one picture per animal on the Godot maps; Beaker's hang pose waits for new art.
- **Checks:** `npm run verify` passes (vitest 2396 / 228 files, types, Biome, Knip, standards, build, budget); GUT 160/160 (17 scripts); `godot:data` and `narration:lines` leave no drift. e2e profiles, profilesFit, a11y, play and features on 3 devices: 71 passed, 12 skipped, 1 failed, a different test each run, always the 5 s wait for the map after a reload in `features.spec.ts`. Measured boot-to-map on this machine is the same before and after this work (median 3.3-3.8 s against 3.4-3.7 s over 32 reloads each, max 4.8 s), so the 5 s wait had no room; those two waits now allow 15 s like the profiles spec's reload waits. `profilesFit.spec.ts` checks the grade question and the restore steps at all 8 sizes (every button whole, on screen, uncovered, 56 px tall, no sideways scroll).

## 2026-12-27 · Step 3 rules wired in play, web and Godot (`claude/wonderlings-integration`)

Commits 1c89969f (shared rules and cases), 10c5f789 (web session), a4187f06 (web play screen, narration), 1df641f0 (Godot), and the land-level and docs commit after them.

- **Wired, both engines, same numbers and shared cases (224 cases, 48 functions):** mixing a held look-alike on its turn (a thinking line may ride on it), offers after first-try misses on two different questions (picture version first, then the skill underneath), the object-picture-number order with a tap back to objects, the closest row, the skill underneath, practice rounds, new-skill worked rounds, thinking lines read aloud, the land level (web).
- **Decisions (reversible, settled here):**
  - **The skill underneath is offered only when this place has questions for it** (`sessionOffers.ts` / `play_steps.gd`). Pros: the child stays with this place's animal (each animal teaches in its own place only); no hand-off to another land. Con: a place without questions for the skill underneath offers nothing after the picture version. Taking it records the current question as missed, then serves up to 3 of its questions as review (`UNDERNEATH_QUESTIONS`, kind review: never moves the level).
  - **Misses for an offer count since the skill's level last moved**, from the attempt log, range-feeding kinds only. Pros: carries over between visits like the level window; a level change starts fresh. Con: an old miss from a previous visit can bring the offer on the first miss of a new visit (the rule is "two different questions", which still holds).
  - **The CPA stage counts first-try rights since the level row was set**, clamped to what the board draws. A board that draws one stage keeps its authored stage. Godot boards draw objects only, so Godot always shows objects; the stage is computed so a pictorial Godot board can join later.
  - **Closest row: only rows with playable questions count.** An easier row plays as review (no worked rounds, no thinking line on it: review is never a new skill's first sight); a harder row as new practice.
  - **Worked rounds are on** wherever the board leaves room: every board but the full-width ones (`number_path`, `bar_model`, `add_three`), whose words sit in a short band on a sideways phone. Shown one step at a time ("Next", then "Your turn") in the words row, never over the board. Godot shows them in the hint row. The animal acting the example out on the board waits for step 4, which reads `served().workedExample` (web) / `served.worked_example` (Godot).
  - **A facts skill is one where more than half its questions are number facts** (`ROUND_FACT_SHARE` 0.5); a round asks only its number-fact questions. Pros: Fact Forest's add-within-20 (121 fact pads, 24 number lines) gets rounds; a skill that is mostly boards does not. Con: none seen; the share is one constant.
  - **Rounds are offered in the words row** (web `RoundCard`, Godot `PlayOffers` under Done) once per skill per visit after 4 questions, only for a held skill; "Not now" ends the offer for the visit. The child sees "Last time: N" and, when it ends, "You answered N!"; no clock, no comparison, nothing won.
  - **Thinking line read aloud:** spoken by the place's animal (`hintVoiceFor`) as `THINK_READ_ALOUD` says: K-1 right after the ask (pre-readers hear everything), 2nd-3rd on a hear button (when asked), 4th-5th on the same button (voice on a tap). Godot reads K-1 lines with the device voice where it has one (`Speech`, `audio/general/text_to_speech` on); silent where it has none.
  - **Where a place's child-thinks line does not fit the board, the line comes from the row the question belongs to** (its skill or covers), else the row of the question's grade. The step name stays in front ("Guess first: ..."), so every line still reads as a thinking question.
  - **Pick-a-reason (2-3) and build-a-reason (4-5)** are built and tested but show only when a row has `reasons` / `reasonParts` (none yet). Without content the form is skipped, so the share stays about 1 in 5. Step 5 authors the content and grades the answer (`ThinkingCaption`'s `onReason`).
  - **Land level: shown to the child**, on each land page's header and beside the Jungle's title held sideways (an upright phone's Jungle title has no room). Reason: the brief says "A land shows the child's level for its own skills only"; it is the child's own progress, never a comparison. Shown in kind: a growing plant with no number through 1st grade (sprouting, growing, blooming, bright flower), a tree with "Grade N" from 2nd grade on; peak only, so a drop is never seen; decorative size, not a tap target. Godot: not yet shown (its land pages are art-only; for the Fit phase).
  - **The 21- and 56-day checks keep counting from the last check.** Pros: a child who passes a check late is tested again a full interval after showing it, not early; matches the design and the shared cases. Con: a child who plays rarely sees fewer checks over a year.
- **Notes:**
  - The 9-in-10 settling goal holds for K-2 now (the warm-up items and content are K-2). **Step 5 must add the grade 3-5 warm-up items and content** (the Jungle's 3-5 rows) before it holds for 3-5.
  - **Hooks for step 4:** the animal acting out the worked example (`served().workedExample` / `worked_example`), the animal's own offer moments. **Hooks for step 5:** `reasons` / `reasonParts` on activity rows (web `ActivityRow`, Godot `activities.json` `reasons` / `reason_parts`), grading `onReason`, the 3-5 warm-up items.
  - New narration: 165 thinking lines and 157 offer and round lines (kinds `think`, `offer`) in each place animal's voice, one batch in `audio/lines.test.ts`; device voice until the next GPU render.
- **Checks:** `verify:fast` passes; GUT 166/166 (18 scripts); `godot:data` and `narration:lines` leave no drift. e2e play, no-cover, jungle-areas, a11y, features on 3 devices: 87 passed, 1 failed, the known no-cover "place_valley base_ten_compose" (fails the same way at 1c89969f, before this work; see the merge entry above). Godot play screen screenshotted under xvfb at the 8 sizes (worked example and hints in the hint row): nothing covered or cut off; the offer row wraps under Done.


## 2026-12-27 · Fit phase: every screen at the 8 sizes, web and Godot (`claude/wonderlings-integration`)

Sizes: 390x844, 320x568 (upright phones), 844x390, 667x375, 640x320 (sideways phones), 820x1180, 1180x820 (tablet), 1440x900 (desktop).

- **The guard: `e2e/fit.spec.ts` + `e2e/fitAudit.ts`** (`npm run check:fit` / `npm run e2e:fit`, about 9-10 min on 4 workers). Seven walks per size: first launch (name, grade, warm-up, prologue), the Jungle map in both zones and the World map, every land page, every Jungle place's play screen (served, after one miss, after two), the Coral Reef's four places, free play (picker and every board), My Jungle's tabs and the journal, the grown-ups (gate, hub, settings, adding a child, who is playing with six). Each screen is measured in the page: no sideways scroll; every control at least 56 px (grown-ups' screens 44; board pieces 40, they are dragged), inside the window once scrolled to, not cut off by a box that hides overflow, and the element a tap at its centre reaches; no text cut off. Two pieces of one pile ("nut 3" under "nut 4") may share a tap: they are the same to the child. Known gaps owned by later work are annotations, not failures (`KNOWN` in the spec, each with its reason; a regression past the recorded size still fails).
  - **Decision: a new spec, `check:fit` pointed at it.** Pros: one measure for every screen and size; the old probe measured overflow only and counted the land backdrop's decorative bleed as "clipped". Cons: needs the Playwright browsers (as every e2e does). The old probe stays as `check:fit:probe`, now finishing in about 6 min (each first-launch screen is waited for only while it can still come; three fixed 4 s waits per reload made it run past 500 s).
  - **Decision: the play-screen misses are walked only where room is short** (phones and the upright tablet); wide screens check the served screen. Pros: keeps the guard near ten minutes. Con: a hint panel on desktop is not walked here (the play and a11y specs cover it).
- **Land pages held sideways on a short screen: cards, not a shrunken painting.** Below `MIN_PAINTING` (560 x 315 CSS px) the page lays out as upright: painting behind, areas as paged cards, compact signposts. Weighed against a minimum painting size with scrolling. Cards win: no scrolling (Tyler's 2026-11-01 rule), every target stays 56 px, works for all 13 lands (all of them overlapped at 640x320 and 667x375, not only Reef and Waterfall). Con: on a sideways phone the guides stand in cards, not on their stages.
- **Upright narrow land pages:** a north-east plaque (Word Waterfall's Storybook Town) moves into the empty east lane level with the west arrows when the page is under 480 px wide; the host's line may use the side lanes (two lines, not one word per line); `PagedGrid` steps its arrows down beside the page dots when no card fits between them (orchard and reef at 320). World map tiles fit their longest word.
- **Targets:** compact signposts 52 -> 56 px (Jungle map and land pages); "Hear the hint" 44/48 -> 56 (the phone CSS had pinned it at 44); "Show me with things" 48 -> 56; journal arrows 48 -> 56. The sound button sits above page headers (z-40): on upright phones and tablets the land and World headers took its taps. Page dots let taps through to the arrows under them.
- **Who is playing (six children), the grown-ups' hub, the World key, the prologue, the grade question:** safe centring and scrolling where they were cut off at the top; one compact row per child on a narrow phone; the hub no longer 150 px wider than an upright phone; the World key table scrolls inside its own box at 320 (grown-ups only, so a scroll there is acceptable).
- **Jungle map:** the bottom button bar wraps instead of running off the left edge at 320; held sideways on a short screen, the canopy's south signpost stands in the bottom-left corner (it covered Jaguar Rocks; on the trail that corner is Banana Grove's, so there it stays centred).
- **Free play:** board names wrap on a narrow phone ("S..." before). The seesaw, towers, berry and make-ten trays: pieces of one pile overlap on a phone, which the guard allows (any stone in a tray is the same stone).
- **Number pad (Kelp Forest):** on screens up to 640 px tall the sum and its picture get smaller and the parts wrap in rows, so the board is barely shrunk: keys 30-34 px -> 56 px at 390, 667 and 844 wide, 47-51 px at 320x568 and 640x320 with the worked example open (known gap below).
- **Godot (screenshotted under xvfb at all 8 sizes, stretch as shipped):** the 1280 x 800 canvas made every button 20-50 CSS px on a phone. `main.gd` now sets `Window.content_scale_factor` from `UiTheme.fit_factor` so a 64 px button is at least 56 CSS px everywhere, counting screen density.
  - **Decision: one window-wide factor, not per-screen scaling.** Pros: every screen (map, lands, picker, grown-ups, boards, celebration) gets it at once; desktop and the sideways tablet are unchanged (factor 1). Con: the canvas a screen lays out in becomes small on a phone (446 x 965 at 390 x 844), so the play screen and the lands page had to learn to rearrange; `UiTheme.tap_scale` on the picker and grown-ups' screens still applies on top and keeps them at least 56 px (no double growth seen in the shots).
  - **`PlayLayout`:** "wide" as before; "narrow" (upright) puts the bubble under the back button; "short" (sideways phone) puts the words in a scrolling left column and the board, Done and the offers on the right. The board shrinks to its holder with no floor (it ran under Done). Lands page: 3 columns upright, 7 on a short sideways screen, names wrap, the grid scrolls.
  - **Upright Godot boards stay small** (the native build is locked to landscape; the React app is the browser build, so upright Godot is only a desktop window someone resized). Recorded, not changed.
  - `-- --boards --shot=<path>` pictures every board kind and its hint; `test/test_fit.gd` checks the factor, the play layout and the lands columns at the 8 sizes.
- **Known e2e failures from the brief, now passing:** phone reef Shell Beach / Coral Garden (and Octopus Cave, which the card layout would have broken): the reef and no-cover specs open a land's area through `openLandArea` (`e2e/helpers.ts`), which pages the cards on a phone. Phone living "painting moves": the short crop shows less water, 1.3% of pixels change in a second at 667 x 375 against 2-4% on larger screens; **decision:** the phone threshold is 0.8% (larger screens keep 2%). Pros: still far above the reduced-motion floor the next test checks. Con: a phone-only regression to faint motion would pass.
- **Not fixed (known, in `KNOWN`):** Coral Garden's fish tray and the free-play seesaw tray on a phone (neighbouring pieces share a tap; paging trays on a phone is the math-engine plan's M10); Kelp Forest's pad at 47-51 px on the two smallest phones with the worked example open (same M10 board work). `physics.spec.ts`'s phone seesaw test still fails for the same tray reason.
- **Checks:** `verify:fast` passes; GUT 171/171 (19 scripts); `godot:data` and `narration:lines` leave no drift; the fit guard (`npm run check:fit`, build included) passes 56/56 at all 8 sizes with the two known gaps annotated (13.7 min with the build, 4 workers). e2e openWorld, reef, jungle-areas, profilesFit, no-cover, physics, living, treetops, play, a11y on 3 devices: with 4 workers 15 tests timed out at 30 s (load: the same tests pass with 2 workers); with 2 workers the failures left are the known ones: no-cover "place_valley base_ten_compose" (desktop) and the phone physics seesaw.
