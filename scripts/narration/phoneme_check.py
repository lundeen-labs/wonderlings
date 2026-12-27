"""The written listening gate for isolated phoneme clips (expansion plan §7 and Wave B acceptance 4).

A stop sound said with a vowel after it ("buh" for /b/) teaches the wrong sound, so every stop clip must end
without a vowel. A vowel is voiced and steady: a run of frames with a clear pitch. This script measures,
for each clip, the longest run of voiced frames (Praat's autocorrelation pitch, via praat-parselmouth), and
fails a stop clip whose longest voiced run is longer than the limit:

  voiceless stops /p/ /t/ /k/   at most 40 ms voiced   (they have no voicing of their own; any run is a vowel)
  voiced stops /b/ /d/ /g/      at most 70 ms voiced   (a short voice bar during the closure is allowed)

Continuous sounds (/s/ /m/ /f/ and the vowels) are not gated: they are meant to be held.

Usage:  python scripts/narration/phoneme_check.py <clip.wav>=<phoneme> [...]
Prints one line per clip (phoneme, longest voiced run in ms, PASS or FAIL) and exits 1 when any clip fails.
"""

from __future__ import annotations # let type hints refer to names defined later

import sys # argv for the clip arguments and sys.exit for the exit code
from pathlib import Path # file paths

import numpy as np # array maths on the clip's samples
import parselmouth # Praat's pitch tracker

VOICELESS_STOPS = {"p", "t", "k"}  # no voicing of their own
VOICED_STOPS = {"b", "d", "g"}  # a short voice bar during the closure is natural
LIMIT_MS = {**{s: 40.0 for s in VOICELESS_STOPS}, **{s: 70.0 for s in VOICED_STOPS}}  # the most voicing each may carry
TIME_STEP = 0.005  # pitch frames every 5 ms


def longest_voiced_ms(samples: np.ndarray, rate: int) -> float: # the longest voiced run, in milliseconds
    """The longest run of consecutive voiced frames in a mono clip, in milliseconds (0 when nothing is voiced)."""
    pitch = parselmouth.Sound(samples.astype(np.float64), sampling_frequency=rate).to_pitch(time_step=TIME_STEP, pitch_floor=75, pitch_ceiling=600)  # autocorrelation pitch track
    voiced = pitch.selected_array["frequency"] > 0  # a frame with a pitch is voiced
    best = run = 0  # the longest run so far and the current one
    for v in voiced:  # walk the frames in time order
        run = run + 1 if v else 0  # extend or reset the current run
        best = max(best, run)  # keep the longest
    return best * TIME_STEP * 1000  # frames to milliseconds


def gate(phoneme: str, voiced_ms: float) -> bool: # pass/fail verdict for one phoneme
    """True when a clip of this phoneme passes: a gated stop within its limit, or any ungated sound."""
    limit = LIMIT_MS.get(phoneme)  # the stop's limit, or None for a sound that may be held
    return limit is None or voiced_ms <= limit  # held sounds always pass


def check(path: Path, phoneme: str) -> tuple[float, bool]: # measure and judge one clip
    """Measure one WAV clip for one phoneme. Returns (longest voiced run in ms, passed)."""
    snd = parselmouth.Sound(str(path))  # the clip, any rate
    mono = snd.values.mean(axis=0)  # mix to mono
    ms = longest_voiced_ms(mono, int(snd.sampling_frequency))  # its longest voiced run
    return ms, gate(phoneme, ms)  # the measure and the verdict


def main(argv: list[str]) -> int: # the command-line entry
    """Check every `clip=phoneme` argument; print a line each; return 1 if any fails."""
    failed = 0  # how many clips failed
    for arg in argv:  # each clip
        clip, _, phoneme = arg.partition("=")  # path=phoneme
        ms, ok = check(Path(clip), phoneme)  # measure it
        failed += 0 if ok else 1  # count a failure
        print(f"/{phoneme}/  {ms:6.0f} ms voiced  {'PASS' if ok else 'FAIL'}  {clip}")  # one line per clip
    return 1 if failed else 0  # the gate's exit code


if __name__ == "__main__": # run only when executed as a script, not when imported
    sys.exit(main(sys.argv[1:])) # exit with 1 when any clip failed, else 0
