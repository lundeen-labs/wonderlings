"""Copy the packed animal frames and land maps into the Godot 4 project and write godot/data/sprites.json.

Tyler (2026-12-26): the engine is Godot 4, and every animal's sprites are generated now. The web app reads the packed
WebP frames from public/sprites; the Godot build reads the same files from godot/assets, listed in godot/data/sprites.json:

  { "version": 1,
    "animals": { "<id>": { "<sequence>": { "frames": ["res://assets/animals/<id>/<sequence>_01.webp", ...],
                                          "fps": number, "loop": bool } } },
    "lands": { "<land id>": { "map": "res://assets/lands/<land>/map.webp" } } }

An animal with no packed chibi frames is left out, and Godot draws it as a code stand-in. Only the chibi pack counts:
public/sprites still holds the shipped (pre-chibi) art for some animals and lands, and importing it would mix two
looks. An animal counts once its routine_01 and signature_01 are packed (sequences only `pack.py --chibi` writes); a land
map counts once world/land-maps.json names a chibi_ painting for it. Each sequence lists exactly the frames chibi.py
gives it, so files left over from an earlier, longer pack are never played. Sequence names are pack.py's: idle,
blink, welcome, celebrate1..3, demonstrate, encourage, gesture, hint, support, attention, mouth, routine, signature.
The mouth shapes are packed as mouth_A..F.webp (Rhubarb's lip-sync shapes), so the mouth sequence lists those files.

Timing follows the app: each state's frames spread over STATE_DURATION_MS (game/characters/types.ts), the breathing idle
over IDLE_LOOP_MS, the gesture over GESTURE_MS and the blink for BLINK_MS (game/characters/sprites.ts), the idle routine
and signature action over their length_s in docs/product/chibi-spec.json. Only idle loops.

Usage (no GPU; the one-go run `repaint.py all` calls it after packing):
  python scripts/sprites/godot_import.py                 # public/sprites -> godot/assets, writes godot/data/sprites.json
  python scripts/sprites/godot_import.py --dry-run       # what it would copy and write
  python scripts/sprites/godot_import.py --src E:/tmp/sprites-chibi/_packed --only beaker,rhythm

Godot imports .webp natively, but only when the editor scans the files: open the project once after copying (or run
`godot --headless --path godot --import`). The copies in godot/assets are generated, so git ignores them; this script
rebuilds them from public/sprites in seconds.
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
RES = "res://assets"

# pack.py's sequences, in the contract's order.
SEQUENCES = ("idle", "blink", "welcome", "celebrate1", "celebrate2", "celebrate3", "demonstrate", "encourage", "gesture",
             "hint", "support", "attention", "mouth", "routine", "signature")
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
                "frames": [f"{RES}/animals/{a}/{f.name}" for f in files],
                "fps": round(len(files) / seconds(a, seq, len(files), table), 3),
                "loop": seq == "idle",
            }
            copies += [(f, Path("animals") / a / f.name) for f in files]
        animals[a] = seqs
    lands = {}
    painted = chibi_lands(root)
    for land in sorted(p.name for p in (src / "lands").iterdir()) if (src / "lands").is_dir() else []:
        if (only and land not in only) or land not in painted:
            continue
        f = src / "lands" / land / "map.webp"
        if f.exists():
            lands[land] = {"map": f"{RES}/lands/{land}/map.webp"}
            copies.append((f, Path("lands") / land / "map.webp"))
    return {"version": 1, "animals": animals, "lands": lands}, copies


def _same(a: Path, b: Path) -> bool:
    if not b.exists():
        return False
    sa, sb = a.stat(), b.stat()
    return sa.st_size == sb.st_size and int(sa.st_mtime) == int(sb.st_mtime)


def run_import(src: Path = SRC, dest: Path = DEST, data: Path = DATA, only: list[str] | None = None,
               dry_run: bool = False, root: Path = ROOT) -> str:
    """Copy what is packed into `dest` and write `data`. A rerun copies only changed files; packed files that are gone
    (and their Godot .import notes) are removed from the folders this script fills. With `only`, the other animals' and
    lands' entries already in `data` are kept. Returns a one-line summary."""
    content, copies = plan(Path(src), only, root)
    dest, data = Path(dest), Path(data)
    if only and data.exists():
        old = json.loads(data.read_text(encoding="utf-8"))
        content["animals"] = {k: v for k, v in old.get("animals", {}).items() if k not in only} | content["animals"]
        content["animals"] = {k: content["animals"][k] for k in chibi.ANIMALS if k in content["animals"]}
        content["lands"] = dict(sorted(({k: v for k, v in old.get("lands", {}).items() if k not in only} | content["lands"]).items()))
    todo = [(s, dest / rel) for s, rel in copies if not _same(s, dest / rel)]
    wanted = {dest / rel for _, rel in copies}
    managed = [dest / "animals" / a for a in chibi.ANIMALS if not only or a in only]
    managed += [p for p in (dest / "lands").iterdir() if p.is_dir() and (not only or p.name in only)] if (dest / "lands").is_dir() else []
    stale = [f for d in managed if d.is_dir() for f in d.iterdir()
             if f.is_file() and f.suffix == ".webp" and f not in wanted]
    if dry_run:
        for s, d in todo:
            print(f"copy {s} -> {d}")
        for f in stale:
            print(f"remove {f} (no longer packed)")
        print(f"write {data}: {len(content['animals'])} animals, {len(content['lands'])} lands")
    else:
        for s, d in todo:
            d.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(s, d)
        for f in stale:
            f.unlink()
            Path(str(f) + ".import").unlink(missing_ok=True)
        data.parent.mkdir(parents=True, exist_ok=True)
        data.write_text(json.dumps(content, indent=2) + "\n", encoding="utf-8")
    missing = [a for a in chibi.ANIMALS if a not in content["animals"]]
    summary = (f"godot import{' (dry run)' if dry_run else ''}: {len(content['animals'])} animals and "
               f"{len(content['lands'])} land maps; {len(todo)} files copied, {len(stale)} removed; "
               f"{len(missing)} animals not packed yet (Godot draws them as stand-ins). "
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
    a = ap.parse_args(argv)
    only = [x for x in a.only.replace(" ", ",").split(",") if x] or None
    run_import(Path(a.src), Path(a.dest), Path(a.data), only, a.dry_run)
    return 0


if __name__ == "__main__":
    sys.exit(main())
