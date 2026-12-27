"""Render the jungle sprite frames on this PC through a local ComfyUI (no cloud, no account).

Models (all Apache-2.0 or MIT, run on the local GPU):
  - Qwen-Image 2512 + Lightning 4-step LoRA: draws each animal's base picture and the jungle background.
  - Qwen-Image-Edit 2511 Lightning: draws every "Same <animal> ..." frame from the base picture, which is
    the spec's consistency method (each frame edits the same reference instead of starting over).
  - BiRefNet: cuts each frame out to a transparent background.

Usage (ComfyUI running on 127.0.0.1:8188):
  python scripts/sprites/generate.py base beaker --seeds 4        # candidate base pictures
  python scripts/sprites/generate.py frames beaker --base 2       # every sequence from base candidate 2
  python scripts/sprites/generate.py frames beaker --base 2 --only idle,welcome
  python scripts/sprites/generate.py background grove --seeds 3 / --base 1
  python scripts/sprites/generate.py world landscape --seeds 6       # the designed adventure map
  python scripts/sprites/generate.py scene fact_forest --seeds 3      # one place's activity scene (any land's place)
  python scripts/sprites/generate.py land reef --seeds 3              # another land's adventure map, from story/lands.ts

The chibi repaint (docs/product/chibi-repaint.md) uses the same commands with --chibi: prompts come from chibi.py
(docs/product/chibi-spec.json), frames include the idle routine and the signature action, and raw output goes to
SPRITE_RAW (default E:/tmp/sprites-chibi), so the shipped art and the old raw art are never touched. Its whole queue is
scripts/sprites/repaint.py (repaint_chibi.ps1 on Windows).
  python scripts/sprites/generate.py --chibi base beaker --seeds 4
  python scripts/sprites/generate.py --chibi frames beaker --base 2 --only routine,signature
  python scripts/sprites/generate.py --chibi land reef --seeds 3 --dry-run   # print every prompt and output path, no GPU

--dry-run prints each job (its prompt, seed, size and output path) without contacting ComfyUI or importing PIL.
Raw output lands in E:/tmp/sprites-raw/<id>/ (or SPRITE_RAW), never in the repo; `pack.py` aligns and exports WebP.
"""

import argparse
import json
import os
import shutil
import sys
import time
import urllib.request
import uuid
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402
import cast_extras  # noqa: E402  the extended library, drawn with --extras

HOST = os.environ.get("COMFY_HOST", "http://127.0.0.1:8188")


def _find_comfy_dir() -> Path:
    """ComfyUI's home (its input and output folders): COMFY_DIR or COMFYUI_DIR when set, else the first install found
    (the install moved to %LOCALAPPDATA%\\Programs\\ComfyUI on 2026-12-07 and the E:\\ComfyUI junction was left
    pointing at the old C:\\ComfyUI), else E:\\ComfyUI."""
    env = os.environ.get("COMFY_DIR") or os.environ.get("COMFYUI_DIR")
    if env:
        return Path(env)
    for cand in (
        Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "ComfyUI",
        Path(r"E:\ComfyUI"),
        Path(r"C:\ComfyUI"),
    ):
        if (cand / "input").is_dir() and (cand / "output").is_dir():
            return cand
    return Path(r"E:\ComfyUI")


COMFY_DIR = _find_comfy_dir()
COMFY_IN = COMFY_DIR / "input"  # pictures handed to LoadImage nodes are copied here
COMFY_OUT = COMFY_DIR / "output"  # SaveImage nodes write here; post() reads the files back from it
LEGACY_RAW = r"E:\tmp\sprites-raw"  # the shipped art's raw renders
CHIBI_RAW = r"E:\tmp\sprites-chibi"  # the chibi repaint's, kept apart until Tyler approves it
RAW = Path(os.environ.get("SPRITE_RAW") or LEGACY_RAW)  # extend.py and the old commands read this
SIDE = int(os.environ.get("SPRITE_SIDE", "1024"))

# The model files every graph loads (repaint.py checks ComfyUI lists each one before a queue starts).
CLIP = "qwen_2.5_vl_7b_fp8_scaled.safetensors"
VAE = "qwen_image_vae.safetensors"
BIREFNET = "birefnet.safetensors"
UNET_EDIT = "qwen_image_edit_2511_fp8_e4m3fn_scaled_lightning_comfyui_4steps_v1.0.safetensors"
UNET_T2I = "qwen_image_2512_fp8_e4m3fn.safetensors"
LORA = "Qwen-Image-Lightning-4steps-V2.0-bf16.safetensors"


def raw_root(chibi: bool) -> Path:
    """Where raw renders go: SPRITE_RAW when set, else the chibi or the legacy folder."""
    return Path(os.environ.get("SPRITE_RAW") or (CHIBI_RAW if chibi else LEGACY_RAW))
BG_EDIT = (1376, 768)  # the 1664x928 backgrounds' shape (179%), in multiples of 16
NEG = (
    "photo, realistic, fur strands, hairy texture, painterly, watercolor, sketch, flat vector, "
    "text, watermark, frame, border, blurry, extra limbs, deformed, scary, motion lines, sweat drops, "
    "comic marks, angry eyebrows, furrowed brow, sharp fangs, pointy teeth, floating branch, orphan stick, "
    "double tail, two tails, shrinking character"
)


def _free_comfy_cache() -> None:
    """Clear ComfyUI unused tensor cache between batches so long multi-frame runs stay in VRAM."""
    try:
        req = urllib.request.Request(
            f"{HOST}/free",
            b'{"unload_models": false, "free_memory": true}',
            {"Content-Type": "application/json"},
        )
        urllib.request.urlopen(req, timeout=5).read()
    except Exception:
        pass
    time.sleep(1.5)


def post(graph: dict) -> list[Path]:
    body = json.dumps({"prompt": graph, "client_id": str(uuid.uuid4())}).encode()
    req = urllib.request.Request(f"{HOST}/prompt", body, {"Content-Type": "application/json"})
    pid = json.load(urllib.request.urlopen(req))["prompt_id"]
    failures = 0
    while True:
        try:
            hist = json.load(urllib.request.urlopen(f"{HOST}/history/{pid}"))
            failures = 0
        except OSError:
            # Windows runs out of ephemeral ports when polled too fast, so a few failures are
            # waited out; 60 in a row (5 minutes) means ComfyUI itself is gone, so fail loudly
            # instead of polling a dead server forever (it hung 1.5 h on 2026-10-17).
            failures += 1
            if failures >= 60:
                raise RuntimeError(f"ComfyUI at {HOST} stopped answering while prompt {pid} was running")
            time.sleep(5)
            continue
        if pid in hist:
            h = hist[pid]
            if h.get("status", {}).get("status_str") == "error":
                raise RuntimeError(json.dumps(h["status"])[:2000])
            files = []
            for out in h["outputs"].values():
                for im in out.get("images", []):
                    files.append(COMFY_OUT / im.get("subfolder", "") / im["filename"])
            return files
        time.sleep(2.0)


def loaders(edit: bool) -> dict:
    g = {
        "clip": {"class_type": "CLIPLoader", "inputs": {"clip_name": CLIP, "type": "qwen_image"}},
        "vae": {"class_type": "VAELoader", "inputs": {"vae_name": VAE}},
        "bgm": {"class_type": "LoadBackgroundRemovalModel", "inputs": {"bg_removal_name": BIREFNET}},
    }
    if edit:
        g["unet"] = {"class_type": "UNETLoader", "inputs": {
            "unet_name": UNET_EDIT, "weight_dtype": "default"}}
        g["msa"] = {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["unet", 0], "shift": 3.1}}
    else:
        g["unet"] = {"class_type": "UNETLoader", "inputs": {"unet_name": UNET_T2I, "weight_dtype": "default"}}
        g["lora"] = {"class_type": "LoraLoaderModelOnly", "inputs": {
            "model": ["unet", 0], "lora_name": LORA, "strength_model": 1.0}}
        g["msa"] = {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["lora", 0], "shift": 3.1}}
    return g


def tail(g: dict, prefix: str, cutout: bool) -> dict:
    g["dec"] = {"class_type": "VAEDecode", "inputs": {"samples": ["ks", 0], "vae": ["vae", 0]}}
    if cutout:
        g["mask"] = {"class_type": "RemoveBackground", "inputs": {"bg_removal_model": ["bgm", 0], "image": ["dec", 0]}}
        # JoinImageWithAlpha treats its mask as transparency, so the foreground mask is inverted first.
        g["inv"] = {"class_type": "InvertMask", "inputs": {"mask": ["mask", 0]}}
        g["rgba"] = {"class_type": "JoinImageWithAlpha", "inputs": {"image": ["dec", 0], "alpha": ["inv", 0]}}
        g["save"] = {"class_type": "SaveImage", "inputs": {"images": ["rgba", 0], "filename_prefix": prefix + "_cut"}}
    g["saveraw"] = {"class_type": "SaveImage", "inputs": {"images": ["dec", 0], "filename_prefix": prefix + "_raw"}}
    return g


def text_to_image(prompt: str, seed: int, w: int, h: int, prefix: str, cutout: bool) -> list[Path]:
    g = loaders(edit=False)
    g["pos"] = {"class_type": "CLIPTextEncode", "inputs": {"clip": ["clip", 0], "text": prompt}}
    g["neg"] = {"class_type": "CLIPTextEncode", "inputs": {"clip": ["clip", 0], "text": NEG}}
    g["lat"] = {"class_type": "EmptySD3LatentImage", "inputs": {"width": w, "height": h, "batch_size": 1}}
    g["ks"] = {"class_type": "KSampler", "inputs": {"model": ["msa", 0], "positive": ["pos", 0], "negative": ["neg", 0],
               "latent_image": ["lat", 0], "seed": seed, "steps": 4, "cfg": 1.0, "sampler_name": "euler",
               "scheduler": "simple", "denoise": 1.0}}
    return post(tail(g, prefix, cutout))


# Frames drawn with the wide-margin reference below land in this folder under each animal, beside
# (never over) the earlier set, so pack.py always reads one consistent set.
FRAMES = "v2"

# The reference fills this share of the square edit canvas, centred with an equal white margin all
# round. With 76% sat near the bottom (6% below the feet), the edit model drew the animal larger and
# cut its feet off at the canvas edge in 95 of 610 frames (playtest audit, 2026-10-17).
REF_FILL = 0.64


def padded(ref: Path) -> "Image.Image":
    """The reference shrunk onto a white square with a wide margin, so an edit that drifts larger
    still keeps the whole character (feet, ears, tail) inside the picture; pack.py re-registers scale."""
    from PIL import Image
    im = Image.open(ref).convert("RGB")
    side = im.width
    inner = int(side * REF_FILL)
    out = Image.new("RGB", (side, side), "white")
    out.paste(im.resize((inner, inner), Image.LANCZOS), ((side - inner) // 2, (side - inner) // 2))
    return out


def edit_image(ref: Path, prompt: str, seed: int, prefix: str, cutout: bool, size: tuple[int, int] | None = None) -> list[Path]:
    """`size` keeps a wide picture wide: without it the reference is padded onto a square, which suits a
    character but squashed the 1664x928 backgrounds to 768x768 (56% of their width) on 2026-10-17."""
    from PIL import Image
    name = f"ref_{ref.parent.name}_{ref.name}"
    w, h = size or (SIDE, SIDE)
    (Image.open(ref).convert("RGB").resize(size, Image.LANCZOS) if size else padded(ref)).save(COMFY_IN / name)
    g = loaders(edit=True)
    g["img"] = {"class_type": "LoadImage", "inputs": {"image": name}}
    g["pos"] = {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["clip", 0], "prompt": prompt, "vae": ["vae", 0], "image1": ["small", 0]}}
    g["neg"] = {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["clip", 0], "prompt": "", "vae": ["vae", 0], "image1": ["small", 0]}}
    # Frames are drawn at 768 px (the app shows them at 400 px), about twice as fast as 1024 px.
    g["small"] = {"class_type": "ImageScale", "inputs": {"image": ["img", 0], "upscale_method": "lanczos", "width": w, "height": h, "crop": "disabled"}}
    g["lat"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["small", 0], "vae": ["vae", 0]}}
    g["ks"] = {"class_type": "KSampler", "inputs": {"model": ["msa", 0], "positive": ["pos", 0], "negative": ["neg", 0],
               "latent_image": ["lat", 0], "seed": seed, "steps": 4, "cfg": 1.0, "sampler_name": "euler",
               "scheduler": "simple", "denoise": 1.0}}
    return post(tail(g, prefix, cutout))


def black(path: Path) -> bool:
    """True when the sampler returned an all-black picture: 41 frames did on 2026-10-17 while ComfyUI was
    failing, and BiRefNet then cuts them to an empty, fully transparent sprite."""
    from PIL import Image
    return max(Image.open(path).convert("L").getextrema()) < 8


CUTOUT_FLOOR = 0.02  # a cut-out must keep at least this share of its canvas opaque, or it is drawn again


class EmptyCutout(RuntimeError):
    """A cut job whose cut-out stayed (nearly) empty on every seed: BiRefNet removed the figure (a white animal on the
    white background is the likely case). The queue records it and carries on with the other jobs."""


def cutout_ok(path: Path, floor: float = CUTOUT_FLOOR) -> bool:
    """True when the cut-out at `path` is a readable picture with at least `floor` of its pixels opaque (alpha over
    half). An empty or nearly empty cut-out would crash pack.py (its anchor and head read the opaque rows) and stop
    the one-go run for every animal."""
    from PIL import Image
    try:
        alpha = Image.open(path).convert("RGBA").getchannel("A")
    except (OSError, ValueError):
        return False
    hist = alpha.histogram()
    total = sum(hist)
    return total > 0 and sum(hist[128:]) / total >= floor


def keep(files: list[Path], dest_dir: Path, stem: str) -> None:
    dest_dir.mkdir(parents=True, exist_ok=True)
    for f in files:
        kind = "cut" if "_cut_" in f.name else "raw"
        shutil.copy2(f, dest_dir / f"{stem}.{kind}.png")


# ---- Jobs: every render as data, so a dry run can print it and repaint.py can queue, count and resume it -------------

@dataclass
class Job:
    """One render: a text-to-image candidate or one "Same ..." edit of a reference picture.

    Paths are relative to the raw root, with forward slashes. The job is done when `done` exists (the cut-out for a
    cut job, else the raw picture); a job with `skip` set is not drawn again once done."""

    key: str  # unique: "<stage>/<subject>/<stem>"
    stage: str  # maps, bases, frames, scenes (the chibi queue's order) or the old command's name
    subject: str  # the land, scene or animal it belongs to
    mode: str  # "t2i" or "edit"
    prompt: str
    seed: int
    size: tuple[int, int]  # the picture drawn (t2i) or the edit canvas when `edit_size` is set
    dest: str  # folder under the raw root
    stem: str  # file stem: <stem>.raw.png and, when cut out, <stem>.cut.png
    prefix: str  # ComfyUI's filename_prefix
    cutout: bool = False
    ref: str | None = None  # the reference picture of an edit
    edit_size: tuple[int, int] | None = None  # a wide edit keeps this shape (backgrounds)
    skip: bool = True
    retry_black: bool = False
    waiting: str = ""  # why it cannot run yet ("choose a base for beaker"), empty when it can

    @property
    def done(self) -> str:
        return f"{self.dest}/{self.stem}.{'cut' if self.cutout else 'raw'}.png"


def legacy_jobs(a: argparse.Namespace) -> list[Job]:
    """The old commands, exactly as they always ran (same prompts, seeds, files and skip rules)."""
    jobs: list[Job] = []
    if a.what == "base":
        for s in range(a.seeds):
            jobs.append(Job(f"base/{a.id}/base{s}", "base", a.id, "t2i", cast.base_prompt(a.id), 1000 + s, (1024, 1024),
                            a.id, f"base{s}", f"jg/{a.id}_base{s}", cutout=True, skip=False))
    elif a.what == "frames":
        only = [x for x in a.only.split(",") if x]
        # the core sequences, or with --extras the extended library (its names never repeat a core name)
        seqs = cast_extras.extra_sequences(a.id) if getattr(a, "extras", False) else cast.sequences(a.id)
        for name, phrases in seqs.items():
            if (only and name not in only) or name == "idle":  # the breathing loop is made from the base picture (pack.py)
                continue
            for i, phrase in enumerate(phrases, 1):
                stem = f"{a.id}_{name}_{i:02d}"
                jobs.append(Job(f"frames/{a.id}/{stem}", "frames", a.id, "edit", cast.frame_prompt(a.id, phrase),
                                7 + i + a.seed_offset, (SIDE, SIDE), f"{a.id}/{FRAMES}", stem, f"jg/{stem}", cutout=True,
                                ref=f"{a.id}/base{a.base or 0}.raw.png", retry_black=True))
    elif a.what == "background":
        # `id` is the scene (journey, grove, pond, cliffs, river). Without --base: candidates.
        # With --base N: the spec's 4 sunbeam phases drawn on candidate N.
        scene = a.id
        dest = f"background/{scene}/{FRAMES}"
        if not a.base:
            for s in range(a.seeds):
                jobs.append(Job(f"background/{scene}/bg{s}", "background", scene, "t2i", cast.BACKGROUND + cast.SCENES[scene],
                                2000 + s, (1664, 928), dest, f"bg{s}", f"jg/bg_{scene}{s}", skip=False))
        else:
            for i, phrase in enumerate(cast.SUNBEAMS, 1):
                jobs.append(Job(f"background/{scene}/sunbeams_{i:02d}", "background", scene, "edit",
                                f"Same jungle scene with exactly the same composition, trees, plants and colors, {phrase}", 31,
                                BG_EDIT, dest, f"sunbeams_{i:02d}", f"jg/sun_{scene}{i}", ref=f"{dest}/bg{a.base - 1}.raw.png",
                                edit_size=BG_EDIT, skip=False))
    else:  # world, scene, land: concept art candidates in sprites-raw/world/
        if a.what == "world":  # the Jungle's map
            prompt = cast.WORLD_MAP[a.id]
        elif a.what == "land":  # any other land's map, from story/lands.ts
            prompt = cast.land_map(a.id)
        else:  # a place's scene: the Jungle's hand-written ones, else any land's from story/lands.ts
            prompt = cast.WORLD_SCENE.get(a.id) or cast.land_scene(a.id)
        w, h = (928, 1664) if a.id == "portrait" else (1664, 928)
        for s in range(a.seeds):
            stem = f"{a.what}_{a.id}_{s + a.seed_offset}"
            jobs.append(Job(f"{a.what}/{a.id}/{stem}", a.what, a.id, "t2i", prompt, 5000 + s + a.seed_offset, (w, h),
                            "world", stem, f"jg/{stem}"))
    return jobs


def execute(job: Job, raw: Path) -> str:
    """Draw one job into the raw root: "skipped" when it is already done (and may be skipped), else "drawn". A job that
    comes back all black (when it checks for that) or a cut job whose cut-out is (nearly) empty is drawn again on a new
    seed, up to three times, then removed and reported: black as a sick GPU (RuntimeError, the queue stops), an empty
    cut-out as EmptyCutout (the queue notes it and goes on)."""
    if job.waiting:
        raise RuntimeError(f"{job.key} cannot run yet: {job.waiting}")
    if job.skip and (raw / job.done).exists():
        return "skipped"
    dest = raw / job.dest
    empty = 0
    for retry in range(3 if job.retry_black or job.cutout else 1):
        seed = job.seed + 1000 * retry
        if job.mode == "t2i":
            files = text_to_image(job.prompt, seed, job.size[0], job.size[1], job.prefix, job.cutout)
        else:
            files = edit_image(raw / job.ref, job.prompt, seed, job.prefix, job.cutout, job.edit_size)
        keep(files, dest, job.stem)
        if job.retry_black and black(dest / f"{job.stem}.raw.png"):
            print(f"{job.stem}: black frame, redrawing on a new seed", flush=True)
            continue
        if job.cutout and not cutout_ok(dest / f"{job.stem}.cut.png"):
            empty += 1
            print(f"{job.stem}: the cut-out is (nearly) empty, redrawing on a new seed", flush=True)
            continue
        return "drawn"
    for kind in ("raw", "cut"):
        (dest / f"{job.stem}.{kind}.png").unlink(missing_ok=True)
    if empty:
        raise EmptyCutout(f"{job.stem}: the cut-out came out (nearly) empty on 3 seeds; re-word its prompt or "
                          f"`repaint.py reroll {job.key}`")
    raise RuntimeError(f"{job.stem} came out black 3 times; the GPU or model is unhealthy")


def describe(job: Job, raw: Path) -> str:
    """A job as a dry run prints it."""
    src = f"  edit of {raw / job.ref}\n" if job.ref else ""
    wait = f"  WAITING: {job.waiting}\n" if job.waiting else ""
    return (f"[{job.stage}] {job.key}\n  -> {raw / job.done}  ({job.mode} {job.size[0]}x{job.size[1]}, seed {job.seed})\n"
            f"{src}{wait}  prompt: {job.prompt}\n")


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["base", "frames", "background", "world", "scene", "land"])  # "land": a land's adventure map
    ap.add_argument("id", nargs="?")
    ap.add_argument("--seeds", type=int, default=4)
    ap.add_argument("--base", type=int, default=None,
                    help="frames: the base to edit (old commands: 0 when omitted; --chibi: the chosen.txt base when omitted)")
    ap.add_argument("--only", default="")
    ap.add_argument("--seed-offset", type=int, default=0, help="re-roll frames that came out off-model")
    ap.add_argument("--chibi", action="store_true", help="the chibi repaint's prompts and raw folder (chibi.py, SPRITE_RAW)")
    ap.add_argument("--dry-run", action="store_true", help="print every prompt and output path; draw nothing")
    # --extras: draw the extended library (cast_extras.EXTRAS) instead of the core sequences; off by default
    ap.add_argument("--extras", action="store_true", help="frames: draw the extra emotion/gesture/action sequences")
    a = ap.parse_args(argv)

    raw = raw_root(a.chibi)
    if a.chibi:
        import repaint  # the chibi queue's job builders (pure text)

        jobs = repaint.jobs_for(a.what, a.id, raw, seeds=a.seeds, base=a.base, only=a.only, seed_offset=a.seed_offset)
        stuck = [j for j in jobs if j.waiting]
        if stuck and not a.dry_run:
            raise SystemExit(f"{stuck[0].waiting}, or pass --base <n>")
        if a.what == "frames" and not a.dry_run:
            # Frames from another base than the folder's record are moved aside first, and every drawn frame records
            # the base it was actually drawn from (job.ref), so the queue never packs frames from the wrong base.
            for animal in sorted({j.subject for j in jobs}):
                n = repaint.frames_base(jobs, animal)
                if n is not None:
                    repaint.retire_stale_frames(raw, animal, current=repaint.base_stamp(raw, animal, n))
    else:
        jobs = legacy_jobs(a)
    if a.dry_run:
        for job in jobs:
            print(describe(job, raw), flush=True)
        print(f"{len(jobs)} jobs (dry run: nothing drawn, ComfyUI not contacted)")
        return
    drawn = 0
    for job in jobs:
        t = time.time()
        if execute(job, raw) == "drawn":
            print(f"{job.stem}: {time.time() - t:.0f}s", flush=True)
            drawn += 1
            if drawn % 4 == 0:
                _free_comfy_cache()  # long multi-frame runs stay in VRAM
            if a.chibi and job.stage == "frames":
                repaint.record_frames_base(raw, job.subject, repaint.ref_base(job))


if __name__ == "__main__":
    main()
