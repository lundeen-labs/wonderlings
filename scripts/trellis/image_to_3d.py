"""Turn chibi sprite pictures into textured 3D meshes with TRELLIS (GPU brief §4.4, §4.1 step 1). Used only for
that: one animal's chosen base picture in, one raw textured GLB out, for the Blender cleanup that follows.

Runs in the TRELLIS venv (E:/tools/trellis/code/venv, Python 3.11, PyTorch 2.7 cu128):

  E:/tools/trellis/code/venv/Scripts/python.exe scripts/trellis/image_to_3d.py nell dash kip [--seed 1] [--force]

For each animal: reads E:/tmp/sprites-raw/<id>/base<chosen>.cut.png (the picture every frame of its sprite was drawn
from), writes E:/tmp/trellis/<id>/raw.glb (decimated mesh, 1024 baked texture) and front.png / side.png (renders
of the Gaussians, to check the shape against the sprite). Skips animals already done unless --force. Asks ComfyUI to
free its GPU memory first: GPU jobs run one at a time (brief §3).

Licence: TRELLIS code and weights are MIT, but its GLB export bakes through nvdiffrast and its meshing uses
FlexiCubes, both NVIDIA research-only licences: outputs are fine for these previews, not for sale (see the report).
"""

from __future__ import annotations  # type hints may name classes before they exist

import argparse  # command line
import json  # ComfyUI's free request
import os  # environment switches TRELLIS reads at import
import sys  # import path
import time  # timings
import urllib.request  # ComfyUI's HTTP API
from pathlib import Path  # file paths

TRELLIS_CODE = Path(r"E:\tools\trellis\code")  # the TRELLIS fork's source
RAW = Path(r"E:\tmp\sprites-raw")  # the sprite pipeline's raw pictures
OUT = Path(r"E:\tmp\trellis")  # raw meshes stay out of git (brief §3)
COMFY = "http://127.0.0.1:8188"  # the local ComfyUI server

os.environ.setdefault("ATTN_BACKEND", "xformers")  # attention kernel the fork ships for Windows
os.environ.setdefault("SPCONV_ALGO", "native")  # no start-up benchmarking: each batch is short
sys.path.insert(0, str(TRELLIS_CODE))  # so `trellis` imports from the fork


def free_comfy() -> None:
    """Ask ComfyUI (if running) to unload its models so TRELLIS has the GPU to itself."""
    body = json.dumps({"unload_models": True, "free_memory": True}).encode()  # unload everything
    try:  # ComfyUI may not be running
        urllib.request.urlopen(urllib.request.Request(f"{COMFY}/free", data=body, headers={"Content-Type": "application/json"}), timeout=10)  # POST /free
        print("[trellis] asked ComfyUI to free the GPU", flush=True)  # report
    except OSError:  # nothing listening
        print("[trellis] ComfyUI not running: GPU already free", flush=True)  # report


def base_picture(aid: str) -> Path:
    """The chosen base picture of `aid` (chosen.txt names its number; 0 when absent)."""
    d = RAW / aid  # the animal's raw folder
    n = (d / "chosen.txt").read_text().strip() if (d / "chosen.txt").exists() else "0"  # chosen base number
    p = d / f"base{n}.cut.png"  # the cut-out base
    if not p.exists():  # nothing drawn
        raise FileNotFoundError(f"{aid}: no base picture at {p}")  # fail loudly
    return p  # the picture


def main() -> None:
    """Load TRELLIS once and convert every named animal."""
    ap = argparse.ArgumentParser()  # arguments
    ap.add_argument("animals", nargs="+")  # animal ids
    ap.add_argument("--seed", type=int, default=1)  # sampling seed
    ap.add_argument("--force", action="store_true")  # redo finished ones
    args = ap.parse_args()  # parse
    todo = [a for a in args.animals if args.force or not (OUT / a / "raw.glb").exists()]  # what is left
    if not todo:  # all done already
        print("[trellis] nothing to do", flush=True)  # report
        return  # done
    free_comfy()  # one GPU job at a time
    import imageio  # noqa: E402  frame writer for the check renders
    import torch  # noqa: E402  the GPU
    from PIL import Image  # noqa: E402  pictures
    from trellis.pipelines import TrellisImageTo3DPipeline  # noqa: E402  image-to-3D
    from trellis.utils import postprocessing_utils, render_utils  # noqa: E402  GLB export and check renders

    pipe = TrellisImageTo3DPipeline.from_pretrained("jetx/TRELLIS-image-large")  # MIT weights (mirror of microsoft/TRELLIS-image-large)
    pipe.cuda()  # onto the GPU, full precision (16 GB card)
    for aid in todo:  # each animal
        t0 = time.time()  # start time
        out = OUT / aid  # its folder
        out.mkdir(parents=True, exist_ok=True)  # make it
        img = Image.open(base_picture(aid)).convert("RGBA")  # the chibi picture, transparent background
        res = pipe.run(img, seed=args.seed, sparse_structure_sampler_params={"steps": 25, "cfg_strength": 7.5}, slat_sampler_params={"steps": 25, "cfg_strength": 3.0})  # shape and appearance
        glb = postprocessing_utils.to_glb(res["gaussian"][0], res["mesh"][0], simplify=0.9, texture_size=1024, verbose=False)  # mesh with its baked texture
        glb.export(str(out / "raw.glb"))  # the raw model
        views = render_utils.render_snapshot(res["gaussian"][0], resolution=512, bg_color=(1, 1, 1), offset=(0, 0), r=2, fov=40)["color"]  # four views around it (yaw 0, 90, 180, 270 degrees)
        for name, im in zip(("front", "left", "back", "right"), views):  # keep each
            imageio.imwrite(out / f"{name}.png", im)  # check render
        print(f"[trellis] {aid}: {time.time() - t0:.0f} s -> {out / 'raw.glb'}", flush=True)  # report
        torch.cuda.empty_cache()  # release scratch memory between animals


if __name__ == "__main__":  # command line
    main()  # go
