extends GutTest
## AnimalActor (MA1-T66): every animal's idle routine and signature action from
## res://data/animals.json, painted frames from a sprites manifest when it lists the animal,
## the chibi stand-in and its motion sketch when it does not, and the beats under reduced motion.

const EMPTY_MANIFEST := {"version": 1, "animals": {}, "lands": {}}

var _animals: Dictionary


func before_all() -> void:
	_animals = AnimalActor.load_animals()


func before_each() -> void:
	Game.reset_for_tests()


func _actor(id: String, manifest = EMPTY_MANIFEST) -> AnimalActor:
	var a := AnimalActor.new()
	a.size = Vector2(120, 120)
	a.auto_routine = false
	a.setup(id, manifest)
	add_child_autofree(a)
	return a


func _fake_manifest(id: String) -> Dictionary:
	var seq := func(loop: bool) -> Dictionary:
		return {"frames": ["res://icon.svg", "res://icon.svg"], "fps": 12, "loop": loop}
	return {"version": 1, "lands": {}, "animals": {id: {
		"idle": seq.call(true), "routine": seq.call(false), "signature": seq.call(false),
	}}}


func test_loads_all_67_animals_with_known_motions() -> void:
	assert_eq(_animals.size(), 67, "animals.json holds every animal (npm run godot:data)")
	var unknown := []
	for id in _animals.keys():
		var a: Dictionary = _animals[id]
		for key in ["idle_routine", "signature"]:
			var r: Dictionary = a[key]
			assert_eq(r.steps.size(), r.beats.size(), "%s %s: one step per beat" % [id, key])
			assert_gt(float(r.length_s), 0.0, "%s %s has a length" % [id, key])
			for step in r.steps:
				if not (step.motion in AnimalActor.MOTIONS):
					unknown.append("%s motion %s" % [id, step.motion])
				if not (step.prop in AnimalActor.PROP_ACTIONS):
					unknown.append("%s prop %s" % [id, step.prop])
				if not (step.effect in AnimalActor.EFFECTS):
					unknown.append("%s effect %s" % [id, step.effect])
		assert_eq(a.idle_routine.every_s.size(), 2, "%s every_s is [min, max]" % id)
	assert_eq(unknown, [], "every step uses a motion, prop action and effect the actor plays")


func test_every_animal_builds_a_stand_in_without_painted_frames() -> void:
	for id in _animals.keys():
		var a := AnimalActor.new()
		a.setup(id, EMPTY_MANIFEST)
		assert_false(a.painted, "%s has no painted frames in an empty manifest" % id)
		assert_true(a.stand_in.visible, "%s is drawn as a stand-in" % id)
		assert_eq(a.data.name, _animals[id].name)
		a.free()


func test_the_shipped_manifest_is_readable_and_unlisted_animals_are_stand_ins() -> void:
	var manifest := AnimalActor.load_sprites()
	assert_eq(int(manifest.get("version", 0)), 1, "res://data/sprites.json is version 1")
	for id in _animals.keys():
		if not manifest.get("animals", {}).has(id):
			var a := AnimalActor.new()
			a.setup(id)
			assert_false(a.painted, "%s is not in sprites.json, so it is a stand-in" % id)
			a.free()


func test_painted_path_builds_sprite_frames_from_the_manifest() -> void:
	var a := _actor("beaker", _fake_manifest("beaker"))
	assert_true(a.painted, "a listed animal plays its painted frames")
	assert_false(a.stand_in.visible, "the stand-in is hidden")
	assert_not_null(a.sprite)
	var names := a.painted_sequences()
	for seq in ["idle", "routine", "signature"]:
		assert_has(names, seq)
		assert_eq(a.sprite.sprite_frames.get_frame_count(seq), 2)
	assert_true(a.sprite.sprite_frames.get_animation_loop("idle"))
	assert_false(a.sprite.sprite_frames.get_animation_loop("signature"))
	# Another animal in the same manifest is still a stand-in.
	var b := _actor("rhythm", _fake_manifest("beaker"))
	assert_false(b.painted)


func test_frames_that_cannot_load_fall_back_to_the_stand_in() -> void:
	var manifest := {"version": 1, "lands": {}, "animals": {"beaker": {
		"idle": {"frames": ["res://assets/animals/beaker/missing_01.webp"], "fps": 12, "loop": true}}}}
	var a := _actor("beaker", manifest)
	assert_false(a.painted, "missing files never leave the animal invisible")


func test_signature_emits_started_beats_and_finished() -> void:
	Game.reduced_motion = false
	var a := _actor("beaker")
	a.speed = 40.0
	watch_signals(a)
	var beats: Array = a.signature().beats
	assert_true(a.play_signature())
	assert_signal_emitted(a, "signature_started")
	assert_eq(a.state, "signature")
	assert_false(a.play_signature(), "a second tap does not restart it")
	await wait_for_signal(a.signature_finished, 2.0)
	assert_signal_emitted(a, "signature_finished")
	assert_signal_emit_count(a, "beat_changed", beats.size())
	for i in beats.size():
		assert_eq(get_signal_parameters(a, "beat_changed", i), [i, beats[i]])
	assert_eq(a.state, "idle")


func test_routine_plays_every_beat_and_moves_the_rig() -> void:
	Game.reduced_motion = false
	var a := _actor("beaker")
	a.speed = 4.0
	watch_signals(a)
	var rest := a.rig.position
	assert_true(a.play_routine())
	assert_signal_emitted(a, "routine_started")
	await wait_seconds(0.2)
	var moved := a.rig.position != rest or a.rig.rotation != 0.0 or a.rig.scale != Vector2.ONE
	assert_true(moved, "the motion sketch moves the stand-in")
	await wait_for_signal(a.routine_finished, 3.0)
	assert_signal_emit_count(a, "beat_changed", a.routine().beats.size())
	assert_eq(a.rig.position, rest, "back at rest after the routine")


func test_signature_interrupts_the_routine_but_not_the_reverse() -> void:
	var a := _actor("beaker")
	watch_signals(a)
	a.play_routine()
	assert_true(a.play_signature())
	assert_signal_emitted(a, "routine_finished", "the routine finishes when interrupted")
	assert_false(a.play_routine(), "the routine waits for the signature")
	assert_eq(a.state, "signature")


func test_reduced_motion_still_emits_every_beat_but_nothing_moves() -> void:
	Game.reduced_motion = true
	var a := _actor("beaker")
	a.speed = 40.0
	watch_signals(a)
	var rest := a.rig.position
	a.play_signature()
	await wait_seconds(0.02)
	assert_eq(a.rig.position, rest)
	assert_eq(a.rig.scale, Vector2.ONE)
	assert_eq(a.rig.rotation, 0.0)
	await wait_for_signal(a.signature_finished, 2.0)
	assert_signal_emit_count(a, "beat_changed", a.signature().beats.size())


func test_reduced_motion_holds_painted_frames_still() -> void:
	Game.calm_mode = true
	var a := _actor("beaker", _fake_manifest("beaker"))
	assert_false(a.sprite.is_playing(), "calm mode: the painted idle holds its first frame")
	Game.calm_mode = false
	Game.reduced_motion = false
	a.stop()
	assert_true(a.sprite.is_playing(), "with motion allowed the idle loop plays")
	a.play_signature()
	assert_eq(a.sprite.animation, &"signature")


func test_idle_scheduler_waits_within_every_s() -> void:
	var a := _actor("beaker")
	var every: Array = a.routine().every_s
	a.rng.seed = 2026
	var delays := []
	for i in 200:
		var d := a.next_idle_delay()
		assert_between(d, float(every[0]), float(every[1]))
		delays.append(d)
	a.rng.seed = 2026
	assert_eq(a.next_idle_delay(), delays[0], "the same seed gives the same wait")
	a.auto_routine = true
	a.schedule_idle()
	assert_between(a._idle_timer.wait_time, float(every[0]), float(every[1]))
	assert_false(a._idle_timer.is_stopped(), "the countdown runs while idle")


func test_idle_timer_plays_the_routine_by_itself() -> void:
	var a := _actor("beaker")
	a.auto_routine = true
	watch_signals(a)
	a._on_idle_timer()
	assert_signal_emitted(a, "routine_started")
	a.auto_routine = false
	a.stop()
	a._on_idle_timer()
	assert_signal_emit_count(a, "routine_started", 1, "no routine when auto_routine is off")


func test_tapping_the_animal_plays_its_signature() -> void:
	var a := _actor("beaker")
	watch_signals(a)
	var click := InputEventMouseButton.new()
	click.button_index = MOUSE_BUTTON_LEFT
	click.pressed = true
	a._gui_input(click)
	assert_signal_emitted(a, "signature_started")


func test_place_guide_plays_the_signature_in_the_celebration_beat() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.load_activity({"id": "make_ten:8", "type": "make_ten", "addend": 8, "skills": ["fluency.make_ten"]})
	await wait_process_frames(2)
	assert_not_null(s.guide.actor, "the place's animal has an actor")
	assert_eq(s.guide.actor.animal_id, "rhythm")
	watch_signals(s.guide.actor)
	for p in s.board.pieces:
		s.board.tap(p)
	s.submit()
	assert_eq(s.guide.mood, "cheer", "the mood reaction is kept")
	assert_signal_emitted(s.guide.actor, "signature_started")
	assert_false(s.guide.actor.auto_routine, "no idle routine during the celebration")


## Plays one routine beat by beat without waiting: each beat starts through _begin_beat, then every
## tween it made is stepped to the end of the beat. Returns the problems found.
func _step_through(a: AnimalActor, r: Dictionary, label: String) -> Array:
	var problems := []
	var d := 0.5
	var beats: Array = r.beats
	for i in beats.size():
		var step: Dictionary = r.steps[i]
		a._begin_beat(i, str(beats[i]), step, d)
		if a.rig.rotation != 0.0 or a.rig.scale != Vector2.ONE or a.rig.position != a._pivot():
			problems.append("%s beat %d (%s) did not start from rest" % [label, i, step.motion])
		if a.prop_node.visible and not (step.prop in ["none", "drop", "hide"]):
			if not is_equal_approx(a.prop_node.modulate.a, 1.0):
				problems.append("%s beat %d (%s) shows a see-through prop" % [label, i, step.prop])
			if step.prop != "appear" and a.prop_node.scale != Vector2.ONE:
				problems.append("%s beat %d (%s) shows a shrunken prop" % [label, i, step.prop])
		for t in a._moves.duplicate():
			if t != null and t.is_valid():
				t.custom_step(d + 0.01)
		if not is_equal_approx(a.rig.rotation, 0.0) or not a.rig.position.is_equal_approx(a._pivot()) \
				or not a.rig.scale.is_equal_approx(Vector2.ONE):
			problems.append("%s beat %d (%s) did not end at rest inside its beat" % [label, i, step.motion])
	return problems


func test_every_animal_s_beats_start_and_end_at_rest_with_a_whole_prop() -> void:
	Game.reduced_motion = false
	var problems := []
	for id in _animals.keys():
		var a := _actor(id)
		problems.append_array(_step_through(a, a.routine(), "%s routine" % id))
		a.stop()
		problems.append_array(_step_through(a, a.signature(), "%s signature" % id))
		a.stop()
	assert_eq(problems, [], "no motion bleeds into the next beat and a shown prop is whole")


func test_nova_s_flip_does_not_spin_backwards_in_the_next_beat() -> void:
	Game.reduced_motion = false
	var a := _actor("nova")
	assert_eq(a.routine().steps[0].motion, "flip", "nova's routine starts with a flip")
	a.speed = 2.0
	a.play_routine()
	var worst := 0.0
	while a.state == "routine":
		await wait_process_frames(1)
		if a.beat_index == 1:
			worst = maxf(worst, absf(a.rig.rotation))
	assert_between(worst, 0.0, PI / 2, "beat 1 (sway) turns only a little, never back from a full turn")


func test_a_prop_shown_after_drop_or_hide_is_whole_again() -> void:
	Game.reduced_motion = false
	for id in ["luna", "nell"]:
		var a := _actor(id)
		var sig: Dictionary = a.signature()
		assert_true(sig.steps[1].prop in ["drop", "hide"], "%s hides its prop in beat 1" % id)
		a._begin_beat(0, str(sig.beats[0]), sig.steps[0], 0.5)
		a._begin_beat(1, str(sig.beats[1]), sig.steps[1], 0.5)
		for t in a._moves.duplicate():
			if t != null and t.is_valid():
				t.custom_step(0.6)
		a._begin_beat(2, str(sig.beats[2]), sig.steps[2], 0.5)
		assert_true(a.prop_node.visible, "%s shows its prop again in beat 2" % id)
		assert_eq(a.prop_node.modulate.a, 1.0, "%s: the prop is not left faded out" % id)
		assert_eq(a.prop_node.scale, Vector2.ONE, "%s: the prop is not left shrunken" % id)


func test_a_click_on_the_place_guide_on_screen_plays_the_signature() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.load_activity({"id": "make_ten:8", "type": "make_ten", "addend": 8, "skills": ["fluency.make_ten"]})
	await wait_process_frames(2)
	var actor: AnimalActor = s.guide.actor
	watch_signals(actor)
	var at := actor.get_global_rect().get_center()
	for pressed in [true, false]:
		var click := InputEventMouseButton.new()
		click.button_index = MOUSE_BUTTON_LEFT
		click.pressed = pressed
		click.position = at
		click.global_position = at
		get_viewport().push_input(click, true)  # viewport coordinates, as the screen sees them
	await wait_process_frames(1)
	assert_signal_emitted(actor, "signature_started", "a click on the guide reaches its actor through the screen")
