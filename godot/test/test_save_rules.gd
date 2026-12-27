extends GutTest
## Step 3 keeps levels, checks and subject starts inside each v2 profile with no version bump: a profile
## from the step 2 build loads with every key kept and the new tables filled in, the tables round-trip
## through the file, and a table of another shape is never dropped. Temp files only, never real saves.

const FIX := "res://test/fixtures/"

var _dir := ""


func before_each() -> void:
	Game.reset_for_tests()
	_dir = "user://test_save_rules_%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(_dir)


func after_each() -> void:
	var d := DirAccess.open(_dir)
	if d != null:
		for f in d.get_files():
			d.remove(f)
		DirAccess.remove_absolute(_dir)
	Game.reset_for_tests()


func _copy_fixture(file_name: String) -> String:
	var to := _dir.path_join("wonderlings_save.json")
	var f := FileAccess.open(to, FileAccess.WRITE)
	f.store_string(FileAccess.get_file_as_string(FIX + file_name))
	f.close()
	return to


func test_a_step_2_profile_loads_with_every_key_and_the_new_tables() -> void:
	Game.load_from(_copy_fixture("save_v2_step2.json"))
	assert_eq(int(Game.save_root.version), SaveFile.SAVE_VERSION, "no version bump")
	var p := Game.active_profile()
	assert_eq(str(p.id), "child-2")
	assert_eq(p.extra, {"sticker": "star"}, "extra kept")
	assert_eq(str(p.levels["number_sense.count"].level), "9.9", "a level text this build does not know is kept")
	for key in ["checks", "subject_start", "warmup_done"]:
		assert_eq(typeof(p[key]), TYPE_DICTIONARY, "%s filled in" % key)
	var first: Dictionary = Game.profiles()[0]
	assert_almost_eq(float(first.mastery["number_sense.count"]), 0.97, 1e-9, "mastery kept")
	assert_eq(first.earned, ["number_sense.count", "number_sense.cardinality"], "earned kept")


func test_levels_checks_and_starts_round_trip() -> void:
	var path := _dir.path_join("w.json")
	SaveFile.profile_table(Game.active_profile(), "levels")["fluency.make_ten"] = {"level": "1.5", "set_at": 7, "peak": "2.0"}
	SaveFile.profile_table(Game.active_profile(), "checks")["fluency.make_ten"] = CheckRules.on_held("fluency.make_ten", 1000)
	SaveFile.profile_table(Game.active_profile(), "subject_start")["math"] = "1.0"
	SaveFile.profile_table(Game.active_profile(), "warmup_done")["math"] = true
	SaveFile.profile_attempts(Game.active_profile()).append({"id": "fact:2+3", "skills": ["fluency.add_within_20"],
		"correct": true, "ts": 1000, "kind": "practice"})
	assert_true(Game.save_to(path))
	Game.reset_for_tests()
	Game.load_from(path)
	var p := Game.active_profile()
	assert_eq(str(p.levels["fluency.make_ten"].peak), "2.0")
	assert_eq(str(p.checks["fluency.make_ten"].stage), "check3")
	assert_eq(int(p.checks["fluency.make_ten"].due_at), 1000 + 7 * 86400000)
	assert_eq(str(p.subject_start.math), "1.0")
	assert_true(bool(p.warmup_done.math))
	assert_eq(str(p.attempts[0].kind), "practice")


func test_a_table_of_another_shape_moves_into_extra_never_dropped() -> void:
	var p := SaveFile.new_profile("child-9", 0)
	p["checks"] = ["from", "a", "later", "build"]
	var table := SaveFile.profile_table(p, "checks")
	assert_eq(table, {})
	assert_eq(p.extra.checks, ["from", "a", "later", "build"])
	p["attempts"] = {"odd": true}
	assert_eq(SaveFile.profile_attempts(p), [])
	assert_eq(p.extra.attempts, {"odd": true})
