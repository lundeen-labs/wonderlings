"""Cut isolated consonant sounds out of rendered words (Wave B phoneme bank, expansion plan §7).

A speech engine asked for "b" says "bee", and asked for "buh" adds the vowel the phoneme bank must not have.
So each consonant is cut from the start of a word that begins with it ("bat" gives /b/): the word is rendered
in the reading guide's voice, the vowel's onset is found as the start of the first steady voiced run (Praat's
pitch track), and the clip keeps only what comes before it, with a 5 ms fade so it ends cleanly. Every cut is
then checked by `phoneme_check.py` (no trailing vowel), and only passing cuts are kept.

Usage (narration venv, GPU):
  python scripts/narration/phoneme_cut.py --out E:/tools/phonemes --speaker dash b=bat d=dog g=gum p=pig t=top k=cup
Prints one line per sound with its length and the gate's verdict; exits 1 if any sound fails the gate.
"""

from __future__ import annotations # allow forward type references

import argparse # command-line parsing
import sys # process exit
from pathlib import Path # file paths

import numpy as np # array maths on the audio
import parselmouth # Praat bindings for the pitch track
import soundfile as sf # write wav files

from phoneme_check import TIME_STEP, check  # the listening gate and its frame step
from render import SAMPLE_RATE, normalise_loudness, pick_device, trim_edges  # the renderer's own rate, loudness and trimming

VOWEL_RUN_MS = 60.0  # a voiced run at least this long is the vowel
FADE_MS = 5.0  # the fade-out at the cut


def vowel_onset(audio: np.ndarray) -> int:
    """The sample where the first voiced run of at least VOWEL_RUN_MS begins (the vowel), or -1 when none."""
    pitch = parselmouth.Sound(audio.astype(np.float64), sampling_frequency=SAMPLE_RATE).to_pitch(time_step=TIME_STEP, pitch_floor=75, pitch_ceiling=600)  # the pitch track
    voiced = pitch.selected_array["frequency"] > 0  # voiced frames
    need = int(VOWEL_RUN_MS / 1000 / TIME_STEP)  # frames in a vowel-length run
    run = 0  # the current run
    for i, v in enumerate(voiced):  # frames in time order
        run = run + 1 if v else 0  # extend or reset
        if run >= need:  # the vowel has started
            start_time = pitch.xs()[i - need + 1] - TIME_STEP / 2  # the run's first frame, from its centre to its start
            return max(0, int(start_time * SAMPLE_RATE))  # in samples
    return -1  # no vowel found


def cut_consonant(audio: np.ndarray) -> np.ndarray:
    """Everything before the vowel, faded out over FADE_MS. Raises when the word has no vowel to cut at."""
    onset = vowel_onset(audio)  # where the vowel starts
    if onset <= 0: # no vowel was found
        raise ValueError("no vowel onset found")  # nothing to cut at
    head = audio[:onset].copy()  # the consonant
    fade = min(len(head), int(SAMPLE_RATE * FADE_MS / 1000))  # fade length in samples
    head[-fade:] *= np.linspace(1.0, 0.0, fade)  # a clean end, no click
    return head # hand back the faded consonant


def main() -> int:
    """Render each word, cut its first consonant, gate it, and keep the passing cuts."""
    ap = argparse.ArgumentParser() # parser for the command line
    ap.add_argument("--out", type=Path, required=True)  # where passing cuts go
    ap.add_argument("--speaker", default="narrator")  # whose voice (E:/tools/chatterbox-voices/<speaker>.wav)
    ap.add_argument("--refs", type=Path, default=Path("E:/tools/chatterbox-voices"))  # the reference voices
    ap.add_argument("pairs", nargs="+")  # letter=word
    a = ap.parse_args() # read the arguments
    import torch  # GPU backend
    from chatterbox.tts import ChatterboxTTS  # the narration engine

    model = ChatterboxTTS.from_pretrained(device=pick_device())  # load once
    ref = a.refs / f"{a.speaker}.wav"  # the reading guide's reference voice
    a.out.mkdir(parents=True, exist_ok=True)  # make the output folder
    failed = 0  # sounds that failed the gate
    for pair in a.pairs:  # each letter=word
        letter, _, word = pair.partition("=")  # the sound and the word it is cut from
        best = None  # the first passing take
        for take in range(4):  # Chatterbox samples: try up to four takes
            with torch.inference_mode():  # no gradients
                wav = model.generate(f"{word}.", exaggeration=0.5, cfg_weight=0.5, **({"audio_prompt_path": str(ref)} if ref.exists() else {}))  # the word
            audio = trim_edges(wav.squeeze(0).cpu().numpy().astype(np.float32))  # mono, trimmed
            if model.sr != SAMPLE_RATE:  # match the sprite's rate
                import librosa  # resampler
                audio = trim_edges(librosa.resample(audio, orig_sr=model.sr, target_sr=SAMPLE_RATE))  # resampled
            try: # cutting can fail when the take has no vowel
                head = normalise_loudness(cut_consonant(audio))  # the consonant at the narration's loudness
            except ValueError: # this take had no vowel
                continue  # no vowel found in this take
            path = a.out / f"{letter}.wav"  # where it goes
            sf.write(path, head, SAMPLE_RATE, subtype="PCM_16")  # write it
            ms, ok = check(path, letter)  # the listening gate
            print(f"/{letter}/ from '{word}' take {take}: {len(head) / SAMPLE_RATE * 1000:.0f} ms, voiced {ms:.0f} ms, {'PASS' if ok else 'FAIL'}", flush=True) # report the take, its length, its voiced length and the verdict
            if ok: # the cut passed the gate
                best = path  # keep it
                break # stop trying more takes
        if best is None:
            failed += 1  # no take passed
            (a.out / f"{letter}.wav").unlink(missing_ok=True)  # never leave a failing clip behind
    return 1 if failed else 0  # the gate's verdict for the whole set


if __name__ == "__main__": # run as a script, not on import
    sys.exit(main()) # exit with main's status
