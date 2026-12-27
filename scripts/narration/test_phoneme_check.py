"""Tests for the phoneme listening gate on synthetic sounds: a noise burst (a clean voiceless stop) passes,
the same burst followed by a 150 ms pitched tone (a stop with a trailing vowel) fails, and held sounds are
never gated. Run with the narration venv: python -m pytest scripts/narration/test_phoneme_check.py"""

import numpy as np # numeric arrays for the test signals

from phoneme_check import gate, longest_voiced_ms # the gate and the voiced-length measure under test

RATE = 24_000  # samples per second, the renderer's rate
rng = np.random.default_rng(7)  # a fixed seed: the same noise every run (zero-mock-ok: test signal, not data)


# Builds a noise burst of the given length in milliseconds; returns the samples. Changes nothing.
def burst(ms: float) -> np.ndarray:
    """A burst of white noise: the release of a voiceless stop, with no pitch."""
    return rng.normal(0, 0.3, int(RATE * ms / 1000))  # unpitched noise


# Builds a pitched vowel-like tone of the given length and pitch; returns the samples. Changes nothing.
def vowel(ms: float, hz: float = 180.0) -> np.ndarray:
    """A steady pitched tone with a few harmonics: a vowel-like voiced sound."""
    t = np.arange(int(RATE * ms / 1000)) / RATE  # time in seconds
    return 0.4 * sum(np.sin(2 * np.pi * hz * k * t) / k for k in range(1, 6))  # fundamental plus harmonics


# Builds silence of the given length in milliseconds; returns the samples. Changes nothing.
def silence(ms: float) -> np.ndarray:
    """Quiet, as at the start and end of a clip."""
    return np.zeros(int(RATE * ms / 1000))  # nothing


# Checks that a short noise burst with no vowel passes the gate. Returns nothing; fails by assertion. Changes nothing.
def test_a_clean_voiceless_stop_passes():
    clip = np.concatenate([silence(100), burst(40), silence(100)])  # /t/ with no vowel
    ms = longest_voiced_ms(clip, RATE)  # its longest voiced run
    assert ms <= 40  # little or no voicing
    assert gate("t", ms)  # passes the gate


# Checks that a burst followed by a 150 ms vowel fails both stop limits. Returns nothing; fails by assertion. Changes nothing.
def test_a_stop_with_a_trailing_vowel_fails():
    clip = np.concatenate([silence(100), burst(40), vowel(150), silence(100)])  # /t/ said as "tuh"
    ms = longest_voiced_ms(clip, RATE)  # the vowel's voicing
    assert ms >= 120  # the vowel is measured
    assert not gate("t", ms)  # and fails the voiceless-stop limit
    assert not gate("b", ms)  # it would fail the voiced-stop limit too


# Checks that held sounds (a hummed m, a vowel) are never gated. Returns nothing; fails by assertion. Changes nothing.
def test_held_sounds_are_never_gated():
    assert gate("m", 600)  # /m/ is meant to be held
    assert gate("a", 900)  # so is a vowel
