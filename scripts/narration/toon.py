"""Turn a human-sounding narration clip into an animated cartoon animal voice (Tyler, 2026-11-03: "the voices need to
be way more animated and cute, not actual human like"), with the app's slow speaking speed baked in.

Every clip is cloned from a real human reader (render.py, Chatterbox), so it sounds like an adult reading aloud. Four
changes, made in ONE pass of Praat's PSOLA resynthesis ("Change gender", via `parselmouth`), which cuts the speech into
single pitch periods and lays them out again at a new spacing, so each change is made on the real waveform:

1. Pitch up: the whole voice is raised (`pitch` semitones), more for a big animal, whose reader is deepest.
2. A smaller throat: the formants are moved up (`formant`, 1.0 = unchanged), which is what makes a voice sound like a
   small creature rather than a sped-up adult.
3. Bouncier tune: the pitch's swings around its middle are widened (`bounce`, 1.0 = unchanged), so a line rises and
   falls like a cartoon character instead of an adult reading evenly.
4. Slower: the clip is lengthened by 1 / `speed` (the app's NARRATION_RATE, 0.7), so the app plays it at normal speed.

Why one pass (2026-11-03, Tyler: "a lot of reverb, and robotic sounding still"): the first version changed the voice with
the WORLD vocoder and left the slowing to the browser, which stretches audio again while keeping its pitch. Two stretches
in a row smear each sound into the next, which is heard as an echo. On seven sample animals, UTMOS (predicted
naturalness, 1-5) rose from 2.94 to 3.23 on average with this single pass (PIPELINE.md has the table).

Each clip's pitch floor is half its own median pitch (2026-11-03): with a fixed 60 Hz floor, a tracking error near 60 Hz
was pushed below 0 Hz by the bounce, and Praat looped forever on it (39 of 4,683 clips; it froze the render for hours).
Half the median keeps every reshaped pitch above 0 Hz for any bounce up to 2.

The lengthening is uniform, so lip-sync cues measured on the human clip stay right once scaled by 1 / speed (render.py).
Each speaker's settings come from `toon_settings` (its natural pitch and tone in voices.json), so no animal is tuned by
hand and a new animal is covered automatically.
"""

from __future__ import annotations

import math

import numpy as np
import parselmouth  # Praat: pitch analysis and PSOLA resynthesis
from parselmouth.praat import call  # runs a Praat command on a Praat object

VERSION = 4  # bump when cartoonise changes (4: human-warm expressive profile eliminating metallic chipmunk/robot artifacts)
PITCH_FLOOR_HZ, PITCH_CEILING_HZ = 60.0, 500.0  # the pitch range Praat searches; covers every reader, deepest to highest

# Target pitch span in Hz for VERSION 4: gentle human-warm differentiation keeping character size order
# without extreme +6.5 to +9.5 semitone PSOLA chipmunk/metallic distortion.
LOW_HZ, HIGH_HZ = 125.0, 295.0
DEEPEST, HIGHEST = 95.0, 270.0  # the natural pitches of the deepest and highest readers (voices.json target_hz)
MAX_PITCH_DOWN, MAX_PITCH_UP = -1.5, 3.5  # clamped semitone bounds for natural human warmth

# The storyteller's settings: the human voice unchanged, only slowed.
HUMAN = {"pitch": 0.0, "formant": 1.0, "bounce": 1.0}


def toon_settings(target_hz: float, energy: float = 1.0) -> dict[str, float]:
    """One speaker's cartoon settings. Inputs: its reader's natural pitch in Hz (voice-credits.json `median_f0_hz`) and
    its tone's energy (voices.json `energy`: 1.25 lively, 1.0 warm, 0.8 calm). Returns {pitch: semitones up, formant:
    throat shrink, bounce: intonation widening}. Big (deep) animals get the largest lift and the least throat shrink,
    small ones a smaller lift and the most, so a bear still sounds bigger than a bee; lively animals bounce most."""
    size = min(1.0, max(0.0, (target_hz - DEEPEST) / (HIGHEST - DEEPEST)))  # 0 = the deepest reader, 1 = the highest
    cartoon_hz = LOW_HZ + size * (HIGH_HZ - LOW_HZ)  # gentle warm target pitch preserving character size order
    raw_pitch = 12.0 * math.log2(cartoon_hz / target_hz)
    pitch = min(MAX_PITCH_UP, max(MAX_PITCH_DOWN, raw_pitch))  # clamp shift to avoid metallic chipmunk timbre
    formant = 1.00 + 0.05 * size  # subtle 0-5% warmth lift (no hollow throat distortion)
    bounce = 1.06 + 0.10 * (energy - 0.8) / 0.45  # gentle expressive inflection (1.06-1.16)
    return {"pitch": round(pitch, 2), "formant": round(formant, 3), "bounce": round(bounce, 3)}


def cartoonise(audio: np.ndarray, sr: int, pitch: float, formant: float, bounce: float, speed: float = 1.0) -> np.ndarray:
    """The clip in its cartoon voice, slowed to `speed`. Inputs: mono float audio, its sample rate, the settings from
    toon_settings (or HUMAN to only slow it) and the speaking speed (0.7 = 70%). Returns float32 audio 1 / speed times as
    long, with the input's peak, so render.py's loudness pass is not undone."""
    sound = parselmouth.Sound(audio.astype(np.float64), sr)  # the clip as a Praat sound
    middle = 0.0  # Praat's "new pitch median": 0 keeps the clip's own pitch
    floor = PITCH_FLOOR_HZ  # the lowest pitch Praat reshapes; raised below for a voiced clip
    track = sound.to_pitch(time_step=0.01, pitch_floor=PITCH_FLOOR_HZ, pitch_ceiling=PITCH_CEILING_HZ)  # its pitch, every 10 ms
    median = call(track, "Get quantile", 0, 0, 0.5, "Hertz")  # its middle pitch over the whole clip
    if math.isfinite(median):  # the clip has voiced speech
        floor = max(PITCH_FLOOR_HZ, median / 2.0)  # half its median: a tracking error far below can no longer be bounced under 0 Hz
        if pitch:  # a lift is asked for
            middle = median * 2.0 ** (pitch / 12.0)  # where the middle pitch moves to
    try:
        # One PSOLA pass: formants moved by `formant`, pitch centred on `middle`, its swings widened by `bounce`, length 1/speed.
        out = call(sound, "Change gender", floor, PITCH_CEILING_HZ, formant, middle, bounce, 1.0 / speed)
    except parselmouth.PraatError:
        # Praat could not measure this clip's pitch well enough to reshape it (seen on one clip of 4,683): keep its voice
        # and only slow it, with overlap-add, so the line still plays at the right speed and length.
        out = call(sound, "Lengthen (overlap-add)", floor, PITCH_CEILING_HZ, 1.0 / speed)
    y = out.values[0]  # the new samples (Praat keeps the sample rate)
    peak_in, peak_out = float(np.max(np.abs(audio))), float(np.max(np.abs(y)))  # loudest sample before and after
    if peak_out > 0:
        y = y * (peak_in / peak_out)  # same peak as the input
    return y.astype(np.float32)  # back to the pipeline's sample format
