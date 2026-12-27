"""The chibi repaint's queue: every render planned up front, written to a manifest, drawn in order, resumable.

Tyler (2026-12-11): "set up the chibi repaint on my PC". Tyler (2026-12-26): every animal's sprites generated now, in
one go, for the Godot 4 build. Runbook: docs/product/chibi-repaint.md.

Scope (2026-12-27): the app already ships every animal's base frames and every land's map, so by default the queue
keeps them and draws only what is missing: each shipped animal's idle routine and signature action (2 sequences), edited
from its shipped picture (copied in as base99), plus the full set for any animal or map that does not ship. `--full`
(on run, plan, all and status) is the whole repaint below, shipped art included.

Order (each stage skips what is already drawn, so the queue can be stopped and started again at any time):
  1. maps    every land's map (3 candidates each), the Jungle's two maps and five backgrounds (3 each): few, big impact
  2. bases   four base-picture candidates for each of the 67 animals, each cut out by BiRefNet (base<n>.cut.png)
  -- choose: a base for each animal. By hand (contact sheets in <raw>/sheets/, then `repaint.py choose <animal> <n>`),
     or automatically with `--auto-choose` / `repaint.py all`: the first finished candidate not in rejected/, marked
     "auto" in chosen.txt so `status` lists it for a look-over; `choose` overrides it later --
  3. frames  every sequence of each animal whose base is chosen: the existing ones plus its idle routine and signature
  (scenes)   optional, not in the default run: a close-up scene for every place beyond the Jungle (3 each)

`repaint.py all` runs everything in one go, with a check between the steps: ComfyUI and models -> maps -> bases ->
auto-choose -> frames -> pack (chibi, into public/sprites) -> Godot import (godot/assets, godot/data/sprites.json).
Land maps are drawn but left raw: choosing one needs its stages measured by hand (world/land-maps.json).

Usage (ComfyUI running; on Windows use scripts/sprites/repaint_chibi.ps1, which wraps these):
  python scripts/sprites/repaint.py all --dry-run               # every step in order with its job count; no GPU
  python scripts/sprites/repaint.py all                         # the whole thing, resumable
  python scripts/sprites/repaint.py plan --dry-run              # every job, prompt and path; no GPU, no ComfyUI
  python scripts/sprites/repaint.py run                         # maps, bases, then frames for chosen bases
  python scripts/sprites/repaint.py run --auto-choose           # the same, choosing bases automatically
  python scripts/sprites/repaint.py run --stages frames --only beaker,rhythm
  python scripts/sprites/repaint.py status                      # counts, an ETA and the automatic choices
  python scripts/sprites/repaint.py choose beaker 2             # the chosen base (writes <raw>/beaker/chosen.txt)
  python scripts/sprites/repaint.py reroll bases/beaker/base2   # move a bad render aside; the next run redraws it on a new seed
  python scripts/sprites/repaint.py check                       # is ComfyUI up, with every model it needs?

Everything lands under SPRITE_RAW (default E:/tmp/sprites-chibi), never in the repo and never over the shipped art or
the old raw art (E:/tmp/sprites-raw). The manifest is <raw>/manifest.json (and .csv): one row per job with its status
(pending, waiting, done, failed), seconds and error. Only pack.py (run on purpose, or as `all`'s pack step) writes to
public/sprites, and only godot_import.py writes to godot/assets.

Frames follow their base: the folder of an animal's frames records the base (number and seed) they were drawn from
(<raw>/<animal>/v2/drawn_from.txt). When the choice changes, or the chosen base is re-rolled, the old frames are moved
to v2/stale/<base>/ and drawn again; they are never kept silently.
"""

import argparse
import csv
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from dataclasses import asdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402
import chibi  # noqa: E402
from generate import BIREFNET, CLIP, FRAMES, LORA, SIDE, UNET_EDIT, UNET_T2I, VAE, Job, raw_root  # noqa: E402

STAGES = ("maps", "bases", "frames", "scenes")
DEFAULT_STAGES = ("maps", "bases", "frames")
MAP_SEEDS = 3  # candidates per land map, jungle map and jungle background
BASE_SEEDS = 4  # candidates per animal
SCENE_SEEDS = 3
LAND_IDS = [land for land in chibi.LANDS if land != "jungle"]  # the 13 lands beyond the Jungle, in spec order
ANIMAL_IDS = list(chibi.ANIMALS)  # all 67, in spec order (land by land)
ROOT = Path(__file__).resolve().parents[2]
PUBLIC_SPRITES = ROOT / "public" / "sprites"


# ---- Scope: the default queue keeps the shipped art and adds only what is missing -------------------------------------
#
# The app already ships every animal's base frames (idle, blink, welcome, celebrations, hints, mouths: public/sprites/
# <id>/) and every land's painted map. Repainting them would replace approved art, so by default the queue draws only
# what is missing: the idle routine and the signature action of each animal whose base frames ship, edited from that
# animal's shipped picture, and the full set (bases, every sequence) only for an animal or a land map that does not
# ship yet. `--full` (FULL = True) is the whole chibi repaint as first planned: every map, four new bases per animal and
# every sequence, packed over the shipped files.

NEW_SEQUENCES = ("routine", "signature")  # the two sequences no shipped animal has yet (MA1-T66)
SHIPPED_BASE = 99  # the base number of an animal's shipped picture in the raw folder: base99.raw.png / base99.cut.png
SHIPPED = "shipped"  # the second line of chosen.txt when the base is the shipped picture
FULL = False  # --full: repaint everything, the shipped art included
SHIPPED_DIR = PUBLIC_SPRITES  # where shipped art is looked for (a test points it at a folder of its own)


def full_repaint(full: bool | None = None) -> bool:
    """Whether this run repaints everything: `full` when given, else the module's FULL (set by --full)."""
    return FULL if full is None else full


def shipped_animal(animal: str) -> bool:
    """Whether the animal's base frames ship: every file pack.py writes for it except the new sequences."""
    folder = SHIPPED_DIR / animal
    return folder.is_dir() and all((folder / f).exists() for f in packed_files(animal, NEW_SEQUENCES))


def shipped_map(land: str) -> bool:
    """Whether the land's painted map ships (the Jungle: its landscape journey map)."""
    if land == "jungle":
        return (SHIPPED_DIR / "jungle" / "map_landscape_wide.webp").exists()
    return (SHIPPED_DIR / "lands" / land / "map.webp").exists()


def keeps_shipped(animal: str, full: bool | None = None) -> bool:
    """Whether the queue keeps this animal's shipped frames and draws only its new sequences."""
    return not full_repaint(full) and shipped_animal(animal)


def shipped_source(animal: str) -> tuple[Path, Path | None]:
    """The shipped picture the new sequences are edited from: the shipped art's own raw base (E:/tmp/sprites-raw/<id>/
    base<chosen>.raw.png and .cut.png, 1024 px) when it is on this machine, else the packed resting frame
    (public/sprites/<id>/idle_01.webp, 264 px), which is then scaled up. Returns (picture, its cut-out or None)."""
    import generate

    legacy = Path(os.environ.get("LEGACY_SPRITE_RAW") or generate.LEGACY_RAW) / animal
    lines = (legacy / "chosen.txt").read_text(encoding="utf-8").strip().splitlines() if (legacy / "chosen.txt").exists() else []
    n = lines[0].strip() if lines and lines[0].strip().isdigit() else "0"
    if (legacy / f"base{n}.raw.png").exists() and (legacy / f"base{n}.cut.png").exists():
        return legacy / f"base{n}.raw.png", legacy / f"base{n}.cut.png"
    return SHIPPED_DIR / animal / "idle_01.webp", None


def prepare_shipped(raw: Path, animals: list[str]) -> list[str]:
    """Copy each kept animal's shipped picture into its raw folder as base99 (raw on white, and the cut-out pack.py
    registers the frames against) and choose it (chosen.txt "99" + "shipped"), so its new sequences edit the shipped
    look. Skips animals already prepared. Needs Pillow. Returns the animals prepared now."""
    from PIL import Image

    done = []
    for a in animals:
        folder = raw / a
        rawp, cutp = folder / f"base{SHIPPED_BASE}.raw.png", folder / f"base{SHIPPED_BASE}.cut.png"
        if rawp.exists() and cutp.exists() and chosen_base(raw, a) == SHIPPED_BASE:
            continue
        pic, cut = shipped_source(a)
        folder.mkdir(parents=True, exist_ok=True)
        if cut is not None:
            Image.open(pic).convert("RGB").save(rawp)
            Image.open(cut).convert("RGBA").save(cutp)
        else:
            rgba = Image.open(pic).convert("RGBA").resize((SIDE, SIDE), Image.LANCZOS)
            rgba.save(cutp)
            white = Image.new("RGBA", rgba.size, "white")
            Image.alpha_composite(white, rgba).convert("RGB").save(rawp)
        before = frames_stamp(raw, a)
        (folder / "chosen.txt").write_text(f"{SHIPPED_BASE}\n{SHIPPED}: the shipped picture ({pic.name}), copied by "
                                           f"repaint.py on {time.strftime('%Y-%m-%d %H:%M')}; --full repaints the base.\n",
                                           encoding="utf-8")
        if before is not None and before != frames_stamp(raw, a):
            retire_stale_frames(raw, a, previous=before)
        done.append(a)
    return done


# ---- Planning (pure: no PIL, no network) ------------------------------------------------------------------------------

def _wide(art: str = "landscape") -> tuple[int, int]:
    return (928, 1664) if art == "portrait" else (1664, 928)


def map_jobs(seeds: int = MAP_SEEDS, seed_offset: int = 0, lands: list[str] | None = None) -> list[Job]:
    """Stage 1: land maps, then the Jungle's maps and backgrounds. Stems start with chibi_ so pack.py finds them in the
    chibi folder and they can never be mistaken for the old renders of the same land."""
    jobs = []
    for land in [x for x in (lands or LAND_IDS) if x != "jungle"]:
        for s in range(seeds):
            stem = f"chibi_land_{land}_{s + seed_offset}"
            jobs.append(Job(f"maps/{land}/{stem}", "maps", land, "t2i", chibi.land_map_prompt(land), 5000 + s + seed_offset,
                            _wide(), "world", stem, f"chibi/{stem}"))
    if lands is None or "jungle" in lands:
        for art in chibi.JUNGLE_ARTS:
            for s in range(seeds):
                stem = f"chibi_world_{art}_{s + seed_offset}"
                jobs.append(Job(f"maps/jungle/{stem}", "maps", "jungle", "t2i", chibi.jungle_map_prompt(art),
                                5000 + s + seed_offset, _wide(art), "world", stem, f"chibi/{stem}"))
        for scene in chibi.JUNGLE_BACKGROUNDS:
            for s in range(seeds):
                stem = f"chibi_background_{scene}_{s + seed_offset}"
                jobs.append(Job(f"maps/jungle/{stem}", "maps", "jungle", "t2i", chibi.jungle_background_prompt(scene),
                                2000 + s + seed_offset, _wide(), "world", stem, f"chibi/{stem}"))
    return jobs


def base_jobs(animals: list[str] | None = None, seeds: int = BASE_SEEDS) -> list[Job]:
    """Stage 2: base-picture candidates, cut out, as base0..base3 in each animal's folder."""
    return [Job(f"bases/{a}/base{s}", "bases", a, "t2i", chibi.base_prompt(a), 1000 + s, (1024, 1024), a, f"base{s}",
                f"chibi/{a}_base{s}", cutout=True)
            for a in animals or ANIMAL_IDS for s in range(seeds)]


AUTO = "auto"  # the second line of chosen.txt when repaint.py picked the base itself


def _chosen_lines(raw: Path, animal: str) -> list[str]:
    f = raw / animal / "chosen.txt"
    return f.read_text(encoding="utf-8").strip().splitlines() if f.exists() else []


def chosen_base(raw: Path, animal: str) -> int | None:
    """The base chosen for an animal (<raw>/<animal>/chosen.txt, the file pack.py reads: its first line is the number),
    or None."""
    lines = _chosen_lines(raw, animal)
    text = lines[0].strip() if lines else ""
    return int(text) if text.isdigit() else None


def chosen_automatically(raw: Path, animal: str) -> bool:
    """Whether the animal's base was picked by auto-choose (and not yet looked over and chosen by hand)."""
    lines = _chosen_lines(raw, animal)
    return chosen_base(raw, animal) is not None and len(lines) > 1 and lines[1].strip().startswith(AUTO)


def auto_chosen(raw: Path, animals: list[str] | None = None) -> list[tuple[str, int]]:
    """(animal, base) for every animal whose base was picked automatically, in spec order."""
    return [(a, chosen_base(raw, a)) for a in animals or ANIMAL_IDS if chosen_automatically(raw, a)]


def first_finished_base(raw: Path, animal: str, seeds: int = BASE_SEEDS) -> int | None:
    """The first base candidate that is drawn and cut out, with a cut-out that holds a figure (generate.cutout_ok: an
    empty one would crash the pack step). A re-rolled candidate sits in rejected/, so it is never picked; its redraw on
    a new seed counts once it is finished."""
    from generate import cutout_ok

    for s in range(seeds):
        cut = raw / animal / f"base{s}.cut.png"
        if cut.exists() and (raw / animal / f"base{s}.raw.png").exists() and cutout_ok(cut):
            return s
    return None


def auto_choose(raw: Path, animals: list[str] | None = None) -> dict[str, int]:
    """Pick a base for every animal with none chosen: its first finished candidate, marked automatic so `status` lists it
    for a look-over and `choose` can override it. Animals already chosen (by hand or automatically) keep their choice.
    Returns the new picks."""
    picks = {}
    for a in animals or ANIMAL_IDS:
        if chosen_base(raw, a) is not None:
            continue
        n = first_finished_base(raw, a)
        if n is None:
            continue
        _write_choice(raw, a, n, auto=True)
        picks[a] = n
    return picks


def _write_choice(raw: Path, animal: str, n: int, auto: bool) -> None:
    """chosen.txt: the number on the first line (all pack.py reads), and for an automatic pick a second line saying so.
    A changed choice moves the frames drawn from the old base aside, so they are drawn again from the new one."""
    before = frames_stamp(raw, animal)
    (raw / animal).mkdir(parents=True, exist_ok=True)
    text = f"{n}\n"
    if auto:
        text += f"{AUTO}: the first finished candidate, picked by repaint.py on {time.strftime('%Y-%m-%d %H:%M')}. " \
                f"Look it over; `repaint.py choose {animal} <n>` replaces it.\n"
    (raw / animal / "chosen.txt").write_text(text, encoding="utf-8")
    if before is not None and before != frames_stamp(raw, animal):
        retire_stale_frames(raw, animal, previous=before)


# ---- Frames follow their base: a changed or redrawn base retires the frames drawn from the old one -------------------

DRAWN_FROM = "drawn_from.txt"  # <raw>/<animal>/v2/drawn_from.txt: "base<n> seed<s>" of the base the frames were drawn from
_STALE = "stale"  # <raw>/<animal>/v2/stale/<stamp>/: retired frames, a subfolder so no pack or sheet glob reads them


def base_stamp(raw: Path, animal: str, n: int) -> str:
    """Base candidate n as a picture: its number and the seed it is drawn on now (a re-rolled base keeps its number but
    is drawn on a new seed, so it is a different picture). The shipped picture (SHIPPED_BASE) is never re-rolled."""
    if n == SHIPPED_BASE:
        return f"base{n} {SHIPPED}"
    seed = with_rerolls(base_jobs([animal], max(BASE_SEEDS, n + 1)), raw)[n].seed
    return f"base{n} seed{seed}"


def frames_stamp(raw: Path, animal: str) -> str | None:
    """Which picture the animal's frames must be drawn from now: the chosen base (base_stamp). None while no base is
    chosen."""
    n = chosen_base(raw, animal)
    return None if n is None else base_stamp(raw, animal, n)


def ref_base(job: Job) -> int | None:
    """The base number a frame job edits (its ref is <animal>/base<n>.raw.png), or None."""
    m = re.search(r"/base(\d+)\.raw\.png$", job.ref or "")
    return int(m.group(1)) if m else None


def frames_base(jobs: list[Job], animal: str) -> int | None:
    """The base the animal's frame jobs in `jobs` edit (they all edit the same one), or None."""
    return next((n for j in jobs if j.stage == "frames" and j.subject == animal and (n := ref_base(j)) is not None), None)


def _frame_files(raw: Path, animal: str) -> list[Path]:
    folder = raw / animal / FRAMES
    return sorted(folder.glob(f"{animal}_*.png")) if folder.is_dir() else []


_CHOSEN = object()  # retire_stale_frames' default: compare with the chosen base


def retire_stale_frames(raw: Path, animal: str, previous: str | None = None, current=_CHOSEN) -> int:
    """Move the animal's frames aside when they were drawn from another base than the one chosen now (or when no base is
    chosen any more). `previous` is the stamp to assume when the folder has no record (frames drawn before records were
    kept, by the choice that `choose` is replacing). `current` is the stamp the frames must match (default: the chosen
    base's; generate.py --chibi frames --base N passes base N's). Returns how many files were moved."""
    folder = raw / animal / FRAMES
    files = _frame_files(raw, animal)
    record = folder / DRAWN_FROM
    recorded = record.read_text(encoding="utf-8").strip() if record.exists() else previous
    if current is _CHOSEN:
        current = frames_stamp(raw, animal)
    if not files:
        if record.exists() and recorded != current:
            record.unlink()
        return 0
    if recorded is None:  # frames with no record and no earlier choice to compare with: adopt them
        if current is not None:
            record.write_text(current + "\n", encoding="utf-8")
        return 0
    if recorded == current:
        return 0
    name = re.sub(r"\W+", "_", recorded)
    dest, k = folder / _STALE / name, 1
    while dest.exists():
        k += 1
        dest = folder / _STALE / f"{name}_{k}"
    dest.mkdir(parents=True)
    for f in files:
        os.replace(f, dest / f.name)
    record.unlink(missing_ok=True)
    print(f"{animal}: {len(files)} frame files drawn from {recorded} moved to {dest} (the base is now "
          f"{current or 'not chosen'}); they are drawn again", flush=True)
    return len(files)


def record_frames_base(raw: Path, animal: str, base: int | None = None) -> None:
    """Note which base the animal's frames are being drawn from (called as each frame is drawn): `base`, the one the
    frame actually edited (ref_base), else the chosen one."""
    stamp = base_stamp(raw, animal, base) if base is not None else frames_stamp(raw, animal)
    folder = raw / animal / FRAMES
    if stamp is not None and folder.is_dir():
        record = folder / DRAWN_FROM
        if not record.exists() or record.read_text(encoding="utf-8").strip() != stamp:
            record.write_text(stamp + "\n", encoding="utf-8")


def frame_jobs(raw: Path, animals: list[str] | None = None, base: int | None = None, only: str = "",
               seed_offset: int = 0) -> list[Job]:
    """Stage 3: every frame of every sequence (the breathing idle is made from the base by pack.py). An animal with no
    chosen base gets its jobs listed as waiting, so the total is known from the start."""
    keep = [x for x in only.split(",") if x]
    jobs = []
    for a in animals or ANIMAL_IDS:
        n = base if base is not None else chosen_base(raw, a)
        for seq, phrases in chibi.sequences(a).items():
            if seq == "idle" or (keep and seq not in keep):
                continue
            for i, phrase in enumerate(phrases, 1):
                stem = f"{a}_{seq}_{i:02d}"
                jobs.append(Job(f"frames/{a}/{stem}", "frames", a, "edit", chibi.frame_prompt(a, phrase, seq),
                                7 + i + seed_offset, (SIDE, SIDE), f"{a}/{FRAMES}", stem, f"chibi/{stem}", cutout=True,
                                ref=f"{a}/base{n}.raw.png" if n is not None else None, retry_black=True,
                                waiting="" if n is not None else f"choose a base for {a} (repaint.py choose {a} <n>)"))
    return jobs


def animal_frame_jobs(raw: Path, animal: str, full: bool | None = None) -> list[Job]:
    """The queue's frame jobs for one animal: only its new sequences, edited from its shipped picture, when the queue
    keeps its shipped frames; else every sequence from its chosen base."""
    if keeps_shipped(animal, full):
        return frame_jobs(raw, [animal], base=SHIPPED_BASE, only=",".join(NEW_SEQUENCES))
    return frame_jobs(raw, [animal])


def scene_jobs(seeds: int = SCENE_SEEDS, seed_offset: int = 0, places: list[str] | None = None) -> list[Job]:
    """Optional: each place's close-up scene beyond the Jungle (the app does not show these yet)."""
    ids = places or [p for land in LAND_IDS for p in cast.LANDS[land]["places"]]
    return [Job(f"scenes/{p}/chibi_scene_{p}_{s + seed_offset}", "scenes", p, "t2i", chibi.place_scene_prompt(p),
                5000 + s + seed_offset, _wide(), "world", f"chibi_scene_{p}_{s + seed_offset}", f"chibi/chibi_scene_{p}_{s + seed_offset}")
            for p in ids for s in range(seeds)]


def plan(raw: Path, stages: tuple[str, ...] = DEFAULT_STAGES, only: list[str] | None = None,
         full: bool | None = None) -> list[Job]:
    """Every job of the asked stages, in queue order. `only` narrows to these lands, animals or places. Unless this is a
    full repaint (`full`, else FULL), shipped land maps and the bases of shipped animals are left out, and a shipped
    animal's frames are only its new sequences, edited from its shipped picture (see Scope above)."""

    def pick(universe) -> list[str] | None:
        return [x for x in only if x in universe] if only else None

    jobs: list[Job] = []
    for stage in STAGES:
        if stage not in stages:
            continue
        universe = {"maps": chibi.LANDS, "bases": chibi.ANIMALS, "frames": chibi.ANIMALS, "scenes": chibi.PLACES}[stage]
        ids = pick(universe)
        if only and not ids:
            continue
        if stage == "maps":
            lands = ids or list(chibi.LANDS)
            lands = lands if full_repaint(full) else [x for x in lands if not shipped_map(x)]
            jobs += map_jobs(lands=lands) if lands else []
        elif stage == "bases":
            animals = [a for a in ids or ANIMAL_IDS if not keeps_shipped(a, full)]
            jobs += base_jobs(animals) if animals else []
        elif stage == "frames":
            for a in ids or ANIMAL_IDS:
                jobs += animal_frame_jobs(raw, a, full)
        else:
            jobs += scene_jobs(places=[x for x in ids if x not in chibi.PLACES or chibi.PLACES[x]["land"] != "jungle"] if ids else None)
    return with_rerolls(jobs, raw)


def unknown_ids(only: list[str]) -> list[str]:
    """The --only names that are no land, animal or place (a typo would otherwise plan nothing and exit quietly)."""
    return [x for x in only if x not in chibi.LANDS and x not in chibi.ANIMALS and x not in chibi.PLACES]


def jobs_for(what: str, ident: str, raw: Path, seeds: int = 4, base: int | None = None, only: str = "",
             seed_offset: int = 0) -> list[Job]:
    """generate.py --chibi's commands as jobs (the same jobs the queue runs, for one subject). `base` None means the
    animal's chosen base (chosen.txt), as the queue uses."""
    if what == "base":
        jobs = base_jobs([ident], seeds)
    elif what == "frames":
        jobs = frame_jobs(raw, [ident], base=base, only=only, seed_offset=seed_offset)
    elif what == "land":
        jobs = map_jobs(seeds, seed_offset, lands=[ident])
    elif what == "world":
        jobs = [j for j in map_jobs(seeds, seed_offset, lands=["jungle"]) if f"_world_{ident}_" in j.stem]
    elif what == "background":
        jobs = [j for j in map_jobs(seeds, seed_offset, lands=["jungle"]) if f"_background_{ident}_" in j.stem]
    elif what == "scene":
        jobs = scene_jobs(seeds, seed_offset, places=[ident])
    else:
        raise ValueError(what)
    return with_rerolls(jobs, raw)


# ---- Re-rolls: a rejected render is moved aside and its job drawn again on a new seed -----------------------------

REROLL_STEP = 10007  # seed added per re-roll: a prime far from every planned seed (maps 5000+, bases 1000+, frames 8+)
_REJECTED = "rejected"  # <dest>/rejected/<stem>.r<N>.raw.png: a subfolder, so no pack or sheet glob ever reads it


def rerolls(raw: Path, job: Job) -> int:
    """How many times this job's render was rejected (its next draw uses seed + REROLL_STEP x this)."""
    folder = raw / job.dest / _REJECTED
    if not folder.is_dir():
        return 0
    pat = re.compile(rf"^{re.escape(job.stem)}\.r(\d+)\.(?:raw|cut)\.png$")
    return len({m.group(1) for f in folder.iterdir() if (m := pat.match(f.name))})


def with_rerolls(jobs: list[Job], raw: Path) -> list[Job]:
    """The jobs with each re-rolled one's seed moved on, so a redraw is a new picture (the same seed would draw the same
    picture again, and ComfyUI may even return it from its cache)."""
    for job in jobs:
        n = rerolls(raw, job)
        if n:
            job.seed += REROLL_STEP * n
    return jobs


def reroll(raw: Path, targets: list[str], voided: list[str] | None = None) -> list[str]:
    """Move the renders of the jobs named by `targets` into <dest>/rejected/ so the next run draws them again on a new
    seed. A target is a job key ("bases/beaker/base2"), a key prefix ("bases/beaker" = all four candidates,
    "frames/beaker" = every frame), or an output stem ("beaker_routine_03", "chibi_land_reef_1"). Returns the keys moved;
    `voided`, when given, collects the animals whose chosen base was among them (their choice is void now)."""
    jobs = plan(raw, STAGES)
    moved = []
    for t in targets:
        t = t.strip().strip("/").replace("\\", "/")
        hit = [j for j in jobs if j.key == t or j.key.startswith(t + "/") or j.stem == t]
        if not hit:
            raise SystemExit(f"nothing matches {t!r}: give a job key (bases/beaker/base2), a prefix (bases/beaker) or a "
                             "stem (beaker_routine_03); keys are in manifest.csv")
        for job in hit:
            files = [raw / job.dest / f"{job.stem}.{kind}.png" for kind in ("raw", "cut")]
            if not any(f.exists() for f in files):
                continue
            n = 1 + max([0] + [int(m.group(1)) for f in (raw / job.dest / _REJECTED).glob(f"{job.stem}.r*.png")
                               if (m := re.match(rf"^{re.escape(job.stem)}\.r(\d+)\.", f.name))])
            (raw / job.dest / _REJECTED).mkdir(parents=True, exist_ok=True)
            before = frames_stamp(raw, job.subject) if job.stage == "bases" else None
            for f, kind in zip(files, ("raw", "cut")):
                if f.exists():
                    os.replace(f, raw / job.dest / _REJECTED / f"{job.stem}.r{n}.{kind}.png")
            moved.append(job.key)
            if job.stage == "bases" and job.stem == f"base{chosen_base(raw, job.subject)}":
                # The chosen picture is gone: the choice is void (auto-choose or `choose` makes a new one) and the
                # frames drawn from it are moved aside, so none drawn from the rejected picture is ever packed.
                (raw / job.subject / "chosen.txt").unlink()
                retire_stale_frames(raw, job.subject, previous=before)
                if voided is not None:
                    voided.append(job.subject)
    return moved


# ---- The manifest: status per job, so the queue resumes and progress can be counted -----------------------------------

def manifest_path(raw: Path) -> Path:
    return raw / "manifest.json"


def load_manifest(raw: Path) -> dict:
    p = manifest_path(raw)
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return {"version": 1, "jobs": {}}


def refresh(jobs: list[Job], raw: Path, manifest: dict) -> dict:
    """The manifest brought up to date with the plan and the disk: a job whose output exists is done (so deleting a bad
    render queues it again), a job that cannot run yet is waiting, a job that failed last time stays failed (it is
    retried on the next run), every other job is pending. Measured seconds and errors are kept."""
    old = manifest.get("jobs", {})
    rows = {}
    for job in jobs:
        prev = old.get(job.key, {})
        if (raw / job.done).exists():
            status = "done"
        elif job.waiting:
            status = "waiting"
        elif prev.get("status") == "failed":
            status = "failed"
        else:
            status = "pending"
        rows[job.key] = {
            "stage": job.stage, "subject": job.subject, "mode": job.mode, "status": status, "out": job.done,
            "seconds": prev.get("seconds"), "error": prev.get("error", "") if status == "failed" else "",
            "waiting": job.waiting, "seed": job.seed, "prompt": job.prompt,
        }
    for key, row in old.items():  # jobs of stages not in this plan keep their rows
        rows.setdefault(key, row)
    return {"version": 1, "updated": time.strftime("%Y-%m-%d %H:%M:%S"), "jobs": rows}


def _replace(tmp: Path, dest: Path, tries: int = 10, wait: float = 0.5) -> bool:
    """os.replace, retried: on Windows a reader (`-Status`, an editor, Excel) holding the file makes it fail for a moment."""
    for i in range(tries):
        try:
            os.replace(tmp, dest)
            return True
        except PermissionError:
            if i < tries - 1:
                time.sleep(wait)
    return False


def save_manifest(raw: Path, manifest: dict, wait: float = 0.5) -> bool:
    """manifest.json and manifest.csv, each written to a temporary file and then moved into place (a stop mid-write never
    corrupts them). A manifest that stays locked (manifest.csv open in Excel) is skipped with a note, never fatal: the
    PNGs on disk are the real record, and the next save catches up. Returns whether both were written."""
    raw.mkdir(parents=True, exist_ok=True)
    ok = True
    try:
        tmp = raw / "manifest.json.tmp"
        tmp.write_text(json.dumps(manifest, indent=1), encoding="utf-8")
        if not _replace(tmp, manifest_path(raw), wait=wait):
            ok = False
            print(f"(manifest.json is locked by another program; not updated this time)", file=sys.stderr, flush=True)
    except OSError as e:
        ok = False
        print(f"(manifest.json not written: {e})", file=sys.stderr, flush=True)
    try:
        tmp = raw / "manifest.csv.tmp"
        with open(tmp, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["key", "stage", "subject", "mode", "status", "seconds", "out", "waiting", "error"])
            for key, r in manifest["jobs"].items():
                w.writerow([key, r["stage"], r["subject"], r["mode"], r["status"], r.get("seconds") or "", r["out"],
                            r.get("waiting", ""), r.get("error", "")])
        if not _replace(tmp, raw / "manifest.csv", tries=3, wait=wait):
            ok = False
            print("(manifest.csv is open in another program, probably Excel; not updated this time. Close it, or read a "
                  "copy: Import-Csv E:\\tmp\\sprites-chibi\\manifest.csv)", file=sys.stderr, flush=True)
    except OSError as e:
        ok = False
        print(f"(manifest.csv not written: {e})", file=sys.stderr, flush=True)
    return ok


def counts(manifest: dict) -> dict[str, Counter]:
    """stage -> Counter of statuses."""
    out: dict[str, Counter] = defaultdict(Counter)
    for r in manifest["jobs"].values():
        out[r["stage"]][r["status"]] += 1
    return out


def eta_parts(manifest: dict) -> tuple[float, dict[str, float], dict[str, int]]:
    """(seconds left for the stages already timed, mean seconds a job per timed stage, jobs left per stage not timed yet).
    Work left is pending, failed and waiting jobs; each stage (t2i maps, t2i bases, edit frames) is timed from its own
    drawn jobs."""
    times: dict[str, list[float]] = defaultdict(list)
    for r in manifest["jobs"].values():
        if r.get("seconds") is not None:
            times[r["stage"]].append(float(r["seconds"]))
    means = {k: sum(v) / len(v) for k, v in times.items()}
    left, untimed = 0.0, Counter()
    for r in manifest["jobs"].values():
        if r["status"] in ("pending", "failed", "waiting"):
            if r["stage"] in means:
                left += means[r["stage"]]
            else:
                untimed[r["stage"]] += 1
    return left, means, dict(untimed)


def eta_seconds(manifest: dict) -> tuple[float | None, dict[str, float]]:
    """Seconds left for all the work in the manifest, or None while a stage with work left has not been timed."""
    left, means, untimed = eta_parts(manifest)
    return (None if untimed else left), means


def only_stages(manifest: dict, stages) -> dict:
    """The manifest narrowed to some stages (a dry run of every stage leaves rows the queue will not draw)."""
    return dict(manifest, jobs={k: r for k, r in manifest["jobs"].items() if r["stage"] in stages})


def status_stages(manifest: dict) -> tuple[str, ...]:
    """The stages `status` reports: the default run's, plus any other stage the queue has drawn or tried (scenes)."""
    tried = {r["stage"] for r in manifest.get("jobs", {}).values() if r.get("status") in ("done", "failed")}
    return tuple(s for s in STAGES if s in DEFAULT_STAGES or s in tried)


def status_text(manifest: dict) -> str:
    lines = []
    total = Counter()
    for stage in STAGES:
        c = counts(manifest).get(stage)
        if not c:
            continue
        total.update(c)
        lines.append(f"  {stage:7s} " + ", ".join(f"{k} {v}" for k, v in sorted(c.items())) + f"  (of {sum(c.values())})")
    left, means, untimed = eta_parts(manifest)
    lines.append(f"  total   {total['done']} done of {sum(total.values())}")
    if means:
        lines.append("  measured: " + ", ".join(f"{k} {v:.0f} s a job" for k, v in means.items()))
    timed = sorted({r["stage"] for r in manifest["jobs"].values()
                    if r["status"] in ("pending", "failed", "waiting") and r["stage"] in means}, key=STAGES.index)
    if timed:
        lines.append(f"  time left: about {left / 3600:.1f} h for {', '.join(timed)} (an estimate from the measured times)")
    if untimed:
        lines.append("  not timed yet: " + ", ".join(f"{s} ({n} jobs)" for s, n in untimed.items())
                     + " (each stage is timed by its first drawn job)")
    if not timed and not untimed:
        lines.append("  time left: nothing left to draw")
    return "\n".join(lines)


# ---- Guards: one queue at a time, and ComfyUI ready ------------------------------------------------------------------

def pid_alive(pid: int) -> bool:
    """Whether a process with this id is running. os.kill(pid, 0) would send Ctrl+C on Windows, so Windows asks the
    kernel instead."""
    if pid <= 0:
        return False
    if os.name == "nt":
        import ctypes

        k32 = ctypes.windll.kernel32
        h = k32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not h:
            return False
        code = ctypes.c_ulong()
        k32.GetExitCodeProcess(h, ctypes.byref(code))
        k32.CloseHandle(h)
        return code.value == 259  # STILL_ACTIVE
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


class QueueBusy(RuntimeError):
    pass


class Lock:
    """<raw>/repaint.lock holds the running queue's process id. A second queue refuses to start while that process is
    alive (two queues at once each ran at 40% speed, 2026-11-02); a lock left by a queue that died is taken over."""

    def __init__(self, raw: Path):
        self.path = raw / "repaint.lock"

    def __enter__(self) -> "Lock":
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if self.path.exists():
            try:
                pid = int(json.loads(self.path.read_text(encoding="utf-8"))["pid"])
            except (ValueError, KeyError, json.JSONDecodeError):
                pid = 0
            if pid != os.getpid() and pid_alive(pid):
                raise QueueBusy(f"another repaint queue is running (process {pid}, lock {self.path}). Stop it first, or wait.")
            self.path.unlink()
        fd = os.open(self.path, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump({"pid": os.getpid(), "since": time.strftime("%Y-%m-%d %H:%M:%S"), "argv": sys.argv}, f)
        return self

    def __exit__(self, *exc: object) -> None:
        self.path.unlink(missing_ok=True)


# What every graph needs from ComfyUI: (node class, input, file), and the folder the file belongs in.
MODELS = [
    ("UNETLoader", "unet_name", UNET_T2I, "models/diffusion_models"),
    ("UNETLoader", "unet_name", UNET_EDIT, "models/diffusion_models"),
    ("LoraLoaderModelOnly", "lora_name", LORA, "models/loras"),
    ("CLIPLoader", "clip_name", CLIP, "models/text_encoders"),
    ("VAELoader", "vae_name", VAE, "models/vae"),
    ("LoadBackgroundRemovalModel", "bg_removal_name", BIREFNET, "the folder LoadBackgroundRemovalModel reads"),
]
NODES = ["ModelSamplingAuraFlow", "TextEncodeQwenImageEditPlus", "EmptySD3LatentImage", "RemoveBackground", "InvertMask",
         "JoinImageWithAlpha", "KSampler", "VAEEncode", "VAEDecode", "ImageScale", "LoadImage", "SaveImage", "CLIPTextEncode"]


def _get(url: str, timeout: float = 10) -> dict:
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return json.load(r)


def _options(spec: list) -> list[str]:
    """A combo input's choices, in either of ComfyUI's /object_info shapes: [[...]] or ["COMBO", {"options": [...]}]."""
    if spec and isinstance(spec[0], list):
        return spec[0]
    if spec and spec[0] == "COMBO" and len(spec) > 1:
        return spec[1].get("options", [])
    return []


def preflight(host: str, comfy_dir: Path) -> list[str]:
    """What stops a queue from running, in plain words (empty when ComfyUI is ready): ComfyUI down, a node missing, a
    model file missing, ComfyUI's input or output folder missing."""
    try:
        _get(f"{host}/system_stats", timeout=5)
    except (urllib.error.URLError, OSError) as e:
        return [f"ComfyUI is not answering at {host} ({e}). Start it (for example `E:\\ComfyUI\\run_nvidia_gpu.bat`, "
                "or however you start it), wait for 'To see the GUI go to', then run this again."]
    problems = []
    for cls in sorted({m[0] for m in MODELS} | set(NODES)):
        try:
            info = _get(f"{host}/object_info/{cls}")
        except (urllib.error.URLError, OSError) as e:
            problems.append(f"ComfyUI could not describe node {cls} ({e})")
            continue
        if cls not in info:
            problems.append(f"ComfyUI has no node {cls}: update ComfyUI (Manager > Update ComfyUI) and restart it")
            continue
        for mcls, field, name, folder in MODELS:
            if mcls != cls:
                continue
            spec = info[cls].get("input", {}).get("required", {}).get(field, [])
            if name not in _options(spec):
                problems.append(f"model missing: {name} (node {cls}). Put it in {comfy_dir / folder} and restart ComfyUI")
    for d in (comfy_dir / "input", comfy_dir / "output"):
        if not d.is_dir():
            problems.append(f"ComfyUI folder missing: {d} (set COMFY_DIR to ComfyUI's home if it moved)")
    return problems


# ---- Running ---------------------------------------------------------------------------------------------------------

def log(raw: Path, text: str) -> None:
    print(text, flush=True)
    try:
        with open(raw / "repaint.log", "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {text}\n")
    except OSError:
        pass


PARTIAL = 4  # run(): every job was tried, but some came out with an empty cut-out (re-roll targets)


def run(raw: Path, stages: tuple[str, ...], only: list[str] | None = None, limit: int = 0, executor=None,
        sheets: bool = True, auto: bool = False) -> int:
    """Draw every pending job in order (failed ones are retried once per run), saving the manifest after each. Stops at
    the first failure (a sick GPU never burns the night) and returns 1; returns 0 when nothing runnable is left. A job
    whose cut-out stays empty (generate.EmptyCutout) is recorded as failed and the queue goes on; the run then returns
    PARTIAL and lists those jobs as re-roll targets. `executor` draws one job (generate.execute unless a test passes its
    own). With `auto`, the stages before frames run first, then every animal without a chosen base gets its first
    finished candidate (auto_choose), then the frames."""
    from generate import EmptyCutout

    partial = False
    if auto and "frames" in stages and len(stages) > 1:
        before = tuple(s for s in stages if s != "frames")
        code = run(raw, before, only, limit, executor, sheets)
        if code and code != PARTIAL:
            return code
        partial = code == PARTIAL
        stages = ("frames",)
    if auto and "frames" in stages:
        picks = auto_choose(raw, [x for x in only if x in chibi.ANIMALS] if only else None)
        if picks:
            log(raw, f"auto-choose: a base for {len(picks)} animals ({', '.join(f'{a} {n}' for a, n in list(picks.items())[:8])}"
                     f"{' ...' if len(picks) > 8 else ''}); `repaint.py status` lists them to look over")
    if executor is None:
        import generate

        executor = generate.execute
    if "frames" in stages:
        animals = [x for x in only if x in chibi.ANIMALS] if only else ANIMAL_IDS
        kept = [a for a in animals if keeps_shipped(a)]
        if kept:
            prepared = prepare_shipped(raw, kept)
            if prepared:
                log(raw, f"kept the shipped frames of {len(prepared)} animals: their routine and signature are edited "
                         "from the shipped picture (base99); --full repaints them")
        for a in animals:
            retire_stale_frames(raw, a)
    jobs = plan(raw, stages, only)
    manifest = refresh(jobs, raw, load_manifest(raw))
    save_manifest(raw, manifest)
    todo = [j for j in jobs if manifest["jobs"][j.key]["status"] in ("pending", "failed")]
    log(raw, f"repaint: {len(todo)} to draw now, {sum(1 for j in jobs if j.waiting and not (raw / j.done).exists())} waiting for a choice")
    drawn = 0
    empty: list[str] = []
    for n, job in enumerate(todo, 1):
        if limit and drawn >= limit:
            log(raw, f"stopped after {limit} jobs (--limit)")
            break
        t = time.time()
        try:
            executor(job, raw)
        except KeyboardInterrupt:
            log(raw, f"stopped by hand during {job.key}; run again to resume")
            raise
        except EmptyCutout as e:  # one figure the cut-out lost: note it, go on with the rest
            manifest["jobs"][job.key].update(status="failed", error=str(e)[:500])
            save_manifest(raw, manifest)
            log(raw, f"EMPTY CUT-OUT {job.key}: {e}")
            empty.append(job.key)
            continue
        except Exception as e:  # noqa: BLE001 - every failure is recorded, then the queue stops
            manifest["jobs"][job.key].update(status="failed", error=str(e)[:500])
            save_manifest(raw, manifest)
            log(raw, f"FAILED {job.key}: {e}\nThe queue stopped. Fix the cause and run again: it resumes here.")
            return 1
        secs = round(time.time() - t, 1)
        if job.stage == "frames":
            record_frames_base(raw, job.subject, ref_base(job))
        manifest["jobs"][job.key].update(status="done", seconds=secs, error="")
        save_manifest(raw, manifest)
        drawn += 1
        eta, _ = eta_seconds(only_stages(manifest, stages))
        left = f", about {eta / 3600:.1f} h left" if eta is not None else ""
        log(raw, f"[{n}/{len(todo)}] {job.key}: {secs:.0f}s{left}")
        nxt = todo[n] if n < len(todo) else None
        if sheets and (nxt is None or nxt.stage != job.stage) and job.stage in ("maps", "bases"):
            make_sheets(raw, job.stage)
    manifest = refresh(jobs, raw, load_manifest(raw))
    save_manifest(raw, manifest)
    waiting = sorted({j.subject for j in jobs if manifest["jobs"][j.key]["status"] == "waiting"})
    if waiting and auto:
        log(raw, f"no finished base to pick for {len(waiting)} animals ({', '.join(waiting[:8])}"
                 f"{' ...' if len(waiting) > 8 else ''}): run the bases stage for them, then again.")
    elif waiting:
        log(raw, f"STOP: choose a base for {len(waiting)} animals ({', '.join(waiting[:8])}{' ...' if len(waiting) > 8 else ''}). "
                 f"Look at {raw / 'sheets'}, run `repaint.py choose <animal> <n>` for each (or run with --auto-choose), "
                 "then run the queue again.")
    log(raw, status_text(only_stages(manifest, stages)))
    if empty:
        log(raw, f"RE-ROLL: {len(empty)} jobs came out with an empty cut-out on every seed: {', '.join(empty)}. "
                 "`repaint.py reroll <key>` after a look, or re-word the animal's prompt; the next run tries them again.")
    return PARTIAL if empty or partial else 0


def make_sheets(raw: Path, stage: str) -> None:
    """Contact sheets for choosing, made as soon as a stage's candidates are drawn (needs PIL, so only on a real run)."""
    try:
        import contact_sheet
    except ImportError as e:  # PIL missing: the queue still runs, the sheets can be made later
        log(raw, f"(no contact sheets: {e})")
        return
    made = contact_sheet.maps(raw) if stage == "maps" else contact_sheet.bases(raw)
    log(raw, f"contact sheets: {len(made)} in {raw / 'sheets'}")


def dry_run(raw: Path, stages: tuple[str, ...], only: list[str] | None, out: Path | None) -> dict:
    """The whole plan written out without drawing: manifest.json/.csv and prompts.txt in `out` (the raw root by default;
    a temporary folder when the raw root is a Windows path on another system). Returns the manifest."""
    jobs = plan(raw, stages, only)
    if out is None:
        out = raw if raw.is_absolute() else Path(tempfile.gettempdir()) / "sprites-chibi-dry-run"
    manifest = refresh(jobs, raw, load_manifest(out) if out != raw else load_manifest(raw))
    save_manifest(out, manifest)
    with open(out / "prompts.txt", "w", encoding="utf-8") as f:
        for job in jobs:
            src = f"  edit of {job.ref}\n" if job.ref else ""
            wait = f"  WAITING: {job.waiting}\n" if job.waiting else ""
            f.write(f"[{job.stage}] {job.key}\n  -> {job.done}  ({job.mode} {job.size[0]}x{job.size[1]}, seed {job.seed})\n{src}{wait}  prompt: {job.prompt}\n\n")
    with open(out / "jobs.json", "w", encoding="utf-8") as f:
        json.dump([asdict(j) for j in jobs], f, indent=1)
    print(f"dry run: {len(jobs)} jobs planned, nothing drawn, ComfyUI not contacted. Written to {out}")
    print(status_text(manifest))
    return manifest


def choose(raw: Path, animal: str, n: int, force: bool = False) -> None:
    if animal not in chibi.ANIMALS:
        raise SystemExit(f"no animal {animal}")
    if not force and not (raw / animal / f"base{n}.raw.png").exists():
        raise SystemExit(f"{raw / animal / f'base{n}.raw.png'} does not exist (draw the bases first, or pass --force)")
    _write_choice(raw, animal, n, auto=False)
    print(f"{animal}: base {n} chosen; its frames are queued on the next run")


# ---- `all`: every step in one go, with a check between them ------------------------------------------------------

ALL_STEPS = ("check", "maps", "bases", "choose", "frames", "pack", "godot")
PYTHON_MODULES = (("PIL", "Pillow"), ("numpy", "numpy"), ("scipy", "scipy"))  # what pack.py needs; checked before hours of drawing


def python_problems() -> list[str]:
    """The Python packages the pack step needs that this Python lacks (found before the GPU work, not after it)."""
    import importlib.util

    return [f"Python package missing: {name} (install it into this Python: {sys.executable} -m pip install {name})"
            for mod, name in PYTHON_MODULES if importlib.util.find_spec(mod) is None]


MOUTHS = ("A", "B", "C", "D", "E", "F")  # pack.py's MOUTHS: the lip-sync shapes, packed as mouth_<shape>.webp


def packed_files(animal: str, exclude: tuple[str, ...] = (), only: tuple[str, ...] = ()) -> list[str]:
    """Every file pack.py writes for an animal: <sequence>_NN.webp for each sequence (idle_01..04 made from the base) and
    mouth_A..F.webp for the talking frames; without the `exclude` sequences, or only the `only` ones."""
    out = []
    for seq, phrases in chibi.sequences(animal).items():
        if seq in exclude or (only and seq not in only):
            continue
        out += [f"mouth_{m}.webp" for m in MOUTHS] if seq == "mouth" else [f"{seq}_{i:02d}.webp" for i in range(1, len(phrases) + 1)]
    return out


def animal_frames_done(raw: Path, animal: str) -> bool:
    """Whether an animal can be packed: a chosen base cut out, and every frame drawn from it."""
    n = chosen_base(raw, animal)
    if n is None or not (raw / animal / f"base{n}.cut.png").exists():
        return False
    return all((raw / j.done).exists() for j in animal_frame_jobs(raw, animal))


def pack_needed(raw: Path, out: Path, animal: str) -> bool:
    """Whether the animal's packed frames are missing or older than its raw base, choice or frames (so a rerun of `all`
    packs only what changed)."""
    outs = [out / animal / f for f in (packed_files(animal, only=NEW_SEQUENCES) if keeps_shipped(animal) else packed_files(animal))]
    if not all(f.exists() for f in outs):
        return True
    n = chosen_base(raw, animal)
    ins = [raw / animal / "chosen.txt", raw / animal / f"base{n}.cut.png"] + [raw / j.done for j in animal_frame_jobs(raw, animal)]
    return min(f.stat().st_mtime for f in outs) < max(f.stat().st_mtime for f in ins if f.exists())


def pack_animals(raw: Path, out: Path, animals: list[str], packer=None) -> tuple[list[str], list[str], list[str], list[str]]:
    """The pack step: pack.py animal and mouths --chibi for every animal whose frames are all drawn and whose packed copy
    is out of date (an animal whose shipped frames are kept: pack.py animal --only routine,signature, no mouths). `packer(animal, out)` packs one (pack.py in a child Python unless a test passes its own). Returns
    (packed, up to date, not ready, failed as "<animal>: <error>"); one failed pack never stops the others."""
    if packer is None:
        def packer(animal: str, dest: Path) -> None:
            kept = keeps_shipped(animal)  # only the new sequences: the shipped frames and mouths stay as they are
            for what in ("animal",) if kept else ("animal", "mouths"):
                cmd = [sys.executable, str(Path(__file__).parent / "pack.py"), what, animal, "--chibi"]
                if kept:
                    cmd += ["--only", ",".join(NEW_SEQUENCES)]
                if dest.resolve() != PUBLIC_SPRITES.resolve():
                    cmd += ["--out", str(dest)]
                res = subprocess.run(cmd, capture_output=True, text=True, env=dict(os.environ, SPRITE_RAW=str(raw)))
                for line in (res.stdout + res.stderr).strip().splitlines():
                    log(raw, f"  pack {line}")
                if res.returncode:
                    raise RuntimeError(f"pack.py {what} {animal} failed (exit {res.returncode})")
    packed, fresh, waiting, failed = [], [], [], []
    for a in animals:
        if not animal_frames_done(raw, a):
            waiting.append(a)
            continue
        if not pack_needed(raw, out, a):
            fresh.append(a)
            continue
        try:
            packer(a, out)
            packed.append(a)
        except Exception as e:  # noqa: BLE001 - one bad animal must not stop the others; reported below
            failed.append(f"{a}: {e}")
            log(raw, f"PACK FAILED {a}: {e}")
    return packed, fresh, waiting, failed


def all_steps(raw: Path, only: list[str] | None = None, pack_out: Path | None = None) -> list[dict]:
    """The steps of `all`, in order, each with its job count and what is left: what `all --dry-run` prints."""
    import generate

    jobs = plan(raw, DEFAULT_STAGES, only)
    animals = [x for x in only if x in chibi.ANIMALS] if only else ANIMAL_IDS
    by = Counter(j.stage for j in jobs)
    left = Counter(j.stage for j in jobs if not (raw / j.done).exists())
    kept = [a for a in animals if keeps_shipped(a)]
    unchosen = [a for a in animals if chosen_base(raw, a) is None and a not in kept]
    dest = pack_out or PUBLIC_SPRITES
    scope = (f"; {len(kept)} animals keep their shipped frames and get only {' and '.join(NEW_SEQUENCES)}, edited from "
             "the shipped picture (--full repaints them)") if kept else ""
    return [
        {"step": "check", "jobs": 0, "left": 0, "what": f"ComfyUI at {generate.HOST}: {len(NODES)} nodes and {len(MODELS)} "
                                                       "model files; Pillow, numpy and scipy in this Python"},
        {"step": "maps", "jobs": by["maps"], "left": left["maps"], "what": "land maps and the Jungle's maps and backgrounds "
                                                                          f"({MAP_SEEDS} candidates each) that do not ship yet "
                                                                          "(--full: all); left raw, see the runbook"},
        {"step": "bases", "jobs": by["bases"], "left": left["bases"], "what": f"{BASE_SEEDS} base candidates per animal "
                                                                             "without shipped frames (--full: all), cut out by BiRefNet"},
        {"step": "choose", "jobs": len(animals), "left": len(unchosen),
         "what": "a base for every animal without one: its first finished candidate, marked auto"
                 + (f" (the {len(kept)} kept animals use their shipped picture, base{SHIPPED_BASE})" if kept else "")},
        {"step": "frames", "jobs": by["frames"], "left": left["frames"],
         "what": "every sequence from the chosen base, with the idle routine and the signature action" + scope},
        {"step": "pack", "jobs": len(animals), "left": len(animals), "what": f"pack.py animal + mouths --chibi into {dest}"
                 + (" (kept animals: --only routine,signature; their shipped frames and mouths stay)" if kept else "")},
        {"step": "godot", "jobs": len(animals), "left": len(animals),
         "what": f"godot_import.py: {dest} -> godot/assets, godot/data/sprites.json"},
    ]


def all_dry_run(raw: Path, only: list[str] | None = None, pack_out: Path | None = None) -> list[dict]:
    steps = all_steps(raw, only, pack_out)
    print("repaint all, dry run: nothing drawn, ComfyUI not contacted. The steps, in order:")
    for i, st in enumerate(steps, 1):
        count = f"{st['jobs']:>5} jobs, {st['left']:>5} left" if st["step"] in ("maps", "bases", "frames") else \
            (f"{st['jobs']:>5} animals" if st["jobs"] else " " * 11)
        print(f"  {i}. {st['step']:7s} {count:24s} {st['what']}")
    gpu = sum(st["jobs"] for st in steps if st["step"] in ("maps", "bases", "frames"))
    print(f"  GPU jobs in all: {gpu} ({sum(st['left'] for st in steps if st['step'] in ('maps', 'bases', 'frames'))} left)")
    print("  Land maps stay raw: choosing one means measuring its stages (world/land-maps.json), so the one-go run never packs them.")
    return steps


def run_all(raw: Path, only: list[str] | None = None, pack_out: Path | None = None, check: bool = True, executor=None,
            packer=None, importer=None, sheets: bool = True) -> int:
    """Every step in order, stopping at the first that fails; a rerun skips finished work. Returns 0 when all ran."""
    log(raw, "repaint all: " + " -> ".join(ALL_STEPS))
    if check:
        import generate

        problems = python_problems() + preflight(generate.HOST, generate.COMFY_DIR)
        if problems:
            for line in problems:
                log(raw, f"NOT READY: {line}")
            return 2
        log(raw, "step check: ComfyUI, its models and the pack step's Python packages are ready")
    log(raw, "step maps + bases + choose + frames")
    code = run(raw, DEFAULT_STAGES, only, executor=executor, sheets=sheets, auto=True)
    if code and code != PARTIAL:
        log(raw, "repaint all stopped in the drawing steps; run it again to resume.")
        return code
    partial = code == PARTIAL  # some cut-outs came out empty: the rest goes on, and the run ends non-zero
    animals = [x for x in only if x in chibi.ANIMALS] if only else ANIMAL_IDS
    dest = pack_out or PUBLIC_SPRITES
    log(raw, f"step pack: into {dest}")
    packed, fresh, waiting, failed = pack_animals(raw, dest, animals, packer)
    log(raw, f"packed {len(packed)}, already up to date {len(fresh)}, frames not finished {len(waiting)}"
             + (f" ({', '.join(waiting[:8])}{' ...' if len(waiting) > 8 else ''})" if waiting else "")
             + (f", failed {len(failed)}" if failed else ""))
    if failed:
        log(raw, "RE-ROLL: the pack failed for " + "; ".join(failed) + ". Look at those animals' frames "
                 "(`repaint.py reroll frames/<animal>` or one frame's stem); the other animals are imported now.")
    log(raw, "land maps left raw: choose each land's map and measure its stages by hand (docs/product/chibi-repaint.md, "
             "'How to pack' step 2); world/land-maps.json is not touched")
    log(raw, "step godot: copy into godot/assets and write godot/data/sprites.json")
    if importer is None:
        import godot_import

        importer = godot_import.run_import
    summary = importer(src=dest, only=only)
    log(raw, summary if isinstance(summary, str) else "godot import done")
    auto = auto_chosen(raw, animals)
    if auto:
        log(raw, f"Look over the {len(auto)} automatic base choices (`repaint.py status` lists them).")
    log(raw, "Next: open the Godot project once (or `godot --headless --path godot --import`) so it imports the new files; "
             "then npm test.")
    if failed or partial:
        log(raw, "repaint all finished with re-roll targets (listed above); fix them and run it again: it resumes there.")
        return 1
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("plan", "run"):
        p = sub.add_parser(name)
        p.add_argument("--stages", default=",".join(DEFAULT_STAGES), help=f"comma list of {', '.join(STAGES)}")
        p.add_argument("--only", default="", help="comma list of lands, animals or places")
        p.add_argument("--dry-run", action="store_true")
        p.add_argument("--out", default="", help="dry run: where to write the plan")
        p.add_argument("--limit", type=int, default=0, help="run: stop after this many drawn jobs")
        p.add_argument("--no-check", action="store_true", help="run: skip the ComfyUI check")
        p.add_argument("--full", action="store_true", help="repaint the shipped art too: every map, base and sequence")
        p.add_argument("--auto-choose", action="store_true",
                       help="run: give every animal without a chosen base its first finished candidate, then draw its frames")
    p = sub.add_parser("all", help="check, maps, bases, auto-choose, frames, pack, Godot import: everything in one go")
    p.add_argument("--only", default="", help="comma list of lands or animals")
    p.add_argument("--dry-run", action="store_true", help="list every step and its job count; no GPU, no ComfyUI")
    p.add_argument("--pack-out", default="", help="pack into this folder instead of public/sprites (a review copy)")
    p.add_argument("--no-check", action="store_true", help="skip the ComfyUI and Python check")
    p.add_argument("--full", action="store_true", help="repaint the shipped art too: every map, base and sequence")
    p = sub.add_parser("status")
    p.add_argument("--full", action="store_true", help="report the full repaint's jobs")
    sub.add_parser("check")
    p = sub.add_parser("reroll", help="move renders aside so the next run draws them again on a new seed")
    p.add_argument("targets", nargs="+", help="job keys (bases/beaker/base2), key prefixes (bases/beaker) or stems")
    p = sub.add_parser("choose")
    p.add_argument("animal")
    p.add_argument("base", type=int)
    p.add_argument("--force", action="store_true")
    a = ap.parse_args(argv)

    global FULL
    if getattr(a, "full", False):
        FULL = True  # every planner below reads it
    raw = raw_root(chibi=True)
    if a.cmd == "choose":
        choose(raw, a.animal, a.base, a.force)
        return 0
    if a.cmd == "reroll":
        voided: list[str] = []
        moved = reroll(raw, a.targets, voided)
        print(f"{len(moved)} renders moved to their folder's rejected/ subfolder; the next run draws them again on new seeds"
              + (":\n  " + "\n  ".join(moved) if moved else " (none had been drawn yet)"))
        if voided:
            print(f"The chosen base of {', '.join(voided)} was rejected: its choice is void and the frames drawn from it "
                  f"were moved to {FRAMES}/{_STALE}/. `repaint.py all` (or run --auto-choose) picks a base again, or "
                  "`repaint.py choose <animal> <n>` picks one by hand; the frames are then drawn from it.")
        if (raw / "repaint.lock").exists():
            print("A queue holds the lock: it draws these on its next start, not in the run going on now.")
        return 0
    if a.cmd == "status":
        stages = status_stages(load_manifest(raw))
        manifest = only_stages(refresh(plan(raw, stages), raw, load_manifest(raw)), stages)
        print(status_text(manifest))
        auto = auto_chosen(raw)
        if auto:
            print(f"  automatic base choices to look over ({len(auto)}): " + ", ".join(f"{a} {n}" for a, n in auto))
            print("  keep one by choosing it (repaint.py choose <animal> <n>); a different number redraws its frames")
        return 0
    if a.cmd == "all":
        only = [x for x in a.only.replace(" ", ",").split(",") if x] or None
        if only and unknown_ids(only):
            raise SystemExit(f"--only: no land, animal or place called {', '.join(unknown_ids(only))}")
        pack_out = Path(a.pack_out) if a.pack_out else None
        if a.dry_run:
            all_dry_run(raw, only, pack_out)
            return 0
        if not raw.is_absolute():
            raise SystemExit(f"{raw} is not a folder on this machine (a Windows path elsewhere?); set SPRITE_RAW")
        with Lock(raw):
            return run_all(raw, only, pack_out, check=not a.no_check)
    import generate

    if a.cmd == "check":
        problems = preflight(generate.HOST, generate.COMFY_DIR) + python_problems()
        print("\n".join(problems) if problems else f"ComfyUI at {generate.HOST} is ready: every node and model is there, "
                                                    "and this Python has Pillow, numpy and scipy for the pack step.")
        return 1 if problems else 0
    stages = tuple(s for s in a.stages.split(",") if s)
    bad = [s for s in stages if s not in STAGES]
    if bad:
        raise SystemExit(f"unknown stage {bad}; stages are {', '.join(STAGES)}")
    only = [x for x in a.only.replace(" ", ",").split(",") if x] or None
    if only and unknown_ids(only):
        raise SystemExit(f"--only: no land, animal or place called {', '.join(unknown_ids(only))}")
    if a.cmd == "plan" or a.dry_run:
        dry_run(raw, stages, only, Path(a.out) if a.out else None)
        return 0
    if not raw.is_absolute():
        raise SystemExit(f"{raw} is not a folder on this machine (a Windows path elsewhere?); set SPRITE_RAW")
    with Lock(raw):
        if not a.no_check:
            problems = preflight(generate.HOST, generate.COMFY_DIR)
            if problems:
                for line in problems:
                    log(raw, f"NOT READY: {line}")
                return 2
        return run(raw, stages, only, a.limit, auto=a.auto_choose)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except QueueBusy as e:
        print(f"REFUSED: {e}", file=sys.stderr)
        sys.exit(3)
