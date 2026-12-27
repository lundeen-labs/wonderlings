extends GutTest
## Living 2.5D world engine: verifies Jungle Trail + Canopy & Glade zones,
## calm zero-motion-sickness shaders/rigs, independent AnimalAI behavior loops,
## foreground occlusion textures, one picture for each animal with smooth moves, and play_motion gating.


func before_each() -> void:
	Game.reset_for_tests()


func test_living_jungle_zones_shaders_and_foregrounds() -> void:
	var lj := LivingJungle.new()
	lj.size = Vector2(1280, 800)
	add_child_autofree(lj)
	await wait_process_frames(2)
	assert_eq(lj.zone, "trail")
	assert_eq(lj.active_stations.size(), 4, "Jungle Trail hosts 4 stations")
	for id in ["number_meadow", "fact_forest", "place_valley", "balance_bay"]:
		assert_true(lj.cards.has(id), "trail missing %s" % id)
	assert_not_null(lj._backdrop.material, "LivingEnvironment shader attached")
	assert_not_null(lj._foreground.texture, "Trail 2.5D foreground rim loaded")

	lj.set_zone("canopy")
	await wait_process_frames(2)
	assert_eq(lj.zone, "canopy")
	assert_eq(lj.active_stations.size(), 3, "Canopy & Glade hosts 3 stations")
	for id in ["jaguar_rocks", "toucan_treetops", "hammock_hollow"]:
		assert_true(lj.cards.has(id), "canopy missing %s" % id)
	assert_not_null(lj._foreground.texture, "Canopy 2.5D foreground rim loaded")


func test_an_animal_breathes_and_blinks_with_its_feet_still() -> void:
	Game.play_motion = true
	var rig := JungleCharacter.new().setup("beaker", 136.0, Color.GREEN)
	add_child_autofree(rig)
	rig.ai.cooldown_s = INF
	var blinked := false
	for _i in 200:
		rig.step_animation(0.03, 0.0, 0.0, false)
		assert_eq(rig._sprite.position, Vector2.ZERO)
		assert_eq(rig._sprite.rotation, 0.0)
		assert_eq(rig._sprite.scale.x, 1.0)
		assert_between(rig._sprite.scale.y, 1.0, 1.0 + AnimalMoves.BREATH)
		blinked = blinked or rig.current_frame_name == JungleCharacter.SHUT
	assert_true(blinked)
	rig.step_animation(0.2, 0.0, 0.0, true)
	assert_eq(rig._sprite.scale, Vector2.ONE, "calm mode holds the pose")
	assert_eq(rig.current_frame_name, JungleCharacter.STILL)


func test_a_tap_or_an_idle_action_never_changes_the_picture() -> void:
	var rig := JungleCharacter.new().setup("leo", 136.0, Color.GREEN)
	add_child_autofree(rig)
	for move: String in AnimalMoves.SECONDS:
		rig.play_state(move)
		var moved := false
		while rig.state == move:
			rig.step_animation(1.0 / 60.0, 0.0, 0.0, false)
			assert_has([JungleCharacter.STILL, JungleCharacter.SHUT], rig.current_frame_name)
			moved = moved or rig._sprite.rotation != 0.0 or rig._sprite.scale.x != 1.0
		assert_true(moved, "%s is a movement you can see" % move)


func test_every_move_is_smooth_and_ends_where_it_began() -> void:
	for animal: String in ["leo", "zen"]:
		for move: String in AnimalMoves.SECONDS:
			var steps := int(AnimalMoves.SECONDS[move] * 60.0)
			var before := AnimalMoves.pose(move, 0.0, animal)
			for i in range(1, steps + 2):
				var now := AnimalMoves.pose(move, float(i) / steps, animal)
				# At 60 pictures a second no step is more than 5 px of a 136 px animal
				assert_lt(absf(now.lift - before.lift), 0.036, move)
				assert_lt(absf(now.lean - before.lean), 0.02, move)
				assert_lt(absf(now.stretch - before.stretch), 0.02, move)
				before = now
			assert_eq(before, {"lift": 0.0, "lean": 0.0, "stretch": 0.0})
	assert_eq(AnimalMoves.pose("welcome", 0.28, "zen").lift, 0.0, "a sloth in a hammock does not hop")


func test_intermittent_breeze_rests_at_zero_then_swells_softly() -> void:
	Game.reduced_motion = false
	Game.calm_mode = false
	Game.play_motion = true

	var lj := LivingJungle.new()
	lj.size = Vector2(1280, 800)
	add_child_autofree(lj)
	await wait_process_frames(2)

	var calm_steps := 0
	var peak := 0.0
	for _i in 176:
		lj.step_motion(0.1)
		if lj._wind_gust == 0.0:
			calm_steps += 1
		peak = maxf(peak, lj._wind_gust)
	assert_gt(calm_steps, 115, "ambient wind rests at 0.0 for most of the 17.6 s cycle")
	assert_almost_eq(peak, 0.45, 0.02, "breeze swells smoothly to gentle peak")

	# Tap gust impulse is damped, capped at 0.65, and decays back toward 0.0
	for _j in 6:
		lj.emit_disturbance(0.5, 0.5)
	assert_almost_eq(lj._tap_gust, 0.65, 0.01, "tap gust capped at 0.65")
	for _k in 60:
		lj.step_motion(0.1)
	assert_eq(lj._tap_gust, 0.0, "tap gust decays cleanly to 0.0")


func test_animal_ai_runs_independent_autonomous_loops_and_acknowledges_player() -> void:
	var ai_a := AnimalAI.new("beaker")
	var ai_b := AnimalAI.new("zen")
	assert_ne(ai_a.cooldown_s, ai_b.cooldown_s, "independent staggered startup clocks")

	var actions_seen := []
	for _i in 180:
		var a := ai_a.step(0.25, true, false)
		if a != "":
			actions_seen.append(a)
	assert_gt(actions_seen.size(), 3, "animal runs multiple autonomous actions over time")

	# Still mode blocks autonomous actions completely
	assert_eq(ai_a.step(5.0, true, true), "")

	# Player interaction immediately returns greeting and keeps palette/zen prop-free
	assert_eq(ai_a.acknowledge_player(), "welcome")
	assert_eq(ai_b.acknowledge_player(), "gesture")


func test_play_motion_overrides_os_reduced_motion_unless_in_app_disabled() -> void:
	Game.reduced_motion = false
	Game.calm_mode = false
	Game.play_motion = true
	assert_true(Game.motion_allowed(), "live animations allowed by default when play_motion=true")
	Game.reduced_motion = true
	assert_false(Game.motion_allowed(), "in-app reduced_motion still stops motion")
	Game.reduced_motion = false
	Game.calm_mode = true
	assert_false(Game.motion_allowed(), "calm_mode stops motion")
