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

Raw output lands in E:/tmp/sprites-raw/<id>/, never in the repo; `pack.py` aligns and exports WebP.
"""

import argparse
import json
import shutil
import sys
import time
import urllib.request
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402
import cast_extras  # noqa: E402  the extended library, drawn with --extras

HOST = "http://127.0.0.1:8188"
# ComfyUI's folder: COMFYUI_DIR when set (the install moved to %LOCALAPPDATA%\Programs\ComfyUI on
# 2026-12-07 and the E:\ComfyUI junction was left pointing at the old C:\ComfyUI), else E:\ComfyUI.
def _find_comfy_dir() -> Path:
    import os
    env = os.environ.get("COMFYUI_DIR")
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
RAW = Path(r"E:\tmp\sprites-raw")
SIDE = int(__import__("os").environ.get("SPRITE_SIDE", "1024"))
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


# All 17 bird characters ordered by visual-audit defect severity (most severe base defects first).
BIRD_IDS = (
    "hummy", "albert", "kip", "echo", "palette",
    "rory", "dabble", "penny", "poppy", "orbit",
    "tucker", "rosie", "mimi", "hattie", "dash",
    "bluebell", "gus",
)


def wait_for_gpu_budget(max_compute: float = 50.0, max_vram: float = 60.0, poll_s: float = 3.0) -> None:
    """Pause before queueing ComfyUI work whenever GPU compute or VRAM exceeds 50%/60%."""
    import os
    import subprocess

    if os.environ.get("SPRITE_GPU_GUARD") == "0":
        return
    while True:
        res = subprocess.run(
            ["nvidia-smi", "--query-gpu=utilization.gpu,memory.used,memory.total", "--format=csv,noheader,nounits"],
            capture_output=True, text=True, check=False,
        )
        if res.returncode != 0 or not res.stdout.strip():
            return
        util, used, total = (float(x.strip()) for x in res.stdout.strip().splitlines()[0].split(","))
        vram_pct = (used / total * 100.0) if total > 0 else 0.0
        if util <= max_compute and vram_pct <= max_vram:
            return
        print(f"gpu guard: compute {util:.0f}% (cap {max_compute:.0f}%), vram {vram_pct:.0f}% (cap {max_vram:.0f}%) — waiting", flush=True)
        time.sleep(poll_s)


def post(graph: dict) -> list[Path]:
    wait_for_gpu_budget()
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
        "clip": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen_2.5_vl_7b_fp8_scaled.safetensors", "type": "qwen_image"}},
        "vae": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_vae.safetensors"}},
        "bgm": {"class_type": "LoadBackgroundRemovalModel", "inputs": {"bg_removal_name": "birefnet.safetensors"}},
    }
    if edit:
        g["unet"] = {"class_type": "UNETLoader", "inputs": {
            "unet_name": "qwen_image_edit_2511_fp8_e4m3fn_scaled_lightning_comfyui_4steps_v1.0.safetensors", "weight_dtype": "default"}}
        g["msa"] = {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["unet", 0], "shift": 3.1}}
    else:
        g["unet"] = {"class_type": "UNETLoader", "inputs": {"unet_name": "qwen_image_2512_fp8_e4m3fn.safetensors", "weight_dtype": "default"}}
        g["lora"] = {"class_type": "LoraLoaderModelOnly", "inputs": {
            "model": ["unet", 0], "lora_name": "Qwen-Image-Lightning-4steps-V2.0-bf16.safetensors", "strength_model": 1.0}}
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


def keep(files: list[Path], dest_dir: Path, stem: str) -> None:
    dest_dir.mkdir(parents=True, exist_ok=True)
    for f in files:
        kind = "cut" if "_cut_" in f.name else "raw"
        shutil.copy2(f, dest_dir / f"{stem}.{kind}.png")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("what", choices=["base", "frames", "background", "world", "scene", "land", "birds"])  # "birds": batch all 17 birds in defect priority order
    ap.add_argument("id", nargs="?")
    ap.add_argument("--seeds", type=int, default=4)
    ap.add_argument("--base", type=int, default=0)
    ap.add_argument("--only", default="")
    ap.add_argument("--seed-offset", type=int, default=0, help="re-roll frames that came out off-model")
    # --extras: draw the extended library (cast_extras.EXTRAS) instead of the core sequences; off by default
    ap.add_argument("--extras", action="store_true", help="frames: draw the extra emotion/gesture/action sequences")
    # --dry-run: print each frame's prompt without contacting ComfyUI (to check wording)
    ap.add_argument("--dry-run", action="store_true", help="frames: print prompts only")
    a = ap.parse_args()

    if a.what == "birds":
        if not a.dry_run:
            try:
                urllib.request.urlopen(f"{HOST}/system_stats", timeout=3).read()
            except OSError as exc:
                raise SystemExit(f"ComfyUI is not running at {HOST}; start it before regenerating birds ({exc})")
        for bird in BIRD_IDS:
            seqs = cast.sequences(bird)
            if a.dry_run:
                print(f"{bird}: {sum(len(v) for k, v in seqs.items() if k != 'idle')} frames queued (hardened prompt)", flush=True)
                continue
            print(f"=== regenerating bird base: {bird} ===", flush=True)
            for s in range(a.seeds):
                t = time.time()
                keep(text_to_image(cast.base_prompt(bird), 1000 + s + a.seed_offset, 1024, 1024, f"jg/{bird}_base{s}", True), RAW / bird, f"base{s}")
                print(f"{bird} base {s}: {time.time() - t:.0f}s", flush=True)
    elif a.what == "base":
        for s in range(a.seeds):
            t = time.time()
            keep(text_to_image(cast.base_prompt(a.id), 1000 + s, 1024, 1024, f"jg/{a.id}_base{s}", True), RAW / a.id, f"base{s}")
            print(f"{a.id} base {s}: {time.time() - t:.0f}s", flush=True)
    elif a.what == "frames":
        ref = RAW / a.id / f"base{a.base}.raw.png"
        # the core sequences, or with --extras the extended library (its names never repeat a core name)
        seqs = cast_extras.extra_sequences(a.id) if a.extras else cast.sequences(a.id)
        only = [x for x in a.only.split(",") if x]
        drawn = 0
        for name, phrases in seqs.items():
            if only and name not in only:
                continue
            if name == "idle":
                continue  # the breathing loop is made from the base picture itself (pack.py)
            out = RAW / a.id / FRAMES
            for i, phrase in enumerate(phrases, 1):
                stem = f"{a.id}_{name}_{i:02d}"
                if (out / f"{stem}.cut.png").exists():
                    continue
                if a.dry_run:  # wording check: show the prompt, draw nothing
                    print(f"{stem}: {cast.frame_prompt(a.id, phrase)}", flush=True)  # the exact prompt sent
                    continue  # next frame
                t = time.time()
                for retry in range(3):
                    keep(edit_image(ref, cast.frame_prompt(a.id, phrase), 7 + i + a.seed_offset + 1000 * retry,
                                    f"jg/{stem}", True), out, stem)
                    if not black(out / f"{stem}.raw.png"):
                        break
                    print(f"{stem}: black frame, redrawing on a new seed", flush=True)
                else:
                    for kind in ("raw", "cut"):
                        (out / f"{stem}.{kind}.png").unlink(missing_ok=True)
                    raise RuntimeError(f"{stem} came out black 3 times; the GPU or model is unhealthy")
                print(f"{stem}: {time.time() - t:.0f}s", flush=True)
                drawn += 1
                if drawn % 4 == 0:
                    _free_comfy_cache()
    elif a.what == "background":
        # `id` is the scene (journey, grove, pond, cliffs, river). Without --base: candidates.
        # With --base N: the spec's 4 sunbeam phases drawn on candidate N.
        scene = a.id
        dest = RAW / "background" / scene / FRAMES
        if not a.base:
            for s in range(a.seeds):
                t = time.time()
                keep(text_to_image(cast.BACKGROUND + cast.SCENES[scene], 2000 + s, 1664, 928, f"jg/bg_{scene}{s}", False), dest, f"bg{s}")
                print(f"{scene} background {s}: {time.time() - t:.0f}s", flush=True)
        else:
            ref = dest / f"bg{a.base - 1}.raw.png"
            for i, phrase in enumerate(cast.SUNBEAMS, 1):
                keep(edit_image(ref, f"Same jungle scene with exactly the same composition, trees, plants and colors, {phrase}", 31,
                                f"jg/sun_{scene}{i}", False, BG_EDIT), dest, f"sunbeams_{i:02d}")
                print(f"{scene} sunbeams {i}", flush=True)
    elif a.what in ("world", "scene", "land"):
        # Concept art: `world landscape|portrait` paints the adventure map; `scene <region id>` paints the
        # activity backdrop for one place. Candidates land in sprites-raw/world/.
        dest = RAW / "world"
        if a.what == "world":  # the Jungle's map
            prompt = cast.WORLD_MAP[a.id]
        elif a.what == "land":  # any other land's map, from story/lands.ts
            prompt = cast.land_map(a.id)
        else:  # a place's scene: the Jungle's hand-written ones, else any land's from story/lands.ts
            prompt = cast.WORLD_SCENE.get(a.id) or cast.land_scene(a.id)
        w, h = (928, 1664) if a.id == "portrait" else (1664, 928)
        for s in range(a.seeds):
            stem = f"{a.what}_{a.id}_{s + a.seed_offset}"
            if (dest / f"{stem}.raw.png").exists():
                continue
            t = time.time()
            keep(text_to_image(prompt, 5000 + s + a.seed_offset, w, h, f"jg/{stem}", False), dest, stem)
            print(f"{stem}: {time.time() - t:.0f}s", flush=True)


if __name__ == "__main__":
    main()
