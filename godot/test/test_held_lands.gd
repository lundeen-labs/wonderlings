extends GutTest
## Held lands (Tyler, 2026-12-27): the lands a child has finished, by the web's rule (story/finished.ts). An
## open land counts once every live place's skills are held (mastered, earned or ever held); the six extras
## never count; the saved list only grows and keeps ids this build does not know; an old save gets its held
## lands from the progress it already has. Every save is written to a throwaway folder.

## The six extras' skills (web story/finished.ts EXTRA_SKILLS).
const EXTRAS := ["ready.turn_flip", "ready.day_night", "ready.moon_shapes", "ready.round_earth", "ready.shadows", "ready.sun_path"]

var _dir := ""


func before_each() -> void:
	Game.reset_for_tests()
	_dir = "user://test_held_lands_%d" % Time.get_ticks_usec()
	DirAccess.make_dir_recursive_absolute(_dir)


func after_each() -> void:
	var d := DirAccess.open(_dir)
	if d != null:
		for f in d.get_files():
			d.remove(f)
	DirAccess.remove_absolute(_dir)
	Game.reset_for_tests()


## Every skill of the Jungle's live places, each set to `p`.
func _jungle(p: float) -> Dictionary:
	var out := {}
	for place: Dictionary in Lands.find("jungle").places:
		if not bool(place.charted):
			for s in place.skills:
				out[s] = p
	return out


func test_the_export_carries_what_the_rule_reads() -> void:
	var jungle := Lands.find("jungle")
	assert_eq(str(jungle.status), "open")
	for land: Dictionary in Lands.all():
		for place: Dictionary in land.places:
			assert_true(place.has("skills") and place.has("charted"), place.place_id)
			for s in place.skills:
				assert_false(s in EXTRAS, "extras are left out: %s" % s)


func test_a_land_is_finished_when_every_live_place_is_held() -> void:
	var held := {}
	for s in _jungle(1.0).keys():
		held[s] = true
	assert_true("jungle" in Lands.finished(held))
	held.erase(held.keys()[0])
	assert_false("jungle" in Lands.finished(held))
	assert_eq(Lands.finished({}), [], "nothing held, nothing finished")


func test_held_after_only_adds_and_keeps_unknown_ids() -> void:
	assert_eq(Lands.held_after(["future_land"], ["jungle"]), ["future_land", "jungle"])
	assert_eq(Lands.held_after(["jungle"], ["jungle"]), ["jungle"])
	assert_eq(Lands.held_after(["jungle"], []), ["jungle"], "a land is never taken away")


func test_an_old_save_gets_its_held_lands_on_load() -> void:
	var path := _dir.path_join("w.json")
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify({"version": 1, "mastery": _jungle(0.99), "earned": []}))
	f.close()
	Game.load_from(path)
	assert_eq(Game.active_profile().held_lands, ["jungle"])


func test_a_slip_keeps_the_land_and_an_earned_skill_counts() -> void:
	var m := _jungle(0.99)
	var first: String = m.keys()[0]
	m[first] = 0.2
	Game.mastery = m
	assert_eq(Game.sync_held_lands(), [], "one skill not held yet")
	Game.earned = [first]
	assert_eq(Game.sync_held_lands(), ["jungle"], "an earned skill is held")
	Game.mastery = _jungle(0.1)
	Game.earned = []
	assert_eq(Game.sync_held_lands(), ["jungle"], "a held land stays held")


func test_a_check_ever_held_counts() -> void:
	var m := _jungle(0.99)
	var first: String = m.keys()[0]
	m[first] = 0.2
	Game.mastery = m
	SaveFile.profile_table(Game.active_profile(), "checks")[first] = {"stage": "check3", "ever_held": true}
	assert_eq(Game.sync_held_lands(), ["jungle"])


func test_held_lands_of_another_shape_move_into_extra() -> void:
	Game.active_profile()["held_lands"] = "later build"
	assert_eq(Game.sync_held_lands(), [])
	assert_eq(Game.active_profile().extra.held_lands, "later build", "never dropped")
