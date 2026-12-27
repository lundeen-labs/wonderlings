extends GutTest
## The step 3 rules Godot's play adds (rules/play_steps.gd), the same behaviour as the web session
## (shell/sessionPlayRules.test.ts, sessionRules.test.ts).


func before_each() -> void:
	Game.persist = false
	Game.save_root = SaveFile.migrate_v1({})
	Game.mastery = Game.active_profile().get("mastery", {})
	Game.book = null
	Game.recent = []
	Game.clock_ms = 1_000_000_000_000
	var p := Game.active_profile()
	p["warmup_done"] = {"math": true}
	p["subject_start"] = {"math": "K.0"}


func test_a_new_skill_opens_with_two_worked_rounds_then_its_own_questions() -> void:
	var kinds := []
	for i in 4:
		var a := Game.next_activity("number_meadow")
		var served := Game.served()
		kinds.append(served.kind)
		if served.kind == "twin":
			assert_eq(served.worked_example.skills, a.skills, "the example is the same skill")
			assert_ne(served.worked_example.id, a.id, "the child plays its near twin")
		Game.record(a, true)
	assert_eq(kinds.slice(0, Rules.num("NEW_SKILL_WORKED_ROUNDS")), ["twin", "twin"])
	assert_ne(kinds[2], "twin")


func test_a_place_above_the_child_plays_its_lowest_row_as_new_and_below_as_review() -> void:
	Game.active_profile()["subject_start"] = {"math": "K.0"}
	Game.next_activity("balance_bay")
	var c := Game.book.steps.closest()
	assert_eq(c.mode, "new", "Balance Bay has only a 1st-grade row: new practice for a kindergartner")
	Game.book = null
	Game.active_profile()["subject_start"] = {"math": "3.0"}
	Game.next_activity("place_valley")
	c = Game.book.steps.closest()
	assert_eq(c.mode, "review", "the 1st-grade row is the closest to 3rd grade: review")
	assert_eq(str(c.row.skill), "place_value.two_digit")
	assert_eq(Game.served().kind, "review")


func test_the_skill_underneath_is_offered_after_misses_on_two_different_questions_and_played_as_review() -> void:
	Game.next_activity("place_valley")
	var steps: PlaySteps = Game.book.steps
	var a: Dictionary = Mastery.region_items("place_valley").filter(func(c): return "place_value.two_digit" in c.skills)[0]
	var b: Dictionary = Mastery.region_items("place_valley").filter(func(c): return "place_value.two_digit" in c.skills and c.id != a.id)[0]
	assert_null(steps.offer_on_miss(a, "concrete"), "no earlier miss")
	Game.book.current = {"item": a, "kind": "practice"}
	Game.record(a, false)
	var offer: Variant = steps.offer_on_miss(b, "concrete")
	assert_eq(offer, {"kind": "underneath", "skill": "place_value.teen"}, "a second question missed: the skill underneath")
	assert_true(steps.take_underneath(b))
	for i in Rules.num("UNDERNEATH_QUESTIONS"):
		var q := Game.next_activity("place_valley")
		assert_true("place_value.teen" in q.skills)
		assert_eq(Game.served().kind, "review")
		Game.record(q, true)


func test_godot_boards_draw_objects_so_the_stage_stays_on_objects() -> void:
	Game.next_activity("place_valley")
	var a: Dictionary = Mastery.region_items("place_valley")[0]
	assert_eq(Game.book.steps.cpa(a), "concrete")
	assert_eq(Game.book.steps.cpa(a, ["concrete", "pictorial", "abstract"]), "concrete", "no rights yet")


func test_a_held_facts_skill_offers_one_round_that_counts_inside_and_keeps_only_the_childs_count() -> void:
	Game.mastery["fluency.add_within_20"] = 0.99
	var steps: PlaySteps = null
	for i in 30:
		var a := Game.next_activity("fact_forest")
		steps = Game.book.steps
		if not steps.round_offer.is_empty():
			break
		Game.record(a, true)
	assert_eq(steps.round_offer.get("skill"), "fluency.add_within_20")
	steps.answer_round(true, Game.now_ms())
	var n := 0
	while steps.round_active() and n < 40:
		var q := Game.next_activity("fact_forest")
		assert_eq(Game.served().kind, "round")
		assert_eq(q.type, "fact_recall")
		Game.clock_ms += 5000
		n += 1
		Game.record(q, true)
	assert_eq(steps.round_done, n)
	assert_lte(n, Rules.num("ROUND_MAX_QUESTIONS"))
	assert_eq(int(Game.active_profile().last_round_count["fluency.add_within_20"]), n)


func test_the_offer_row_shows_easier_one_and_round_buttons_only_when_they_stand() -> void:
	var row := PlayOffers.new()
	add_child_autofree(row)
	row.show_offer(null)
	assert_eq(row.get_child_count(), 0, "no offer: no button")
	row.show_offer({"kind": "underneath", "skill": "place_value.teen"})
	assert_eq(row.line, "Want to try an easier one first?")
	assert_eq(row.show_round({"skill": "fluency.add_within_20", "last_count": 7}, -1), "Want a quick round of facts? Last time: 7")
	assert_eq(row.show_round({}, 9), "You answered 9!", "only the child's own count")
