extends GutTest
## The Wonderlings rename keeps saves: Godot names user:// after config/name, so the old save
## (user://mathlings_save.json in app_userdata/Mathlings) is copied once to
## user://wonderlings_save.json. Every test works in a throwaway folder, never the real saves.

const SAVE := {"version": 1, "mastery": {"number_sense.count": 0.9}, "earned": ["number_sense.count"],
	"reduced_motion": true, "calm_mode": false, "bypass_locks": false}

var _dir := ""


func before_each() -> void:
	Game.reset_for_tests()
	_dir = "user://test_save_migration_%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(_dir)


func after_each() -> void:
	_remove(_dir)


func _remove(path: String) -> void:
	var d := DirAccess.open(path)
	if d == null:
		return
	for sub in d.get_directories():
		_remove(path.path_join(sub))
	for f in d.get_files():
		d.remove(f)
	DirAccess.remove_absolute(path)


func _write(path: String, text: String) -> void:
	DirAccess.make_dir_recursive_absolute(path.get_base_dir())
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(text)
	f.close()


func test_save_path_is_renamed_and_legacy_paths_cover_both_old_places() -> void:
	assert_eq(Game.SAVE_PATH, "user://wonderlings_save.json")
	var legacy := SaveFile.legacy_save_paths()
	assert_eq(legacy[0], "user://mathlings_save.json", "the old name in the new folder")
	assert_true(str(legacy[1]).ends_with("/Mathlings/mathlings_save.json"), "the old project's user folder")
	assert_eq(str(legacy[1]).get_base_dir().get_base_dir(), OS.get_user_data_dir().get_base_dir())


func test_copies_the_old_save_once_and_keeps_it() -> void:
	var new_path := _dir.path_join("wonderlings_save.json")
	var old_path := _dir.path_join("Mathlings/mathlings_save.json")
	_write(old_path, JSON.stringify(SAVE))
	assert_eq(SaveFile.migrate_legacy_save(new_path, [_dir.path_join("absent.json"), old_path]), [old_path])
	assert_true(FileAccess.file_exists(new_path))
	assert_true(FileAccess.file_exists(old_path), "the old save is never deleted")
	assert_eq(FileAccess.get_file_as_string(new_path), JSON.stringify(SAVE))
	# A second launch finds the new save and copies nothing over it.
	_write(old_path, JSON.stringify({"mastery": {}}))
	assert_eq(SaveFile.migrate_legacy_save(new_path, [old_path]), [])
	assert_eq(FileAccess.get_file_as_string(new_path), JSON.stringify(SAVE))


func test_broken_legacy_saves_are_skipped() -> void:
	var new_path := _dir.path_join("wonderlings_save.json")
	var broken := _dir.path_join("broken.json")
	var good := _dir.path_join("good.json")
	_write(broken, "not json")
	_write(good, JSON.stringify(SAVE))
	assert_eq(SaveFile.migrate_legacy_save(new_path, [broken, good]), [good])
	assert_eq(FileAccess.get_file_as_string(new_path), JSON.stringify(SAVE))


## Main's build was renamed on 2026-12-08 without moving the save, so it started a nearly empty
## user://mathlings_save.json in the new folder while the real progress stayed in the old one.
func test_two_legacy_saves_are_merged_and_the_fuller_progress_is_kept() -> void:
	var new_path := _dir.path_join("wonderlings_save.json")
	var near_empty := _dir.path_join("mathlings_save.json")
	var old_folder := _dir.path_join("Mathlings/mathlings_save.json")
	_write(near_empty, JSON.stringify({"version": 1, "mastery": {"number_sense.count": 0.3, "number_sense.compare": 0.2},
		"earned": [], "reduced_motion": false, "calm_mode": true, "bypass_locks": false}))
	_write(old_folder, JSON.stringify({"version": 1, "mastery": {"number_sense.count": 0.97, "fluency.make_ten": 0.8},
		"earned": ["number_sense.count"], "reduced_motion": true, "calm_mode": false, "bypass_locks": false}))
	assert_eq(SaveFile.migrate_legacy_save(new_path, [near_empty, old_folder]), [near_empty, old_folder])
	assert_true(FileAccess.file_exists(near_empty) and FileAccess.file_exists(old_folder), "both old saves are kept")
	Game.load_from(new_path)
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.97, 0.0001, "the higher mastery wins")
	assert_almost_eq(float(Game.mastery["number_sense.compare"]), 0.2, 0.0001, "a skill only the new save has")
	assert_almost_eq(float(Game.mastery["fluency.make_ten"]), 0.8, 0.0001, "a skill only the old save has")
	assert_eq(Game.earned, ["number_sense.count"])


func test_merge_takes_settings_from_the_newest_save() -> void:
	var older := {"data": {"mastery": {"a": 0.5}, "earned": ["a"], "calm_mode": false}, "time": 100}
	var newer := {"data": {"mastery": {"a": 0.4, "b": 0.1}, "earned": ["b", "a"], "calm_mode": true}, "time": 200}
	var merged := SaveFile.merge_saves([older, newer])
	assert_true(merged["calm_mode"], "settings come from the newest file")
	assert_eq(merged["mastery"], {"a": 0.5, "b": 0.1})
	assert_eq(merged["earned"], ["a", "b"])


func test_nothing_to_migrate_writes_nothing() -> void:
	var new_path := _dir.path_join("wonderlings_save.json")
	assert_eq(SaveFile.migrate_legacy_save(new_path, [_dir.path_join("none.json")]), [])
	assert_false(FileAccess.file_exists(new_path))


func test_migrated_save_loads_progress_and_settings() -> void:
	var new_path := _dir.path_join("wonderlings_save.json")
	var old_path := _dir.path_join("mathlings_save.json")
	_write(old_path, JSON.stringify(SAVE))
	SaveFile.migrate_legacy_save(new_path, [old_path])
	Game.reduced_motion = false
	Game.load_from(new_path)
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.9, 0.0001)
	assert_eq(Game.earned, ["number_sense.count"])
	assert_true(Game.reduced_motion)
