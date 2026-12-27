extends GutTest
## Save v2 (child profiles): every old save becomes profile 1 with nothing dropped, the v1 file is kept
## as .v1.json, both legacy files survive the move, and a newer build's save is never written over.
## Every test copies the fixtures into a throwaway folder, never the real saves.

const FIX := "res://test/fixtures/"

var _dir := ""


func before_each() -> void:
	Game.reset_for_tests()
	_dir = "user://test_save_v2_%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(_dir)


func after_each() -> void:
	_remove(_dir)
	Game.reset_for_tests()


func _remove(path: String) -> void:
	var d := DirAccess.open(path)
	if d == null:
		return
	for sub in d.get_directories():
		_remove(path.path_join(sub))
	for f in d.get_files():
		d.remove(f)
	DirAccess.remove_absolute(path)


func _copy_fixture(name: String, to: String) -> String:
	DirAccess.make_dir_recursive_absolute(to.get_base_dir())
	var f := FileAccess.open(to, FileAccess.WRITE)
	f.store_string(FileAccess.get_file_as_string(FIX + name))
	f.close()
	return to


func _read(path: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(path))


func test_v1_becomes_profile_1_with_every_mastery_key() -> void:
	var path := _copy_fixture("save_v1_unknown.json", _dir.path_join("wonderlings_save.json"))
	Game.load_from(path)
	var p := Game.active_profile()
	assert_eq(str(p.id), "child-1")
	assert_eq(Game.profiles().size(), 1)
	assert_almost_eq(float(p.mastery["geometry.future_shapes"]), 0.4, 0.0001, "the unknown skill is kept")
	assert_true("geometry.future_shapes" in p.earned, "an unknown earned id is kept")
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.9, 0.0001)
	assert_eq(Game.known_earned(), ["number_sense.count"], "only known ids are counted")


func test_unknown_top_level_key_goes_into_extra() -> void:
	Game.load_from(_copy_fixture("save_v1_unknown.json", _dir.path_join("w.json")))
	assert_eq(Game.active_profile().extra, {"pet_name": "Bolt"})


func test_the_v1_file_is_copied_once_as_v1_json_and_never_removed() -> void:
	var path := _copy_fixture("save_v1_wonderlings.json", _dir.path_join("wonderlings_save.json"))
	var original := FileAccess.get_file_as_string(path)
	Game.load_from(path)
	assert_true(Game.save_to(path))
	var backup := _dir.path_join("wonderlings_save.v1.json")
	assert_eq(FileAccess.get_file_as_string(backup), original, "the old file, byte for byte")
	assert_eq(int(_read(path).version), 2)
	Game.mastery["number_sense.count"] = 0.5
	assert_true(Game.save_to(path))
	assert_eq(FileAccess.get_file_as_string(backup), original, "a second save leaves the backup as it was")


func test_a_v2_unknown_top_level_key_stays_at_the_top_and_extra_is_untouched() -> void:
	var path := _dir.path_join("w.json")
	var root := SaveFile.migrate_v1({"mastery": {"number_sense.count": 0.3}})
	root["sync_token"] = "abc"
	root["extra"] = {"sync_token": "old"}
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify(root))
	f.close()
	Game.load_from(path)
	assert_true(Game.save_to(path))
	var back := _read(path)
	assert_eq(back.sync_token, "abc", "kept where it was")
	assert_eq(back.extra, {"sync_token": "old"}, "extra is not overwritten")


func test_a_truncated_save_is_copied_aside_before_the_next_save() -> void:
	var path := _dir.path_join("wonderlings_save.json")
	var root := SaveFile.migrate_v1({"mastery": {"number_sense.count": 0.9}})
	Game.save_root = root
	Game.add_profile()
	var whole := JSON.stringify(Game.save_root)
	var cut := whole.substr(0, whole.length() / 2)
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(cut)
	f.close()
	Game.reset_for_tests()
	Game.load_from(path)
	assert_true(Game.save_to(path), "the game goes on")
	var kept := Array(DirAccess.get_files_at(_dir)).filter(func(n: String) -> bool: return n.begins_with("wonderlings_save.broken-"))
	assert_eq(kept.size(), 1, "one copy of the unreadable file")
	assert_eq(FileAccess.get_file_as_string(_dir.path_join(kept[0])), cut, "byte for byte")


func test_saving_leaves_no_temporary_file_and_a_whole_save() -> void:
	var path := _dir.path_join("wonderlings_save.json")
	Game.mastery["number_sense.count"] = 0.4
	assert_true(Game.save_to(path))
	assert_true(Game.save_to(path), "a second save replaces the first")
	assert_false(FileAccess.file_exists(path + ".tmp"))
	assert_almost_eq(float(_read(path).profiles[0].mastery["number_sense.count"]), 0.4, 0.0001)


func test_a_save_after_load_keeps_unknown_keys() -> void:
	var path := _copy_fixture("save_v1_unknown.json", _dir.path_join("w.json"))
	Game.load_from(path)
	Game.mastery["number_sense.count"] = 1.0
	Game.save_to(path)
	var root := _read(path)
	var p: Dictionary = root.profiles[0]
	assert_almost_eq(float(p.mastery["geometry.future_shapes"]), 0.4, 0.0001)
	assert_almost_eq(float(p.mastery["number_sense.count"]), 1.0, 0.0001)
	assert_eq(p.extra, {"pet_name": "Bolt"})
	assert_true(p.settings.calm_mode == false and p.settings.play_motion == true)


func test_merge_saves_keeps_unknown_skills_and_the_highest_value() -> void:
	var a := {"data": {"mastery": {"x.future": 0.2, "number_sense.count": 0.9}, "earned": ["x.future"]}, "time": 1}
	var b := {"data": {"mastery": {"x.future": 0.6}, "earned": []}, "time": 2}
	var merged := SaveFile.merge_saves([a, b])
	assert_eq(merged.mastery, {"x.future": 0.6, "number_sense.count": 0.9})
	assert_eq(merged.earned, ["x.future"])


func test_both_legacy_files_merge_into_profile_1_and_both_stay() -> void:
	var save := _dir.path_join("wonderlings_save.json")
	var user_legacy := _copy_fixture("save_v1_legacy_user.json", _dir.path_join("mathlings_save.json"))
	var appdata_legacy := _copy_fixture("save_v1_legacy_appdata.json", _dir.path_join("Mathlings/mathlings_save.json"))
	assert_eq(SaveFile.migrate_legacy_save(save, [user_legacy, appdata_legacy]), [user_legacy, appdata_legacy])
	Game.load_from(save)
	assert_true(Game.save_to(save))
	assert_true(FileAccess.file_exists(user_legacy) and FileAccess.file_exists(appdata_legacy), "both legacy files are kept")
	assert_true(FileAccess.file_exists(_dir.path_join("wonderlings_save.v1.json")), "the merged v1 copy is kept too")
	var p: Dictionary = _read(save).profiles[0]
	assert_eq(str(p.id), "child-1")
	assert_almost_eq(float(p.mastery["number_sense.count"]), 0.97, 0.0001, "the higher mastery wins")
	assert_almost_eq(float(p.mastery["number_sense.compare"]), 0.2, 0.0001)
	assert_almost_eq(float(p.mastery["fluency.make_ten"]), 0.8, 0.0001)
	# A later launch finds the v2 save and copies nothing over it.
	assert_eq(SaveFile.migrate_legacy_save(save, [user_legacy, appdata_legacy]), [])
	assert_eq(int(_read(save).version), 2)


func test_a_newer_version_is_played_but_never_written() -> void:
	var path := _dir.path_join("w.json")
	var text := JSON.stringify({"version": 3, "profiles": [{"id": "child-1", "mastery": {"number_sense.count": 0.9}}], "new_thing": true})
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(text)
	f.close()
	Game.load_from(path)
	assert_true(Game.read_only)
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.9, 0.0001)
	assert_false(Game.save_to(path))
	assert_eq(FileAccess.get_file_as_string(path), text, "untouched")


func test_active_profile_falls_back_to_the_first() -> void:
	var path := _dir.path_join("w.json")
	var root := SaveFile.migrate_v1({"mastery": {"number_sense.count": 0.3}})
	root.active_profile = "child-9"
	root.erase("device")
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify(root))
	f.close()
	Game.load_from(path)
	assert_eq(str(Game.active_profile().id), "child-1")
	assert_eq(Game.save_root.device, {}, "a missing field is filled in")


func test_profiles_keep_their_own_progress() -> void:
	var path := _dir.path_join("w.json")
	Game.load_from(_copy_fixture("save_v1_wonderlings.json", path))
	var two := Game.add_profile()
	assert_eq(two, "child-2")
	assert_true(Game.switch_profile(two))
	assert_eq(Game.mastery, {}, "child 2 starts with nothing")
	Game.mastery["number_sense.count"] = 0.2
	assert_true(Game.switch_profile("child-1"))
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.97, 0.0001, "child 1's progress is untouched")
	assert_true(Game.calm_mode, "child 1's settings come back")
	assert_true(Game.switch_profile(two))
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.2, 0.0001)
	assert_false(Game.switch_profile("child-7"))


func test_the_picker_lists_each_child_and_switches() -> void:
	Game.add_profile()
	var picker := ChildPicker.new()
	add_child_autofree(picker)
	assert_eq(picker.buttons.size(), 2)
	assert_eq(picker.buttons[1].text, "Child 2")
	watch_signals(picker)
	picker.buttons[1].pressed.emit()
	assert_signal_emitted_with_parameters(picker, "chosen", ["child-2"])
	assert_eq(str(Game.active_profile().id), "child-2")


func test_a_child_added_in_the_grown_ups_area_is_asked_its_name_then_its_grade() -> void:
	var g := GrownUps.new()
	g.k = 1.0
	add_child_autofree(g)
	var c := g.children
	assert_false(c.name_row.visible or c.grade_row.visible, "no questions until Add a child")
	c.add_button.pressed.emit()
	assert_true(c.name_row.visible, "the name first")
	assert_false(c.grade_row.visible)
	assert_eq(Game.profiles().size(), 1, "pressing Add a child alone adds nobody")
	c.name_box.text = "Ana"
	c.submit_name()
	assert_true(c.grade_row.visible, "then the grade")
	assert_eq(Game.profiles().size(), 1, "nobody is added before a grade")
	var id := c.add_child_with_grade("3")
	assert_eq(Game.profiles().size(), 2)
	var added: Dictionary = Game.profiles().filter(func(p): return str(p.id) == id)[0]
	assert_eq(added.grade_picked, "3", "the new child has the grade picked")
	assert_eq(added.name, "Ana", "and the name typed")