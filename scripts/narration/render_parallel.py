"""Render the narration with several GPU workers, keeping GPU use at or below a cap (default 80%).

Tyler, 2026-11-01: "Cap the GPU usage adaptively with 80%". One Chatterbox worker leaves the GPU about 20%
busy (its token loop is single-threaded Python), so more workers finish sooner. This supervisor:

1. starts one `render.py --synth-only` worker, then every CHECK_SECONDS samples GPU utilisation and memory;
2. adds a worker while the GPU is below the cap minus a margin, VRAM and RAM have room, and work remains;
3. retires the newest worker (a STOP-<worker id> file it reads between clips) when the GPU stays above the cap;
   the id travels in NARRATION_WORKER_ID because on Windows a venv's python.exe is a launcher whose pid differs
   from the interpreter that actually runs render.py;
4. when every worker has finished, runs `render.py` once more without --synth-only, which renders anything
   left, computes lip sync and packs the sprite into public/audio.

Workers claim clips with atomic `.claim` files (render.py `claim_clip`), so they never duplicate work and can
be added or retired at any time. They run at below-normal CPU priority so other programs keep the CPU first.

Usage (the same render.py options are passed through to every worker and the final pass):
    python scripts/narration/render_parallel.py --cap 80 -- --engine chatterbox --ref-dir E:/tools/chatterbox-voices \
        --cache E:/tools/chatterbox-cache --tempo 1.0 --stretch none
"""
from __future__ import annotations

import argparse  # command line
import os  # environment and process ids
import subprocess  # workers and nvidia-smi
import sys  # this interpreter, exit codes
import time  # pacing
from pathlib import Path  # paths

ROOT = Path(__file__).resolve().parents[2]  # the repo root
RENDER = ROOT / "scripts/narration/render.py"  # the worker script
CHECK_SECONDS = 20  # how often the supervisor measures and decides
ADD_COOLDOWN_SECONDS = 120  # wait this long after adding a worker (model load and warm-up) before judging again
VRAM_PER_WORKER_GB = 4.0  # measured: one Chatterbox worker holds about 3.7 GB
MIN_FREE_RAM_GB = 4.0  # never start a worker that would leave less system memory than this
BELOW_NORMAL = 0x00004000  # Windows BELOW_NORMAL_PRIORITY_CLASS: workers yield the CPU to everything else


def gpu_sample(samples: int = 5) -> tuple[float, float, float]:
    """Mean GPU utilisation (%), free VRAM (GB), and used VRAM (%) over `samples` one-second reads."""
    utils: list[float] = []
    free_gb = 0.0
    vram_pct = 0.0
    for _ in range(samples):
        out = subprocess.run(
            ["nvidia-smi", "--query-gpu=utilization.gpu,memory.used,memory.total,memory.free", "--format=csv,noheader,nounits"],
            capture_output=True, text=True, check=True,
        ).stdout.strip().splitlines()[0]
        util, used_mb, total_mb, free_mb = (float(v) for v in out.split(","))
        utils.append(util)
        free_gb = free_mb / 1024
        vram_pct = (used_mb / total_mb * 100.0) if total_mb > 0 else 0.0
        time.sleep(1)
    return sum(utils) / len(utils), free_gb, vram_pct


def free_ram_gb() -> float:
    """Available system memory in GB (psutil when present, else a large number so RAM never blocks)."""
    try:
        import psutil  # optional dependency
        return psutil.virtual_memory().available / 1024**3  # bytes to GB
    except ImportError:  # no psutil: rely on the VRAM and GPU checks alone
        return 1e9


def start_worker(passthrough: list[str], cache: Path, logs: Path, number: int) -> subprocess.Popen:
    """Start one --synth-only worker at below-normal priority, logging to logs/worker-<n>.log."""
    env = {**os.environ, "NARRATION_TORCH_THREADS": "2", "OMP_NUM_THREADS": "2",  # few CPU threads per worker
           "NARRATION_WORKER_ID": str(number)}  # the name of this worker's STOP file (pids differ behind the venv launcher)
    log = open(logs / f"worker-{number}.log", "a", encoding="utf-8")  # each worker's own log
    flags = BELOW_NORMAL if os.name == "nt" else 0  # priority class on Windows
    proc = subprocess.Popen([sys.executable, "-u", str(RENDER), *passthrough, "--synth-only"], cwd=ROOT, env=env,
                            stdout=log, stderr=subprocess.STDOUT, creationflags=flags)  # detached from our console
    proc.worker_id = number  # type: ignore[attr-defined]  # remembered so the supervisor can address its STOP file
    return proc


def main() -> int:
    """Supervise the workers until every clip is rendered, then run the final pack. Returns the final exit code."""
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cap", type=float, default=50.0, help="GPU utilisation ceiling, percent")
    parser.add_argument("--vram-cap", type=float, default=60.0, help="GPU VRAM usage ceiling, percent")
    parser.add_argument("--margin", type=float, default=10.0, help="add a worker only while utilisation is below cap minus this")
    parser.add_argument("--max-workers", type=int, default=6, help="never run more workers than this")
    parser.add_argument("passthrough", nargs=argparse.REMAINDER, help="render.py options after --")
    args = parser.parse_args()
    passthrough = [a for a in args.passthrough if a != "--"]  # drop the separator
    cache = Path(passthrough[passthrough.index("--cache") + 1])  # where clips and STOP files live
    logs = cache / "logs"; logs.mkdir(parents=True, exist_ok=True)  # worker logs

    workers: list[subprocess.Popen] = []  # live workers, oldest first
    started = 0  # workers ever started, for log names
    last_add = 0.0  # when the last worker started
    over = 0  # consecutive checks above the cap
    work_left = True  # becomes False once a worker exits on its own (nothing left to claim)
    retiring: set[int] = set()  # ids of workers told to stop; their clean exit does not mean the queue is empty
    while True:
        for w in [w for w in workers if w.poll() is not None]:  # reap finished workers
            workers.remove(w)
            if w.returncode == 0 and w.worker_id not in retiring:  # clean exit, not retired: the queue ran dry
                work_left = False
            elif w.returncode != 0:  # a crash (for example out of GPU memory): its claim expires and others take the clip
                print(f"worker {w.worker_id} exited with code {w.returncode}; see {logs}", flush=True)
            retiring.discard(w.worker_id)  # no longer pending
            (cache / f"STOP-{w.worker_id}").unlink(missing_ok=True)  # tidy a stop file it never read
        if not workers and not work_left:  # everyone is done
            break
        util, free_vram, vram_pct = gpu_sample()
        total_gb = free_vram / max(1.0 - vram_pct / 100.0, 1e-6)
        next_vram_pct = vram_pct + (VRAM_PER_WORKER_GB / max(total_gb, 1.0) * 100.0)
        settled = time.time() - last_add > ADD_COOLDOWN_SECONDS
        over = over + 1 if (util > args.cap or vram_pct > args.vram_cap) else 0
        active = [w for w in workers if w.worker_id not in retiring]
        action = "hold"
        if not workers and work_left:
            workers.append(start_worker(passthrough, cache, logs, started)); started += 1; last_add = time.time(); action = "start"
        elif over >= 2 and len(active) > 1:
            victim = active[-1].worker_id
            (cache / f"STOP-{victim}").touch(); retiring.add(victim); action = f"retire worker {victim}"; over = 0
        elif (work_left and settled and util < args.cap - args.margin and next_vram_pct <= args.vram_cap
              and len(active) < args.max_workers and free_vram > VRAM_PER_WORKER_GB + 1 and free_ram_gb() > MIN_FREE_RAM_GB):
            workers.append(start_worker(passthrough, cache, logs, started)); started += 1; last_add = time.time(); action = "add"
        done = sum(1 for p in cache.glob("*.wav") if ".partial" not in p.name)
        print(f"{time.strftime('%H:%M:%S')} gpu {util:.0f}% (cap {args.cap:.0f}%), vram {vram_pct:.0f}% (cap {args.vram_cap:.0f}%, free {free_vram:.1f} GB), "
              f"workers {len(active)} (+{len(retiring)} stopping), cached clips {done}, {action}", flush=True)
        time.sleep(CHECK_SECONDS)

    print("all workers finished; running the final pass (leftovers, lip sync, pack)", flush=True)
    return subprocess.run([sys.executable, "-u", str(RENDER), *passthrough], cwd=ROOT).returncode  # one serial final pass


if __name__ == "__main__":
    sys.exit(main())
