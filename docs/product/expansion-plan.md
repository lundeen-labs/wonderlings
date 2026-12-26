# Expansion Plan: from a math jungle to math, reading and science

**Status:** plan, 2026-11-01. **Superseded in part (2026-12-10):** there is no companion or host on every screen; the narrator greets the child by name, each place's animal gives its own hints, and Newton the Elephant guides only his own place, Clean-Up Creek in Rainy Wetlands. **Grounded in:** `core/types.ts`, `persistence/db.ts` (version 2), `shell/App.tsx` (views), `story/lands.ts` (8 lands, Jungle open), `rewards/` (8 Wonderlings, 10 friends), `audio/narration.ts`, `docs/curriculum/architecture.md`, `docs/curriculum/research-competitors.json`, and six research findings (Ello, AdaptedMind, Lucas & Friends, reading, science, system design).

---

## 1. Introduction

### Problem statement
Today Wonderlings teaches only K-2 math. The child has no name in the game. Rewards are 8 Wonderlings and 10 friendship hearts, all tied to math mastery. The only progress record is a thin attempt log (`activityId`, `skills`, `correct`, `predicted`, `ts`). The owner wants four things:
- a learning world for math, reading and science;
- characters that say the child's name, entered once;
- saved completion records;
- a reward system the child chooses from: stickers, characters, backgrounds and themes.

### Context
- The engine does not depend on subject. Content is typed data, renderers are found in a registry by `Activity["type"]`, mastery is a skill graph with Bayesian Knowledge Tracing (BKT) and Elo, and the hint ladder, misconception diagnosis and CPA (concrete, pictorial, abstract) levels already exist.
- Adding a subject means adding new content, scenes and skill nodes. The learning engine stays the same.
- The non-negotiables still hold:
  - no timers, punitive streaks, leaderboards or loot;
  - process praise, mastery-gated;
  - COPPA-clean: no child data leaves the device;
  - voice-first and accessibility-first.
- **Cloud sync is on another branch.** Commit `31678eb` (Firestore sync behind anonymous auth) is on branch `feat/firebase-shell-sync`. It is **not** merged into this branch. As written, it uploads the whole `settings` object. Section 3 sets the rule it must meet before it can merge.

### Objectives
1. A grown-up enters the child's name once. Characters speak it, and it never leaves the device.
2. One reward catalogue with four kinds. Each item unlocks by a fixed, visible rule. The child chooses what to show.
3. Completion records the child can see (pictures) and a grown-up can read (exact numbers and how each is computed).
4. A reading strand: 16 kinds built on the Common Core Foundational Skills.
5. A science strand: 20 kinds built on NGSS performance expectations.
6. Four delivery waves. Each wave ships as a working, tested slice.

---

## 2. Product shape

**The world.** The 8 lands stay. Each land holds **places**. Each place belongs to one subject, has one animal guide, and shows a topic card over the guide ("MATH · Counting", "READING · Rhymes", "SCIENCE · Living things"). This card already exists in `worldmap/WorldMapView.tsx` (`STATION_LOOK`, with `subject` and `topic`). Every place is open. The skill graph *suggests* the next place, and nothing is locked.

**Guides come from the core cast** (the 10-animal spec in `_ideas/BrainBuddies`). The science research proposed 8 new animals, and this plan rejects them: they are off-spec and would each need a new voice. Instead:

| Subject place (Jungle) | Guide | Why this guide |
|---|---|---|
| Math stations (4, existing) | Beaker, Rhythm, Atlas, Pixel | Unchanged |
| **Reading: "Word Waterfall"** (Wave B) | ~~Echo the Parrot~~ the waterfall's own natives | Echo repeats sounds and words, which is the read-along model. (Superseded 2026-12-10: Echo's one place is Parrot Perch in the Jungle.) |
| **Science: "Discovery Grove"** (Wave C) | ~~Journey the Butterfly~~ the grove's own natives | Living things and growth. (Superseded 2026-12-10: Journey's one place is Butterfly Meadow in the Jungle.) |
| Host on every screen | Newton the Elephant | Unchanged |

The later lands (Reef, Sky, Desert and the rest) keep their own place guides. In Wave D each land gets a mix of math, reading and science places.

**What the child sees first (first launch):**
1. **Grown-up screen.** "Grown-up: what should we call your child?" A name field, an optional "Record how to say it" button, and Skip. See section 3.
2. **Newton greets the child by name.** "Hello, Maya! Welcome to the jungle."
3. **The warm-up trail** (existing `placement/`), told as a story, with no score shown.
4. **The map.** One place glows as Newton's suggestion. Every place can be tapped.

On later visits the child goes straight to the map. Newton says "Welcome back, Maya!" and never says "you missed a day".

---

## 3. The child's name

**Chosen approach: a grown-up records the name, the device's own voice is the fallback, and text only is the last resort.**

| Option | Cost | Coverage | Voice match | Verdict |
|---|---|---|---|---|
| A. Pre-render a library of common names | About 280 MB and about 21 GPU hours for 1,000 names × 11 speakers. Name counts are unconfirmed (ssa.gov returned 403). | Misses unusual names and spellings | Good | **Reject** |
| B. Neural TTS on the device (Kokoro 86 to 326 MB, Piper 63 MB) | One large download, seconds of delay on a phone | All names | Sounds like a different person | **Reject for now** |
| C. Device voice, local voices only (`speakWithDeviceVoice`) | 0 MB, instant | All names, but some devices have no local voice | Different voice | **Fallback** |
| D. A grown-up records the name once (about 1 second, 8 to 20 KB) | 0 MB shipped. Needs a microphone prompt. | Every name, pronounced correctly | A parent's voice, which children respond to | **Primary** |

**How a line is spoken.** Every line with a name is stored as two pre-rendered halves: "Great job," and "!". At play time the app plays the first half, then the name clip, then the second half. If there is no recording, it uses the device voice, restricted to local voices only. If there is no local voice either, it skips the spoken name and the speech bubble still shows it.

**Where the name appears.** About 20 line templates: welcome, welcome back, place celebrations and reward cards. It never appears in hints or corrections. At most one name per activity, so it stays special.

**Privacy handling:**
- The name and the recording are stored in new IndexedDB stores (`profile`, `nameAudio`). They are **never** stored in `settings`, never logged, and never sent anywhere.
- Name rules: 1 to 20 characters; letters, spaces, hyphens and apostrophes; a small local profanity filter.
- The backup file includes the **name text by default** and the **recording only if the grown-up ticks a box**.
- The Grown-ups area can change the name, re-record it or delete both, and says in one plain sentence: "Your child's name stays on this device."
- A Content-Security-Policy with `connect-src 'self'` is added, so no future change can send audio or the name off the device without failing loudly.
- **Gate for the Firebase branch.** Before `feat/firebase-shell-sync` merges, it must:
  - send only an allow-listed payload (mastery, reward ids, display settings), never `profile` or `nameAudio`;
  - run only when a new grown-up setting `cloudSync` is on (default **off**);
  - move `signInAnonymously` behind the same setting.

  A test in `shell/App.test.tsx` enforces the payload rule.

---

## 4. Rewards and records

### Item catalogue (`rewards/rewardCatalog.ts`)

| Kind | What it is | First set | Where it shows |
|---|---|---|---|
| **Sticker** | Art the child places on sticker-book pages | One per skill (math, reading, science) plus 6 process stickers | Sticker book |
| **Character** | A companion who sits in the play-screen corner (`player/GuideCorner.tsx`) | The 8 existing Wonderlings (same ids, so old saves keep working), plus one Wonderling per new subject place | Corner companion; Collection |
| **Background** | The scenery behind the map and play screen | One per place, earned when that place is helped (all its skills mastered) | Map and Stage |
| **Theme** | Colour and particle sets (`html[data-theme]`) | Earnable themes are decorative: Rainy Season, Starry Night, Festival, Autumn | Whole app |

**Accessibility is never a reward.** The default, calm and high-contrast themes are always available in Settings. Decorative themes keep Okabe-Ito meaning and pass contrast checks. Seasonal themes stay available permanently once earned and never expire, so they create no fear of missing out.

### Earning rules (pure functions in `rewards/earn.ts`)

| Rule | Example | Grants |
|---|---|---|
| `skillMastered` | Master "Rhyme pairs" | That skill's sticker |
| `placeHelped` | Every skill in Word Waterfall mastered | That place's background and its Wonderling |
| `activitiesCompleted` (cumulative, never resets) | 25, 50, 100, 200 activities | Decorative themes, one at each step |
| `keptGoing` (cumulative) | Solved after using a hint: 5, 15 and 30 times | Process stickers ("You kept going!") |
| `friendHearts` | A jungle friend reaches 3 hearts | A companion accessory |

**Rules for the rules:**
- The same state always gives the same rewards. No randomness, currency, shop, timers or streaks.
- Nothing is ever taken back.
- Every locked item shows its rule in plain words ("Master Counting to get this").
- Rewards are never needed to make progress.
- The system research proposed `firstTryRun` (first-try answers in a row). This plan drops it: it is streak-shaped and rewards speed over effort. `keptGoing` takes its place.

### Where the child chooses
**"My Jungle"** opens from the map and replaces the bare Collection screen. It has four tabs, each with a picture and a spoken label:
- **Stickers:** the sticker book. Drag or tap to place a sticker; the keyboard path is the same as `Stage.tsx`.
- **Friends:** pick the corner companion.
- **Places:** pick the background.
- **Colours:** pick the theme.

Choices apply at once and persist in a `choices` store. A new item is announced with a card voiced by its guide, for example "You got the Rhyme sticker, Maya!"

### Records views

| View | Reader | Shows | Source |
|---|---|---|---|
| **My Journey** (a tab in `story/JournalView.tsx`) | Child | A trail of places helped; stickers and friends earned; one gentle count ("You helped 3 places this week!"). No comparisons, streaks or "missed" wording. One sentence says grown-ups can see progress (UK Children's Code). | `story/progress.ts`, `rewardsOwned` |
| **Progress report** (`parent/ProgressReport.tsx`) | Grown-up | For each subject and skill: mastery %, attempts, first-try %, most common mistake in plain words, last practised, and one "try this at home" idea. Activities per day for the last 14 days. Each number has a caption saying how it is computed. | Extended `attempts`, mastery |
| **Certificate** (`parent/Certificate.tsx`) | Grown-up to print | The name and the place or land helped, rendered to PNG on the device. Nothing is uploaded. | `profile`, story progress |
| **CSV export** | Grown-up | Attempts without the name | `attempts` |

**Richer attempt log.** These fields are added as optional, so old rows still load:
- `kind`, `subject` and `cpaLevel`;
- `hintsUsed` (0 to 3) and `firstTry`;
- `misconceptionTag` and `sessionId`;
- `day` (ISO 8601 UTC date).

New indexes: `byKind` and `byDay`. No per-item stopwatch is stored.

---

## 5. Reading strand

The strand follows the IES K-3 foundational reading practice guide, which rates two practices "Strong": teach the sounds in words linked to letters, and teach decoding and word building. A daily connected-text habit is rated "Moderate". Standards are Common Core RF.

**No microphone in Waves A to C.** Every kind is played by tap or drag, and the hint ladder runs nudge → strategy → narrowed → worked.

| # | Kind | Wave | Standard | One line |
|---|---|---|---|---|
| R01 | `rhyme_pair` Rhyme Pairs | B | RF.K.2.a | Drag a picture to the friend whose word rhymes (cat → hat). |
| R02 | `syllable_clap` Syllable Claps | B | RF.K.2.b | Tap the drum once per beat, then join the chunks (ba-na-na). |
| R03 | `onset_rime_slide` Sound Slider | D | RF.K.2.c | Slide from /s/ to /un/ and hear "sun" blend. |
| R04 | `sound_sort` Sound Sort | B | RF.K.2.d, RF.1.2.c | Sort pictures into baskets by first, then last, then middle sound. |
| R05 | `sound_boxes` Sound Boxes (Elkonin) | B | RF.1.2.d (RF.K.2.d is Sound Pools') | Push one counter per sound into the boxes. This reuses the ten-frame scene. |
| R06 | `sound_swap` Sound Swap | D | RF.K.2.e | Change one sound to make a new word (cat → hat). |
| R07 | `letter_match` Letter Garden | B | RF.K.1.d, RF.K.3.a | Pair each letter with its sound and keyword picture; trace its shape. |
| R08 | `tile_build` Tile Builder | B | RF.K.3.a-b, RF.1.3.b | Drag letter tiles into 3 slots to build a CVC word. |
| R09 | `word_chain` Word Chain Ladder | D | RF.K.3.d | Change one letter per rung (cat → cot → dot). |
| R10 | `vowel_switch` Vowel Switch | D | RF.1.2.a, RF.1.3.c, RF.2.3.b | Drag a silent e onto cap to make cape; sort short and long vowels. |
| R11 | `digraph_magnet` Digraph Magnets | D | RF.1.3.a | sh, ch and th snap together as one sound. |
| R12 | `sight_word` Sight Word Stones | D | RF.K.3.c, RF.1.3.g, RF.2.3.f | See, hear and build a high-frequency word; spaced review per word uses the existing fact scheduler. |
| R13 | `syllable_split` Syllable Splitter | D | RF.1.3.d-f, RF.2.3.c-d | Cut a word into syllables; attach prefixes and suffixes. |
| R14 | `decode_match` Picture Match | D | RF.1.3.b | Read a printed word silently and drag it to its picture. |
| R15 | `act_it_out` Act-It-Out Sentences | D | RF.K.4, RF.1.4.a | Read a decodable sentence and make the scene happen. |
| R16 | `echo_read` Echo Reading | D | RF.1.4.b-c, RF.2.4.b | Re-read one passage three times, tapping along. Untimed, and words-per-minute is never shown. |

**Wave B's six kinds (R01, R02, R04, R05, R07, R08)** form one complete path: from hearing rhymes to building a CVC word. R03 and R06 need extra engineering (crossfade, word-chain graphs), so they move to Wave D.

**Content rules:**
- Words come from a typed word bank (`content/wordBank.ts`). Each entry has its graphemes, phonemes, a picture id and audio ids.
- A build-time invariant fails the build if a decodable item uses an untaught pattern.
- Misconception tags are wired into `PRODUCIBLE_TAGS` and `CORRECTIONS`: same-first-sound-as-rhyme, counting letters instead of sounds, b/d reversal, adding a vowel to a consonant ("buh").

---

## 6. Science strand

Each kind is graded by a fixed rule applied to the child's final setup, using a lookup table rather than a physics engine. BKT, Elo, spaced review, hints and CPA work unchanged.
- **Concrete:** the child acts on the thing.
- **Pictorial:** the child predicts from a picture.
- **Abstract:** the child reads a chart or tally.

NGSS assessment boundaries are built into the graders. For example, warmer and cooler only (no degrees), and one variable changed at a time.

| # | Kind | Wave | Standard | One line |
|---|---|---|---|---|
| S12 | `needs_provider` Give It What It Needs | C | K-LS1-1, K-ESS3-1 | Give a plant and an animal what they need. They droop but never die, and nothing decays over real time. |
| S13 | `habitat_sort` Who Lives Where? | C | K-ESS3-1 (place); 2-LS4-1 (count kinds, Wave D) | Place creatures in forest, pond or burrow. |
| S1 | `push_pull` Roll and Push | C | K-PS2-1 | Change push strength *or* direction, never both, and compare how far it goes. |
| S3 | `sun_shade` Sun, Shade and Warm | C | K-PS3-1, K-PS3-2 | Which is warmer, sun or shade? Place a canopy so the picnic area is shaded. |
| S8 | `material_sort` Materials Market | C | 2-PS1-1 | Press, bend and sort objects by hard/soft, rough/smooth or bendy/stiff. |
| S5 | `light_dark_see` Dark Cave Torch | C | 1-PS4-2 | Aim a torch to find what you can see; glowing things need no torch. |
| S2 | `ramp_target` Ramp Builder | D | K-PS2-2 | Set the ramp height so the marble reaches the mat. |
| S4 | `sound_vibration` Pluck and Feel | D | 1-PS4-1 | Pluck a string to see it shake and hear it; touch it to stop the sound. |
| S6 | `light_materials` Beam Test Sort | D | 1-PS4-3 | Sort materials into clear, cloudy, blocking and shiny. |
| S7 | `signal_pattern` Jungle Telephone | D | 1-PS4-4 | Copy a light or drum pattern across a distance, untimed. |
| S9 | `material_test_pick` Which Material Works? | D | 2-PS1-2 | Choose a material from length-only test data. |
| S10 | `rebuild_pieces` Take Apart, Build New | D | 2-PS1-3 | Rebuild the same pieces into a new shape: nothing lost, nothing added. |
| S11 | `heat_change` Heat and Cool Kitchen | D | 2-PS1-4 | Can it go back? Melted butter yes, cooked egg no. No flames are shown. |
| S14 | `fair_plant_test` Grow Test | D | 2-LS2-1 | Change only one thing between two pots, then step through the days by hand. |
| S15 | `seed_pollen_carrier` Seed and Pollen Trail | D | 2-LS2-2 | A bee or monkey carries pollen or seeds to a new plant. |
| S16 | `parent_young_match` Family Match | D | 1-LS3-1, 1-LS1-2, 1-LS1-1 | Match babies to parents, signals to responses, and animal parts to human inventions. |
| S17 | `weather_tally` Weather Watch | D | K-ESS2-1, K-ESS3-2 | Tally a month of weather icons and prepare for the forecast. |
| S18 | `sky_cycle` Sun, Moon and Seasons | D | 1-ESS1-1, 1-ESS1-2 | Scrub a time-of-day slider with 8 fixed stops; compare daylight bars. |
| S19 | `land_water_map` Map the Water | D | 2-ESS2-2, 2-ESS2-3 | Build a map from tiles; sort water into solid and liquid. |
| S20 | `erosion_defense` Stop the Washaway | D | 2-ESS2-1, 2-ESS1-1 (K-ESS2-2 is Habitat Hills' `science.life.change_home`) | Place roots and rocks so less soil washes away; sort fast and slow changes. |

**Why Wave C has these six kinds:** they depend only on math skills that are playable today (`number_sense.count`, `number_sense.compare`), and none needs sound to work. Kinds that need `measurement.length_units` or `data.picture_graph` (S9, S14, S17, S18) wait until those math skills are playable. Kinds that need sound (S4, S7) wait for Wave D, and ship with captions and visible shaking for when audio is off.

**One correction to the research.** The NGSS page text was returned as paraphrase by the fetch tool. Exact performance-expectation wording must be re-checked on nextgenscience.org before narration copy is written. A Wave C acceptance item covers this.

---

## 7. Engine changes

### Content model (subject-agnostic)
- **`core/types.ts`**
  - Add `Subject = "math" | "reading" | "science"`.
  - Add new `Activity` union variants: 6 in Wave B, 6 in Wave C, the rest in Wave D. Each variant carries only its own data, for example `{ type: "tile_build"; word: WordId; tiles: Grapheme[] }`.
  - Extend `Attempt` with the optional fields from section 4.
- **Subject is not a field on each activity.** It comes from the skill: `SKILL_SUBJECT[skillId]`. That keeps one source of truth.
- **`content/`**
  - Zod variants for each new kind.
  - Generators per subject: `content/readingGenerators.ts`, `content/scienceGenerators.ts`.
  - The word bank and the science tag tables (`content/scienceTables.ts`).
  - The decodability invariant, and the existing misconception and hint-coverage closure.
- **`player/registry.ts`** is unchanged. Each kind adds one renderer and one `registerRenderer` line in `shell/App.tsx`.
- **`scenes/`** gets one builder per spatial kind, each with a pure `deriveAnswer` that round-trips to `gradeAnswer`. Science adds `scenes/sim/`: pure outcome tables (push distance, shadow cells, material tags, soil flow) with one test per table, and a shared check that exactly one variable changed.
- **`player/lifecycle.ts`** gets an optional, skippable "predict" phase before the outcome is shown (science). It is untimed.

### Skill graph per subject
- One graph in `mastery/dag.ts` with ids namespaced by subject, for example `reading.pa.rhyme` and `science.life.needs`. Each node carries its `subject`.
- "The DAG per subject" is a filtered view, so one selector can mix subjects.
- Edges across subjects exist only where a standard needs them. For example, `science.life.needs` requires `number_sense.count`.
- Each subject has its own gateway skill, so each places on its own.
- BKT, Elo, retention and the fact scheduler are unchanged. Sight words use the fact scheduler.

### Narration additions
- **Name halves:** about 20 templates × the speakers who say them (6 to 11) × 2 halves = 240 to 440 clips. That is about 0.5 to 0.9 GPU hours and 6 to 11 MB at the measured 25.5 KB per clip.
- **Phoneme bank:** about 44 clean isolated sounds (/b/, not "buh") for Wave B.
  - Chatterbox's ability to produce stop consonants is **unconfirmed**.
  - Plan: test it first on the 6 stops /b p d t g k/ with a listening check against a written pass rule (no trailing vowel).
  - If it fails, make a one-off human recording, normalised through the existing −18 LUFS chain.
- **Word clips:** about 300 words for Wave B and about 600 more for Wave D. Each word is a whole clip, plus syllable clips for R02.
- **Science prompts:** about 80 lines for Wave C's six kinds; about 700 in total for all 20.
- **Sprite size.** `public/audio/narration.mp3` is 133 MB today. Adding a single sprite per subject would grow the precache past what phones handle well. Split it per subject or land, precache the land the child is in, and lazy-load the rest. This lands in Wave B before the reading clips.

---

## 8. Delivery waves

### Wave A: name, rewards and records
**Add:**
- `profile/profile.ts`, `profile/NameView.tsx`, `profile/NameRecorder.tsx`
- `audio/nameClip.ts`
- `rewards/rewardTypes.ts`, `rewards/rewardCatalog.ts`, `rewards/earn.ts`
- `rewards/MyJungleView.tsx` (tabs), `rewards/StickerBookView.tsx`, `rewards/ChooserView.tsx`
- `progress/summaries.ts`, `parent/ProgressReport.tsx`, `parent/Certificate.tsx`
- art: about 20 stickers and 4 decorative theme token sets.

**Change:**
- `persistence/db.ts`: version 3. New stores `profile`, `nameAudio`, `rewardsOwned`, `choices`. New attempt indexes `byKind` and `byDay`. Copy `collection` into `rewardsOwned` without creating duplicates.
- `persistence/transfer.ts`: snapshot version 3, still importing versions 1 and 2. The name is included by default; the recording only when the grown-up opts in.
- `core/types.ts`: `Attempt` fields.
- `player/useActivityMachine.ts`: the `onComplete` payload.
- `shell/session.ts`: logs the new fields.
- `shell/App.tsx`: views `welcome` and `myJungle`; awards rewards after each session.
- `audio/narration.ts`: `speakTextWithName`.
- `audio/lines.ts` and `scripts/narration/export-lines.mjs`: export the two halves.
- `game/story.ts`, `game/guides.ts`, `player/guideTalk.ts`: `personalise(text, name)`.
- `parent/ParentArea.tsx`: name, recording, progress, certificate, backup options.
- `rewards/award.ts`: thin wrapper over `earn.ts`.
- `rewards/CollectionView.tsx`: becomes the Friends tab.
- `worldmap/WorldMapView.tsx`: chosen background.
- `src/index.css`: `html[data-theme]` tokens.
- `index.html`: CSP.

**Tests:**
- `profile.test.ts`: valid names, trimming, the 20-character cap, rejecting empty or symbol-only input.
- `db.test.ts`: v2 → v3 keeps mastery, attempts and settings; collection rows appear in `rewardsOwned`; running the upgrade twice adds no duplicates; `byDay` works.
- `settings.test.ts`: no `childName` in settings.
- `transfer.test.ts`: v2 imports; v3 round-trips; the recording is left out by default.
- `nameClip.test.ts`: trims silence, normalises the peak to −1.5 dBFS, plays through master volume.
- `narration.test.ts`: plays first half → name → second half; falls back to the device voice, then to text only; a newer line cancels a pending name.
- `earn.test.ts`: deterministic; empty mastery gives nothing; a rule unlocks exactly its item; nothing is revoked.
- `rewardCatalog.test.ts`: unique ids; every skill and place id in a rule exists; every item has art and a plain-words rule.
- `noVariableRatio.test.ts`: no rule type that is random, timed or streak-based; calm and high-contrast themes are never locked.
- `ChooserView.test.tsx`: locked items cannot be picked; a choice persists.
- `summaries.test.ts`: counts per UTC day; empty input gives empty results, not NaN.
- `JourneyView`: no "streak", "missed" or "behind" text.
- `ProgressReport.test.tsx`: every row has a computation caption; the CSV has no name column.
- `App.test.tsx`: the welcome screen shows once, then placement; no outgoing payload contains the profile.

**Acceptance criteria:**
1. On first launch a grown-up enters a name. Newton says it, using the recording, else the device voice, else text.
2. The name appears in the welcome and celebration lines only, at most once per activity.
3. Mastering a skill unlocks its sticker, and the child places it in the sticker book.
4. Background, theme and companion choices persist across reloads.
5. The grown-up Progress report matches the attempt log exactly.
6. The backup round-trips, and v1 and v2 backups still import.
7. axe reports 0 violations on the new views.
8. A network audit shows 0 requests carrying the name.
9. The full suite and the build are green.

**Rough size:** about 18 new files and 17 changed, about 45 new tests, 1.5 to 2 weeks for one developer, plus about 20 sticker illustrations.

### Wave B: reading strand, first 6 kinds and one reading place
**Add:**
- `content/wordBank.ts`, `content/readingGenerators.ts`
- `scenes/buildRhymeScene.ts`, `buildSyllableScene.ts`, `buildSoundSortScene.ts`, `buildSoundBoxScene.ts` (wraps the ten-frame scene), `buildLetterScene.ts`, `buildTileScene.ts`
- `manipulatives/RhymePairs.tsx`, `SyllableClaps.tsx`, `SoundSort.tsx`, `SoundBoxes.tsx`, `LetterGarden.tsx`, `TileBuilder.tsx`
- a path-follow behaviour in `interaction/` for tracing
- `scripts/narration/` phoneme and word line sources; the sprite split per subject in `audio/sprite.ts`.

**Change:**
- `core/types.ts`: 6 variants.
- `content/` schema: variants plus the decodability invariant.
- `mastery/dag.ts`: about 9 reading nodes (PA.rhyme, PA.syllable, PA.initial, PA.final, PA.medial, PA.segment, PRINT.letters, PHON.letter_sound, PHON.cvc_build).
- `story/skills.ts`, `story/lands.ts`: Word Waterfall, guided by its own natives (Echo guides Parrot Perch only, 2026-12-10).
- `worldmap/WorldMapView.tsx`: a `STATION_LOOK` entry.
- `player/diagnose.ts` and corrections: reading tags.
- `player/hints.ts`: reading strategies.
- `shell/App.tsx`: 6 `registerRenderer` lines.
- `rewards/rewardCatalog.ts`: reading stickers, background and Wonderling.

**Tests:**
- one `scene-derive` round-trip per kind;
- generator output passes Zod;
- the decodability invariant fails on a planted untaught pattern;
- the misconception closure;
- keyboard and DomBackend paths for each renderer;
- the DAG has no cycles and reading has its own gateway;
- the sprite split loads only the active subject.

**Acceptance criteria:**
1. A child taps Word Waterfall and plays all 6 kinds by touch and by keyboard.
2. A first miss never auto-solves.
3. Mastery is tracked per reading skill and shows in the Progress report.
4. The phoneme clips pass the written listening check: 0 trailing vowels on the 6 stops.
5. No microphone permission is ever requested.
6. The precache stays at or below today's size, or smaller.
7. axe reports 0 violations.

**Rough size:** about 28 new files and 12 changed, about 60 new tests, 2.5 to 3 weeks for one developer, plus about 300 word illustrations and pictures, and the phoneme recording.

### Wave C: science strand, first 6 kinds and one science place
**Add:**
- `scenes/sim/` tables: push, shadow, light cone, material tags, needs, habitats.
- `scenes/buildNeedsScene.ts`, `buildHabitatScene.ts`, `buildPushPullScene.ts`, `buildSunShadeScene.ts`, `buildMaterialSortScene.ts`, `buildTorchScene.ts`
- 6 renderers in `manipulatives/`
- `content/scienceTables.ts`, `content/scienceGenerators.ts`

**Change:**
- `core/types.ts`: 6 variants.
- `content/` schema.
- `mastery/dag.ts`: about 8 science nodes with edges to `number_sense.count` and `number_sense.compare`.
- `player/lifecycle.ts`: the optional predict phase.
- `story/lands.ts`: Discovery Grove, guided by its own natives (Journey guides Butterfly Meadow only, 2026-12-10).
- `worldmap/WorldMapView.tsx`.
- `player/diagnose.ts`: science tags.
- `shell/App.tsx`: registrations.
- `rewards/rewardCatalog.ts`: science stickers, background and Wonderling.

**Tests:**
- one test per sim table, checking expected outcomes;
- the one-variable-changed check (true and false cases);
- the boundary limits: no item varies strength and direction together, and no degrees appear anywhere;
- `scene-derive` round-trips;
- the predict phase can be skipped and has no timer;
- the misconception closure.

**Acceptance criteria:**
1. All 6 kinds play in Discovery Grove.
2. Each item's outcome replays exactly the same.
3. Every warm or cool cue uses a label or icon as well as colour.
4. NGSS wording is re-checked on nextgenscience.org and cited in `docs/curriculum/`.
5. Science mastery appears in the Progress report.
6. axe reports 0 violations.

**Rough size:** about 26 new files and 10 changed, about 55 new tests, 2.5 to 3 weeks, plus about 40 object and organism sprites in the glossy 2.5D style.

### Wave D: the rest
Split into four slices. Each ships on its own.
- **D1, reading:** R03, R06 and R09 to R16. Dolch-based sight words. Decodable micro-stories.
- **D2, science:** S2, S4, S6, S7, S9 to S11 and S14 to S20, after `measurement.length_units` and `data.picture_graph` become playable.
- **D3, world:**
  - reading and science places in the other lands;
  - "Call a friend": a guide talks to the child by name for 10 to 20 seconds, with no task;
  - a "Today's adventure" mix of 4 to 6 items across subjects, sized by item count, not minutes;
  - "Show me" worked-example re-enactments for each misconception tag;
  - a bounded story-maker built from fixed sets;
  - seasonal themes.
- **D4, optional voice:** read-aloud on the device only, behind a grown-up setting that is off by default.
  - Web Speech with `processLocally = true` only after `available()` confirms a local pack. Otherwise tap only.
  - Audio is dropped from memory after each match.
  - A miss never counts against mastery without a tap to confirm.

**Tests and acceptance** follow the same pattern as Waves B and C: round-trips, closure, invariants, axe, and a network audit with 0 audio requests.

**Rough size:** 6 to 8 weeks in total across the four slices.

---

## 9. Adopt, adapt, avoid

| Product | Feature | Call | Wonderlings version | Source |
|---|---|---|---|---|
| Ello | Listen-and-respond hint sequence (bounce, highlight, sound out) | Adapt | The hint ladder per word; tap to hear. No hesitation timer. | https://www.ello.com/how-it-works |
| Ello | Cloud speech and LLM processing, 30-day audio retention | Avoid | Nothing leaves the device; CSP `connect-src 'self'` | https://ello.com/legal/childrens-privacy-policy |
| Ello | Science of Reading, "I Do, We Do, You Do" | Adopt | Demo clip, then scaffolded items, then unassisted items that feed BKT | https://www.ello.com/how-it-works |
| Ello | Decodable books (1,200+ claimed) | Adapt | Original micro-stories with a build-time decodability check | https://apps.apple.com/us/app/ello-2-0-learn-reading-math/id6739630070 |
| Ello | Stars spent in a Prize Store on a Learning Tree | Adapt | My Jungle: fixed unlocks, no currency | https://www.ello.com/how-it-works |
| Ello | Child profile with name, age, birth month and grade | Adapt | First name or nickname only, kept on the device | https://ello.com/legal/childrens-privacy-policy |
| Ello | Daily quests of up to 15 minutes | Adapt | "Today's adventure" by item count, no clock (Wave D) | https://www.ello.com/how-it-works |
| AdaptedMind | Pretest placement | Adapt | Story warm-up trail, no score, skippable | https://www.adaptedmind.com/ |
| AdaptedMind | Explanation video on a miss | Adapt | "Show me" re-enactment in the same manipulative, keyed by misconception | https://www.adaptedmind.com/ |
| AdaptedMind | Points, badges and monsters | Adapt | Mastery-only unlocks, never points per answer | https://www.adaptedmind.com/ |
| AdaptedMind | Points spent on prizes | Avoid | No shop (from reviews, unconfirmed) | https://www.commonsense.org/education/reviews/adaptedmind/teacher-reviews/4667896 |
| AdaptedMind | Emailed reports | Avoid | On-device report, print or CSV | https://www.adaptedmind.com/ |
| AdaptedMind | Reading, science and social studies as sibling subjects | Adapt | Subject-tagged places on one map | https://www.adaptedmind.com/Begin-Enrollment.html |
| AdaptedMind | Third-party analytics and ad tags (seen on the marketing site) | Avoid | None | https://www.adaptedmind.com/ |
| Lucas & Friends | Character phone and video calls | Adopt | "Call a friend" that says the name (Wave D) | https://apps.apple.com/app/id6744884306 |
| Lucas & Friends | Many short mini-games | Adapt | New kinds routed through the skill graph, not a free menu | https://apps.apple.com/us/app/-/id1613310657 |
| Lucas & Friends | Stickers, seasonal sticker packs | Adopt | Sticker book; seasonal items never expire | https://apps.apple.com/us/app/-/id1480696573 |
| Lucas & Friends | Milestone certificates, a learning bar that only fills | Adopt | Printable certificate; per-place progress never goes down | https://apps.apple.com/app/id1498466300 |
| Lucas & Friends | Seasonal themes | Adopt | Decorative themes, permanent once earned | https://apps.apple.com/us/app/-/id1613310657 |
| Lucas & Friends | Offline, ad-free, no data collected (self-reported) | Adopt | Already the default; plus a plain privacy card | https://rvappstudios.com |
| Lucas & Friends | Split-screen two-player math drills | Avoid | Competitive and drill-only | https://apps.apple.com/app/id1525694602 |
| Standards | IES K-3 reading guide; Common Core RF; NGSS | Adopt | The source of every kind's standard | https://ies.ed.gov/ncee/WWC/PracticeGuide/21 · https://www.thecorestandards.org/ELA-Literacy/RF/K/ · https://www.nextgenscience.org/ |

**Confidence note.** Ello's pedagogy claims are its own marketing text. AdaptedMind's inner pages did not render, so its reward-economy and reading details come from reviews and are unconfirmed. Lucas & Friends' sticker earning and any name use are unconfirmed. Treat these as design inspiration, not evidence.

---

## 10. Risks and open questions for the owner

### Risks (engineering; the plan already handles them)
1. **Sprite size.** 133 MB today. Mitigation: split per subject or land and lazy-load (Wave B).
2. **Phoneme audio quality.** A stop sound with a trailing vowel teaches the wrong thing. Mitigation: a written listening gate, with human recording as the fallback.
3. **The Firebase branch.** Merged as written, it would upload settings. Mitigation: the section 3 gate and a payload test.
4. **Art volume.** About 20 stickers in Wave A, about 300 reading pictures in Wave B, about 40 science sprites in Wave C. All must follow the glossy 2.5D chibi style.
5. **Missing math prerequisites.** S9, S14, S17 and S18 need math skills that are charted but not playable yet.

### Open questions (each has a default; if nobody decides, the default ships)

| # | Decision | Recommended default |
|---|---|---|
| 1 | **Public product name.** The app will teach more than math. Keep "Mathlings"? | **Decided 2026-12-26:** the app and its creatures are now "Wonderlings" (see `docs/product/rename-wonderlings.md`). The map title changed in one place (`WORLD_TITLE`). |
| 2 | How the name is spoken | Grown-up recording first, device voice second, text only last |
| 3 | Is the name in the backup file? | Name text yes; the recording only if the grown-up ticks the box |
| 4 | Cloud sync | Off, and it can never carry the name or the recording |
| 5 | Phoneme audio source | Try Chatterbox first; a one-off human recording of about 44 sounds if it fails the listening check |
| 6 | High-frequency word list | Dolch, believed public domain (licence unconfirmed; check before Wave D1) |
| 7 | Phonics teaching order | Start with sounds you can stretch (s, m, f, a), then stop sounds. Cite the chosen order in `docs/curriculum/`. |
| 8 | Microphone and voice reading | None in Waves A to C; on-device only and off by default in D4 |
| 9 | Subject guides | ~~Echo the Parrot for reading~~; ~~Journey the Butterfly for science~~ (superseded 2026-12-10: no subject-wide guides; Journey guides Butterfly Meadow only) |
| 10 | Natural-disaster items (volcano, earthquake) | Include as gentle cartoons, with a grown-up setting to hide them |
| 11 | Science kinds that need sound | Ship with captions and visible shaking; sound plays when audio is on |
| 12 | Which reward kinds get new art first | Stickers and backgrounds. Characters reuse the 8 Wonderlings; themes are colour tokens. |