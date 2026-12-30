# audio/

Every sound the app makes: the narration (voice-first for pre-readers), and since 2026-11-29 the music, nature
sounds and sound effects of every land (`docs/plans/specs/audio-music-sfx.md`, built with the critique's
required changes). **Nobody who built the music and effects could hear them; every check is a measurement.
Tyler must listen** (spec section 4.4) before `SOUNDSCAPE_FEATURE_ENABLED` in `core/constants.ts` is turned on.
Until then families hear narration only; a grown-up can preview the soundscape on one device with `?soundscape=1`
(`?soundscape=0` turns it back off).

## Narration

- `narration.ts`: `speakText`/`speakPrompt`/`stopSpeaking`. Each line plays from the pre-rendered sprite
  (`sprite.ts`, Howler in HTML5 mode) or, without a clip, an on-device Web Speech voice (never a remote one).
  Every line holds the music's duck from the moment it is asked for until it ends, errs or is stopped, and waits
  first for an effect's main energy (the praise after the correct-answer sound, a hint after try-again, a line after
  a guide's sting). A line the browser refuses before the first tap (a rejected `play()`, a device voice's
  `not-allowed`) is kept (the newest, 30 s) and said right after that tap, unless something newer was said.
- `sprite.ts`: the sprite player; `playSpriteLine(id, { onEnd, onBlocked })` reports Howler's `end` and `playerror`.
- `speakWithName.ts`: a line with the child's name in pieces, under one duck, replayed whole if blocked.
- `nameClip.ts`: the grown-up's recording of the name; plays on the sound engine's voice bus while it runs.
- `lines.ts`, `lineId.ts`, `mouth.ts`: line ids, the narration batch, lip sync.
- `volume.ts`: one master volume (settings `volume`, mute = `audio: false`) for everything; `VolumeControl.tsx` is
  the child's speaker button.

## Music and effects (the sound engine)

| Module | Job |
|---|---|
| `soundIds.ts` | `SOUND_LANDS` (the World + 14 lands), `SFX_EVENTS` (11), `CUES` |
| `sound.ts` | the facade in the entry (about 1 KB gzip): `setSoundPrefs`, `setAudioView`, `playSfx`, `holdVoice`, `beforeSpeech`, `previewSound`, the first-tap unlock (pointerup, touchend, keydown, click; never on the name screens), the `?soundscape=1` preview |
| `soundEngine.ts` | the lazy chunk loaded on the first tap: wires everything below and SFX's `audio/sfx` (loaded when present) |
| `context.ts` | the context's life: hidden / `pause` -> fade, suspend, stop narration; shown -> resume or re-arm the unlock |
| `mixer.ts` | buses (music, ambience, touch and tonal effects, voice), the duck, the speech pocket, the activity high-pass, the limiter with its make-up gain cancelled |
| `mixMath.ts` | pure: dB, scene mixes, duck depths, the dip crossfade, the voice-first invariant over music + ambience + effects |
| `musicLoader.ts` | MUSIC's manifest, WebM/Opus or M4A/AAC, decode at 24 kHz (bed and motifs mono), one decode at a time, only the current land resident |
| `weld.ts` | the loop seam, an equal-gain crossfade inside the decoded PCM |
| `scheduler.ts` | loop boundaries, the motif's breathing, idle fades (3 and 8 minutes), variants, rate limits (one 4 s slot for celebrate + reward) |
| `scenes.ts` | the shell's view -> an audio scene (silent on the name screens, quiet for grown-ups, a reading land's activities ambience only) |
| `tapSfx.ts` | one document click listener: tap, page, guide (or nothing for pieces, signposts and World tiles) |
| `sceneSfx.ts` | every board's pickup / drop through `interaction/scene.ts` `setSceneTap`: pickup, snap (count, pan), return |
| `diagnostics.ts` | `data-sound-*` on `<html>` and the `?soundprobe=1` level meters (the e2e contract; nothing sent anywhere) |
| `musicManifest.ts`, `musicFixture.ts`, `narrationLevels.json` | MUSIC's: the manifest schema, a test fixture, the narration's measured (still assumed) level |

Call sites: `player/useActivityMachine.ts` (try-again on a miss; correct, or the celebration cue for a mastered
skill, as the win's beat opens), `shell/App.tsx` (levels, where the child is, travel, the reward cue inside the
celebration beat), `settings/SettingsView.tsx` (Music and nature sounds, Sound effects: switch + five steps,
preview). Tests: `e2e/sound.spec.ts` with the fixture in `e2e/soundFixture.ts`, plus co-located module tests:
`VolumeControl.test.tsx`, `agreement.test.ts`, `chimes.ts`, `context.test.ts`, `fakeAudio.ts`, `lines.test.ts`,
`mixMath.test.ts`, `mixer.test.ts`, `mouth.test.tsx`, `musicLoader.test.ts`, `musicManifest.test.ts`,
`nameClip.test.ts`, `narration.test.ts`, `sceneSfx.test.ts`, `scenes.test.ts`, `scheduler.test.ts`,
`sound.test.ts`, `soundEngine.test.ts`, `speakWithName.test.ts`, `speech.test.ts`, `sprite.test.ts`,
`tapSfx.test.ts`, `volume.test.ts`, `weld.test.ts`.

## Tried, Superseded & Do-Not-Duplicate

- **Per-Test 15 s Determinism Timeout (Superseded 2026-12-25)**: A temporary 15,000 ms timeout added to the determinism test in `lines.test.ts` was reverted once `testTimeout: 15_000` was set globally in `vite.config.ts` (note: line 78's earlier coverage test timeout remains intact).

## Progress Log

### 2026-12-30
- Updated `sound.test.ts` speech-guard duration assertions for `NARRATION_RATE = 0.88` (35-word prologue guard `~29.5 s`, still well past the `15 s` floor).

### 2026-12-29
- Upgraded `pickVoice()` in `narration.ts` to rank natural/neural local voices ahead of legacy `Zira` (strictly keeping the `localService` COPPA filter) and replaced distorted `0.7x`/`1.15` fallback prosody with natural `0.92x`/`1.02` (`speech.test.ts`).
- Switched hint and correction speakers in `lines.ts` (`lines.test.ts`) from `HINT_GUIDE` (Newton) to each active place's own `guideFor(item)` voice so pre-generated narration IDs match `ActivityPlayer.tsx` with zero Newton hijack.

### 2026-12-28
- Updated `playRetryChime()` in `chimes.ts` to a warm rising curious tone (G4→A4 sine, 6 dB under success, matching spec §1.7), added fallback chime speech offsets in `sound.ts` `beforeSpeech` so chimes never collide with voice onset, and updated `lines.ts` for `"bridge"` CPA and outside-Jungle guide hint/correction voices.

### 2026-12-25
- Reverted the temporary per-test 15,000 ms timeout on the determinism test in `lines.test.ts` after replacing it with the global `testTimeout: 15_000` configuration in `vite.config.ts`.
- Attached a non-enumerable writable `__default` entry (`[0, totalDurationMs]`) to the Howler sprite map in `sprite.ts` preventing Howler 2.2.4's HTML5 `_endListener` from throwing on WebM Blob `Infinity` durations (`sprite.test.ts`), and gave the full narration-line coverage test in `lines.test.ts` a 15 s timeout margin under parallel load.

### 2026-12-10
- Synced complete test and helper file inventory (`chimes.ts`, `fakeAudio.ts`, and 22 co-located `.test.ts[x]` suites).
