"""Tests for the one-go chibi run (Tyler, 2026-12-26): auto-choose, frames that follow their base, `repaint.py all` and
the Godot 4 import. No GPU, no ComfyUI, no network; picked up by `npm run sprites:test`."""

import ast
import contextlib
import io
import json
import os
import re
import sys
import tempfile
import time
import unittest
import unittest.mock
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import chibi  # noqa: E402
import godot_import  # noqa: E402
import repaint  # noqa: E402
from generate import FRAMES  # noqa: E402

ROOT = HERE.parents[1]


def setUpModule():
    """These tests cover the full repaint (--full): the default run keeps the shipped art (TestShippedScope)."""
    repaint.FULL = True


def tearDownModule():
    repaint.FULL = False


def _figure_png(opaque: bool = True) -> bytes:
    """A small cut-out: a quarter of it opaque (a figure), or fully transparent (BiRefNet lost the figure)."""
    from PIL import Image

    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    if opaque:
        im.paste((200, 120, 40, 255), (4, 4, 12, 12))
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


CUT_PNG, EMPTY_PNG = _figure_png(), _figure_png(False)


class RawCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.raw = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def touch(self, rel: str) -> Path:
        p = self.raw / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(CUT_PNG if p.name.endswith(".cut.png") else b"png")
        return p

    def base(self, animal: str, n: int) -> None:
        self.touch(f"{animal}/base{n}.raw.png")
        self.touch(f"{animal}/base{n}.cut.png")

    def fake(self):
        drawn = []

        def executor(job, raw):
            for kind in ("raw", "cut") if job.cutout else ("raw",):
                p = raw / job.dest / f"{job.stem}.{kind}.png"
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(CUT_PNG if kind == "cut" else b"png")
            drawn.append(job.key)

        return executor, drawn

    def quiet(self, fn, *a, **kw):
        with contextlib.redirect_stdout(io.StringIO()):
            return fn(*a, **kw)


class TestAutoChoose(RawCase):
    def test_picks_the_first_finished_base_not_rejected_and_marks_it_automatic(self):
        self.base("beaker", 1)
        self.base("beaker", 2)
        self.touch("beaker/base0.raw.png")  # drawn but its cut-out is missing: not finished
        self.touch("beaker/rejected/base0.r1.cut.png")  # a rejected render is never picked
        self.base("rhythm", 0)
        self.assertEqual(repaint.auto_choose(self.raw, ["beaker", "rhythm", "atlas"]), {"beaker": 1, "rhythm": 0})
        self.assertEqual(repaint.chosen_base(self.raw, "beaker"), 1)
        self.assertTrue(repaint.chosen_automatically(self.raw, "beaker"))
        self.assertIsNone(repaint.chosen_base(self.raw, "atlas"))  # nothing drawn: nothing picked
        lines = (self.raw / "beaker" / "chosen.txt").read_text().splitlines()
        self.assertEqual(lines[0], "1")  # pack.py reads the first line
        self.assertTrue(lines[1].startswith("auto"))
        self.assertEqual(repaint.auto_chosen(self.raw, ["beaker", "rhythm", "atlas"]), [("beaker", 1), ("rhythm", 0)])
        self.assertEqual(repaint.auto_choose(self.raw, ["beaker"]), {})  # a choice is kept
        self.quiet(repaint.choose, self.raw, "beaker", 1)  # chosen by hand: no longer listed as automatic
        self.assertFalse(repaint.chosen_automatically(self.raw, "beaker"))
        self.assertEqual(repaint.chosen_base(self.raw, "beaker"), 1)

    def test_status_lists_the_automatic_choices(self):
        self.base("beaker", 0)
        repaint.auto_choose(self.raw, ["beaker"])
        with unittest.mock.patch.dict(os.environ, {"SPRITE_RAW": str(self.raw)}), \
                contextlib.redirect_stdout(io.StringIO()) as out:
            repaint.main(["status"])
        self.assertIn("automatic base choices to look over (1): beaker 0", out.getvalue())


class TestFramesFollowTheirBase(RawCase):
    def draw_frames(self, animal: str) -> None:
        ex, _ = self.fake()
        self.quiet(repaint.run, self.raw, ("frames",), [animal], executor=ex, sheets=False)

    def test_a_manual_choice_overrides_and_moves_stale_frames_aside(self):
        self.base("beaker", 0)
        self.base("beaker", 2)
        repaint.auto_choose(self.raw, ["beaker"])
        self.draw_frames("beaker")
        frames = sorted((self.raw / "beaker" / FRAMES).glob("beaker_*.cut.png"))
        n = len(repaint.frame_jobs(self.raw, ["beaker"]))
        self.assertEqual(len(frames), n)
        self.assertTrue((self.raw / "beaker" / FRAMES / repaint.DRAWN_FROM).read_text().startswith("base0 "))

        self.quiet(repaint.choose, self.raw, "beaker", 0)  # keeping the automatic pick changes nothing
        self.assertEqual(len(list((self.raw / "beaker" / FRAMES).glob("beaker_*.cut.png"))), n)

        self.quiet(repaint.choose, self.raw, "beaker", 2)  # a different base: the old frames are moved aside
        self.assertEqual(list((self.raw / "beaker" / FRAMES).glob("beaker_*.png")), [])
        stale = list((self.raw / "beaker" / FRAMES / "stale").rglob("beaker_*.cut.png"))
        self.assertEqual(len(stale), n)
        self.assertTrue(all("base0" in p.parent.name for p in stale))
        jobs = repaint.frame_jobs(self.raw, ["beaker"])
        self.assertTrue(all(j.ref == "beaker/base2.raw.png" and not j.waiting for j in jobs))
        m = repaint.refresh(jobs, self.raw, repaint.load_manifest(self.raw))
        self.assertTrue(all(m["jobs"][j.key]["status"] == "pending" for j in jobs))  # drawn again from base 2
        self.draw_frames("beaker")
        self.assertTrue((self.raw / "beaker" / FRAMES / repaint.DRAWN_FROM).read_text().startswith("base2 "))

    def draw_with_generate(self, *argv: str) -> None:
        import generate

        ex, _ = self.fake()
        with unittest.mock.patch.dict(os.environ, {"SPRITE_RAW": str(self.raw)}), \
                unittest.mock.patch.object(generate, "execute", lambda job, raw: ex(job, raw) or "drawn"):
            self.quiet(generate.main, list(argv))

    def test_generate_frames_with_another_base_records_that_base(self):
        self.base("beaker", 1)
        self.base("beaker", 2)
        self.quiet(repaint.choose, self.raw, "beaker", 1)
        self.draw_with_generate("frames", "beaker", "--chibi", "--base", "2", "--only", "routine")
        record = self.raw / "beaker" / FRAMES / repaint.DRAWN_FROM
        self.assertTrue(record.read_text().startswith("base2 "), "the record names the base the frames were drawn from")
        moved = self.quiet(repaint.retire_stale_frames, self.raw, "beaker")
        self.assertEqual(moved, len(chibi.routine("beaker")) * 2)  # raw + cut of each frame: not adopted as base 1
        self.assertEqual(list((self.raw / "beaker" / FRAMES).glob("beaker_*.png")), [])

    def test_generate_frames_from_a_new_base_moves_the_old_base_s_frames_aside(self):
        self.base("otto", 0)
        self.base("otto", 1)
        self.quiet(repaint.choose, self.raw, "otto", 0)
        self.draw_frames("otto")
        self.draw_with_generate("frames", "otto", "--chibi", "--base", "1", "--only", "routine")
        frames = list((self.raw / "otto" / FRAMES).glob("otto_*.cut.png"))
        self.assertEqual(len(frames), len(chibi.routine("otto")))  # only the frames drawn from base 1 stay
        self.assertTrue((self.raw / "otto" / FRAMES / repaint.DRAWN_FROM).read_text().startswith("base1 "))
        self.assertTrue((self.raw / "otto" / FRAMES / "stale").is_dir())

    def test_a_hand_edited_choice_is_caught_by_the_next_run(self):
        self.base("otto", 0)
        self.base("otto", 1)
        self.quiet(repaint.choose, self.raw, "otto", 0)
        self.draw_frames("otto")
        (self.raw / "otto" / "chosen.txt").write_text("1\n")  # edited by hand, not through `choose`
        ex, drawn = self.fake()
        self.quiet(repaint.run, self.raw, ("frames",), ["otto"], executor=ex, sheets=False)
        self.assertEqual(len(drawn), len(repaint.frame_jobs(self.raw, ["otto"])))  # every frame redrawn from base 1
        self.assertTrue((self.raw / "otto" / FRAMES / "stale").is_dir())

    def test_rerolling_the_chosen_base_voids_the_choice_and_retires_its_frames(self):
        ex, _ = self.fake()
        self.quiet(repaint.run, self.raw, ("bases",), ["inky"], executor=ex, sheets=False)
        repaint.auto_choose(self.raw, ["inky"])
        self.draw_frames("inky")
        self.quiet(repaint.reroll, self.raw, ["bases/inky/base0"])
        self.assertIsNone(repaint.chosen_base(self.raw, "inky"))
        self.assertEqual(list((self.raw / "inky" / FRAMES).glob("inky_*.png")), [])
        self.assertEqual(repaint.auto_choose(self.raw, ["inky"]), {"inky": 1})  # the next finished candidate


class TestRunAutoChoose(RawCase):
    def test_run_with_auto_choose_draws_bases_then_frames_in_one_go(self):
        ex, drawn = self.fake()
        code = self.quiet(repaint.run, self.raw, ("maps", "bases", "frames"), ["reef", "beaker"], executor=ex,
                          sheets=False, auto=True)
        self.assertEqual(code, 0)
        stages = [k.split("/")[0] for k in drawn]
        self.assertEqual(stages, sorted(stages, key=["maps", "bases", "frames"].index))
        self.assertEqual(stages.count("frames"), len(repaint.frame_jobs(self.raw, ["beaker"])))
        self.assertEqual(repaint.chosen_base(self.raw, "beaker"), 0)
        self.assertTrue(repaint.chosen_automatically(self.raw, "beaker"))
        ex, drawn = self.fake()
        self.quiet(repaint.run, self.raw, ("maps", "bases", "frames"), ["reef", "beaker"], executor=ex, sheets=False, auto=True)
        self.assertEqual(drawn, [])  # resumable: nothing left


class TestAll(RawCase):
    def test_dry_run_lists_every_step_in_order_with_job_counts(self):
        steps = repaint.all_steps(self.raw)
        self.assertEqual([s["step"] for s in steps], list(repaint.ALL_STEPS))
        count = {s["step"]: s["jobs"] for s in steps}
        frames = sum(len(p) for a in chibi.ANIMALS for s, p in chibi.sequences(a).items() if s != "idle")
        self.assertEqual((count["maps"], count["bases"], count["frames"]), (60, 268, frames))
        self.assertEqual(frames, 5412)  # 67 x 63 shared + Beaker's vine hang 1 + 540 routine + 650 signature
        self.assertEqual((count["choose"], count["pack"], count["godot"]), (67, 67, 67))
        with contextlib.redirect_stdout(io.StringIO()) as out, \
                unittest.mock.patch.dict(os.environ, {"SPRITE_RAW": str(self.raw)}), \
                unittest.mock.patch("urllib.request.urlopen", side_effect=AssertionError("network")):
            self.assertEqual(repaint.main(["all", "--dry-run"]), 0)
        text = out.getvalue()
        lines = [ln for ln in text.splitlines() if re.match(r"\s+\d\. ", ln)]
        self.assertEqual([ln.split()[1] for ln in lines], list(repaint.ALL_STEPS))
        self.assertIn("GPU jobs in all: 5740", text)
        self.assertIn("Land maps stay raw", text)
        self.assertEqual([p.name for p in self.raw.iterdir()], [])  # nothing written

    def test_all_runs_every_step_in_order_and_resumes(self):
        ex, drawn = self.fake()
        out = self.raw / "_packed"
        calls = []

        def packer(animal, dest):
            calls.append(("pack", animal))
            for f in repaint.packed_files(animal):
                (dest / animal).mkdir(parents=True, exist_ok=True)
                (dest / animal / f).write_bytes(b"webp")

        def importer(src, only=None):
            calls.append(("godot", Path(src)))
            self.assertEqual(only, ["reef", "beaker"])  # the importer touches only what this run was asked for
            return "imported"

        code = self.quiet(repaint.run_all, self.raw, ["reef", "beaker"], out, check=False, executor=ex,
                          packer=packer, importer=importer, sheets=False)
        self.assertEqual(code, 0)
        self.assertEqual(calls, [("pack", "beaker"), ("godot", out)])
        self.assertIn("frames/beaker/beaker_signature_01", drawn)
        log = (self.raw / "repaint.log").read_text()
        self.assertIn("land maps left raw", log)
        calls.clear()
        ex, drawn = self.fake()
        self.quiet(repaint.run_all, self.raw, ["reef", "beaker"], out, check=False, executor=ex,
                   packer=packer, importer=importer, sheets=False)
        self.assertEqual(drawn, [])
        self.assertEqual(calls, [("godot", out)])  # packed copy up to date: not packed again
        time.sleep(0.02)
        os.utime(self.raw / "beaker" / FRAMES / "beaker_routine_01.cut.png")  # a frame redrawn: packed again
        self.assertTrue(repaint.pack_needed(self.raw, out, "beaker"))

    def test_a_failed_pack_imports_the_others_then_ends_non_zero(self):
        ex, _ = self.fake()
        calls = []

        def packer(animal, dest):
            if animal == "otto":
                raise RuntimeError("scipy missing")
            calls.append(("pack", animal))

        code = self.quiet(repaint.run_all, self.raw, ["otto", "inky"], self.raw / "_p", check=False, executor=ex,
                          packer=packer, importer=lambda src, only=None: calls.append(("godot", only)), sheets=False)
        self.assertEqual(code, 1)  # non-zero, but only after the importer ran
        self.assertEqual(calls, [("pack", "inky"), ("godot", ["otto", "inky"])])
        log = (self.raw / "repaint.log").read_text()
        self.assertIn("RE-ROLL: the pack failed for otto: scipy missing", log)

    def test_an_empty_cut_out_is_noted_and_the_rest_goes_on(self):
        import generate

        ex, drawn = self.fake()

        def executor(job, raw):
            if job.key == "bases/otto/base0":
                raise generate.EmptyCutout("base0: the cut-out came out (nearly) empty on 3 seeds")
            ex(job, raw)

        calls = []
        code = self.quiet(repaint.run_all, self.raw, ["otto"], self.raw / "_p", check=False, executor=executor,
                          packer=lambda a, d: calls.append(("pack", a)),
                          importer=lambda src, only=None: calls.append(("godot", only)), sheets=False)
        self.assertEqual(code, 1)
        self.assertEqual(repaint.chosen_base(self.raw, "otto"), 1)  # the next finished candidate
        self.assertIn("frames/otto/otto_signature_01", drawn)
        self.assertEqual(calls, [("pack", "otto"), ("godot", ["otto"])])
        manifest = repaint.load_manifest(self.raw)
        self.assertEqual(manifest["jobs"]["bases/otto/base0"]["status"], "failed")
        self.assertIn("RE-ROLL: 1 jobs came out with an empty cut-out", (self.raw / "repaint.log").read_text())

    def test_auto_choose_skips_an_empty_cut_out(self):
        self.base("inky", 0)
        (self.raw / "inky" / "base0.cut.png").write_bytes(EMPTY_PNG)
        self.base("inky", 1)
        self.assertEqual(repaint.first_finished_base(self.raw, "inky"), 1)
        (self.raw / "inky" / "base1.cut.png").write_bytes(b"not a picture")
        self.assertIsNone(repaint.first_finished_base(self.raw, "inky"))

    def test_execute_redraws_an_empty_cut_out_then_reports_it(self):
        import generate

        job = repaint.base_jobs(["otto"], 1)[0]
        seeds = []

        def draw(prompt, seed, w, h, prefix, cutout):
            seeds.append(seed)
            out = self.raw / "_comfy"
            out.mkdir(exist_ok=True)
            (out / f"x_{seed}_raw_.png").write_bytes(b"png")
            (out / f"x_{seed}_cut_.png").write_bytes(CUT_PNG if len(seeds) == 2 else EMPTY_PNG)
            return [out / f"x_{seed}_raw_.png", out / f"x_{seed}_cut_.png"]

        with unittest.mock.patch.object(generate, "text_to_image", draw), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(generate.execute(job, self.raw), "drawn")
        self.assertEqual(seeds, [job.seed, job.seed + 1000])
        (self.raw / job.done).unlink()
        always_empty = []

        def empty(prompt, seed, w, h, prefix, cutout):
            always_empty.append(seed)
            out = self.raw / "_comfy"
            (out / f"e_{seed}_raw_.png").write_bytes(b"png")
            (out / f"e_{seed}_cut_.png").write_bytes(EMPTY_PNG)
            return [out / f"e_{seed}_raw_.png", out / f"e_{seed}_cut_.png"]

        with unittest.mock.patch.object(generate, "text_to_image", empty), contextlib.redirect_stdout(io.StringIO()):
            with self.assertRaises(generate.EmptyCutout):
                generate.execute(job, self.raw)
        self.assertEqual(len(always_empty), 3)
        self.assertFalse((self.raw / job.done).exists())

    def test_packed_files_match_pack_py(self):
        text = (HERE / "pack.py").read_text(encoding="utf-8")
        m = re.search(r"^MOUTHS = (\(.*\))", text, re.M)
        self.assertEqual(ast.literal_eval(m.group(1)), repaint.MOUTHS)
        files = repaint.packed_files("beaker")
        self.assertIn("idle_04.webp", files)
        self.assertIn("mouth_F.webp", files)
        self.assertNotIn("mouth_01.webp", files)
        n = chibi.frames_for(chibi.ANIMALS["beaker"]["signature_action"]["length_s"])
        self.assertIn(f"signature_{n:02d}.webp", files)

    def test_reroll_names_only_a_voided_choice(self):
        self.base("inky", 0)
        self.base("inky", 1)
        self.quiet(repaint.choose, self.raw, "inky", 0)
        voided = []
        repaint.reroll(self.raw, ["bases/inky/base1"], voided)  # not the chosen one
        self.assertEqual(voided, [])
        with unittest.mock.patch.dict(os.environ, {"SPRITE_RAW": str(self.raw)}), \
                contextlib.redirect_stdout(io.StringIO()) as out:
            repaint.main(["reroll", "bases/inky/base0"])
        self.assertIn("The chosen base of inky was rejected", out.getvalue())
        self.assertIn("stale", out.getvalue())
        self.assertNotIn("reroll that animal's frames", out.getvalue())

    def test_the_pc_runbooks_name_the_folder_the_checkout_lives_in(self):
        # Tyler's checkout is still E:\source\repos\Apps\Mathlings (the rename kept the folder); the one-go commands
        # must point there until he renames it (docs/product/rename-wonderlings.md, step 8).
        for doc in ("docs/product/chibi-repaint.md", "docs/product/chibi-repaint-handoff.md", "README.md", "CLAUDE.md"):
            text = (ROOT / doc).read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"Apps[\\/]+Wonderlings", text), f"{doc} names a folder that does not exist")
        self.assertIn("Apps\\Mathlings", (ROOT / "docs/product/chibi-repaint-handoff.md").read_text(encoding="utf-8"))

    def test_wrappers_offer_the_one_go_run(self):
        ps1 = (HERE / "repaint_chibi.ps1").read_text(encoding="utf-8")
        self.assertIn("[switch]$All", ps1)
        self.assertIn('$argsList += "all"', ps1)
        self.assertIn("repaint\\.py\\s+(run|all)", ps1)
        self.assertIn("all --dry-run", (HERE / "repaint_chibi.sh").read_text(encoding="utf-8"))


class TestGodotImport(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        self.src, self.dest, self.data = self.dir / "sprites", self.dir / "assets", self.dir / "sprites.json"

    def tearDown(self):
        self.tmp.cleanup()

    def pack(self, animal: str) -> None:
        for f in repaint.packed_files(animal):
            p = self.src / animal / f
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b"webp")

    def test_writes_sprites_json_per_the_contract(self):
        self.pack("beaker")
        (self.src / "rhythm").mkdir(parents=True)
        (self.src / "rhythm" / "welcome_01.webp").write_bytes(b"x")  # no idle: not counted as packed
        (self.src / "lands" / "reef").mkdir(parents=True)
        (self.src / "lands" / "reef" / "map.webp").write_bytes(b"map")
        (self.src / "lands" / "reef" / "mask_map.webp").write_bytes(b"mask")
        with contextlib.redirect_stdout(io.StringIO()), \
                unittest.mock.patch.object(godot_import, "chibi_lands", lambda root=None: {"reef"}):
            godot_import.run_import(self.src, self.dest, self.data)
        data = json.loads(self.data.read_text())
        self.assertEqual(set(data), {"version", "animals", "lands"})
        self.assertEqual(data["version"], 1)
        self.assertEqual(list(data["animals"]), ["beaker"])
        self.assertEqual(data["lands"], {"reef": {"map": "res://assets/land_maps/reef/map.webp"}})
        seqs = data["animals"]["beaker"]
        self.assertEqual(list(seqs), [s for s in godot_import.SEQUENCES if s in seqs])
        self.assertEqual(set(seqs), set(chibi.sequences("beaker")))
        for seq, row in seqs.items():
            self.assertEqual(set(row), {"frames", "fps", "loop"})
            self.assertEqual(row["loop"], seq == "idle")
            for f in row["frames"]:
                self.assertTrue(f.startswith("res://assets/sprites/beaker/"), f)
                self.assertTrue((self.dest / f.removeprefix("res://assets/")).exists(), f)
        self.assertEqual(seqs["idle"]["frames"][0], "res://assets/sprites/beaker/idle_01.webp")
        self.assertEqual(seqs["idle"]["fps"], 2.0)  # 4 breaths over IDLE_LOOP_MS 2 s
        self.assertEqual(seqs["welcome"]["fps"], 3.0)  # 6 frames over 2 s
        self.assertEqual(seqs["celebrate1"]["fps"], round(4 / 1.5, 3))
        self.assertEqual(seqs["blink"]["fps"], round(1 / 0.18, 3))
        self.assertEqual(seqs["mouth"]["frames"][-1], "res://assets/sprites/beaker/mouth_F.webp")
        spec = chibi.ANIMALS["beaker"]
        self.assertEqual(seqs["routine"]["fps"], round(len(chibi.routine("beaker")) / spec["idle_routine"]["length_s"], 3))
        self.assertEqual(seqs["signature"]["fps"],
                         round(len(chibi.signature("beaker")) / spec["signature_action"]["length_s"], 3))
        self.assertTrue((self.dest / "land_maps" / "reef" / "map.webp").exists())
        self.assertFalse((self.dest / "land_maps" / "reef" / "mask_map.webp").exists())
        self.assertFalse((self.dest / "lands").exists())  # the moving lands' folder is never written

    def test_dry_run_changes_nothing_and_a_rerun_never_deletes(self):
        self.pack("otto")
        with contextlib.redirect_stdout(io.StringIO()) as out:
            godot_import.run_import(self.src, self.dest, self.data, dry_run=True)
        self.assertIn("copy ", out.getvalue())
        self.assertFalse(self.dest.exists() or self.data.exists())
        with contextlib.redirect_stdout(io.StringIO()):
            godot_import.run_import(self.src, self.dest, self.data)
        (self.dest / "sprites" / "otto" / "welcome_09.webp").write_bytes(b"old")  # not packed: never listed
        (self.dest / "sprites" / "otto" / "shut_01.webp").write_bytes(b"godot_blinks.py")  # made in Godot's folder
        with contextlib.redirect_stdout(io.StringIO()) as out:
            godot_import.run_import(self.src, self.dest, self.data)
        self.assertIn("0 files copied", out.getvalue())
        self.assertTrue((self.dest / "sprites" / "otto" / "welcome_09.webp").exists())
        self.assertTrue((self.dest / "sprites" / "otto" / "shut_01.webp").exists())
        listed = [f for row in json.loads(self.data.read_text())["animals"]["otto"].values() for f in row["frames"]]
        self.assertNotIn("res://assets/sprites/otto/welcome_09.webp", listed)

    def test_only_keeps_the_other_entries(self):
        self.pack("otto")
        self.pack("inky")
        with contextlib.redirect_stdout(io.StringIO()):
            godot_import.run_import(self.src, self.dest, self.data)
            godot_import.run_import(self.src, self.dest, self.data, only=["inky"])
        self.assertEqual(list(json.loads(self.data.read_text())["animals"]), [a for a in chibi.ANIMALS if a in ("otto", "inky")])

    def test_legacy_art_is_not_imported(self):
        self.pack("beaker")
        for f in repaint.packed_files("otto"):  # the shipped pre-chibi set: no routine or signature
            if not f.startswith(("routine_", "signature_")):
                (self.src / "otto").mkdir(parents=True, exist_ok=True)
                (self.src / "otto" / f).write_bytes(b"webp")
        (self.src / "lands" / "reef").mkdir(parents=True)
        (self.src / "lands" / "reef" / "map.webp").write_bytes(b"map")  # land-maps.json names no chibi_ painting
        with contextlib.redirect_stdout(io.StringIO()):
            godot_import.run_import(self.src, self.dest, self.data)
        data = json.loads(self.data.read_text())
        self.assertEqual(list(data["animals"]), ["beaker"])
        self.assertEqual(data["lands"], {})
        self.assertFalse((self.dest / "sprites" / "otto").exists())

    def test_frames_beyond_the_spec_count_are_not_listed(self):
        self.pack("beaker")
        n = len(chibi.routine("beaker"))
        (self.src / "beaker" / f"routine_{n + 1:02d}.webp").write_bytes(b"left over from a longer pack")
        with contextlib.redirect_stdout(io.StringIO()):
            godot_import.run_import(self.src, self.dest, self.data)
        frames = json.loads(self.data.read_text())["animals"]["beaker"]["routine"]["frames"]
        self.assertEqual(len(frames), n)
        self.assertFalse((self.dest / "sprites" / "beaker" / f"routine_{n + 1:02d}.webp").exists())

    def world_root(self) -> tuple[Path, Path]:
        """A fake repository: public/sprites with a Jungle map, Beaker's frames and Otto's pictures, and a lands.json
        naming both as guides."""
        root = self.dir / "repo"
        sprites = root / "public" / "sprites"
        for rel in ("jungle/map_landscape_wide.webp", "jungle/stray.webp", "beaker/idle_01.webp", "beaker/blink_01.webp",
                    "beaker/routine_01.webp", "otto/idle_01.webp", "otto/welcome_01.webp"):
            (sprites / rel).parent.mkdir(parents=True, exist_ok=True)
            (sprites / rel).write_bytes(rel.encode())
        lands = root / "lands.json"
        lands.write_text(json.dumps({"lands": [{"places": [{"guide_id": "beaker"}]}, {"places": [{"guide_id": "otto"}]}]}))
        return root, lands

    def test_the_living_world_goes_where_godot_loads_it(self):
        root, lands = self.world_root()
        rels = sorted(str(rel) for _, rel in godot_import.world_plan(root / "public" / "sprites", lands))
        self.assertEqual(rels, ["sprites/beaker/blink_01.webp", "sprites/beaker/idle_01.webp",
                                "sprites/jungle/map_landscape_wide.webp", "sprites/otto/idle_01.webp"])
        (self.dest / "sprites" / "otto").mkdir(parents=True)
        (self.dest / "sprites" / "otto" / "shut_01.webp").write_bytes(b"godot_blinks.py")
        with contextlib.redirect_stdout(io.StringIO()) as out:
            godot_import.run_import(self.src, self.dest, self.data, world=True, world_src=root / "public" / "sprites", lands_json=lands)
        self.assertIn("4 files copied", out.getvalue())
        self.assertEqual((self.dest / "sprites" / "otto" / "idle_01.webp").read_bytes(), b"otto/idle_01.webp")
        self.assertTrue((self.dest / "sprites" / "otto" / "shut_01.webp").exists())  # never deleted
        with contextlib.redirect_stdout(io.StringIO()) as out:
            godot_import.run_import(self.src, self.dest, self.data, world=True, world_src=root / "public" / "sprites", lands_json=lands)
        self.assertIn("0 files copied", out.getvalue())

    def test_a_guide_with_no_picture_is_an_error(self):
        root, lands = self.world_root()
        (root / "public" / "sprites" / "otto" / "idle_01.webp").unlink()
        with self.assertRaises(FileNotFoundError):
            godot_import.world_plan(root / "public" / "sprites", lands)

    def test_the_committed_world_copies_match_public_sprites(self):
        for src, rel in godot_import.world_plan():
            dest = godot_import.DEST / rel
            self.assertTrue(dest.exists(), f"{rel}: run npm run godot:assets")
            self.assertEqual(dest.read_bytes(), src.read_bytes(), f"{rel}: run npm run godot:assets")

    def test_the_committed_sprites_json_follows_the_contract(self):
        data = json.loads((ROOT / "godot" / "data" / "sprites.json").read_text(encoding="utf-8"))
        self.assertEqual(data["version"], 1)
        self.assertEqual(set(data), {"version", "animals", "lands"})




class TestShippedScope(RawCase):
    """The default run keeps the shipped art: a shipped animal gets only its routine and signature, edited from its
    shipped picture; a shipped land map is not drawn again; --full brings everything back."""

    def setUp(self):
        super().setUp()
        self.sprites = tempfile.TemporaryDirectory()
        self.shipped = Path(self.sprites.name)
        self.patches = [unittest.mock.patch.object(repaint, "FULL", False),
                        unittest.mock.patch.object(repaint, "SHIPPED_DIR", self.shipped),
                        unittest.mock.patch.dict(os.environ, {"LEGACY_SPRITE_RAW": str(self.raw / "no-legacy")})]
        for p in self.patches:
            p.start()

    def tearDown(self):
        for p in reversed(self.patches):
            p.stop()
        self.sprites.cleanup()
        super().tearDown()

    def ship(self, animal: str) -> None:
        from PIL import Image

        folder = self.shipped / animal
        folder.mkdir(parents=True, exist_ok=True)
        for f in repaint.packed_files(animal, repaint.NEW_SEQUENCES):
            Image.new("RGBA", (32, 32), (200, 120, 40, 255)).save(folder / f, "WEBP")

    def test_a_shipped_animal_gets_only_its_new_sequences_and_no_bases(self):
        self.ship("beaker")
        jobs = repaint.plan(self.raw, ("bases", "frames"), ["beaker", "rhythm"])
        beaker = [j for j in jobs if j.subject == "beaker"]
        self.assertTrue(beaker)
        self.assertEqual({j.stage for j in beaker}, {"frames"})  # no new base candidates
        self.assertEqual({j.stem.split("_")[1] for j in beaker}, set(repaint.NEW_SEQUENCES))
        self.assertTrue(all(j.ref == f"beaker/base{repaint.SHIPPED_BASE}.raw.png" and not j.waiting for j in beaker))
        rhythm = [j for j in jobs if j.subject == "rhythm"]  # nothing shipped: the whole set, waiting for a base
        self.assertEqual(sum(j.stage == "bases" for j in rhythm), repaint.BASE_SEEDS)
        self.assertGreater(sum(j.stage == "frames" for j in rhythm), len(beaker))
        full = repaint.plan(self.raw, ("bases", "frames"), ["beaker"], full=True)
        self.assertEqual(sum(j.stage == "bases" for j in full), repaint.BASE_SEEDS)  # --full repaints it

    def test_a_shipped_land_map_is_not_drawn_again(self):
        (self.shipped / "lands" / "reef").mkdir(parents=True)
        (self.shipped / "lands" / "reef" / "map.webp").write_bytes(b"webp")
        self.assertEqual([j for j in repaint.plan(self.raw, ("maps",), ["reef"])], [])
        self.assertEqual(len(repaint.plan(self.raw, ("maps",), ["sky"])), repaint.MAP_SEEDS)
        self.assertEqual(len(repaint.plan(self.raw, ("maps",), ["reef"], full=True)), repaint.MAP_SEEDS)

    def test_run_copies_the_shipped_picture_and_draws_only_the_new_sequences(self):
        self.ship("beaker")
        ex, drawn = self.fake()
        self.quiet(repaint.run, self.raw, ("bases", "frames"), ["beaker"], executor=ex, sheets=False, auto=True)
        self.assertEqual(repaint.chosen_base(self.raw, "beaker"), repaint.SHIPPED_BASE)
        self.assertTrue((self.raw / "beaker" / f"base{repaint.SHIPPED_BASE}.cut.png").exists())
        self.assertTrue(drawn and all(k.split("/")[2].split("_")[1] in repaint.NEW_SEQUENCES for k in drawn))
        self.assertTrue(repaint.animal_frames_done(self.raw, "beaker"))
        packed = []
        out = self.raw / "packed"
        self.quiet(repaint.pack_animals, self.raw, out, ["beaker"], lambda a, d: packed.append(a))
        self.assertEqual(packed, ["beaker"])

if __name__ == "__main__":
    unittest.main()
