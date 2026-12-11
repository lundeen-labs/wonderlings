extends GutTest
## Screens: the activity flow (miss → hint above the board, the place's animal thinks;
## right → celebration beat with process praise, board inert, the animal cheers; advance → next
## item, mastery recorded with the first-try signal) and the world map locks.


func before_each() -> void:
	Game.reset_for_tests()


func test_activity_flow_miss_then_right() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.region_id = "number_meadow"
	s.load_activity({"id": "ten_frame_build:3", "type": "ten_frame_build", "target": 3, "frames": 1, "skills": ["number_sense.count"]})
	await wait_process_frames(2)
	assert_eq(s.bubble_label.text, "Ooh, bananas! Put 3 bananas in my basket!")
	assert_eq(s.guide.animal, "beaker", "Banana Grove's own animal asks, no companion")
	s.submit()  # nothing placed: a miss
	assert_true(s.hint_shown, "hint shows")
	assert_eq(s.guide.mood, "think")
	assert_false(s.celebrating)
	assert_true(s.hint_panel.get_index() < s.board_holder.get_index(), "hint sits above the board")
	for p in s.board.pieces.slice(0, 3):
		s.board.tap(p)
	s.submit()
	assert_true(s.celebrating)
	assert_true(s.overlay.visible)
	assert_eq(s.praise_title.text, "You worked it out!")
	assert_eq(s.praise_label.text, "You kept trying! You put in 3 bananas, one at a time!")
	assert_eq(s.guide.mood, "cheer")
	assert_false(s.board.interactive, "the board is inert through the beat")
	assert_lt(Game.mastery["number_sense.count"], Mastery.P_INIT, "miss-then-right recorded as a slip")
	var before: String = s.activity.id
	s.advance()
	assert_false(s.celebrating)
	assert_ne(s.activity.id, before, "the next item is a different one")


func test_first_try_celebration() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.load_activity({"id": "make_ten:8", "type": "make_ten", "addend": 8, "skills": ["fluency.make_ten"]})
	await wait_process_frames(2)
	assert_eq(s.guide.animal, "rhythm", "Lily Pond's own animal, from the activity's type")
	for p in s.board.pieces:
		s.board.tap(p)
	s.submit()
	assert_eq(s.praise_title.text, "Yes! You did it.")
	assert_eq(s.praise_label.text, "Hop, hop, hooray! 8 and 2 make 10!")
	assert_gt(Game.mastery["fluency.make_ten"], Mastery.P_INIT)


func test_place_animal_reacts_to_hands_not_correctness() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.load_activity({"id": "x", "type": "ten_frame_build", "target": 5, "frames": 1, "skills": ["number_sense.count"]})
	await wait_process_frames(2)
	s.board.tap(s.board.pieces[0])
	assert_eq(s.guide.mood, "munch")
	s.board.tap(s.board.pieces[0])
	assert_eq(s.guide.mood, "shrug")


func test_map_locks_explain_instead_of_dead_end() -> void:
	var m := WorldMap.new()
	m.size = Vector2(1280, 800)
	add_child_autofree(m)
	await wait_process_frames(2)
	watch_signals(m)
	m._on_card("fact_forest")
	assert_signal_not_emitted(m, "region_chosen")
	assert_eq(m.notice.text, "Lily Pond opens when you finish Banana Grove. Keep going!")
	m._on_card("number_meadow")
	assert_signal_emitted_with_parameters(m, "region_chosen", ["number_meadow"])
	assert_string_contains(str(m.cards["fact_forest"].get("accessibility_name")), "locked")
	var guides := m.find_children("*", "", true, false).filter(func(n): return n is PlaceGuide)
	assert_eq(guides.size(), 0, "no companion animal stands on the map")
