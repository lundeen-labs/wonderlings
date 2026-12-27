extends GutTest
## The World's 14 moving lands: every file is there and loads, every animal stays on the
## screen on common tablet and phone shapes, a tap gets a hello, and calm mode holds it all still.

const VIEWS := [Vector2(1280, 800), Vector2(1280, 960), Vector2(1730, 800), Vector2(1422, 800)]


func before_each() -> void:
	Game.reset_for_tests()
	Game.reduced_motion = false


func _scene(id: String, view := Vector2(1280, 800)) -> LandScene:
	var s := LandScene.new().setup(id)
	add_child_autofree(s)
	s.set_anchors_preset(Control.PRESET_TOP_LEFT)
	s.size = view
	return s


func test_all_fourteen_lands_load() -> void:
	assert_eq(Lands.all().size(), 14)
	var motion := LandMotion.new()
	add_child_autofree(motion)
	for land: Dictionary in Lands.all():
		assert_true(motion.load_land(land.land_id), "%s loads" % land.land_id)
		assert_gt(motion.loops.size(), 0, "%s has something moving" % land.land_id)
		assert_not_null(Lands.thumb(land.land_id), "%s has a button picture" % land.land_id)


func test_every_guide_has_its_frames() -> void:
	for land: Dictionary in Lands.all():
		for place: Dictionary in land.places:
			for frame: String in ["idle_01", "blink_01", "mouth_B", "welcome_06"]:
				var path := "res://assets/sprites/%s/%s.webp" % [place.guide_id, frame]
				assert_true(ResourceLoader.exists(path), path)


func test_every_animal_stays_on_screen_above_the_bar() -> void:
	for land: Dictionary in Lands.all().slice(1):
		var s := _scene(land.land_id)
		assert_eq(s.stations.size(), land.places.size())
		for view: Vector2 in VIEWS:
			s.size = view
			s._layout()
			for id: String in s.stations:
				var st: JungleStation = s.stations[id]
				var feet := st.position + Vector2(st.size.x * 0.5, st.size.y * 0.94)
				var where := "%s in %s at %s" % [id, land.land_id, view]
				assert_between(feet.x, LandScene.GUIDE_PX * 0.5, view.x - LandScene.GUIDE_PX * 0.5, where)
				assert_between(feet.y, LandScene.GUIDE_PX, view.y - LandScene.BAR_PX + 0.5, where)


func test_a_tap_gets_a_hello_and_a_ring() -> void:
	var s := _scene("reef")
	watch_signals(s)
	s.stations["shell_beach"].pressed.emit()
	assert_signal_emitted_with_parameters(s, "place_pressed", ["shell_beach"])
	assert_string_contains(s.hello_label.text, "Shelly the Hermit Crab")
	assert_eq(s.stations["shell_beach"].rig.state, "welcome")
	assert_gt(s.motion._taps[0].w, 0.0, "a ring starts at the animal's feet")


func test_lands_move_and_calm_mode_holds_them_still() -> void:
	var s := _scene("sky")
	await wait_process_frames(3)
	assert_gt(s.motion.time_s, 0.0)
	Game.calm_mode = true
	await wait_process_frames(2)
	var held := s.motion.time_s
	await wait_process_frames(3)
	assert_eq(s.motion.time_s, held)


func test_jungle_trail_moves_and_canopy_keeps_its_own_shader() -> void:
	var lj := LivingJungle.new()
	lj.size = Vector2(1280, 800)
	add_child_autofree(lj)
	await wait_process_frames(2)
	assert_eq(lj._land.land_id, "jungle")
	assert_true(lj._land.visible)
	lj.emit_disturbance(0.5, 0.5)
	assert_almost_eq(lj._land._taps[0].x, 832.0, 0.5, "the ring lands where the finger did")
	lj.set_zone("canopy")
	assert_false(lj._land.visible)


func test_arrows_walk_round_every_land() -> void:
	var seen := {}
	var id := "jungle"
	for _i in 14:
		seen[id] = true
		id = Lands.neighbour(id, 1)
	assert_eq(seen.size(), 14)
	assert_eq(id, "jungle")


func test_leaving_a_land_frees_its_animals() -> void:
	var s := LandScene.new().setup("reef")
	add_child(s)
	assert_true(JungleCharacter._tex_cache.keys().any(func(k: String) -> bool: return "/shelly/" in k))
	s.free()
	assert_false(JungleCharacter._tex_cache.keys().any(func(k: String) -> bool: return "/shelly/" in k))
