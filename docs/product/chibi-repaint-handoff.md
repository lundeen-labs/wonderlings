# Chibi repaint: handoff prompt for a local Claude Code session

Paste everything between the two lines into a new Claude Code session started in `E:\source\repos\Apps\Mathlings` on
Tyler's PC. The session needs the local GPU, so it must run on the PC, not in the cloud. The runbook it follows is
`docs/product/chibi-repaint.md`.

**Scope (2026-12-27):** the app already ships every animal's base frames and every land map, so the default run keeps
them and draws only each animal's idle routine and signature action (1,190 frames, edited from the shipped picture);
`-Full` is the original full repaint. The prompt below runs the default; add `-Full` only if Tyler asks for the shipped
art to be replaced. The kit now lives on the joined branch `claude/wonderlings-integration` (or `main` once merged):
use that branch wherever the prompt says `claude/cool-mayer-anbxg7`.

**Before pasting:** the kit must be on `origin/claude/cool-mayer-anbxg7` (committed and pushed), including
`scripts/sprites/godot_import.py` and the `-All` switch of `repaint_chibi.ps1`. The prompt's first step checks for it and
stops if it is missing.

---

You are on Tyler's Windows PC, in `E:\source\repos\Apps\Mathlings`. Tyler (2026-12-26): *"I want all sprites to be
generated right now regarding all animals and their activities using godot 4"*. Your job is to run the chibi repaint
**in one go** with the local ComfyUI (by default: each of the 67 animals' idle routine and signature action, edited from
its shipped picture, the pack of those two sequences into `public/sprites` and the import into the Godot 4 project;
with `-Full` also new maps, new base pictures, an automatic base choice and every other frame), then look over the automatic choices, fix what is off, test, and commit and push to the branch
`claude/cool-mayer-anbxg7`. Read `CLAUDE.md` and `docs/product/chibi-repaint.md` first and follow both. Keep it local:
no cloud image services, no Adobe. Keep the chibi look. No emojis anywhere. Okabe-Ito colours only, never red/green for
meaning. Do not add or edit GitHub Actions workflows.

**How to run commands here.** Your shell tool is Git Bash, and nothing carries over between calls: no variables, no
`cd`. So write every command in full, with forward slashes, from the repo root:

- Python for every sprite script: `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/<script>.py ...`
- The queue wrapper: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 <switches>`
  (or `bash scripts/sprites/repaint_chibi.sh all|status|check|choose ...|reroll ...`, which passes its arguments to
  `repaint.py`).
- Never `$py = ...` or `& $py ...`: that is PowerShell, and it does not survive into the next call.

Raw repaint folder: `E:/tmp/sprites-chibi` (the kit sets `SPRITE_RAW` itself). Never write to or delete
`E:/tmp/sprites-raw`.

1. **Branch.** `git fetch origin`, `git switch claude/cool-mayer-anbxg7`, `git pull --ff-only`. Then check that
   `scripts/sprites/repaint.py`, `scripts/sprites/godot_import.py` and `scripts/sprites/repaint_chibi.ps1` exist and that
   `repaint.py all --dry-run` runs; if not, the kit was never pushed: stop and tell Tyler. If the working tree has
   changes you did not make, stop and ask Tyler. Run `npm ci` if `package-lock.json` changed.

2. **Ready check.** Make sure ComfyUI is running on `http://127.0.0.1:8188` (if not, start it the way Tyler usually does,
   or ask him). Make sure no other GPU job runs (narration render, the old `queue_natives.sh`). Then run
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 -Check`. It names any missing
   ComfyUI node or model file (and its folder) and any missing Python package (Pillow, numpy, scipy: install a missing
   one with `"E:/ComfyUI/.venv/Scripts/python.exe" -m pip install <name>`, nothing else). Fix what it names first.

3. **Plan.** Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 -All -DryRun`
   and report the steps and job counts (expected by default: maps 0, bases 0, choose 67 animals (the shipped picture),
   frames 1,190, pack 67, godot 67; 1,190 GPU jobs. With `-Full`: maps 60, bases 268, frames 5,412; 5,740 GPU jobs). Then `-DryRun` alone writes `E:/tmp/sprites-chibi/prompts.txt`: read a sample of it: no place or land
   names, no lettering, no books, no quoted speech.

4. **Start the one-go run in its own window.** Your background tasks are stopped after a time limit, far shorter than
   this run, and stopping them on Windows leaves the Python queue running unseen. So never run it as your own background
   task. Start it detached, with 768 px frames to roughly halve the frame time (the `\$` keeps Git Bash from eating
   PowerShell's `$env`):

   ```bash
   powershell -NoProfile -Command "\$env:SPRITE_SIDE='768'; Start-Process powershell -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','scripts\sprites\repaint_chibi.ps1','-All' -WorkingDirectory 'E:\source\repos\Apps\Mathlings'"
   ```

   (Leave out `\$env:SPRITE_SIDE='768'; ` for full 1024 px frames.) It checks ComfyUI, copies each animal's shipped picture in
   as `base99`, draws its routine and signature frames, packs those two sequences into `public/sprites` (every shipped
   file stays) and imports them into `godot/assets` and `godot/data/sprites.json`. Estimate: one night (5-10 h at
   1024 px); with `-Full` one to two days at 1024 px, most of a day at 768 px.

   Then only watch it: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/sprites/repaint_chibi.ps1 -Status`
   (measured seconds a job and the time left) and `tail -n 20 E:/tmp/sprites-chibi/repaint.log`, every so often. If it
   stops on a failure, read the log and the failed rows
   (`powershell -NoProfile -Command "Import-Csv E:\tmp\sprites-chibi\manifest.csv | Where-Object status -eq failed"`;
   never open the live `manifest.csv` in Excel), fix the cause, and start it again the same way; it resumes where it
   stopped and skips everything finished. The log ends with `Next: open the Godot project once ...` when all steps ran.

   If a start is refused with "another repaint queue is running" and no queue window is open, an earlier queue is
   orphaned. Find it with
   `powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object CommandLine -match 'repaint\.py\s+(run|all)' | Select-Object ProcessId,CommandLine"`,
   tell Tyler, and stop it with `powershell -NoProfile -Command "Stop-Process -Id <id>"` only if it is not drawing for
   a queue he started himself.

5. **Look over the automatic base choices.** `-Status` lists them. Look at every bases contact sheet in
   `E:/tmp/sprites-chibi/sheets/` with your own eyes (open the PNGs) against the spec's `chibi_look`: colours, markings,
   props, whole body facing the viewer, the right anatomy (Inky has tentacles; Atlas no tail; fish and the whale no
   hands), a clean cut-out.
   - A good pick: keep it with `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/repaint.py choose <animal> <n>`
     (same number; nothing is redrawn).
   - A better candidate: `choose <animal> <other n>`. Its frames move to `v2/stale/` and are drawn again.
   - None good: `repaint.py reroll bases/<animal>`: four new pictures on new seeds, the choice voided, its frames retired.
   Then start the one-go run again (step 4): it redraws only what changed, packs and imports again.
   Tell Tyler what you kept, changed and re-rolled, one line each.

6. **Frames.** Check each animal's frames sheet
   (`"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/contact_sheet.py frames <animal>`) and the `RE-ROLL` lines the
   pack step wrote to `repaint.log`. Re-roll frames that change the animal's look, add lettering, lose a prop, are cut
   off or have a white remnant (`repaint.py reroll <animal>_<sequence>_<NN>`), then start the one-go run again.

7. **What the one-go run does not do.**
   - Add the 53 newly packed native ids to `DRAWN_NATIVES` in `game/characters/types.ts` (all 57 natives then), or
     `roster.test.ts` fails.
   - Land maps: drawn but left raw. For each land, choose a candidate on its maps sheet, set `painting` in
     `world/land-maps.json`, measure the stages again on a `contact_sheet.py grid` image, then
     `SPRITE_RAW=E:/tmp/sprites-chibi "E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/pack.py land <land>`, and
     run `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/godot_import.py` again so Godot gets the new map.
   - Jungle backgrounds: `pack.py world <scene> chibi_background_<scene>_<n>` and `pack.py masks <scene>`.
   - The Jungle journey map is last and optional (extend.py plus `worldmap/journey.ts` and `STILL` in `pack.py`).

8. **Godot 4.** Open the project once so it imports the new `.webp` files:
   `godot --headless --path godot --import` (or open `godot/project.godot` in Godot 4.7.2), then
   `bash godot/tools/verify.sh`. The copies in `godot/assets` (and their `.import` notes) and `godot/data/sprites.json` are tracked: commit them.

9. **Previews and spec.** `"E:/ComfyUI/.venv/Scripts/python.exe" scripts/sprites/preview.py animals` and
   `... preview.py lands`, then `npm run docs:chibi`. Look at a few previews.

10. **Test.** `npm run sprites:test`, `npm test`, `npm run check:fit`, `npm run verify`. All must pass. Then open the app
    (`npm run dev`) and look at the World map, every repainted land page (sideways and upright) and a play screen in each
    land. Re-baseline the e2e screenshots with `npm run e2e:update` only after looking at the new ones.

11. **Commit and push.** Small commits, so one bad piece can be reverted alone: one per few animals (their
    `public/sprites/<id>` folders), one per land map, one for `godot/data/sprites.json` with `DRAWN_NATIVES`, one for
    previews and the spec. Conventional messages, e.g. `art(chibi): repaint Coral Reef animals`. Do not commit anything
    under `E:/tmp`, `godot/assets`, `.env` files or ComfyUI output. End each commit message with the attribution lines
    your session's instructions give. Push to `origin claude/cool-mayer-anbxg7`. Never force-push.

12. **Report.** What was drawn, which automatic choices you kept or changed, what was re-rolled, measured render times
    (from `-Status`), test results, and what is left: any land map not chosen yet, and the Godot code that plays each
    animal's `routine` and `signature` (MA1-T66) if it is not merged yet.

---
