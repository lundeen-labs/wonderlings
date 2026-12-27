"""Builds the animation review page (Zoho MA1-T67): every animal's idle routine and signature action and every land's
ambient loops, playing as moving previews beside Approve / Needs change marks.

What each preview is, honestly labelled on the page:
  - animals with painted sprites (game/characters/types.ts DRAWN) move their real current sprite; the rest move a
    stand-in drawn in their colours. No animal's idle routine or signature action is painted yet, so both are a
    "motion sketch": code moves the picture through each beat (sketch.json: one motion, prop action and effect per beat).
  - animals with sprites also show their existing painted moves (welcome, celebrate, demonstrate), real art.
  - land loops are scripts/sprites/preview.py's previews: the app's living-painting motion on each land's real painting.

Usage:
  python scripts/sprites/preview.py lands --dest <tmp>/prev        # once: the 84 land loop previews (about 8 minutes)
  python scripts/docs/animation-review/build.py <out-dir> --previews <tmp>/prev
Then publish <out-dir> (index.html plus its assets/ folder). Needs Pillow.
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
SPRITES = ROOT / "public" / "sprites"
CLIPS = {"welcome": ("Welcome", 2000), "celebrate2": ("Celebrate", 2500), "demonstrate": ("Demonstrate", 3000)}
sys.path.insert(0, str(ROOT / "scripts" / "sprites"))
import preview  # noqa: E402  (loop_kind: which living-painting motion each loop preview shows)


def drawn() -> list[str]:
    types = (ROOT / "game/characters/types.ts").read_text(encoding="utf-8")
    jungle = re.search(r"JUNGLE_IDS = \[([^\]]*)\]", types)
    natives = re.search(r"DRAWN_NATIVES = \[([^\]]*)\]", types)
    ids = re.findall(r'"(\w+)"', (jungle.group(1) if jungle else "") + (natives.group(1) if natives else ""))
    return [i for i in ids if (SPRITES / i / "idle_01.webp").exists()]


def clip(animal: str, seq: str, out: Path, ms: int) -> bool:
    frames = sorted((SPRITES / animal).glob(f"{seq}_[0-9][0-9].webp"))
    if not frames:
        return False
    ims = [Image.open(f).convert("RGBA") for f in frames]
    ims[0].save(out, "WEBP", save_all=True, append_images=ims[1:], duration=max(60, ms // len(ims)), loop=0, quality=80, method=6)
    return True


def build(out: Path, prev: Path) -> dict:
    spec = json.loads((ROOT / "docs/product/chibi-spec.json").read_text(encoding="utf-8"))
    sketch = {a["id"]: a for a in json.loads((HERE / "sketch.json").read_text(encoding="utf-8"))["animals"]}
    graph = (ROOT / "world/graph.ts").read_text(encoding="utf-8")
    grid = {m[0]: (m[1], int(m[2]), int(m[3])) for m in
            re.findall(r'id: "(\w+)", subject: "(\w+)", host: host\("\w+"\), col: (\d), row: (\d)', graph)}
    art = set(drawn())
    assets = out / "assets"
    if assets.exists():
        shutil.rmtree(assets)
    assets.mkdir(parents=True)
    lands = []
    for land in spec:
        lid = land["land"]
        subject, col, row = grid[lid]
        map_src = SPRITES / ("jungle/map_landscape_wide.webp" if lid == "jungle" else f"lands/{lid}/map.webp")
        thumb = assets / f"map-{lid}.webp"
        im = Image.open(map_src).convert("RGB")
        im.thumbnail((360, 200))
        im.save(thumb, "WEBP", quality=70)
        loops = []
        for x in land["ambient_loops"]:
            key = preview.chibi.loop_key(x["name"])
            src = prev / f"land-{lid}" / f"{key}.webp"
            if not src.exists():
                raise SystemExit(f"missing loop preview {src}: run scripts/sprites/preview.py lands --dest {prev}")
            dest = assets / f"loop-{lid}-{key}.webp"
            shutil.copyfile(src, dest)
            loops.append({"n": x["name"], "layer": x["layer"], "m": x["motion"], "s": x["loop_s"],
                          "img": f"assets/{dest.name}", "kind": preview.loop_kind(x)})
        animals = []
        for a in land["animals"]:
            aid, sk = a["id"], sketch[a["id"]]
            if [b["beat"] for b in sk["idle"]] != a["idle_routine"]["beats"] or [b["beat"] for b in sk["signature"]] != a["signature_action"]["beats"]:
                raise SystemExit(f"sketch.json is out of step with the spec for {aid}")
            row_ = {"id": aid, "name": a["name"], "species": a["species"], "home": a["home"].split(":")[0].split(" (")[0],
                    "idle": a["idle_routine"]["beats"], "idleLen": a["idle_routine"]["length_s"], "idleEvery": a["idle_routine"]["every_s"],
                    "sig": a["signature_action"]["name"], "prop": a["signature_action"]["home_prop"],
                    "sigBeats": a["signature_action"]["beats"], "sigLen": a["signature_action"]["length_s"],
                    "art": aid in art, "base": "", "clips": [],
                    "sketch": {"body": sk["body"], "prop": sk["prop"],
                               "idle": [{k: b[k] for k in ("motion", "prop", "effect")} for b in sk["idle"]],
                               "signature": [{k: b[k] for k in ("motion", "prop", "effect")} for b in sk["signature"]]}}
            if aid in art:
                base = assets / f"{aid}-base.webp"
                shutil.copyfile(SPRITES / aid / "idle_01.webp", base)
                row_["base"] = f"assets/{base.name}"
                for seq, (label, ms) in CLIPS.items():
                    dest = assets / f"{aid}-{seq}.webp"
                    if clip(aid, seq, dest, ms):
                        row_["clips"].append({"name": label, "src": f"assets/{dest.name}", "ms": ms})
            animals.append(row_)
        lands.append({"id": lid, "name": land["land_name"], "subject": subject, "col": col, "row": row,
                      "thumb": f"assets/{thumb.name}", "loops": loops, "bg": land["background_motion"], "animals": animals})
    page = (HERE / "template.html").read_text(encoding="utf-8")
    (out / "index.html").write_text(page.replace("__DATA__", json.dumps(lands, ensure_ascii=False).replace("</", "<\\/")), encoding="utf-8")
    n = sum(len(x["animals"]) for x in lands)
    real = sorted(a["id"] for x in lands for a in x["animals"] if a["art"])
    return {"lands": len(lands), "animals": n, "real_art": real, "files": len(list(assets.iterdir())) + 1}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("out")
    ap.add_argument("--previews", required=True, help="the folder preview.py lands --dest wrote")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    print(json.dumps(build(out, Path(args.previews))))


if __name__ == "__main__":
    main()
