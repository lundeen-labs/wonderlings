# Offline narration pipeline

Narration is behind `AUDIO_FEATURE_ENABLED` in `core/constants.ts` (off 2026-10-14, on again
2026-10-18). Every animal speaks in its own voice, and its mouth moves with the words (lip sync).

## Voices and lip sync

**Current engine (2026-11-01): Chatterbox with human reference voices.** Tyler reported the Kokoro voices
"still sound kind of robotish". Measured with UTMOS (predicted naturalness, 1 to 5; scripts in
`E:/tools/chatterbox-audition/`), on the same Beaker and Newton lines:

| Voice | As recorded | Played at 0.5x |
|---|---|---|
| Kokoro, pitch-shifted (what shipped) | 2.60 | 1.92 |
| Chatterbox cloned from the Kokoro clip | 3.39 | 2.63 |
| Chatterbox built-in voice | 3.44 | 2.66 |
| **Chatterbox cloned from a real human reader** | **4.40** | 3.52 |

The slow-down rate matters as much as the voice. The human-reference clips measured 4.40 as recorded, 4.36 at
0.8x, 4.26 at 0.7x, 4.04 at 0.6x and 3.51 at 0.5x. The app plays at `NARRATION_RATE = 0.7`
(`core/constants.ts`), and the clips are recorded at natural speed, so the speed can change without a re-render.

Each speaker is cloned from about 12 s of one LibriTTS-R reader (CC BY 4.0, Koizumi et al. 2023). The reader
is the one whose median pitch is nearest the animal's profile, so no pitch shifting is needed: Newton
reads at 95 Hz and Beaker at 220 Hz. Readers and utterance ids are listed in `voice-credits.json`. The credit
line is shown in the Grown-up area. Emotion follows the line's kind (`EMOTION` in `render.py`):

- Praise and story lines use exaggeration 1.3 (over the top, as Tyler asked).
- Asks and re-reads use 0.6 (warm).
- Hints and corrections use 0.5 (calm).

Every clip is then normalised to -18 LUFS, with peaks kept under -1.5 dBFS.

**Cartoon voices (2026-11-03).** Tyler: *"the voices need to be way more animated and cute, not actual human like."*
After lip sync, every clip goes through `toon.py`: one pass of Praat's PSOLA resynthesis ("Change gender", via
`praat-parselmouth`), on the CPU, with no re-recording. The pass makes each animal a cartoon AND slows every clip to the
app's speaking speed (`NARRATION_RATE`, 0.7, read from `core/constants.ts`), so the app plays clips as recorded. The
narrator keeps its human voice and is only slowed. The animal settings come from its reader's measured pitch
(`voice-credits.json`) and its tone (`voices.json` `energy`):

| Change | Biggest animal (95 Hz reader) | Smallest animal (270 Hz reader) |
|---|---|---|
| Pitch raised to | about 165 Hz (+9.5 semitones) | about 390 Hz (+6.5 semitones) |
| Throat made smaller (formants up) | 10% | 18% |
| Tune made bouncier (pitch swings widened) | 30% (calm animals) to 50% (lively animals) | same |
| Speed | 70% (every clip, narrator too) | same |

**Why one pass.** The first version (WORLD vocoder, `pyworld`) changed the voice and left the slowing to the browser,
which stretches audio again while keeping its pitch. Tyler: *"a lot of reverb, and like robotic sounding still."* Two
stretches in a row smear each sound into the next, which is heard as an echo. UTMOS (predicted naturalness, 1 to 5) on the
same seven sample lines, each heard at 70% speed:

| Animal | Human reader | WORLD, then browser slow-down | One PSOLA pass |
|---|---|---|---|
| Newton | 4.31 | 3.52 | 3.53 |
| Beaker | 4.44 | 3.37 | 3.52 |
| Zen | 4.44 | 3.13 | 2.99 |
| Shelly | 4.17 | 2.36 | 2.79 |
| Bruno | 4.21 | 2.69 | 3.46 |
| Hummy | 3.40 | 1.70 | 2.26 |
| Moss | 4.45 | 3.84 | 4.04 |
| **Mean** | 4.20 | 2.94 | **3.23** |

The slowing is uniform, so the lip-sync cues measured on the human clip are divided by the speed (`render.py`
`slow_cues`). A clip Praat cannot reshape keeps its voice and is only slowed (overlap-add). Copies are cached beside each
clip as `<clip>.toon-<settings>.wav`; changing `toon_settings`, the speed, or `toon.VERSION` makes new ones. Changing
`NARRATION_RATE` now needs a re-render (about 2 minutes on the CPU when every clip is cached). Run the final pass with the
same flags the clips were recorded with (`--tempo 1.0 --stretch none`); other flags miss the cache and re-record
every line on the GPU.

Each clip's pitch floor is half its own median pitch (`toon.VERSION` 3). With a fixed 60 Hz floor, a pitch-tracking
error near 60 Hz was pushed below 0 Hz by the bounce, and Praat looped forever on it: 39 of 4,683 clips, which froze
the whole render for hours with its workers at full CPU. Half the median keeps every reshaped pitch above 0 Hz.

**Rendering in parallel under a GPU cap.** One Chatterbox worker leaves the GPU about 20% busy, because its
token loop is single-threaded Python. So `npm run narration:build` runs `render_parallel.py`, which works like this:

- It starts a worker, then measures GPU use every 20 seconds.
- It adds a worker while GPU use is under 65% and there is VRAM to spare.
- It retires the newest worker when GPU use stays above 80% (Tyler's cap). The worker reads a `STOP-<pid>` file
  between clips, so no clip is cut off.
- Workers claim clips with atomic `.claim` files, so they never render the same line twice. A dead worker's claim
  expires after 10 minutes.
- Workers run at below-normal CPU priority.
- When every worker is done, one final `render.py` pass renders any leftovers, computes lip sync and packs the sprite.

The Kokoro table below is the previous engine. It is still available with `npm run narration:build -- --engine kokoro`.

| Animal | Kokoro voice | Speed | Pitch | Spec voice profile |
|---|---|---|---|---|
| Newton (elephant) | bm_george | 86% | -2 | deep, calm, methodical |
| Beaker (monkey) | af_bella | 108% | +3.5 | high-pitched, excited, rapid |
| Palette (toucan) | af_aoede | 100% | +2 | musical, varied pitch |
| Sage (jaguar) | af_nicole | 90% | -0.5 | whispered, dramatic storyteller |
| Rhythm (frog) | am_puck | 100% | +3 | cheerful, rhythmic, musical |
| Zen (sloth) | bf_emma | 82% | -1 | soft, soothing |
| Echo (parrot) | af_sky | 106% | +4.5 | talkative, social |
| Atlas (gorilla) | am_onyx | 88% | -3 | deep, supportive, protective |
| Pixel (chameleon) | af_kore | 100% | +1 | clever, adaptable, helpful |
| Journey (butterfly) | af_heart | 95% | +2 | light, inspiring |

The table lives in `scripts/narration/voices.json` (pitch in semitones, applied by ffmpeg's
`rubberband` filter after Kokoro). Who says a line is part of its id (`narrationLineId(text, speaker)`):
the place's guide asks and praises and gives its own hints and corrections (no companion animal, 2026-12-10), the narrator tells the story, Echo re-reads the question in
his own voice, and story moments are said by their speaker.

**Lip sync.** Every clip is analysed by [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync)
1.13 (MIT; `E:/tools/rhubarb`, override `RHUBARB`) with its script, which writes the mouth shape for
every moment of the clip (Preston Blair's A to F plus X at rest). They ship as
`public/audio/narration-mouth.json` (`id -> "B0,D130,..."`). Each animal has six mouth frames
(`sprites/<animal>/mouth_A..F.webp`), drawn from its base picture by Qwen-Image-Edit (the "mouth"
sequence in `scripts/sprites/cast.py`) and packed by `python scripts/sprites/pack.py mouths <animal>`,
which composites only the changed mouth onto the resting frame so nothing else on the face moves.
While a clip plays, `audio/mouth.ts` reads the audio element's own position in the clip on every
frame and the speaking animal shows the matching mouth, so the mouth stays on the sound even when
playback starts late. A device voice (no cues) talks on a steady open-close rhythm.

## How a line is spoken

```
text --narrationLineId--> id --> Kokoro sprite clip (Howler)      offline, one warm voice
                                    | line missing, or sprite failed to load
                                    v
                          Web Speech, on-device voices only       voice.localService === true
                                    | no on-device English voice
                                    v
                                 silence
```

- **Sprite**: `public/audio/narration.{webm,mp3}` plus `narration.json` (`id -> [startMs, durationMs]`),
  rendered by Kokoro-82M (Apache-2.0) and played by `audio/sprite.ts` through Howler's HTML5 mode. It is
  loaded lazily on the first spoken line from same-origin static files. Offline caching follows the kill
  switch (`scripts/narration/workbox.ts`): with audio off nothing narration-related is precached, so
  installs do not download ~93 MiB for a silent feature; with audio on the manifest and the WebM (38 MiB)
  are precached and the MP3 (55 MiB, only older Safari picks it) is cached on first use. A failed sprite
  load is retried after 30 seconds. `durationMs` is the clip plus 60 ms of trailing silence, so a timer-based
  stop never clips the last word. The audio is fetched into a Blob and played from an object URL (a CSP
  needs `media-src 'self' blob:`).
- **Fallback**: the browser's Web Speech API restricted to voices that run on the device. A remote voice
  would send the text off the device, so with no local voice the app stays silent.
- **Stopping**: `stopSpeaking()` stops both paths; a line still waiting for the sprite when it is called
  is never spoken afterwards.

## What gets rendered

`audio/lines.ts` (`allNarrationLines`) lists every string the app can say, each with a stable id (a hash of
the whitespace-normalised text): Pip's story asks, process praise (first-try and after-a-miss), all four
hint rungs and every misconception correction, for every item in `CONTENT` (the finite pool sessions
serve). `audio/lines.test.ts` fails the build when `scripts/narration/lines.json` or
`public/audio/narration.json` is behind the content, so changing any spoken copy means re-running:

```bash
npm run narration:build      # export lines -> Kokoro on the GPU -> ffmpeg sprite (webm + mp3)
```

| Step | File | What it does |
|---|---|---|
| Extract | `scripts/narration/export-lines.mjs` | Loads `audio/lines.ts` through Vite's SSR loader (extensionless imports) and writes `lines.json` |
| Render | `scripts/narration/render.py` | Kokoro `af_heart`, speed 0.9, 24 kHz, one cached WAV per line |
| Pack | same | ffmpeg concat with 150 ms gaps, encoded to Opus 32 kbps and MP3 48 kbps, plus the manifest |
| Orchestrate | `scripts/narration/build.mjs` | Runs the two steps above with the Kokoro venv |

The renderer needs the Kokoro venv outside the repo (`E:/tools/kokoro-venv`, override with
`KOKORO_PYTHON`; Python 3.12, `kokoro`, `soundfile`, CUDA torch, the `en_core_web_sm` spaCy model) and
`ffmpeg` on PATH. Rendered clips are cached in `E:/tools/kokoro-cache` (override with `NARRATION_CACHE`),
keyed by text and voice settings, so a re-run only renders lines that changed and re-encodes nothing when
the set is unchanged.
