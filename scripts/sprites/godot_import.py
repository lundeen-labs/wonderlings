"""Copy the animal frames and maps the Godot 4 build plays into godot/assets, and write godot/data/sprites.json.

The one copier from public/sprites into the Godot project (`npm run godot:assets`). It replaces
scripts/sync-godot-assets.mjs (2026-12-27): both copied animal frames, into different folders. Godot loads every
animal from res://assets/sprites/<id>/ (JungleCharacter, AnimalMoves, LandScene, and AnimalActor through sprites.json),
so everything goes there. Two parts:

1. The living world (`--world`, on by default from the command line): the Jungle maps in JUNGLE_FILES, the Jungle
   cast's painted frames (JUNGLE_CAST, names matching JUNGLE_FRAMES), and the standing picture `idle_01.webp` of every
   other guide named in godot/data/lands.json (run `npm run godot:data` first). `scripts/sprites/godot_blinks.py`
   then adds each guide's `shut_01.webp`. A guide in lands.json with no picture in public/sprites is an error.

2. The chibi pack (Tyler, 2026-12-26: every animal's sprites are generated now), listed in godot/data/sprites.json:

  { "version": 1,
    "animals": { "<id>": { "<sequence>": { "frames": ["res://assets/sprites/<id>/<sequence>_01.webp", ...],
                                          "fps": number, "loop": bool } } },
    "lands": { "<land id>": { "map": "res://assets/land_maps/<land>/map.webp" } } }

   The chibi land maps go to godot/assets/land_maps/, never godot/assets/lands/, which holds the moving lands
   (docs/product/moving-lands.md). An animal with no packed chibi frames is left out, and AnimalActor draws it as a
   code stand-in. Only the chibi pack counts: public/sprites still holds the shipped (pre-chibi) art, and listing it
   would mix two looks. An animal counts once its routine_01 and signature_01 are packed (sequences only
   `pack.py --chibi` writes); a land map counts once world/land-maps.json names a chibi_ painting for it. Each sequence
   lists exactly the frames chibi.py gives it, so files left over from an earlier, longer pack are never played.
   Sequence names are pack.py's: idle, blink, welcome, celebrate1..3, demonstrate, encourage, gesture, hint, support,
   attention, mouth, hang (Beaker's vine swing), routine, signature. The mouth shapes are packed as mouth_A..F.webp (Rhubarb's lip-sync shapes).

Timing follows the app: each state's frames spread over STATE_DURATION_MS (game/characters/types.ts), the breathing idle
over IDLE_LOOP_MS, the gesture over GESTURE_MS and the blink for BLINK_MS (game/characters/sprites.ts), the idle routine
and signature action over their length_s in docs/product/chibi-spec.json. Only idle loops.

The copies are tracked by git, like the moving lands, so a fresh clone exports without Python. Nothing is ever
deleted: godot/assets/sprites also holds pictures this script does not make (the shut eyes), and sprites.json lists
exactly the frames to play, so an old copy is never played.

Usage (no GPU; the one-go run `repaint.py all` calls the chibi part after packing):
  npm run godot:assets                                   # both parts (python scripts/sprites/godot_import.py)
  python scripts/sprites/godot_import.py --dry-run       # what it would copy and write
  python scripts/sprites/godot_import.py --no-world --src E:/tmp/sprites-chibi/_packed --only beaker,rhythm

Godot imports .webp natively, but only when the editor scans the files: open the project once after copying (or run
`godot --headless --path godot --import`) and commit the new `.import` notes with the pictures.
"""

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import chibi  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "public" / "sprites"
DEST = ROOT / "godot" / "assets"
DATA = ROOT / "godot" / "data" / "sprites.json"
LANDS_JSON = ROOT / "godot" / "data" / "lands.json"
RES = "res://assets"
ANIMALS_DIR = "sprites"  # godot/assets/sprites/<id>/: where Godot loads every animal
MAPS_DIR = "land_maps"  # godot/assets/land_maps/<land>/map.webp: chibi maps, apart from the moving lands/

# The living world (part 1): the Jungle's painted maps and its cast's painted frames.
JUNGLE_FILES = ("map_landscape_wide.webp", "mask_map_landscape.webp", "fg_map_landscape_wide.webp",
                "map_canopy_wide.webp", "mask_map_canopy.webp", "fg_map_canopy_wide.webp",
                "grove_01.webp", "pond_01.webp", "cliffs_01.webp", "river_01.webp")
JUNGLE_CAST = ("beaker", "rhythm", "atlas", "pixel", "sage", "palette", "zen", "newton")
JUNGLE_FRAMES = re.compile(r"^(?:idle|blink|mouth|gesture|demonstrate|welcome|attention|encourage|hint|celebrate1)_.*\.webp$")
GUIDE_STILL = "idle_01.webp"  # every other guide's one standing picture (AnimalMoves moves it)

# pack.py's sequences, in the contract's order.
SEQUENCES = ("idle", "blink", "welcome", "celebrate1", "celebrate2", "celebrate3", "demonstrate", "encourage", "gesture",
             "hint", "support", "attention", "mouth", "hang", "routine", "signature")  # hang: Beaker's vine swing only
MOUTHS = ("A", "B", "C", "D", "E", "F")  # pack.py's MOUTHS
MOUTH_MS = 120  # a mouth shape's time on screen when the shapes play in a row (preview.py); lip sync times them itself


def _ts_constant(path: Path, name: str) -> int:
    """`export const NAME = 2000;` from a TypeScript file."""
    m = re.search(rf"\b{name}\s*=\s*(\d+)", path.read_text(encoding="utf-8"))
    if not m:
        raise ValueError(f"{name} not found in {path}")
    return int(m.group(1))


def _ts_record(path: Path, name: str) -> dict[str, int]:
    """`NAME: Record<...> = { welcome: 2000, ... }` from a TypeScript file."""
    text = path.read_text(encoding="utf-8")
    block = text[text.index(name):]
    block = block[block.index("= {") + 3:block.index("}")]
    return {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", block)}


def timings(root: Path = ROOT) -> dict[str, float]:
    """Seconds each sequence plays over in the app (routine and signature are per animal, see seconds())."""
    types = root / "game" / "characters" / "types.ts"
    sprites = root / "game" / "characters" / "sprites.ts"
    out = {k: v / 1000 for k, v in _ts_record(types, "STATE_DURATION_MS").items()}
    out["idle"] = _ts_constant(types, "IDLE_LOOP_MS") / 1000
    out["gesture"] = _ts_constant(sprites, "GESTURE_MS") / 1000
    out["blink"] = _ts_constant(sprites, "BLINK_MS") / 1000
    return out


def seconds(animal: str, seq: str, frames: int, table: dict[str, float]) -> float:
    """How long the sequence plays: from the app's timings, the spec's length_s for routine and signature, and one
    MOUTH_MS per mouth shape."""
    spec = chibi.ANIMALS.get(animal, {})
    if seq == "routine":
        return float(spec.get("idle_routine", {}).get("length_s", 3))
    if seq == "signature":
        return float(spec.get("signature_action", {}).get("length_s", 4))
    if seq == "mouth":
        return frames * MOUTH_MS / 1000
    return table.get(seq, 2.0)


def frame_files(folder: Path, seq: str, animal: str | None = None) -> list[Path]:
    """A sequence's packed files in play order, only when every one is there: the six mouth shapes, else one file per
    frame chibi.py gives the sequence (extra files from an earlier, longer pack are not listed)."""
    if seq == "mouth":
        files = [folder / f"mouth_{m}.webp" for m in MOUTHS]
    else:
        count = len(chibi.sequences(animal or folder.name).get(seq, []))
        files = [folder / f"{seq}_{i:02d}.webp" for i in range(1, count + 1)]
    return files if files and all(f.exists() for f in files) else []


def chibi_packed(folder: Path) -> bool:
    """Whether the animal's folder holds the chibi pack: its idle, and routine_01 and signature_01, which only
    `pack.py --chibi` writes (the shipped pre-chibi art has neither)."""
    return all((folder / f).exists() for f in ("idle_01.webp", "routine_01.webp", "signature_01.webp"))


def chibi_lands(root: Path = ROOT) -> set[str]:
    """The lands whose chosen map (world/land-maps.json `painting`) is a chibi render: only those maps are imported."""
    f = root / "world" / "land-maps.json"
    maps = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    return {land for land, m in maps.items() if isinstance(m, dict) and str(m.get("painting", "")).startswith("chibi_")}


def plan(src: Path = SRC, only: list[str] | None = None, root: Path = ROOT) -> tuple[dict, list[tuple[Path, Path]]]:
    """(sprites.json's content, [(source file, path under godot/assets)]) for what is chibi-packed in `src`. An animal
    counts once chibi_packed; its sequences are listed as far as they are packed whole."""
    table = timings(root)
    animals, copies = {}, []
    for a in [x for x in chibi.ANIMALS if not only or x in only]:
        folder = src / a
        if not chibi_packed(folder) or not frame_files(folder, "idle", a):
            continue
        seqs = {}
        for seq in SEQUENCES:
            files = frame_files(folder, seq, a)
            if not files:
                continue
            seqs[seq] = {
                "frames": [f"{RES}/{ANIMALS_DIR}/{a}/{f.name}" for f in files],
                "fps": round(len(files) / seconds(a, seq, len(files), table), 3),
                "loop": seq == "idle",
            }
            copies += [(f, Path(ANIMALS_DIR) / a / f.name) for f in files]
        animals[a] = seqs
    lands = {}
    painted = chibi_lands(root)
    for land in sorted(p.name for p in (src / "lands").iterdir()) if (src / "lands").is_dir() else []:
        if (only and land not in only) or land not in painted:
            continue
        f = src / "lands" / land / "map.webp"
        if f.exists():
            lands[land] = {"map": f"{RES}/{MAPS_DIR}/{land}/map.webp"}
            copies.append((f, Path(MAPS_DIR) / land / "map.webp"))
    return {"version": 1, "animals": animals, "lands": lands}, copies


def world_plan(src: Path = SRC, lands_json: Path = LANDS_JSON) -> list[tuple[Path, Path]]:
    """[(source file, path under godot/assets)] for the living world: the Jungle maps, the Jungle cast's painted
    frames, and every other lands.json guide's standing picture. Raises when a guide has no picture to copy."""
    copies = [(src / "jungle" / n, Path(ANIMALS_DIR) / "jungle" / n) for n in JUNGLE_FILES if (src / "jungle" / n).exists()]
    for a in JUNGLE_CAST:
        folder = src / a
        if folder.is_dir():
            copies += [(f, Path(ANIMALS_DIR) / a / f.name) for f in sorted(folder.iterdir()) if JUNGLE_FRAMES.match(f.name)]
    lands = json.loads(Path(lands_json).read_text(encoding="utf-8"))["lands"]
    guides = dict.fromkeys(p["guide_id"] for land in lands for p in land["places"] if p["guide_id"] not in JUNGLE_CAST)
    for a in guides:
        f = src / a / GUIDE_STILL
        if not f.exists():
            raise FileNotFoundError(f"godot import: no {GUIDE_STILL} for {a} in {src}")
        copies.append((f, Path(ANIMALS_DIR) / a / GUIDE_STILL))
    return copies


def _same(a: Path, b: Path) -> bool:
    if not b.exists():
        return False
    sa, sb = a.stat(), b.stat()
    return sa.st_size == sb.st_size and (int(sa.st_mtime) == int(sb.st_mtime) or a.read_bytes() == b.read_bytes())


def run_import(src: Path = SRC, dest: Path = DEST, data: Path = DATA, only: list[str] | None = None,
               dry_run: bool = False, root: Path = ROOT, world: bool = False, world_src: Path = SRC,
               lands_json: Path = LANDS_JSON) -> str:
    """Copy what is packed into `dest` and write `data`; with `world`, the living world's maps and pictures too (from
    `world_src`, public/sprites, whatever `src` is). A rerun copies only changed files and never deletes one. With
    `only`, the other animals' and lands' entries already in `data` are kept. Returns a one-line summary."""
    content, copies = plan(Path(src), only, root)
    if world:
        copies = world_plan(Path(world_src), Path(lands_json)) + copies
    dest, data = Path(dest), Path(data)
    if only and data.exists():
        old = json.loads(data.read_text(encoding="utf-8"))
        content["animals"] = {k: v for k, v in old.get("animals", {}).items() if k not in only} | content["animals"]
        content["animals"] = {k: content["animals"][k] for k in chibi.ANIMALS if k in content["animals"]}
        content["lands"] = dict(sorted(({k: v for k, v in old.get("lands", {}).items() if k not in only} | content["lands"]).items()))
    todo = list({dest / rel: (s, dest / rel) for s, rel in copies if not _same(s, dest / rel)}.values())
    if dry_run:
        for s, d in todo:
            print(f"copy {s} -> {d}")
        print(f"write {data}: {len(content['animals'])} animals, {len(content['lands'])} lands")
    else:
        for s, d in todo:
            d.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(s, d)
        data.parent.mkdir(parents=True, exist_ok=True)
        data.write_text(json.dumps(content, indent=2) + "\n", encoding="utf-8")
    missing = [a for a in chibi.ANIMALS if a not in content["animals"]]
    summary = (f"godot import{' (dry run)' if dry_run else ''}: {len(content['animals'])} chibi animals and "
               f"{len(content['lands'])} chibi land maps{' plus the living world' if world else ''}; "
               f"{len(todo)} files copied; "
               f"{len(missing)} animals not chibi-packed yet (AnimalActor draws them as stand-ins). "
               "Open the Godot project once (or `godot --headless --path godot --import`) to import the new files.")
    print(summary)
    return summary


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--src", default=str(SRC), help="the packed sprites (default public/sprites)")
    ap.add_argument("--dest", default=str(DEST), help="the Godot project's asset folder (default godot/assets)")
    ap.add_argument("--data", default=str(DATA), help="the sprite list Godot reads (default godot/data/sprites.json)")
    ap.add_argument("--only", default="", help="comma list of animals or lands")
    ap.add_argument("--dry-run", action="store_true", help="print what would be copied and written; change nothing")
    ap.add_argument("--no-world", dest="world", action="store_false",
                    help="only the chibi pack: skip the Jungle maps, the Jungle cast and the guides' standing pictures")
    a = ap.parse_args(argv)
    only = [x for x in a.only.replace(" ", ",").split(",") if x] or None
    run_import(Path(a.src), Path(a.dest), Path(a.data), only, a.dry_run, world=a.world and not only)
    return 0


if __name__ == "__main__":
    sys.exit(main())
