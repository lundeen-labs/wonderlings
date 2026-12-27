<#
.SYNOPSIS
  The chibi repaint on this PC: one resumable command (docs/product/chibi-repaint.md).

.DESCRIPTION
  Runs scripts/sprites/repaint.py with the ComfyUI venv's Python. Order: land maps and the Jungle's maps and backgrounds,
  then four base candidates per animal, then choosing bases, then the frames of every animal whose base is chosen.
  Every finished job is skipped, so it is safe to stop (Ctrl+C) and start again. It refuses to start while another
  sprite queue runs, and checks ComfyUI and its models before drawing anything.

  -All runs everything in one go (Tyler, 2026-12-26): check, maps, bases, an automatic base choice for every animal
  without one (the first finished candidate, listed by -Status for a look-over), frames, pack into public\sprites, and
  the Godot 4 import (godot\assets, godot\data\sprites.json). Land maps are drawn but left raw (their stages are
  measured by hand). Without -All, the queue stops for choosing bases by hand (or pass -AutoChoose), and nothing is
  written to public\sprites.

  By default the queue keeps the art the app already ships (every animal's base frames, every land map) and draws only
  what is missing: each shipped animal's idle routine and signature action, edited from its shipped picture. -Full
  repaints everything, shipped art included (the original plan: new maps, new bases, every sequence).

  Raw renders go to $env:SPRITE_RAW (default E:\tmp\sprites-chibi).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -All -DryRun   # every step and job count, no GPU
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -All           # everything in one go (resumable)
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1            # run (or resume) the queue
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -DryRun    # every prompt and path, no GPU
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Status    # progress and an ETA
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Check     # ComfyUI up, models there?
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Stages frames -Only beaker,rhythm
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Reroll bases/beaker/base2   # redraw on a new seed
  powershell -ExecutionPolicy Bypass -File scripts\sprites\repaint_chibi.ps1 -Choose beaker -Base 2

  -Stages and -Only take a comma list, both as `-Only beaker,rhythm` inside a PowerShell window and through -File.
#>
param(
  [switch]$All,
  [switch]$AutoChoose,
  [string]$PackOut = "",
  [switch]$DryRun,
  [switch]$Status,
  [switch]$Check,
  [switch]$Full,
  [string[]]$Stages = @("maps", "bases", "frames"),
  [string[]]$Only = @(),
  [string[]]$Reroll = @(),
  [string]$Choose = "",
  [int]$Base = -1,
  [int]$Limit = 0,
  [string]$Python = $env:COMFY_PYTHON,
  [string]$Raw = $env:SPRITE_RAW
)
# Continue, not Stop: in Windows PowerShell 5.1, Stop turns any line Python writes to stderr (a warning, the REFUSED
# message) into a terminating NativeCommandError when the output is redirected, and the exit codes below would be lost.
$ErrorActionPreference = "Continue"
# A list passed through -File arrives as one string ("a,b"); typed in a window it arrives as an array: accept both.
$Stages = @($Stages | ForEach-Object { $_ -split "[,\s]+" } | Where-Object { $_ })
$Only = @($Only | ForEach-Object { $_ -split "[,\s]+" } | Where-Object { $_ })
$Reroll = @($Reroll | ForEach-Object { $_ -split "[,\s]+" } | Where-Object { $_ })
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)  # scripts\sprites -> the repo root
if (-not $Python) { $Python = "E:\ComfyUI\.venv\Scripts\python.exe" }
if (-not $Raw) { $Raw = "E:\tmp\sprites-chibi" }
if (-not (Test-Path $Python)) {
  Write-Host "No Python at $Python. Pass -Python <path to the ComfyUI venv's python.exe> or set COMFY_PYTHON." -ForegroundColor Red
  exit 2
}

# One sprite queue at a time: two at once each ran at 40% speed (2026-11-02). repaint.py also holds a lock file.
$queue = -not ($DryRun -or $Status -or $Check -or $Reroll.Count -or $Choose)
if ($queue) {
  $others = Get-CimInstance Win32_Process |
    Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'repaint\.py\s+(run|all)|sprites[\\/]generate\.py|queue_natives\.sh' }
  if ($others) {
    Write-Host "REFUSED: another sprite queue is running:" -ForegroundColor Red
    $others | ForEach-Object { Write-Host ("  process {0}: {1}" -f $_.ProcessId, $_.CommandLine) }
    Write-Host "Stop it first (Stop-Process -Id <id>), or wait for it to finish."
    exit 3
  }
}

$argsList = @("scripts\sprites\repaint.py")
if ($Status) { $argsList += "status"; if ($Full) { $argsList += "--full" } }
elseif ($Check) { $argsList += "check" }
elseif ($Reroll.Count) { $argsList += @("reroll") + $Reroll }
elseif ($Choose) {
  if ($Base -lt 0) { Write-Host "-Choose needs -Base <n>, e.g. -Choose beaker -Base 2" -ForegroundColor Red; exit 2 }
  $argsList += @("choose", $Choose, "$Base")
}
elseif ($All) {
  $argsList += "all"
  if ($Only.Count) { $argsList += @("--only", ($Only -join ",")) }
  if ($PackOut) { $argsList += @("--pack-out", $PackOut) }
  if ($Full) { $argsList += "--full" }
  if ($DryRun) { $argsList += "--dry-run" }
}
else {
  $argsList += @("run", "--stages", ($Stages -join ","))
  if ($AutoChoose) { $argsList += "--auto-choose" }
  if ($Only.Count) { $argsList += @("--only", ($Only -join ",")) }
  if ($Limit -gt 0) { $argsList += @("--limit", "$Limit") }
  if ($Full) { $argsList += "--full" }
  if ($DryRun) { $argsList += "--dry-run" }
}

# SPRITE_RAW is set for the child only and restored after, so the old commands in this shell keep their own folder.
$saved = $env:SPRITE_RAW
$env:SPRITE_RAW = $Raw
$env:PYTHONIOENCODING = "utf-8"
Push-Location $repo
try {
  & $Python @argsList
  $code = $LASTEXITCODE
} finally {
  Pop-Location
  $env:SPRITE_RAW = $saved
}
if ($code -eq 0 -and $queue) {
  Write-Host "Log: $Raw\repaint.log   Manifest: $Raw\manifest.csv   Contact sheets: $Raw\sheets"
  if ($All) { Write-Host "Next: -Status lists the automatic base choices to look over; open the Godot project once to import the new sprites; npm test." }
}
exit $code
