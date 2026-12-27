# godot/test/fixtures

Real old Godot saves for `test_save_v2.gd`, written in the shapes shipped builds wrote. Tests copy them into a
throwaway folder; they never touch a real save.

- `save_v1_wonderlings.json` — exactly what v1 `save_game` wrote to `user://wonderlings_save.json`: mastery for 10 skills, two earned, the four flags.
- `save_v1_legacy_appdata.json` — the pre-rename save in the old project folder (`app_userdata/Mathlings/mathlings_save.json`), the fuller progress.
- `save_v1_legacy_user.json` — the nearly empty pre-rename save in the new folder (`user://mathlings_save.json`).
- `save_v1_unknown.json` — a v1 file a later build could write: a skill this build does not know (`geometry.future_shapes`) and an unknown top-level key (`pet_name`).
- `save_v2_step2.json` — a v2 save as the step 2 build wrote it (2026-12-27, before the level rules): two profiles with no `checks`, `subject_start` or `warmup_done`, one with mastered skills and no dates, one with a level text this build does not know (`9.9`) and an `extra` key.
