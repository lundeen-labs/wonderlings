# Godot UI Screens & Companion Controls

Control nodes and themes powering the Godot app shell, world map, region cards, activity screen, Pip companion, and grown-ups gate/settings.

## Inventory

- `main.gd`, `main.gd.uid` — Top-level UI router and two-zone autoplay verification driver.
- `world_map.gd`, `world_map.gd.uid` — Two-zone (`Jungle Trail` + `Canopy & Glade`) home screen backed by `LivingJungle`.
- `lands_page.gd`, `lands_page.gd.uid` — "All lands": a picture button for each of the 14 lands.
- `region_card.gd`, `region_card.gd.uid` — Legacy region progress card widget preserved for reference.
- `activity_screen.gd`, `activity_screen.gd.uid` — Hosts painted Jungle backdrops, boards, hint ladder, and celebration beats.
- `pip.gd`, `pip.gd.uid` — Animated Pip companion widget honoring reduced motion.
- `grown_ups.gd`, `grown_ups.gd.uid` — Parental gate and accessibility settings panel (including `play_motion`).
- `ui_theme.gd`, `ui_theme.gd.uid` — Accessible high-contrast theme builder in GDScript.

## Progress Log

### 2026-12-26
- Added the "All lands" button on the map, `lands_page.gd`, and `show_lands` / `show_land` in `main.gd` (`-- --lands --shot=<path>` pictures every land).

### 2026-12-10
- Replaced flat card row in `world_map.gd` with the unified 2.5D `LivingJungle` canvas (`Jungle Trail` + `Canopy & Glade`), added painted Jungle backdrops to `activity_screen.gd`, added `play_motion` toggle to `grown_ups.gd`, and captured both zones in `main.gd`.
- Added `godot/scripts/ui/README.md`.
