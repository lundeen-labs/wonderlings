extends GutTest
## The step 3 rules wired into Godot's play (rules/play_book.gd, game.gd, ui/activity_screen.gd): the warm-up,
## levels per skill in the profile with their peaks, the check schedule keeping old mastery, the 1-in-5 review
## and thinking shares, and the miss ladder's worked twin. No real save is touched (Game.persist is false).

const DAY := 86400000
const T0 := 1_800_000_000_000


func before_each() -> void:
	Game.reset_for_tests()
	Game.clock_ms = T0


func after_each() -> void:
	Game.reset_for_tests()


func _skip_warmup() -> void:
	SaveFile.profile_table(Game.active_profile(), "warmup_done")["math"] = true


func test_a_new_child_warms_up_then_starts_one_notch_below() -> void:
	Game.active_profile()["grade_picked"] = "2"
	var asked := []
	for i in 6:
		var a := Game.next_activity("number_meadow")
		assert_eq(Game.served().kind, "warmup", "question %d is a warm-up question" % (i + 1))
		asked.append(a.id)
		Game.record(a, true)
	var p := Game.active_profile()
	assert_true(bool(p.warmup_done.math))
	# 2nd grade starts at 1.5; right answers climb no higher than 2.0, half a grade above the hardest
	# warm-up questions (1.5); play starts one notch below
	assert_eq(str(p.subject_start.math), "1.5")
	assert_eq(p.attempts.size(), 6)
	assert_true(p.attempts.all(func(x): return x.kind == "warmup"))
	assert_eq(Game.earned, [], "the warm-up earns nothing")
	for s in Game.mastery.keys():
		assert_lt(float(Game.mastery[s]), Skills.MASTERY_THRESHOLD, "%s is not marked held" % s)
	for s in p.checks.keys():
		assert_eq(str(p.checks[s].stage), "probably", "%s gets one spot question" % s)
		assert_almost_eq(float(Game.mastery[s]), Rules.real("PROBABLY_KNOWN_PKNOWN"), 1e-9)
	assert_ne(Game.next_activity("number_meadow"), {}, "play goes on")
	assert_ne(Game.served().kind, "warmup", "and the warm-up does not come back")


func test_the_warm_up_staircase_matches_the_rules() -> void:
	var run := WarmupRun.new("1")
	var expected := WarmupRules.capped_warmup_start("1", [0, 1, 2, 3])
	assert_eq(int(expected.ceiling), 4, "the warm-up stops at 2.0, half a grade above its 1.5 questions")
	for right in [true, false, true, true, false, true]:
		var item := run.next_item()
		assert_false(item.is_empty())
		run.answer(item, right, T0)
		expected = WarmupRules.warmup_step(expected, right)
		assert_eq(run.state, expected)
	assert_true(run.done())
	assert_true(run.next_item().is_empty())


func test_a_child_with_progress_is_never_warmed_up() -> void:
	Game.mastery["number_sense.count"] = 0.5
	Game.next_activity("number_meadow")
	assert_ne(Game.served().kind, "warmup")


func test_the_warm_up_never_says_right_or_wrong() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	await wait_process_frames(2)
	s.start("number_meadow")
	assert_eq(Game.served().kind, "warmup")
	s.submit()  # nothing placed: wrong
	assert_false(s.celebrating, "no celebration")
	assert_eq(s.misses, 0, "no miss counted, no hint ladder")
	assert_eq(s.hint_label.text, WarmupRun.ack(0))
	s.submit()  # wrong again: the same kind of thank-you, never a hint
	assert_eq(s.hint_label.text, WarmupRun.ack(1))


func test_a_saved_mastered_skill_gets_its_first_check_and_keeps_its_mastery() -> void:
	_skip_warmup()
	Game.mastery["number_sense.count"] = 0.97
	Game.earned = ["number_sense.count"]
	Game.next_activity("number_meadow")
	var row: Dictionary = Game.active_profile().checks["number_sense.count"]
	assert_eq(str(row.stage), "check3")
	assert_eq(int(row.due_at), T0, "a Godot save held no dates: due at the first load")
	assert_eq(str(row.from), "legacy")
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.97, 1e-9, "mastery kept")


func test_a_due_check_waits_for_the_second_question_and_comes_at_most_once_in_five() -> void:
	_skip_warmup()
	Game.mastery["number_sense.count"] = 0.97
	var kinds := []
	for i in 10:
		var a := Game.next_activity("number_meadow")
		kinds.append(Game.served().kind)
		Game.record(a, true)
	assert_ne(kinds[0], "check", "the place opens on its own board")
	assert_true("check" in kinds, "the due check is asked")
	for i in kinds.size():
		if kinds[i] == "check":
			for j in range(maxi(0, i - 4), i):
				assert_ne(kinds[j], "check", "at most one check in any 5")


func test_a_finished_place_keeps_checks_to_one_in_five_with_stretch_practice_between() -> void:
	_skip_warmup()
	for s in ["number_sense.count", "number_sense.one_more_less", "number_sense.cardinality"]:
		Game.mastery[s] = 0.99
	var kinds := []
	for i in 12:
		var a := Game.next_activity("number_meadow")
		assert_false(a.is_empty(), "a finished place still plays")
		kinds.append(Game.served().kind)
		Game.record(a, true)
	assert_true("check" in kinds, "the due checks are asked")
	for i in kinds.size():
		if kinds[i] == "check":
			for j in range(maxi(0, i - 4), i):
				assert_ne(kinds[j], "check", "at most one check in any 5, even with nothing new to learn")


func test_checks_move_by_the_schedule_and_a_failed_check_keeps_rewards() -> void:
	_skip_warmup()
	Game.mastery["number_sense.count"] = 0.97
	Game.earned = ["number_sense.count"]
	Game.next_activity("number_meadow")
	var book: PlayBook = Game.book
	var item := {"id": "ten_frame_build:2", "type": "ten_frame_build", "target": 2, "frames": 1, "skills": ["number_sense.count"]}
	book.current = {"item": item, "kind": "check"}
	Game.record(item, false)
	book.current = {"item": item, "kind": "check"}
	Game.record(item, false)
	var row: Dictionary = Game.active_profile().checks["number_sense.count"]
	assert_eq(str(row.stage), "learning", "two wrong end the 3-question check")
	assert_true(bool(row.ever_held), "later skills stay open")
	assert_lt(float(Game.mastery["number_sense.count"]), Skills.MASTERY_THRESHOLD, "learned again")
	assert_eq(Game.earned, ["number_sense.count"], "the Wonderling stays")


func test_right_work_that_uses_a_due_skill_counts_as_its_check() -> void:
	_skip_warmup()
	Game.mastery["number_sense.count"] = 0.97
	Game.next_activity("number_meadow")  # the count check is due now
	var book: PlayBook = Game.book
	var a := {"id": "ten_frame_build:7", "type": "ten_frame_build", "target": 7, "frames": 1, "skills": ["number_sense.cardinality"]}
	book.current = {"item": a, "kind": "practice"}
	Game.record(a, true)  # cardinality builds on count
	assert_eq(int(Game.active_profile().checks["number_sense.count"].right), 1, "one right check answer")
	book.current = {"item": a, "kind": "practice"}
	Game.record(a, false)
	assert_eq(int(Game.active_profile().checks["number_sense.count"].wrong), 0, "a miss there is not held against it")


func test_reaching_step_one_starts_the_7_day_check() -> void:
	_skip_warmup()
	Game.mastery["fluency.make_ten"] = 0.94
	for id in ["make_ten:1", "make_ten:2", "make_ten:3"]:  # three different rights already, none hard
		SaveFile.profile_attempts(Game.active_profile()).append({"id": id, "skills": ["fluency.make_ten"], "correct": true, "ts": T0 - 1, "kind": "practice"})
	Game.record({"id": "make_ten:7", "type": "make_ten", "addend": 7, "skills": ["fluency.make_ten"]}, true)  # the fourth, from the hardest third
	var row: Dictionary = Game.active_profile().checks["fluency.make_ten"]
	assert_eq(str(row.stage), "check3")
	assert_eq(int(row.due_at), T0 + 7 * DAY)


func test_levels_move_per_skill_and_a_drop_keeps_the_peak() -> void:
	_skip_warmup()
	Game.active_profile()["grade_picked"] = "1"  # play starts at K.5
	Game.next_activity("number_meadow")
	var book: PlayBook = Game.book
	assert_eq(LevelRules.level_text(book.target()), "K.5")
	for n in 8:
		var a := {"id": "ten_frame_build:%d" % (n + 1), "type": "ten_frame_build", "target": n + 1, "frames": 1, "skills": ["number_sense.count"]}
		book.current = {"item": a, "kind": "practice"}
		Game.record(a, true)
	var levels: Dictionary = Game.active_profile().levels
	assert_eq(str(levels["number_sense.count"].level), "1.0", "8 right move up half a grade")
	assert_true(book.level_up)
	for id in ["ten_frame_build:9", "ten_frame_build:10"]:
		var a := {"id": id, "type": "ten_frame_build", "target": 9, "frames": 1, "skills": ["number_sense.count"]}
		book.current = {"item": a, "kind": "practice"}
		Game.record(a, false)
	assert_eq(str(levels["number_sense.count"].level), "K.5", "two different misses move down")
	assert_eq(str(levels["number_sense.count"].peak), "1.0", "the peak is what a land shows")
	assert_false(book.level_up, "a drop is never reported")
	assert_eq(LevelRules.shown_level(levels["number_sense.count"]), "1.0")


func _count_item(n: int) -> Dictionary:
	return {"id": "ten_frame_build:%d" % n, "type": "ten_frame_build", "target": n, "frames": 1, "skills": ["number_sense.count"]}


func _answer(book: PlayBook, a: Dictionary, right: bool, now: int) -> void:
	book.current = {"item": a, "kind": "practice"}
	book.record(a, right, now)


func test_the_level_window_carries_over_between_visits_and_climbing_back_is_not_a_level_up() -> void:
	_skip_warmup()
	var p := Game.active_profile()
	p["grade_picked"] = "1"  # play starts at K.5
	var first := PlayBook.open(p, Game.mastery, "number_meadow", T0)
	for n in 5:
		_answer(first, _count_item(n + 1), true, T0 + n)
	assert_false(p.levels.has("number_sense.count"), "5 right do not move a level")
	var second := PlayBook.open(p, Game.mastery, "number_meadow", T0 + DAY)
	for n in 3:
		_answer(second, _count_item(n + 6), true, T0 + DAY + n)
	assert_eq(str(p.levels["number_sense.count"].level), "1.0", "the next visit's 3 right complete the 8")
	assert_true(second.level_up)
	p.levels["number_sense.count"] = {"level": "K.5", "set_at": T0 + DAY + 9, "peak": "1.0", "later": 1}
	var third := PlayBook.open(p, Game.mastery, "number_meadow", T0 + 2 * DAY)
	for n in 8:
		_answer(third, _count_item(n + 1), true, T0 + 2 * DAY + n)
	assert_eq(str(p.levels["number_sense.count"].level), "1.0")
	assert_false(third.level_up, "climbing back to a level already reached is never reported")
	assert_eq(int(p.levels["number_sense.count"].later), 1, "the row's other fields are kept")


func test_step_one_needs_four_different_rights_one_hard_and_a_failed_check_needs_fresh_ones() -> void:
	_skip_warmup()
	Game.mastery["fluency.make_ten"] = 0.94
	var easy := {"id": "make_ten:1", "type": "make_ten", "addend": 1, "skills": ["fluency.make_ten"]}
	Game.record(easy, true)
	assert_lt(float(Game.mastery["fluency.make_ten"]), Skills.MASTERY_THRESHOLD, "one easy question is no range")
	assert_false(Game.active_profile().checks.has("fluency.make_ten"), "and starts no check")
	var p := Game.active_profile()
	p.checks["fluency.make_ten"] = {"skill": "fluency.make_ten", "stage": "check3", "due_at": T0, "right": 0, "wrong": 1, "ever_held": true}
	Game.mastery["fluency.make_ten"] = 0.99
	var book := PlayBook.open(p, Game.mastery, "fact_forest", T0)
	var hard := {"id": "make_ten:8", "type": "make_ten", "addend": 8, "skills": ["fluency.make_ten"]}
	book.current = {"item": hard, "kind": "check"}
	book.record(hard, false, T0)
	assert_eq(str(p.checks["fluency.make_ten"].stage), "learning", "the second miss fails the check")
	assert_eq(int(p.checks["fluency.make_ten"].failed_at), T0)
	for id in ["make_ten:2", "make_ten:3", "make_ten:9"]:
		var a := {"id": id, "type": "make_ten", "addend": int(id.split(":")[1]), "skills": ["fluency.make_ten"]}
		book.current = {"item": a, "kind": "practice"}
		book.record(a, true, T0 + 1)
	assert_lt(float(Game.mastery["fluency.make_ten"]), Skills.MASTERY_THRESHOLD, "three fresh rights are not yet step one")
	assert_eq(str(p.checks["fluency.make_ten"].stage), "learning")


func test_a_failed_check_keeps_the_place_s_stars() -> void:
	_skip_warmup()
	Game.mastery["number_sense.count"] = 0.94  # just failed its check
	Game.active_profile().checks["number_sense.count"] = {"skill": "number_sense.count", "stage": "learning",
		"due_at": null, "right": 0, "wrong": 0, "ever_held": true, "failed_at": T0}
	assert_eq(Skills.region_progress("number_meadow", Game.mastery), 0, "held now: none")
	assert_eq(Skills.region_progress("number_meadow", Game.mastery, Game.ever_held()), 1, "the star stays")


func test_a_level_this_build_cannot_read_is_left_as_it_is() -> void:
	_skip_warmup()
	var p := Game.active_profile()
	p["levels"] = {"number_sense.count": {"level": "9.9", "set_at": 11, "peak": "9.9"}}
	var book := PlayBook.open(p, Game.mastery, "number_meadow", T0)
	_answer(book, _count_item(1), false, T0)
	_answer(book, _count_item(2), false, T0 + 1)
	assert_eq(p.levels["number_sense.count"], {"level": "9.9", "set_at": 11, "peak": "9.9"})


func test_thinking_answers_never_move_the_level_and_still_count_as_practice() -> void:
	_skip_warmup()
	Game.next_activity("number_meadow")
	var book: PlayBook = Game.book
	var before := Mastery.p_known(Game.mastery, "number_sense.count")
	var a := {"id": "ten_frame_build:4", "type": "ten_frame_build", "target": 4, "frames": 1, "skills": ["number_sense.count"]}
	for right in [false, false, true, false]:
		book.current = {"item": a, "kind": "thinking", "thinking": {}}
		Game.record(a, right)
	assert_lt(float(Game.mastery["number_sense.count"]), before, "the board answers still teach the engine")
	assert_eq(Game.active_profile().levels, {}, "the level never moves")
	assert_eq(Game.active_profile().attempts.size(), 4, "logged as kind thinking")


func test_about_one_practice_question_in_five_is_a_thinking_one() -> void:
	_skip_warmup()
	var kinds := []
	for i in 30:
		var a := Game.next_activity("number_meadow")
		assert_false(a.is_empty(), "question %d" % (i + 1))
		if a.is_empty():
			break
		if Game.served().kind != "twin":  # a new skill's worked rounds come first and are not practice questions
			kinds.append(Game.served().kind)
		if Game.served().kind == "thinking":
			assert_string_starts_with(str(Game.served().thinking.line), ThinkRules.THINK_NAMES[Game.served().thinking.step])
		Game.record(a, i % 3 != 2)  # some misses keep the place unfinished (stretch play past mastery carries no thinking)
	assert_gte(kinds.find("thinking"), 4, "not before the 5th practice question (one with no grade row waits for the next)")
	assert_gt(kinds.count("thinking"), 1, "and again later (a question with no grade row waits for the next)")
	var last := -1
	for i in kinds.size():
		if kinds[i] == "thinking":
			if last >= 0:
				assert_gt(i - last, 4, "never closer than every 5th")
			last = i


func test_a_second_miss_works_a_similar_question_then_back() -> void:
	_skip_warmup()
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.region_id = "number_meadow"
	var item := {"id": "ten_frame_build:3", "type": "ten_frame_build", "target": 3, "frames": 1, "skills": ["number_sense.count"]}
	s.load_activity(item)
	await wait_process_frames(2)
	s.submit()
	assert_false(s.hint_label.text.begins_with(Worked.LEAD), "miss 1 is a nudge")
	s.submit()
	assert_true(s.hint_label.text.begins_with(Worked.LEAD), "miss 2 works a similar question")
	var twin := Content.near_twin(item)
	assert_ne(twin.id, item.id)
	assert_eq(twin.type, item.type)
	assert_eq(twin.skills, item.skills)
	assert_string_contains(s.hint_label.text, Worked.steps(twin))
	assert_eq(s.activity.id, item.id, "then back to the child's own question")
	s.submit()
	assert_false(s.hint_label.text.begins_with(Worked.LEAD), "miss 3 is the narrowed hint")


func test_every_godot_item_has_a_worked_text_and_a_twin_where_its_ladder_has_one() -> void:
	for item in Content.all_items():
		assert_ne(Worked.steps(item), "", "%s can be worked" % item.id)
		var twin := Content.near_twin(item)
		if not twin.is_empty():
			assert_ne(twin.id, item.id)
			assert_eq(twin.skills, item.skills)
			assert_ne(Worked.steps(twin), Worked.steps(item), "%s's twin is worked in other steps" % item.id)
			if item.type == "fact_recall":
				assert_ne(Story.fact_value(twin), Story.fact_value(item), "%s's twin asks for another number" % item.id)
