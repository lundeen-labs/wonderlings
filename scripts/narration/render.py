"""Render every narration line with Kokoro-82M and pack them into one audio sprite.

Input   scripts/narration/lines.json     (written by export-lines.mjs; each line has its speaker)
        scripts/narration/voices.json    each speaker's Kokoro voice, speed and pitch shift
Output  public/audio/narration.webm      Opus ~32 kbps, mono
        public/audio/narration.mp3       MP3 ~48 kbps, mono
        public/audio/narration.json      id -> [startMs, durationMs]
        public/audio/narration-mouth.json  id -> "B0,D130,..." lip-sync mouth shapes (Rhubarb Lip Sync)

Every animal speaks in its own voice (the Voice Profile column of Tyler's BrainBuddies spec): the
Kokoro voice and speed from voices.json, then a pitch shift in semitones by ffmpeg's rubberband
filter. Each clip is then analysed by Rhubarb Lip Sync (E:/tools/rhubarb, override RHUBARB) with its
script, which writes the mouth shape for every moment of the clip; the app's characters show those
shapes while the clip plays.

Each line is synthesised once into a WAV in a cache directory OUTSIDE the repo,
keyed by the text and the voice settings, so a re-run only renders lines that
changed and an unchanged set re-encodes nothing. Run it with the Kokoro venv
(see scripts/narration/build.mjs): kokoro, soundfile, a CUDA torch, ffmpeg on PATH.

Manifest durations are the clip length plus TAIL_PAD_MS of trailing silence: Howler
stops a sprite clip on a timer, and a stop that lands a few milliseconds early
would otherwise clip the last phoneme. The 150 ms gap between clips absorbs the pad.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

SAMPLE_RATE = 24_000
GAP_MS = 150
TAIL_PAD_MS = 60
EDGE_KEEP_MS = 20
SILENCE_THRESHOLD = 0.003  # peak amplitude below which an edge counts as silence
WEBM_BITRATE = "32k"
MP3_BITRATE = "48k"
MODEL_REPO = "hexgrad/Kokoro-82M"
LANG_CODE = "a"  # American English


def spoken_form(text: str) -> str:
    """The text as the synthesiser should say it: symbols become words.

    The display text stays the source of the id; only the audio is prepared here.
    """
    out = re.sub(r"(?<=\d) \+ (?=\d)", " plus ", text)
    out = re.sub(r"(?<=\d) - (?=\d)", " minus ", out)
    out = re.sub(r"\s=\s", " equals ", out)
    out = out.replace("\u2014", ",").replace("\u2013", ",")
    return re.sub(r"\s+", " ", out).strip()


def clip_key(text: str, voice: str, speed: float, pitch: float = 0.0) -> str:
    material = json.dumps([MODEL_REPO, LANG_CODE, voice, speed, spoken_form(text)] + ([pitch] if pitch else []))
    return hashlib.sha256(material.encode("utf-8")).hexdigest()[:16]


def load_voices(path: Path) -> dict[str, dict]:
    voices = json.loads(path.read_text(encoding="utf-8"))
    return {k: v for k, v in voices.items() if not k.startswith("_")}


def _find_ffmpeg() -> str:
    """Resolve ffmpeg from FFMPEG env, PATH, or WinGet Gyan.FFmpeg package install."""
    env = os.environ.get("FFMPEG")
    if env:
        return env
    found = shutil.which("ffmpeg")
    if found:
        return found
    winget = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Packages"
    if winget.is_dir():
        for cand in sorted(winget.glob("Gyan.FFmpeg_*/ffmpeg-*/bin/ffmpeg.exe"), reverse=True):
            return str(cand)
    return "ffmpeg"


FFMPEG = _find_ffmpeg()


def shift_pitch(path: Path, semitones: float) -> None:
    """Raise or lower the clip's pitch without changing its length (ffmpeg rubberband)."""
    if not semitones:
        return
    ratio = 2 ** (semitones / 12)
    tmp = path.with_name(path.stem + ".pitch.wav")
    subprocess.run(
        [FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", str(path), "-af", f"rubberband=pitch={ratio:.5f}",
         "-ar", str(SAMPLE_RATE), "-ac", "1", str(tmp)],
        check=True,
    )
    os.replace(tmp, path)


RHUBARB = Path(os.environ.get("RHUBARB", "E:/tools/rhubarb/Rhubarb-Lip-Sync-1.13.0-Windows/rhubarb.exe"))


def mouth_cues(wav: Path, text: str) -> str:
    """Rhubarb's mouth shapes for one clip, compact: "X0,B30,D110,..." (shape and start in ms)."""
    with tempfile.TemporaryDirectory() as work:
        dialog = Path(work) / "dialog.txt"
        out = Path(work) / "cues.json"
        dialog.write_text(spoken_form(text), encoding="utf-8")
        subprocess.run(
            [str(RHUBARB), "-q", "-f", "json", "--extendedShapes", "X", "-d", str(dialog), "-o", str(out), str(wav)],
            check=True,
        )
        cues = json.loads(out.read_text(encoding="utf-8"))["mouthCues"]
    return ",".join(f"{c['value']}{round(c['start'] * 1000)}" for c in cues)


def all_mouths(lines: list[dict], paths: dict[str, Path], workers: int = 12) -> dict[str, str]:
    """Lip-sync cues for every clip, cached beside each WAV, computed in parallel."""
    from concurrent.futures import ThreadPoolExecutor

    result: dict[str, str] = {}
    pending = []
    for line in lines:
        cache = paths[line["id"]].with_suffix(".mouth.txt")
        if cache.exists():
            result[line["id"]] = cache.read_text(encoding="utf-8")
        else:
            pending.append(line)
    print(f"lip sync: {len(lines)} clips, {len(lines) - len(pending)} cached, {len(pending)} to analyse")

    def work(line: dict) -> tuple[str, str]:
        wav = paths[line["id"]]
        cues = mouth_cues(wav, line["text"])
        wav.with_suffix(".mouth.txt").write_text(cues, encoding="utf-8")
        return line["id"], cues

    started = time.time()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for index, (line_id, cues) in enumerate(pool.map(work, pending), start=1):
            result[line_id] = cues
            if index % 200 == 0 or index == len(pending):
                print(f"  analysed {index}/{len(pending)} ({time.time() - started:.0f}s elapsed)", flush=True)
    return result


def trim_edges(audio: np.ndarray) -> np.ndarray:
    """Cut leading and trailing near-silence, keeping a short natural edge."""
    loud = np.flatnonzero(np.abs(audio) > SILENCE_THRESHOLD)
    if loud.size == 0:
        return audio
    keep = SAMPLE_RATE * EDGE_KEEP_MS // 1000
    return audio[max(0, loud[0] - keep) : min(audio.size, loud[-1] + 1 + keep)]


def pick_device() -> str:
    import torch

    return "cuda" if torch.cuda.is_available() else "cpu"


def synthesise(lines: list[dict], cache: Path, voices: dict[str, dict]) -> dict[str, Path]:
    """Return id -> WAV path, synthesising only the clips missing from the cache."""
    paths: dict[str, Path] = {}
    pending: list[dict] = []
    for line in lines:
        v = voices[line.get("speaker", "narrator")]
        path = cache / f"{line['id']}_{clip_key(line['text'], v['voice'], v['speed'], v.get('pitch', 0.0))}.wav"
        paths[line["id"]] = path
        if not path.exists():
            pending.append(line)
    print(f"clips: {len(lines)} total, {len(lines) - len(pending)} cached, {len(pending)} to render")
    if not pending:
        return paths

    from kokoro import KPipeline

    device = pick_device()
    print(f"device: {device}")
    pipeline = KPipeline(lang_code=LANG_CODE, repo_id=MODEL_REPO, device=device)
    started = time.time()
    for index, line in enumerate(pending, start=1):
        v = voices[line.get("speaker", "narrator")]
        pieces = [
            np.asarray(audio, dtype=np.float32)
            for _, _, audio in pipeline(spoken_form(line["text"]), voice=v["voice"], speed=v["speed"])
            if audio is not None
        ]
        if not pieces:
            raise RuntimeError(f"Kokoro returned no audio for {line['id']}: {line['text']!r}")
        clip = trim_edges(np.concatenate(pieces))
        # Write atomically so an interrupted run never leaves a truncated clip in the cache.
        partial = paths[line["id"]].with_suffix(".partial.wav")
        sf.write(partial, clip, SAMPLE_RATE, subtype="PCM_16")
        shift_pitch(partial, v.get("pitch", 0.0))
        os.replace(partial, paths[line["id"]])
        if index % 100 == 0 or index == len(pending):
            print(f"  rendered {index}/{len(pending)} ({time.time() - started:.0f}s elapsed)", flush=True)
    return paths


# ---- Chatterbox engine (2026-11-01: natural voices, Tyler "the voice still sounds kind of robotish") ----------
# Each speaker is cloned from a short reference clip of a real person (LibriTTS-R, CC BY 4.0, picked by natural pitch
# to fit the animal's voice profile, see E:/tools/chatterbox-voices/credits.json), so no pitch shifting is needed.
# Emotion follows what the line is for: praise and story moments are over the top (Tyler: "overexaggerate
# accomplishments and correct answers"), questions are warm, hints and corrections stay calm.
EMOTION = {  # line kind -> (exaggeration, cfg_weight); Chatterbox README: higher exaggeration = more expressive
    "praise": (1.3, 0.3),  # correct answers: over the top
    "story": (1.3, 0.3),  # accomplishments and mastery moments: over the top
    "ask": (0.6, 0.5),  # the question: warm and clear
    "nudge": (0.6, 0.5),  # the guide offering to explain again: warm and clear
    "hint": (0.5, 0.5),  # hints: calm, so a miss never sounds loud
    "correction": (0.5, 0.5),  # misconception corrections: calm
}
TARGET_LUFS = -18.0  # integrated loudness of every clip (AES TD1008 speech target; docs/curriculum/research-voice.json)
PEAK_CEILING = 10 ** (-1.5 / 20)  # sample peak ceiling, -1.5 dBFS, so loudness gain never clips


VOICES_JSON = Path(__file__).with_name("voices.json")  # each speaker's tone: energy and pace (Tyler, 2026-11-02: "its own voice and tone")
_TONES: dict[str, tuple[float, float]] | None = None  # speaker -> (energy, pace), read once


def tone_of(speaker: str) -> tuple[float, float]:
    """A speaker's (energy, pace) from voices.json; 1.0 and 1.0 when unset, which leaves the line kind's settings unchanged."""
    global _TONES
    if _TONES is None:  # first call: read the table
        _TONES = {k: (float(v.get("energy", 1.0)), float(v.get("pace", 1.0))) for k, v in load_voices(VOICES_JSON).items()}
    return _TONES.get(speaker, (1.0, 1.0))  # a speaker without a row keeps the plain settings


def emotion_for(line: dict) -> tuple[float, float]:
    """The (exaggeration, cfg_weight) for a line: the most excited of its kinds wins (praise beats hint), scaled by
    the speaker's own tone: energy multiplies the exaggeration, pace multiplies cfg_weight (lower is slower)."""
    levels = [EMOTION[k] for k in line.get("kinds", []) if k in EMOTION]  # the settings of every kind it has
    ex, cfg = max(levels, key=lambda v: v[0]) if levels else (0.6, 0.5)  # most expressive, or warm by default
    energy, pace = tone_of(line.get("speaker", "narrator"))  # this animal's tone
    if energy == 1.0 and pace == 1.0:  # the jungle cast: exactly the settings already rendered, so their cache keys stay
        return ex, cfg
    return round(min(2.0, ex * energy), 3), round(min(1.0, cfg * pace), 3)  # within Chatterbox's useful ranges


def stretch_filter(method: str, tempo: float) -> str | None:
    """The ffmpeg filter that slows speech to `tempo` with pitch kept, or None for no stretch."""
    if tempo == 1.0 or method == "none":  # nothing to do at normal speed
        return None
    if method == "atempo":  # simple overlap-add, like a browser's playbackRate
        return f"atempo={tempo}"
    return f"rubberband=tempo={tempo}:pitchq=quality:transients=smooth:window=standard"  # high-quality stretch, pitch kept


def limit_peaks(audio: np.ndarray) -> np.ndarray:
    """Hold every sample under PEAK_CEILING with a 5 ms look-ahead limiter; quiet passages are left untouched.

    Each sample's needed gain is held across the window around it (so the gain is already down when a peak
    arrives) and smoothed (so it never clicks); the result never lets a peak through.
    """
    from scipy.ndimage import minimum_filter1d, uniform_filter1d  # sliding-window minimum and mean

    need = np.minimum(1.0, PEAK_CEILING / np.maximum(np.abs(audio), 1e-9))  # gain each sample needs to stay under the ceiling
    window = 2 * (SAMPLE_RATE * 5 // 1000) + 1  # 5 ms either side
    gain = uniform_filter1d(minimum_filter1d(need, size=window), size=window)  # held, then smoothed
    return (audio * np.minimum(gain, need)).astype(np.float32)  # smoothing never lets a peak through


def integrated_lufs(audio: np.ndarray) -> float:
    """ITU-R BS.1770 integrated loudness of a clip in LUFS (short clips padded to the meter's 0.4 s minimum)."""
    import pyloudnorm as pyln  # loudness meter (installed with Chatterbox)

    padded = audio if audio.size >= SAMPLE_RATE // 2 else np.pad(audio, (0, SAMPLE_RATE // 2 - audio.size))  # meter minimum
    return pyln.Meter(SAMPLE_RATE).integrated_loudness(padded)  # measured LUFS


def normalise_loudness(audio: np.ndarray) -> np.ndarray:
    """Bring a clip to TARGET_LUFS with its peaks limited under PEAK_CEILING.

    Gain then limit, twice: limiting lowers loudness a little, so the second round makes up the difference.
    Excited lines end up as loud as calm ones instead of being turned down whole.
    """
    for _ in range(2):  # gain, limit, re-measure
        loudness = integrated_lufs(audio)  # where the clip is now
        if not np.isfinite(loudness):  # silence: nothing to scale
            return audio
        audio = limit_peaks(audio * 10 ** ((TARGET_LUFS - loudness) / 20))  # to the target, peaks held
    return audio


def chatterbox_key(text: str, speaker: str, ref: Path | None, ex: float, cfg: float, tempo: float, method: str) -> str:
    """Cache key for a Chatterbox clip: changes whenever the text, voice, emotion, speed or loudness target changes."""
    ref_hash = hashlib.sha256(ref.read_bytes()).hexdigest()[:12] if ref else "builtin"  # the reference clip's content
    material = json.dumps(["chatterbox", speaker, ref_hash, ex, cfg, tempo, method, TARGET_LUFS, spoken_form(text)])  # every input
    return hashlib.sha256(material.encode("utf-8")).hexdigest()[:16]  # short and stable


def synthesise_chatterbox(lines: list[dict], cache: Path, ref_dir: Path | None, tempo: float, method: str,
                          repair_below: float | None = None, tries: int = 3) -> dict[str, Path]:
    """Return id -> WAV path, rendering with Chatterbox only the clips missing from the cache.

    Inputs: the lines, the clip cache, the folder of per-speaker reference clips (None = Chatterbox's built-in voice),
    the speech tempo to bake in (0.5 = half speed) and the stretch method. Writes one WAV per line, atomically.
    With `repair_below`, instead re-generates every clip whose naturalness score (`.mos.txt`) is below it and has
    not been repaired yet: `tries` fresh takes, keeping the best-scoring of them and the original.
    """
    paths: dict[str, Path] = {}  # id -> clip path
    pending: list[dict] = []  # lines still to render
    for line in lines:  # work out every clip's cache name
        speaker = line.get("speaker", "narrator")  # who says it
        ref = (ref_dir / f"{speaker}.wav") if ref_dir else None  # that speaker's reference voice
        ex, cfg = emotion_for(line)  # how excited it is
        path = cache / f"{line['id']}_{chatterbox_key(line['text'], speaker, ref, ex, cfg, tempo, method)}.wav"  # cache file
        paths[line["id"]] = path
        if repair_below is None and not path.exists():  # not rendered yet
            pending.append(line)
        elif (repair_below is not None and mos_path(path).exists() and not repaired_marker(path).exists()
              and float(mos_path(path).read_text()) < repair_below):  # rendered, scored unnatural, not yet repaired
            pending.append(line)
    verb = f"to repair (naturalness below {repair_below})" if repair_below is not None else "to render"  # log wording
    print(f"clips: {len(lines)} total, {len(pending)} {verb}")  # progress
    if not pending:  # everything cached: nothing to load
        return paths

    import torch  # GPU backend
    from chatterbox.tts import ChatterboxTTS  # Resemble AI, MIT licence

    torch.set_num_threads(int(os.environ.get("NARRATION_TORCH_THREADS", "2")))  # few CPU threads: several workers share the machine
    model = ChatterboxTTS.from_pretrained(device=pick_device())  # load once
    flt = stretch_filter(method, tempo)  # the slow-speech filter, or None
    started = time.time()  # for the rate estimate
    stop_file = cache / f"STOP-{os.environ.get('NARRATION_WORKER_ID', os.getpid())}"  # render_parallel.py creates this to retire this worker between clips
    index = 0  # clips this worker has rendered
    for line in pending:  # walk every missing clip; other workers may be walking the same list
        if stop_file.exists():  # asked to stop: finish cleanly so the GPU load drops
            stop_file.unlink(missing_ok=True)
            print(f"stop requested after {index} clips", flush=True)
            break
        clip = paths[line["id"]]  # this line's cache file
        if repair_below is None and clip.exists():  # rendered by another worker meanwhile
            continue
        if repair_below is not None and repaired_marker(clip).exists():  # repaired by another worker meanwhile
            continue
        if not claim_clip(clip):  # another worker holds it
            continue
        index += 1  # this clip is ours
        speaker = line.get("speaker", "narrator")  # who says it
        ref = (ref_dir / f"{speaker}.wav") if ref_dir else None  # their reference voice
        partial = clip.with_suffix(".partial.wav")  # write here first so a crash never leaves a bad clip
        if repair_below is None:  # first render: one take
            audio = render_clip(model, line, ref, flt, partial)
        else:  # repair: several fresh takes, keep the most natural one (the original included)
            best_score = float(mos_path(clip).read_text())  # the take to beat
            audio = sf.read(clip, dtype="float32")[0]  # the original
            for _ in range(tries):  # Chatterbox samples, so every take differs
                take = render_clip(model, line, ref, flt, partial)  # a fresh take
                take_score = naturalness(take)  # how natural it sounds
                if take_score > best_score:  # better than anything so far
                    audio, best_score = take, take_score
            mos_path(clip).write_text(f"{best_score:.3f}", encoding="utf-8")  # the kept take's score
            clip.with_suffix(".mouth.txt").unlink(missing_ok=True)  # lip sync is re-analysed for the new take
        sf.write(partial, audio, SAMPLE_RATE, subtype="PCM_16")  # -18 LUFS, peaks limited, 16-bit
        os.replace(partial, clip)  # publish the finished clip
        if repair_below is not None:  # never retry this clip again, whatever its score now
            repaired_marker(clip).touch()
        clip.with_suffix(".claim").unlink(missing_ok=True)  # release the claim
        if index % 25 == 0:  # report every 25 clips this worker renders
            rate = (time.time() - started) / index  # this worker's seconds per clip
            done = sum(1 for p in paths.values() if p.exists())  # clips finished by every worker
            print(f"  worker rendered {index} ({rate:.1f}s per clip); all workers: {done}/{len(paths)} clips", flush=True)
    return paths


def render_clip(model, line: dict, ref: Path | None, flt: str | None, scratch: Path) -> np.ndarray:
    """Synthesise one line with Chatterbox and finish it: resample, trim, optional stretch, loudness. Returns the audio.

    `scratch` is a temporary WAV path used only when a stretch filter is applied.
    """
    import torch  # inference mode

    ex, cfg = emotion_for(line)  # how excited this line is
    kwargs = {"audio_prompt_path": str(ref)} if ref else {}  # clone the reference, or use the built-in voice
    with torch.inference_mode():  # no gradients: faster and lighter
        wav = model.generate(spoken_form(line["text"]), exaggeration=ex, cfg_weight=cfg, **kwargs)  # synthesise
    audio = wav.squeeze(0).cpu().numpy().astype(np.float32)  # to a mono float array
    if model.sr != SAMPLE_RATE:  # match the sprite's rate
        import librosa  # resampler
        audio = librosa.resample(audio, orig_sr=model.sr, target_sr=SAMPLE_RATE)
    audio = trim_edges(audio)  # cut silence at both ends
    if flt:  # bake in the slow speed with pitch kept
        sf.write(scratch, audio, SAMPLE_RATE, subtype="FLOAT")  # hand the clip to ffmpeg
        slowed = scratch.with_suffix(".slow.wav")  # stretched copy
        subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", str(scratch), "-af", flt,
                        "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_f32le", str(slowed)], check=True)  # stretch
        audio, _ = sf.read(slowed, dtype="float32")  # read it back
        slowed.unlink()  # tidy up
        scratch.unlink(missing_ok=True)
    return normalise_loudness(audio)  # -18 LUFS, peaks limited


_UTMOS = None  # the naturalness model, loaded on first use


def naturalness(audio: np.ndarray) -> float:
    """UTMOS predicted naturalness (1-5) of a SAMPLE_RATE clip; loads the model once (GPU when available)."""
    global _UTMOS
    import torch  # model runtime
    import librosa  # resampler

    if _UTMOS is None:  # first call: load SpeechMOS UTMOS22 (strong)
        _UTMOS = torch.hub.load("tarepan/SpeechMOS:v1.2.0", "utmos22_strong", trust_repo=True).to(pick_device()).eval()
    y16 = librosa.resample(audio.astype(np.float32), orig_sr=SAMPLE_RATE, target_sr=16000)  # UTMOS expects 16 kHz
    with torch.no_grad():  # inference only
        return float(_UTMOS(torch.from_numpy(y16).unsqueeze(0).to(pick_device()), 16000).item())


def mos_path(clip: Path) -> Path:
    """The sidecar file holding a clip's naturalness score."""
    return clip.with_suffix(".mos.txt")


def score_clips(paths: dict[str, Path]) -> None:
    """Write a naturalness score beside every existing clip that has none yet, and print the distribution."""
    scores: list[float] = []  # every clip's score, for the summary
    for index, clip in enumerate(paths.values(), start=1):  # every clip of the current line set
        if not clip.exists():  # not rendered: nothing to score
            continue
        sidecar = mos_path(clip)  # where its score lives
        if not sidecar.exists():  # score it once
            sidecar.write_text(f"{naturalness(sf.read(clip, dtype='float32')[0]):.3f}", encoding="utf-8")
        scores.append(float(sidecar.read_text(encoding="utf-8")))  # collect for the summary
        if index % 500 == 0:  # progress
            print(f"  scored {index}/{len(paths)}", flush=True)
    v = np.array(scores)  # summary for the log
    print(f"naturalness: {v.size} clips, median {np.median(v):.2f}, p25 {np.percentile(v, 25):.2f}, min {v.min():.2f}, "
          f"below 3.5: {(v < 3.5).sum()}, below 3.8: {(v < 3.8).sum()}", flush=True)


def renormalise_clips(paths: dict[str, Path], workers: int = 8) -> None:
    """Re-apply normalise_loudness to every existing clip in place (CPU threads); lip sync is unaffected by gain."""
    from concurrent.futures import ThreadPoolExecutor  # parallel CPU work

    def work(clip: Path) -> None:
        """Normalise one clip and swap it in atomically."""
        audio, _ = sf.read(clip, dtype="float32")  # current clip
        partial = clip.with_suffix(".partial.wav")  # write beside it first
        sf.write(partial, normalise_loudness(audio), SAMPLE_RATE, subtype="PCM_16")  # -18 LUFS, peaks limited
        os.replace(partial, clip)  # swap in

    clips = [c for c in paths.values() if c.exists()]  # every rendered clip
    with ThreadPoolExecutor(max_workers=workers) as pool:  # numpy and the meter release the GIL often enough
        list(pool.map(work, clips))
    print(f"loudness: {len(clips)} clips re-normalised to {TARGET_LUFS} LUFS with peaks limited", flush=True)


def repaired_marker(clip: Path) -> Path:
    """Marks a clip whose repair already ran, so a clip that stays weak is not retried forever."""
    return clip.with_suffix(".repaired")


CLAIM_STALE_SECONDS = 600  # a claim older than this belongs to a worker that died; one clip takes well under a minute


def claim_clip(path: Path) -> bool:
    """Claim one clip for this process so parallel workers never render the same line.

    Creates `<clip>.claim` atomically (O_EXCL: exactly one process can create it). A claim older than
    CLAIM_STALE_SECONDS is taken over. Returns True when this process now owns the clip.
    """
    lock = path.with_suffix(".claim")  # the claim marker beside the clip
    for _ in range(2):  # second pass only after removing a stale claim
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)  # fails if any worker already holds it
            os.write(fd, str(os.getpid()).encode())  # record who holds it, for debugging
            os.close(fd)
            return True
        except FileExistsError:  # someone holds it: take it over only if they have been silent too long
            try:
                if time.time() - lock.stat().st_mtime <= CLAIM_STALE_SECONDS:  # a live worker's claim
                    return False
                lock.unlink(missing_ok=True)  # a dead worker's claim: drop it and try once more
            except FileNotFoundError:  # released between the two calls: try again
                pass
    return False


def concat_entry(path: Path) -> str:
    escaped = str(path).replace("\\", "/").replace("'", "'\\''")
    return f"file '{escaped}'"


def pack(lines: list[dict], paths: dict[str, Path], out_dir: Path, work: Path) -> None:
    """Concatenate the clips with silent gaps and encode the sprite twice."""
    gap_samples = SAMPLE_RATE * GAP_MS // 1000
    gap = work / f"gap_{GAP_MS}ms.wav"
    sf.write(gap, np.zeros(gap_samples, dtype=np.float32), SAMPLE_RATE, subtype="PCM_16")

    # Open with a gap too, so the first clip has the same silent margin as the rest.
    manifest: dict[str, list[int]] = {}
    entries: list[str] = [concat_entry(gap)]
    cursor_samples = gap_samples
    for line in lines:
        frames = sf.info(paths[line["id"]]).frames
        manifest[line["id"]] = [
            round(cursor_samples * 1000 / SAMPLE_RATE),
            round(frames * 1000 / SAMPLE_RATE) + TAIL_PAD_MS,
        ]
        entries.append(concat_entry(paths[line["id"]]))
        entries.append(concat_entry(gap))
        cursor_samples += frames + gap_samples

    list_file = work / "concat.txt"
    list_file.write_text("\n".join(entries) + "\n", encoding="utf-8")

    out_dir.mkdir(parents=True, exist_ok=True)
    base = [
        FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
        "-f", "concat", "-safe", "0", "-i", str(list_file), "-ac", "1",
    ]
    encodings = {
        "narration.webm": ["-c:a", "libopus", "-b:a", WEBM_BITRATE, "-application", "voip"],
        "narration.mp3": ["-c:a", "libmp3lame", "-b:a", MP3_BITRATE, "-ar", str(SAMPLE_RATE)],
    }
    for name, args in encodings.items():
        subprocess.run([*base, *args, str(out_dir / name)], check=True)
    (out_dir / "narration.json").write_text(
        json.dumps(manifest, separators=(",", ":")) + "\n", encoding="utf-8"
    )

    total_s = cursor_samples / SAMPLE_RATE
    print(f"lines: {len(lines)}  duration: {total_s:.1f}s ({total_s / 3600:.2f} h)")
    for name in (*encodings, "narration.json"):
        print(f"  {name}: {(out_dir / name).stat().st_size / 1_048_576:.2f} MiB")


CREDITS_JSON = Path(__file__).with_name("voice-credits.json")  # each speaker's reader and that reader's measured pitch
STORYTELLER = "narrator"  # the one voice that stays a human storyteller; every animal becomes a cartoon (toon.py)
CONSTANTS_TS = Path(__file__).resolve().parents[2] / "core/constants.ts"  # the app's constants, where NARRATION_RATE lives


def speaking_speed() -> float:
    """The app's speaking speed (NARRATION_RATE in core/constants.ts, 0.7 = 70%), read from the one place it is set,
    so the speed baked into the clips and the app's device-voice speed never disagree. Raises when it cannot be found."""
    found = re.search(r"export const NARRATION_RATE = ([0-9.]+)", CONSTANTS_TS.read_text(encoding="utf-8"))  # the constant's line
    if not found:  # renamed or moved: fail rather than bake a wrong speed into thousands of clips
        raise SystemExit(f"NARRATION_RATE not found in {CONSTANTS_TS}")
    return float(found.group(1))  # e.g. 0.7


def slow_cues(cues: str, speed: float) -> str:
    """Lip-sync cues measured on a clip at its recorded speed, moved to the slowed clip. Input: compact cues
    ("X0,B30,D110": shape then start in ms) and the speed (0.7). Returns the same shapes with every start divided by the
    speed, rounded to the millisecond (the slowing is uniform, so each sound moves in proportion)."""
    if not cues:  # a clip with no cues keeps none
        return cues
    return ",".join(f"{c[0]}{round(int(c[1:]) / speed)}" for c in cues.split(","))  # each cue's shape, its start stretched


def toon_job(job: tuple[str, str, dict[str, float]]) -> None:
    """One clip into its cartoon voice, for a worker process. Input: (source WAV, destination WAV, toon settings).
    Writes the destination atomically (a partial file first), so an interrupted run never leaves a broken clip."""
    sys.path.insert(0, str(Path(__file__).parent))  # toon.py sits beside this file
    import toon  # the PSOLA transform; imported here so the Kokoro path never needs parselmouth

    src, dst, settings = job  # what to convert, where to, and how
    audio, sr = sf.read(src, dtype="float32")  # the human-voiced clip
    partial = Path(dst).with_suffix(".partial.wav")  # written first
    try:
        voiced = toon.cartoonise(audio, sr, **settings)  # the cartoon voice, slowed
    except Exception as error:  # name the clip, so a failure deep in a worker can be traced to its file
        raise RuntimeError(f"cartoon voice failed on {src}: {error}") from error
    sf.write(partial, voiced, sr, subtype="PCM_16")  # written whole before it is put in place
    os.replace(partial, dst)  # then put in place in one step


def cartoon_clips(lines: list[dict], paths: dict[str, Path], speed: float, workers: int = 16) -> dict[str, Path]:
    """Every animal's clip in its cartoon voice (Tyler, 2026-11-03: "way more animated and cute, not actual human like"),
    and every clip slowed to `speed` in the same pass, so the app plays them at normal speed and nothing stretches the
    audio twice (Tyler: "a lot of reverb, and robotic sounding still"). Inputs: the lines, id -> human-voiced clip and
    the speaking speed. Returns id -> the clip to pack: a copy cached beside each clip, named by its settings (changed
    settings make new copies). The narrator keeps its human voice and is only slowed. The animals' settings come from
    each speaker's reader pitch (voice-credits.json) and tone energy (voices.json)."""
    from concurrent.futures import ProcessPoolExecutor

    sys.path.insert(0, str(Path(__file__).parent))  # toon.py sits beside this file
    import toon

    credits = json.loads(CREDITS_JSON.read_text(encoding="utf-8"))  # speaker -> reader, with its median pitch
    out: dict[str, Path] = {}  # id -> the clip that ships
    jobs: list[tuple[str, str, dict[str, float]]] = []  # cartoon copies still to make
    for line in lines:
        speaker = line.get("speaker", STORYTELLER)  # whose line it is
        src = paths[line["id"]]  # the human-voiced clip
        if speaker == STORYTELLER:  # the storyteller keeps the human voice, only slowed
            settings = {**toon.HUMAN, "speed": speed}
        else:  # an animal: its cartoon voice, slowed
            settings = {**toon.toon_settings(float(credits[speaker]["median_f0_hz"]), tone_of(speaker)[0]), "speed": speed}
        key = hashlib.sha1(json.dumps([toon.VERSION, settings], sort_keys=True).encode()).hexdigest()[:10]  # names the settings
        dst = src.with_name(f"{src.stem}.toon-{key}.wav")  # its cartoon copy
        out[line["id"]] = dst
        if not dst.exists():  # not made yet
            jobs.append((str(src), str(dst), settings))
    print(f"cartoon voices: {len(out)} clips, {len(jobs)} to convert")
    if jobs:
        with ProcessPoolExecutor(max_workers=workers) as pool:  # PSOLA is CPU-bound: one clip per core
            for done, _ in enumerate(pool.map(toon_job, jobs, chunksize=8), 1):
                if done % 500 == 0:  # progress now and then
                    print(f"  {done}/{len(jobs)}", flush=True)
    return out


GEMINI_VOICES = ("Kore", "Puck", "Aoede", "Fenrir", "Leda", "Zephyr", "Charon", "Orus")
GEMINI_STYLE_BY_KIND = {
    "praise": "warm, joyful, encouraging preschool teacher praising a child's effort",
    "story": "friendly, animated, expressive storybook narrator speaking to young children",
    "ask": "warm, patient, clear, cheerful guide inviting a young child to try",
    "reread": "warm, patient, clear, cheerful guide inviting a young child to try",
    "hint": "calm, gentle, supportive guide offering a simple helpful clue",
    "correction": "calm, gentle, reassuring guide helping a child try again kindly",
}


def _gemini_voice_for(speaker: str, voices: dict[str, dict]) -> str:
    """Deterministically assign a natural Google preset voice from a speaker's profile."""
    profile = str(voices.get(speaker, {}).get("profile", "")).lower()
    if any(w in profile for w in ("deep", "wise", "grand", "steady")):
        return "Charon" if "deep" in profile else "Orus"
    if any(w in profile for w in ("excited", "cheerful", "playful", "bouncy", "zippy")):
        return "Puck"
    if any(w in profile for w in ("musical", "sing", "artistic")):
        return "Aoede"
    if any(w in profile for w in ("gentle", "soft", "soothing", "calm", "sweet")):
        return "Leda"
    if any(w in profile for w in ("proud", "brave", "strong")):
        return "Fenrir"
    idx = int(hashlib.sha256(speaker.encode("utf-8")).hexdigest()[:4], 16) % len(GEMINI_VOICES)
    return GEMINI_VOICES[idx]


def synthesise_gemini(lines: list[dict], cache: Path, voices: dict[str, dict]) -> dict[str, Path]:
    """Offline build-time synthesis via Google's `gemini-api tts` CLI (`gemini-3.8-flash-tts`, 24 kHz mono WAV).

    Strictly offline build-time generation cached outside the repo (`E:/tools/gemini-tts-cache`); zero runtime
    network or cloud calls leave the child's device.
    """
    gemini_cache = Path(os.environ.get("GEMINI_TTS_CACHE", "E:/tools/gemini-tts-cache"))
    gemini_cache.mkdir(parents=True, exist_ok=True)
    paths: dict[str, Path] = {}
    rendered = 0
    for line in lines:
        speaker = line.get("speaker", STORYTELLER)
        voice = _gemini_voice_for(speaker, voices)
        kind = str(line.get("kind", "ask")).lower()
        style = GEMINI_STYLE_BY_KIND.get(kind, GEMINI_STYLE_BY_KIND["ask"])
        text = spoken_form(line["text"])
        key = hashlib.sha256(json.dumps(["gemini-3.8-flash-tts", voice, style, text]).encode("utf-8")).hexdigest()[:16]
        out_wav = gemini_cache / f"{line['id']}_{key}.wav"
        paths[line["id"]] = out_wav
        if out_wav.exists():
            continue
        raw_wav = cache / f"{line['id']}_{key}.raw.wav"
        subprocess.run(
            ["gemini-api", "tts", text, "-m", "gemini-3.8-flash-tts", "-v", voice, "--style", style, "--out", str(raw_wav)],
            check=True,
        )
        subprocess.run(
            [FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", str(raw_wav), "-ar", str(SAMPLE_RATE), "-ac", "1", str(out_wav)],
            check=True,
        )
        raw_wav.unlink(missing_ok=True)
        rendered += 1
    print(f"gemini-tts: {len(lines)} clips, {len(lines) - rendered} cached, {rendered} rendered")
    return paths


def main() -> int:
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--lines", type=Path, default=root / "scripts/narration/lines.json")
    parser.add_argument("--out", type=Path, default=root / "public/audio")
    parser.add_argument(
        "--cache",
        type=Path,
        default=Path(os.environ.get("NARRATION_CACHE", "E:/tools/kokoro-cache")),
        help="clip cache, kept outside the repo (env NARRATION_CACHE)",
    )
    parser.add_argument("--voices", type=Path, default=root / "scripts/narration/voices.json")
    parser.add_argument("--engine", choices=["kokoro", "chatterbox", "gemini"], default="kokoro", help="which offline build-time TTS renders the clips")  # Kokoro, Chatterbox, or offline Gemini TTS
    parser.add_argument("--ref-dir", type=Path, default=None, help="chatterbox: per-speaker reference WAVs (<speaker>.wav); omit for the built-in voice")
    parser.add_argument("--tempo", type=float, default=1.0, help="chatterbox: speech tempo baked into the clips (0.5 = half speed)")
    parser.add_argument("--stretch", choices=["rubberband", "atempo", "none"], default="rubberband", help="chatterbox: how the tempo is applied")
    parser.add_argument("--synth-only", action="store_true", help="render missing clips into the cache and stop (a render_parallel.py worker)")
    parser.add_argument("--score", action="store_true", help="chatterbox: write a naturalness score beside every clip, then stop")
    parser.add_argument("--repair-below", type=float, default=None, help="chatterbox workers: re-generate clips scored below this, keeping the best take")
    parser.add_argument("--tries", type=int, default=3, help="chatterbox repair: fresh takes per weak clip")
    parser.add_argument("--renormalise", action="store_true", help="re-apply loudness normalisation to every cached clip before packing")
    parser.add_argument("--speakers", default="", help="comma-separated speaker ids to include (default: all)")
    parser.add_argument("--cached-only", action="store_true", help="CPU-only: reuse cached raw WAVs only, skipping GPU synthesis")
    args = parser.parse_args()

    lines = json.loads(args.lines.read_text(encoding="utf-8"))["lines"]
    if args.speakers:
        allowed = {s.strip() for s in args.speakers.split(",") if s.strip()}
        lines = [line for line in lines if line.get("speaker", STORYTELLER) in allowed]
    voices = load_voices(args.voices)
    missing = sorted({line.get("speaker", "narrator") for line in lines} - set(voices))
    if missing:
        raise SystemExit("voices.json has no voice for: " + ", ".join(missing))
    args.cache.mkdir(parents=True, exist_ok=True)
    if args.cached_only:
        raw_by_id: dict[str, Path] = {}
        for p in sorted(args.cache.glob("*.wav")):
            if ".toon-" in p.name or ".partial" in p.name:
                continue
            lid = p.stem.split("_", 1)[0]
            raw_by_id.setdefault(lid, p)
        before_count = len(lines)
        lines = [line for line in lines if line["id"] in raw_by_id]
        paths = {line["id"]: raw_by_id[line["id"]] for line in lines}
        print(f"cached-only: {len(lines)}/{before_count} lines have cached raw WAVs (0% GPU synthesis)")
        if not lines:
            raise SystemExit("no cached raw WAVs matched the requested lines")
        if args.renormalise:
            renormalise_clips(paths)
    elif args.engine == "gemini":  # offline build-time Google Gemini TTS studio voices (zero runtime cloud calls)
        paths = synthesise_gemini(lines, args.cache, voices)
    elif args.engine == "chatterbox":  # natural voices with per-line emotion and the slow speed baked in
        if args.ref_dir:  # every speaker needs its reference clip before hours of rendering start
            absent = sorted({line.get("speaker", "narrator") for line in lines if not (args.ref_dir / f"{line.get('speaker', 'narrator')}.wav").exists()})
            if absent:
                raise SystemExit("no reference clip for: " + ", ".join(absent))
        paths = synthesise_chatterbox(lines, args.cache, args.ref_dir, args.tempo, args.stretch,
                                      args.repair_below if args.synth_only else None, args.tries)  # repair runs in workers only
        if args.score:  # rate every clip's naturalness and stop
            score_clips(paths)
            return 0
        if args.renormalise:  # loudness pass over the whole cache before lip sync and packing
            renormalise_clips(paths)
    else:  # the original Kokoro voices
        paths = synthesise(lines, args.cache, voices)
    if args.synth_only:  # a parallel worker: the supervisor runs lip sync and packing once every clip exists
        return 0
    mouths = all_mouths(lines, paths)  # lip sync from the clearly spoken human clips
    if args.engine == "chatterbox":  # every clip slowed (and every animal's made a cartoon) in one pass
        speed = speaking_speed()  # the app's NARRATION_RATE
        mouths = {key: slow_cues(cues, speed) for key, cues in mouths.items()}  # the cues moved to the slowed clips
        paths = cartoon_clips(lines, paths, speed)  # the clips that ship
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "narration-mouth.json").write_text(json.dumps(mouths, separators=(",", ":")) + "\n", encoding="utf-8")

    # Skip the encode when the clip set, order and settings are unchanged.
    signature = hashlib.sha256(
        json.dumps(
            [[line["id"], paths[line["id"]].name, paths[line["id"]].stat().st_mtime_ns] for line in lines]  # a replaced clip changes it
            + ["leading-gap", GAP_MS, TAIL_PAD_MS, WEBM_BITRATE, MP3_BITRATE]
        ).encode()
    ).hexdigest()
    stamp = args.cache / "sprite.signature"
    outputs = [args.out / name for name in ("narration.webm", "narration.mp3", "narration.json")]
    if stamp.exists() and stamp.read_text() == signature and all(p.exists() for p in outputs):
        print("sprite is up to date; nothing to encode")
        return 0

    with tempfile.TemporaryDirectory(dir=args.cache) as work:
        pack(lines, paths, args.out, Path(work))
    stamp.write_text(signature)
    return 0


if __name__ == "__main__":
    sys.exit(main())
