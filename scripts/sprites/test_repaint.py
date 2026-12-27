"""Tests for the chibi repaint kit: prompts, plan, manifest, queue guards, previews and contact sheets.

No GPU, no ComfyUI, no network: run anywhere with `npm run sprites:test` (or `python3 -m unittest discover -s
scripts/sprites -p "test_*.py"`). The preview and contact-sheet tests need Pillow and numpy and are skipped without them.
"""

import contextlib
import io
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import cast  # noqa: E402
import chibi  # noqa: E402
import generate  # noqa: E402
import repaint  # noqa: E402

ROOT = HERE.parents[1]


def setUpModule():
    """These tests cover the full repaint (--full): the default run keeps the shipped art (TestShippedScope)."""
    repaint.FULL = True


def tearDownModule():
    repaint.FULL = False

try:
    import numpy  # noqa: F401
    from PIL import Image

    HAVE_IMAGING = True
except ImportError:  # pragma: no cover - the PC's ComfyUI venv has both
    HAVE_IMAGING = False


def roster_ids() -> list[str]:
    """JUNGLE_IDS and NATIVE_IDS from game/characters/types.ts: the app's whole cast."""
    text = (ROOT / "game" / "characters" / "types.ts").read_text(encoding="utf-8")
    jungle = re.search(r"export const JUNGLE_IDS = \[([^\]]*)\]", text).group(1)
    natives = re.search(r"export const NATIVE_IDS = \[([^\]]*)\]", text).group(1)
    return re.findall(r'"(\w+)"', jungle) + re.findall(r'"(\w+)"', natives)


def every_prompt() -> list[tuple[str, str]]:
    """(what, prompt) for every prompt the repaint can send."""
    out = []
    for a in chibi.ANIMALS:
        out.append((f"base {a}", chibi.base_prompt(a)))
        for seq, phrases in chibi.sequences(a).items():
            out += [(f"{a} {seq} {i}", chibi.frame_prompt(a, p, seq)) for i, p in enumerate(phrases, 1)]
    out += [(f"map {land}", chibi.land_map_prompt(land)) for land in repaint.LAND_IDS]
    out += [(f"jungle map {art}", chibi.jungle_map_prompt(art)) for art in chibi.JUNGLE_ARTS]
    out += [(f"jungle background {s}", chibi.jungle_background_prompt(s)) for s in chibi.JUNGLE_BACKGROUNDS]
    out += [(f"scene {p}", chibi.place_scene_prompt(p)) for land in repaint.LAND_IDS for p in cast.LANDS[land]["places"]]
    return out


class TestCast(unittest.TestCase):
    def test_every_roster_animal_is_in_the_spec_and_the_cast(self):
        ids = roster_ids()
        self.assertEqual(len(ids), 67)
        self.assertEqual(set(ids), set(chibi.ANIMALS))
        self.assertEqual(set(ids), set(cast.CAST))

    def test_every_animal_has_an_idle_routine_and_a_signature_action(self):
        for a in chibi.ANIMALS:
            seqs = chibi.sequences(a)
            spec = chibi.ANIMALS[a]
            self.assertEqual(len(seqs["routine"]), chibi.frames_for(spec["idle_routine"]["length_s"]), a)
            self.assertEqual(len(seqs["signature"]), chibi.frames_for(spec["signature_action"]["length_s"]), a)
            for seq in ("routine", "signature"):
                for phrase in seqs[seq]:
                    p = chibi.frame_prompt(a, phrase, seq)
                    self.assertTrue(p.startswith(f"Same {chibi.species(a)} "), p[:60])
                    self.assertIn(phrase, p)
            self.assertIn(chibi.prop(a), chibi.frame_prompt(a, seqs["signature"][0], "signature"))  # its home prop
            self.assertIn("no extra objects", chibi.frame_prompt(a, seqs["routine"][0], "routine"))

    def test_frame_counts_follow_the_cast_rule(self):
        self.assertEqual([chibi.frames_for(s) for s in (2, 3, 3.5, 4, 4.5, 5, 5.5)], [4, 6, 8, 8, 10, 10, 12])

    def test_the_signature_actions_tyler_named(self):
        def text(a):
            return " ".join(chibi.signature(a)).lower()

        self.assertIn("thump", text("atlas"))
        self.assertIn("chest", text("atlas"))
        self.assertIn("fly", text("pixel"))
        self.assertIn("juggle", text("beaker"))
        self.assertIn("banana", text("beaker"))
        self.assertIn("pad", text("rhythm"))
        self.assertIn("lily pad", chibi.prop("rhythm"))

    def test_existing_sequences_keep_their_frames(self):
        for a in chibi.ANIMALS:
            old, new = cast.sequences(a), chibi.sequences(a)
            for seq, phrases in old.items():
                self.assertEqual(len(new[seq]), len(phrases), f"{a} {seq}")

    def test_base_uses_the_chibi_look_and_style(self):
        for a in chibi.ANIMALS:
            p = chibi.base_prompt(a)
            self.assertIn(chibi.look(a), p)
            self.assertIn(cast.STYLE, p)

    def test_anatomy_and_outfit_follow_the_chibi_look(self):
        self.assertIn("tentacles", chibi.look("inky"))
        self.assertNotIn(" arms", chibi.look("inky"))
        self.assertIn("no tail", chibi.frame_prompt("atlas", "waving", "welcome"))
        self.assertNotIn("graduation", " ".join(p for _, p in every_prompt() if "newton" in _))


class TestLands(unittest.TestCase):
    def test_every_land_map_uses_its_look(self):
        self.assertEqual(len(repaint.LAND_IDS), 13)
        for land in repaint.LAND_IDS:
            p = chibi.land_map_prompt(land)
            self.assertIn(chibi.land_look(land), p)
            self.assertIn(chibi.LAND_NOUN[land], p)
            self.assertGreater(len(chibi.land_look(land)), 200, land)  # most of the look survives the cleaning
            for where in cast.SPOTS[len(cast.LANDS[land]["places"])]:
                self.assertIn(f"{where}: ", p)

    def test_jungle_maps_and_backgrounds_use_the_jungle_look(self):
        look = chibi.land_look("jungle")
        for art in chibi.JUNGLE_ARTS:
            self.assertIn(look, chibi.jungle_map_prompt(art))
        for scene in chibi.JUNGLE_BACKGROUNDS:
            self.assertIn(look, chibi.jungle_background_prompt(scene))

    def test_every_spec_land_has_a_noun_and_six_loops(self):
        for land, spec in chibi.LANDS.items():
            self.assertIn(land, chibi.LAND_NOUN)
            self.assertTrue(spec["ambient_loops"], land)


class TestPromptHygiene(unittest.TestCase):
    """Names come back as painted, misspelled signs; "storybook" and "book" drew a book around the picture."""

    def test_no_place_or_land_name_and_no_book(self):
        names = chibi.PLACE_NAMES + chibi.LAND_NAMES
        self.assertIn("Banana Grove", names)  # the Jungle's own four come from game/guides.ts
        self.assertIn("Storybook Town", names)
        for what, p in every_prompt():
            for n in names:
                self.assertIsNone(re.search(rf"\b{re.escape(n)}\b", p), f"{what} names {n!r}")
            self.assertIsNone(re.search(r"book", p, re.I), f"{what} says book")
            self.assertIsNone(re.search(r"\b[a-z]+_[a-z_]+\b", p), f"{what} has an id")
            self.assertNotIn("lands.ts", p, what)

    def test_no_animal_name_in_its_own_prompts(self):
        for a, name in chibi.ANIMAL_NAMES.items():
            for seq, phrases in chibi.sequences(a).items():
                for phrase in phrases:
                    self.assertIsNone(re.search(rf"\b{re.escape(name)}\b", chibi.frame_prompt(a, phrase, seq)), f"{a} {seq}")
            self.assertIsNone(re.search(rf"\b{re.escape(name)}\b", chibi.base_prompt(a)), a)

    def test_no_quoted_speech_and_text_forbidden(self):
        for what, p in every_prompt():
            self.assertIsNone(re.search(r"[“”\"]|(?<![A-Za-z])'[A-Z][^']*'", p), what)
            self.assertRegex(p, r"no text|no words", what)

    def test_no_animal_prompt_asks_for_lettering(self):
        """A prop or beat about words, letters, numbers, labels or signs comes back as painted, misspelled text."""
        asks = re.compile(r"\b(words?|letters?|lettering|signs?|labels?|numbers?|digits?|numerals?|spell\w*|story|stories|"
                          r"alphabet|pages?|writ\w*|sentences?|reads?|\d+)\b|\breading\b(?! glasses)", re.I)
        for a in chibi.ANIMALS:
            prompts = [("base", chibi.base_prompt(a).replace(cast.STYLE, ""))]
            prompts += [(f"{seq} {i}", chibi.frame_prompt(a, p, seq)) for seq, phrases in chibi.sequences(a).items()
                        if seq != "idle" for i, p in enumerate(phrases, 1)]
            for what, p in prompts:
                body = p.replace("no text, no letters, no captions", "")  # the frame prompt's own negative clause
                m = asks.search(body)
                self.assertIsNone(m, f"{a} {what} asks for lettering: {m and m.group(0)!r} in {body[:200]}")
        self.assertEqual(chibi.prop("penny"), "the round glowing path stones leading to her sunny step")
        self.assertNotIn("(", chibi.prop("gracie"))
        self.assertIn("cushion", chibi.routine("mimi")[0])  # "the little story book" became neither story nor picture card

    def test_lettering_sentences_are_dropped(self):
        town = chibi.land_look("town")
        self.assertNotIn("friendly words", town)
        self.assertNotIn("signs", town)
        self.assertIn("windmill", town)


class TestPlan(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.raw = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def test_dry_run_plan_counts(self):
        jobs = repaint.plan(self.raw, repaint.STAGES)
        by = {}
        for j in jobs:
            by[j.stage] = by.get(j.stage, 0) + 1
        self.assertEqual(by["maps"], 13 * 3 + 2 * 3 + 5 * 3)
        self.assertEqual(by["bases"], 67 * 4)
        frames = sum(sum(len(p) for s, p in chibi.sequences(a).items() if s != "idle") for a in chibi.ANIMALS)
        self.assertEqual(by["frames"], frames)
        per_animal_shared = sum(len(p) for s, p in cast._sequences("beaker").items() if s != "idle")
        self.assertEqual(per_animal_shared, 63)  # blink 1, mouths 6, gesture 4, ... attention 4 (the breathing idle is the base)
        extra = {a: set(cast.sequences(a)) - set(cast._sequences(a)) for a in chibi.ANIMALS}
        self.assertEqual({a: s for a, s in extra.items() if s}, {"beaker": {"hang"}})  # only Beaker's vine swing
        self.assertEqual(len(cast.sequences("beaker")["hang"]), 1)
        new = sum(len(chibi.routine(a)) + len(chibi.signature(a)) for a in chibi.ANIMALS)
        self.assertEqual(frames, 63 * 67 + 1 + new)
        places = sum(len(cast.LANDS[land]["places"]) for land in repaint.LAND_IDS)
        self.assertEqual(by["scenes"], places * 3)
        self.assertEqual(len({j.key for j in jobs}), len(jobs))  # every key unique
        self.assertEqual(len({j.done for j in jobs}), len(jobs))  # and every output file
        self.assertTrue(all(j.waiting for j in jobs if j.stage == "frames"))  # no base chosen yet
        order = [j.stage for j in repaint.plan(self.raw)]
        self.assertEqual(order, sorted(order, key=["maps", "bases", "frames"].index))  # maps, bases, then frames
        self.assertNotIn("scenes", order)  # scenes only when asked

    def test_outputs_stay_out_of_the_shipped_folders(self):
        for j in repaint.plan(self.raw, repaint.STAGES):
            self.assertFalse(j.done.startswith(("public", "/")), j.done)
            if j.dest == "world":
                self.assertTrue(j.stem.startswith("chibi_"), j.stem)  # never the old renders' names
            self.assertTrue(j.prefix.startswith("chibi/"))

    def test_only_narrows_the_plan(self):
        jobs = repaint.plan(self.raw, repaint.STAGES, only=["reef", "beaker"])
        self.assertEqual({j.subject for j in jobs if j.stage == "maps"}, {"reef"})
        self.assertEqual({j.subject for j in jobs if j.stage in ("bases", "frames")}, {"beaker"})
        self.assertFalse([j for j in jobs if j.stage == "scenes"])

    def test_chosen_base_makes_frames_runnable(self):
        self.assertEqual(repaint.chosen_base(self.raw, "beaker"), None)
        (self.raw / "beaker").mkdir()
        (self.raw / "beaker" / "base2.raw.png").write_bytes(b"x")
        repaint.choose(self.raw, "beaker", 2)
        jobs = repaint.frame_jobs(self.raw, ["beaker"])
        self.assertTrue(jobs and all(j.ref == "beaker/base2.raw.png" and not j.waiting for j in jobs))
        with self.assertRaises(SystemExit):
            repaint.choose(self.raw, "beaker", 3)  # not drawn


class TestManifest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.raw = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def touch(self, rel: str) -> None:
        p = self.raw / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(b"png")

    def fake(self, fail_on: str = ""):
        drawn = []

        def executor(job, raw):
            if job.key == fail_on:
                raise RuntimeError("the GPU fell over")
            (raw / job.dest).mkdir(parents=True, exist_ok=True)
            for kind in ("raw", "cut") if job.cutout else ("raw",):  # what generate.keep writes
                (raw / job.dest / f"{job.stem}.{kind}.png").write_bytes(b"png")
            drawn.append(job.key)

        return executor, drawn

    def run_quiet(self, *args, **kw):
        with contextlib.redirect_stdout(io.StringIO()):
            return repaint.run(self.raw, *args, sheets=False, **kw)

    def test_resume_skips_finished_jobs_and_counts_progress(self):
        stages = ("maps", "bases", "frames")
        jobs = repaint.plan(self.raw, stages, only=["reef", "beaker"])
        self.touch(jobs[0].done)  # one map drawn before
        m = repaint.refresh(jobs, self.raw, repaint.load_manifest(self.raw))
        self.assertEqual(m["jobs"][jobs[0].key]["status"], "done")
        self.assertEqual(repaint.counts(m)["frames"]["waiting"], len([j for j in jobs if j.stage == "frames"]))

        ex, drawn = self.fake()
        self.assertEqual(self.run_quiet(stages, ["reef", "beaker"], limit=2, executor=ex), 0)
        self.assertEqual(drawn, [jobs[1].key, jobs[2].key])  # the drawn one skipped, stopped at the limit
        ex, drawn = self.fake()
        self.assertEqual(self.run_quiet(stages, ["reef", "beaker"], executor=ex), 0)
        self.assertEqual(len(drawn), 3 - 3 + 4)  # the rest of reef's maps (none) and beaker's four bases
        m = repaint.load_manifest(self.raw)
        self.assertEqual(repaint.counts(m)["maps"]["done"], 3)
        self.assertEqual(repaint.counts(m)["bases"]["done"], 4)
        self.assertTrue(all(r["seconds"] is not None for r in m["jobs"].values() if r["stage"] == "bases"))
        self.assertTrue((self.raw / "manifest.csv").exists())

        repaint.choose(self.raw, "beaker", 1)  # the STOP: a base chosen, so its frames run
        ex, drawn = self.fake()
        self.run_quiet(stages, ["reef", "beaker"], executor=ex)
        self.assertEqual(len(drawn), len(repaint.frame_jobs(self.raw, ["beaker"])))
        self.assertTrue(any(k.endswith("beaker_signature_01") for k in drawn))
        self.assertTrue(any(k.endswith("beaker_routine_01") for k in drawn))

    def test_failure_stops_the_queue_and_is_retried(self):
        stages = ("bases",)
        jobs = repaint.plan(self.raw, stages, only=["otto"])
        ex, drawn = self.fake(fail_on=jobs[1].key)
        self.assertEqual(self.run_quiet(stages, ["otto"], executor=ex), 1)
        self.assertEqual(drawn, [jobs[0].key])  # stopped at the failure
        m = repaint.load_manifest(self.raw)
        self.assertEqual(m["jobs"][jobs[1].key]["status"], "failed")
        self.assertIn("GPU", m["jobs"][jobs[1].key]["error"])
        ex, drawn = self.fake()
        self.assertEqual(self.run_quiet(stages, ["otto"], executor=ex), 0)
        self.assertEqual(drawn, [j.key for j in jobs[1:]])  # the failed one first, then the rest
        (self.raw / jobs[0].done).unlink()  # a render thrown away is queued again
        m = repaint.refresh(jobs, self.raw, repaint.load_manifest(self.raw))
        self.assertEqual(m["jobs"][jobs[0].key]["status"], "pending")

    def test_eta_from_measured_times(self):
        m = {"jobs": {
            "a": {"stage": "bases", "status": "done", "seconds": 10},
            "b": {"stage": "bases", "status": "pending", "seconds": None},
            "c": {"stage": "frames", "status": "waiting", "seconds": None},
        }}
        self.assertIsNone(repaint.eta_seconds(m)[0])  # frames not timed yet
        m["jobs"]["d"] = {"stage": "frames", "status": "done", "seconds": 20}
        self.assertEqual(repaint.eta_seconds(m)[0], 30)
        left, _, untimed = repaint.eta_parts(dict(m, jobs=dict(m["jobs"], e={"stage": "scenes", "status": "pending"})))
        self.assertEqual((left, untimed), (30, {"scenes": 1}))  # an untimed stage no longer hides the rest

    def test_status_reports_the_default_run_with_a_time_left(self):
        """A dry run of every stage leaves scenes rows; -Status must still show a time left for the default run."""
        with contextlib.redirect_stdout(io.StringIO()):
            repaint.dry_run(self.raw, repaint.STAGES, ["reef", "beaker", next(iter(cast.LANDS["reef"]["places"]))], None)
        ex, _ = self.fake()
        self.run_quiet(("maps", "bases"), ["reef", "beaker"], executor=ex)
        repaint.choose(self.raw, "beaker", 0)
        self.run_quiet(("frames",), ["beaker"], executor=ex, limit=1)
        m = repaint.load_manifest(self.raw)
        self.assertIn("scenes", repaint.counts(m))  # the dry run's rows are there
        self.assertEqual(repaint.status_stages(m), repaint.DEFAULT_STAGES)
        text = repaint.status_text(repaint.only_stages(m, repaint.status_stages(m)))
        self.assertIn("time left: about", text)
        self.assertNotIn("scenes", text)
        self.assertNotIn("not timed yet", text)

    def test_reroll_moves_the_render_aside_and_draws_a_new_seed(self):
        stages = ("bases",)
        ex, _ = self.fake()
        self.run_quiet(stages, ["beaker"], executor=ex)
        before = {j.key: j.seed for j in repaint.plan(self.raw, stages, ["beaker"])}
        moved = repaint.reroll(self.raw, ["bases/beaker/base2"])
        self.assertEqual(moved, ["bases/beaker/base2"])
        self.assertFalse((self.raw / "beaker" / "base2.cut.png").exists())
        self.assertTrue((self.raw / "beaker" / "rejected" / "base2.r1.cut.png").exists())
        self.assertTrue((self.raw / "beaker" / "rejected" / "base2.r1.raw.png").exists())
        jobs = {j.key: j for j in repaint.plan(self.raw, stages, ["beaker"])}
        self.assertEqual(jobs["bases/beaker/base2"].seed, before["bases/beaker/base2"] + repaint.REROLL_STEP)
        self.assertEqual(jobs["bases/beaker/base1"].seed, before["bases/beaker/base1"])  # the others keep theirs
        ex, drawn = self.fake()
        self.run_quiet(stages, ["beaker"], executor=ex)
        self.assertEqual(drawn, ["bases/beaker/base2"])  # only the rejected one is drawn again
        self.assertEqual(repaint.load_manifest(self.raw)["jobs"]["bases/beaker/base2"]["seed"],
                         before["bases/beaker/base2"] + repaint.REROLL_STEP)
        self.assertEqual(len(repaint.reroll(self.raw, ["bases/beaker"])), 4)  # a prefix: every candidate
        self.assertEqual(repaint.rerolls(self.raw, jobs["bases/beaker/base2"]), 2)
        self.assertEqual(repaint.with_rerolls([jobs["bases/beaker/base0"]], self.raw)[0].seed,
                         before["bases/beaker/base0"] + repaint.REROLL_STEP)
        self.assertEqual(sorted(p.name for p in (self.raw / "beaker").glob("base*.cut.png")), [])  # sheets never see them
        with self.assertRaises(SystemExit):
            repaint.reroll(self.raw, ["bases/nobody"])

    def test_a_locked_manifest_never_stops_the_queue(self):
        real = os.replace

        def locked(src, dst):
            if str(dst).endswith("manifest.csv"):
                raise PermissionError(13, "The process cannot access the file", str(dst))
            return real(src, dst)

        with mock.patch("repaint.os.replace", locked), contextlib.redirect_stderr(io.StringIO()) as err:
            self.assertFalse(repaint.save_manifest(self.raw, {"jobs": {}}, wait=0))
            ex, drawn = self.fake()
            self.assertEqual(self.run_quiet(("bases",), ["otto"], executor=ex), 0)
        self.assertEqual(len(drawn), 4)
        self.assertIn("Excel", err.getvalue())
        self.assertTrue((self.raw / "manifest.json").exists())

    def test_only_with_an_unknown_name_fails_loudly(self):
        with self.assertRaises(SystemExit) as e, contextlib.redirect_stdout(io.StringIO()):
            repaint.main(["plan", "--dry-run", "--out", str(self.raw), "--only", "beaker rhythm,nobody"])
        self.assertIn("nobody", str(e.exception))


class TestGuards(unittest.TestCase):
    def test_a_second_queue_is_refused_and_a_stale_lock_taken_over(self):
        with tempfile.TemporaryDirectory() as tmp:
            raw = Path(tmp)
            (raw / "repaint.lock").write_text(json.dumps({"pid": os.getppid()}))  # a live process holds it
            with self.assertRaises(repaint.QueueBusy):
                with repaint.Lock(raw):
                    pass
            (raw / "repaint.lock").write_text(json.dumps({"pid": 2 ** 22 + 12345}))  # a queue that died
            with repaint.Lock(raw):
                self.assertEqual(json.loads((raw / "repaint.lock").read_text())["pid"], os.getpid())
            self.assertFalse((raw / "repaint.lock").exists())

    def test_preflight_names_what_is_missing(self):
        def down(url, timeout=10):
            raise urllib.error.URLError("refused")

        with mock.patch.object(repaint, "_get", down):
            problems = repaint.preflight("http://127.0.0.1:8188", Path("/nowhere"))
        self.assertEqual(len(problems), 1)
        self.assertIn("not answering", problems[0])

        def answers(url, timeout=10):
            if url.endswith("/system_stats"):
                return {}
            cls = url.rsplit("/", 1)[1]
            fields = {m[1]: [[n for c, f, n, _ in repaint.MODELS if c == cls and n != generate.LORA]] for m in repaint.MODELS if m[0] == cls}
            if cls == "UNETLoader":  # the newer COMBO shape
                fields["unet_name"] = ["COMBO", {"options": [generate.UNET_T2I, generate.UNET_EDIT]}]
            return {cls: {"input": {"required": fields}}} if cls != "RemoveBackground" else {}

        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "input").mkdir()
            (Path(tmp) / "output").mkdir()
            with mock.patch.object(repaint, "_get", answers):
                problems = repaint.preflight("http://h", Path(tmp))
        text = "\n".join(problems)
        self.assertIn(generate.LORA, text)  # the missing model, by name
        self.assertIn("RemoveBackground", text)  # the missing node
        self.assertNotIn(generate.UNET_T2I, text)
        self.assertEqual(len(problems), 2)


class TestDryRun(unittest.TestCase):
    def test_generate_dry_run_draws_nothing_and_imports_no_imaging(self):
        with tempfile.TemporaryDirectory() as tmp:
            code = ("import sys; sys.path.insert(0, %r); import generate; "
                    "generate.main(['--chibi', '--dry-run', 'frames', 'atlas', '--base', '1', '--only', 'signature']); "
                    "generate.main(['--chibi', '--dry-run', 'land', 'reef', '--seeds', '3']); "
                    "assert 'PIL' not in sys.modules and 'numpy' not in sys.modules, 'imaging imported'") % str(HERE)
            out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True,
                                 env=dict(os.environ, SPRITE_RAW=tmp), timeout=120)
            self.assertEqual(out.returncode, 0, out.stderr)
            self.assertIn("8 jobs (dry run", out.stdout)  # atlas's 4 s signature: 8 frames
            self.assertIn("3 jobs (dry run", out.stdout)
            self.assertIn("atlas_signature_08.cut.png", out.stdout)
            self.assertIn("atlas/base1.raw.png", out.stdout)
            self.assertEqual(list(Path(tmp).iterdir()), [])  # nothing written

    def test_generate_chibi_frames_use_the_chosen_base(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.dict(os.environ, {"SPRITE_RAW": tmp}):
            (Path(tmp) / "beaker").mkdir()
            (Path(tmp) / "beaker" / "chosen.txt").write_text("2\n")
            with contextlib.redirect_stdout(io.StringIO()) as out:
                generate.main(["--chibi", "--dry-run", "frames", "beaker", "--only", "routine"])
            self.assertIn(str(Path(tmp) / "beaker" / "base2.raw.png"), out.getvalue())
            self.assertNotIn("base0.raw.png", out.getvalue())
            (Path(tmp) / "beaker" / "chosen.txt").unlink()
            with self.assertRaises(SystemExit) as e, contextlib.redirect_stdout(io.StringIO()):
                generate.main(["--chibi", "frames", "beaker", "--only", "routine"])  # no choice, no --base: refused
            self.assertIn("choose a base", str(e.exception))

    def test_repaint_plan_dry_run_writes_the_plan_without_network(self):
        def no_network(*a, **k):
            raise AssertionError("the dry run contacted the network")

        with tempfile.TemporaryDirectory() as tmp, mock.patch("urllib.request.urlopen", no_network):
            with contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(repaint.main(["plan", "--dry-run", "--out", tmp]), 0)
            m = json.loads((Path(tmp) / "manifest.json").read_text())
            self.assertEqual(len(m["jobs"]), 60 + 268 + len(repaint.frame_jobs(Path(tmp))))
            self.assertIn("prompt: A chibi cartoon landscape", (Path(tmp) / "prompts.txt").read_text())
            self.assertEqual(len(json.loads((Path(tmp) / "jobs.json").read_text())), len(m["jobs"]))
            self.assertIn("nothing drawn", out.getvalue())

    def test_legacy_commands_are_unchanged(self):
        args = generate.argparse.Namespace(what="frames", id="beaker", seeds=4, base=2, only="welcome", seed_offset=0)
        jobs = generate.legacy_jobs(args)
        self.assertEqual([j.prompt for j in jobs], [cast.frame_prompt("beaker", p) for p in cast.sequences("beaker")["welcome"]])
        self.assertEqual([j.seed for j in jobs], [8, 9, 10, 11, 12, 13])
        self.assertEqual(jobs[0].done, "beaker/v2/beaker_welcome_01.cut.png")
        self.assertEqual(jobs[0].ref, "beaker/base2.raw.png")
        args = generate.argparse.Namespace(what="land", id="reef", seeds=3, base=0, only="", seed_offset=10)
        jobs = generate.legacy_jobs(args)
        self.assertEqual([j.stem for j in jobs], ["land_reef_10", "land_reef_11", "land_reef_12"])
        self.assertEqual(jobs[0].prompt, cast.land_map(args.id))
        self.assertEqual(jobs[0].seed, 5010)
        env = {k: v for k, v in os.environ.items() if k != "SPRITE_RAW"}
        with mock.patch.dict(os.environ, env, clear=True):
            self.assertEqual(str(generate.raw_root(False)), str(Path(generate.LEGACY_RAW)))  # the old art's folder
            self.assertEqual(str(generate.raw_root(True)), str(Path(generate.CHIBI_RAW)))  # the repaint's, apart


@unittest.skipUnless(HAVE_IMAGING, "needs Pillow and numpy")
class TestPreviews(unittest.TestCase):
    def test_animal_previews_are_timed_like_the_app(self):
        import preview

        with tempfile.TemporaryDirectory() as tmp:
            src, dest = Path(tmp) / "sprites", Path(tmp) / "previews"
            folder = src / "atlas"
            folder.mkdir(parents=True)
            routine = len(chibi.routine("atlas"))
            for seq, n in (("idle", 4), ("blink", 1), ("welcome", 6), ("routine", routine), ("signature", 8)):
                for i in range(1, n + 1):
                    Image.new("RGBA", (264, 264), (i * 20, 100, 200, 255)).save(folder / f"{seq}_{i:02d}.webp")
            for m in preview.MOUTHS:
                Image.new("RGBA", (264, 264), (0, 0, 0, 255)).save(folder / f"mouth_{m}.webp")
            made = {p.name for p in preview.animal_previews("atlas", src, dest)}
            self.assertEqual(made, {"idle.webp", "signature.webp", "breathing.webp", "blink.webp", "welcome.webp", "talk.webp"})
            im = Image.open(dest / "atlas" / "idle.webp")  # the idle routine
            self.assertEqual(im.n_frames, routine)
            total = 0
            for k in range(im.n_frames):
                im.seek(k)
                im.load()
                total += im.info["duration"]
            self.assertAlmostEqual(total, chibi.ANIMALS["atlas"]["idle_routine"]["length_s"] * 1000, delta=routine)
            im.close()
            with Image.open(dest / "atlas" / "signature.webp") as sig:
                self.assertEqual(sig.n_frames, 8)

    def test_land_loop_previews_from_the_map_and_mask(self):
        import numpy as np
        import preview

        with tempfile.TemporaryDirectory() as tmp:
            src, dest = Path(tmp) / "sprites", Path(tmp) / "previews"
            (src / "lands" / "reef").mkdir(parents=True)
            Image.fromarray((np.random.default_rng(1).random((300, 640, 3)) * 255).astype("uint8")).save(src / "lands" / "reef" / "map.webp")
            mask = np.zeros((300, 640, 3), "uint8")
            mask[150:, :320, 0] = 255  # water bottom left
            mask[:150, 320:, 1] = 255  # leaves top right
            Image.fromarray(mask).save(src / "lands" / "reef" / "mask_map.webp")
            with mock.patch.object(preview, "LAND_SECONDS", 0.5), mock.patch.object(preview, "LAND_W", 200), mock.patch.object(preview, "LAND_H", 112):
                rows = preview.land_previews("reef", src, dest, seconds=0.5, fps=4)
            loops = chibi.LANDS["reef"]["ambient_loops"]
            self.assertEqual(len(rows), len(loops))
            for loop in loops:
                self.assertTrue((dest / "land-reef" / f"{chibi.loop_key(loop['name'])}.webp").exists(), loop["name"])
            kinds = {r["loop"]: r["method"] for r in rows}
            self.assertEqual(kinds["Swaying kelp"], "living-painting:sway")
            self.assertEqual(kinds["Caustic light ripple"], "living-painting:water")
            water = next(r for r in rows if r["loop"] == "Caustic light ripple")["box"]
            self.assertGreaterEqual(water[1] + water[3] / 2, 150)  # cropped to the water
            preview.write_index(dest, rows)
            self.assertEqual(len(json.loads((dest / "index.json").read_text())), len(loops))

    def test_loop_keys_match_the_docs_builder(self):
        self.assertEqual(chibi.loop_key("Lily pond ripples"), "lily-pond-ripples")
        self.assertEqual(chibi.loop_key("lamp_glow_breathe"), "lamp-glow-breathe")
        self.assertEqual(chibi.loop_key("Bobbing floes and lapping water"), "bobbing-floes-and-lapping-water")


@unittest.skipUnless(HAVE_IMAGING, "needs Pillow and numpy")
class TestContactSheet(unittest.TestCase):
    def test_bases_and_maps_sheets(self):
        import contact_sheet

        with tempfile.TemporaryDirectory() as tmp:
            raw = Path(tmp)
            for n in range(4):
                (raw / "shelly").mkdir(exist_ok=True)
                Image.new("RGBA", (64, 64), (200, 80, 60, 255)).save(raw / "shelly" / f"base{n}.cut.png")
            (raw / "world").mkdir()
            for s in range(3):
                Image.new("RGB", (166, 92), (30, 120, 200)).save(raw / "world" / f"chibi_land_reef_{s}.raw.png")
            made = contact_sheet.bases(raw)
            self.assertEqual([p.name for p in made], ["bases_reef.png"])
            sheet = Image.open(made[0])
            self.assertGreater(sheet.width, 4 * 240)
            self.assertEqual([p.name for p in contact_sheet.maps(raw)], ["maps_reef.png"])


class GeminiPromptTests(unittest.TestCase):
    """docs/product/gemini-prompts.md (MA1-T68): one prompt per animal and land, with the kit's shape and background."""

    def test_one_prompt_per_animal_and_land(self):
        import gemini_prompts

        p = gemini_prompts.prompts()
        self.assertEqual(sorted(a for a, _, _ in p["animals"]), sorted(chibi.ANIMALS))
        self.assertEqual(sorted(l for l, _, _ in p["lands"]), sorted(chibi.LANDS))
        self.assertEqual((len(p["animals"]), len(p["lands"])), (67, 14))

    def test_shape_and_background(self):
        import gemini_prompts

        p = gemini_prompts.prompts()
        for aid, _, text in p["animals"]:
            self.assertIn("1:1", text, aid)
            self.assertIn("#FFFFFF", text, aid)
            self.assertIn(chibi.look(aid), text, aid)
        for lid, _, text in p["lands"]:
            self.assertIn("16:9", text, lid)
            self.assertIn("no animals", text, lid)
        for _, _, text in p["animals"] + p["lands"]:
            self.assertNotIn("..", text)

    def test_document_is_up_to_date(self):
        import gemini_prompts

        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(gemini_prompts.main(["--check"]), 0, "run python scripts/sprites/gemini_prompts.py")


if __name__ == "__main__":
    unittest.main()
