# Godot UI Screens & Controls

Control nodes and themes powering the Godot app shell, world map, region cards, activity screen, the place's own guide animal, and grown-ups gate/settings.

## Inventory

- `main.gd`, `main.gd.uid` — Top-level UI router; grows the whole window on a phone or an upright tablet (`UiTheme.fit_factor`) so no button falls under 56 CSS px; `-- --boards --shot=<path>` pictures every board kind and its hint; and two-zone autoplay verification driver (the autoplay marks the warm-up done so its shots show play); `-- --profiles --shot=<path>` pictures the picker and the grown-ups' children steps for fit checks.
- `world_map.gd`, `world_map.gd.uid` — Two-zone (`Jungle Trail` + `Canopy & Glade`) home screen backed by `LivingJungle`.
- `lands_page.gd`, `lands_page.gd.uid` — "All lands": a picture button for each of the 14 lands; 3 columns upright, 7 on a short sideways screen, scrolls when names need more room.
- `play_layout.gd`, `play_layout.gd.uid` — `PlayLayout`: the play screen's arrangement for the canvas shape ("wide", "narrow" upright: bubble under the back button, "short" sideways: words left, board and Done right).
- `region_card.gd`, `region_card.gd.uid` — Legacy region progress card widget preserved for reference.
- `activity_screen.gd`, `activity_screen.gd.uid` — Hosts painted Jungle backdrops, boards, hint ladder (miss 1 a nudge, miss 2 a similar question worked step by step, then the child's own again; `MissRules`), the silent warm-up (the same thank-you after any answer), the step 3 words before the first try (a worked example, the thinking line, a round offer), and celebration beats.
- `play_offers.gd`, `play_offers.gd.uid` — `PlayOffers`: the step 3 row beside Done: "Try an easier one" (the skill underneath), the practice-round offer with only the child's own last count and its count when it ends, and the words before the first try (worked example, thinking line read aloud for K-1 where the device has a voice).
- `place_guide.gd`, `place_guide.gd.uid` — The animal of the place being played (no companion), animated and honoring reduced motion.
- `animal_actor.gd`, `animal_actor.gd.uid` — `AnimalActor`: any animal's idle routine and signature action (painted frames or a chibi stand-in).
- `grown_ups.gd`, `grown_ups.gd.uid` — Parental gate, then the children (`ChildrenPanel`) and "Switch child", then the accessibility settings (including `play_motion`); scrolls, and grows on a phone (`UiTheme.tap_scale`).
- `children_panel.gd`, `children_panel.gd.uid` — `ChildrenPanel`: each child by name ("Child N" until named) with grade and "Change name", "Add a child" (name, then grade), and the one-time grade question for a child who already plays without one.
- `child_picker.gd`, `child_picker.gd.uid` — `ChildPicker`: "Who is playing?" at launch when the save holds 2+ children (each child's name, or "Child N" until named; no grades or progress); scrolls and grows on a phone.
- `ui_theme.gd`, `ui_theme.gd.uid` — Accessible high-contrast theme builder in GDScript; `tap_scale` / `make(k)` grow a screen on a phone so targets stay at least 56 CSS px.

## Progress Log

### 2026-12-27 (step 3)
- `activity_screen.gd` plays by the level and practice rules: warm-up questions, the worked twin on a second miss, the thinking line.

### 2026-12-27
- Child profiles (save v2): `child_picker.gd`, the picker at launch in `main.gd` when there are two or more children, and "Add a child" / "Switch child" in `grown_ups.gd`.

### 2026-12-26
- Added the "All lands" button on the map, `lands_page.gd`, and `show_lands` / `show_land` in `main.gd` (`-- --lands --shot=<path>` pictures every land).

### 2026-12-10
- Replaced flat card row in `world_map.gd` with the unified 2.5D `LivingJungle` canvas (`Jungle Trail` + `Canopy & Glade`), added painted Jungle backdrops to `activity_screen.gd`, added `play_motion` toggle to `grown_ups.gd`, and captured both zones in `main.gd`.
- Added `godot/scripts/ui/README.md`.
