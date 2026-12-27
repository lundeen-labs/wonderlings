extends GutTest
## Core logic: the skill graph, BKT mastery, item selection, story/praise, grading.
## These mirror the web build's tests so both builds teach identically.


func before_each() -> void:
	Game.reset_for_tests()


func test_dag_and_locks() -> void:
	var m := {}
	assert_true(Skills.region_unlocked("number_meadow", m), "the meadow is open on day one")
	assert_false(Skills.region_unlocked("fact_forest", m), "the forest waits for cardinality")
	assert_eq(Skills.blocking_region_name("fact_forest", m), "Banana Grove")
	m["number_sense.count"] = 0.96
	m["number_sense.cardinality"] = 0.96
	assert_true(Skills.region_unlocked("fact_forest", m))
	assert_false(Skills.region_unlocked("balance_bay", m))
	assert_true(Skills.region_unlocked("balance_bay", {}, true), "grown-up bypass opens everything")


func test_bkt_update_matches_web_model() -> void:
	# web: updateBkt({pKnown:0.2}, true) with defaults
	var p := Mastery.update(0.2, true)
	var posterior := (0.2 * 0.9) / (0.2 * 0.9 + 0.8 * 0.2)
	assert_almost_eq(p, posterior + (1.0 - posterior) * 0.15, 1e-9)
	assert_lt(Mastery.update(0.5, false), 0.5, "a miss lowers P(known)")


func test_first_try_is_the_mastery_signal() -> void:
	var a := {"id": "x", "type": "ten_frame_build", "target": 3, "frames": 1, "skills": ["number_sense.count"]}
	var m := {}
	Mastery.record(m, a, false)
	assert_lt(m["number_sense.count"], Mastery.P_INIT, "a slip (miss then fix) is not evidence of knowing")


func test_content_is_complete_and_unique() -> void:
	var items := Content.all_items()
	var ids := {}
	for it in items:
		assert_false(ids.has(it.id), "duplicate id %s" % it.id)
		ids[it.id] = true
		for s in it.skills:
			assert_true(Skills.DAG.has(s), "unknown skill %s" % s)
		assert_ne(Story.answer_key(it), null, "every item has an answer key")
		assert_ne(Story.ask(it), "", "every item has a story")
	assert_eq(Content.ten_frame_items().size(), 28, "20 baskets and crates plus 8 Barrel of Monkeys chains (3-10)")
	assert_eq(Content.make_ten_items().size(), 9)
	assert_eq(Content.base_ten_items().size(), 89)
	for it in items:
		if it.type == "fact_recall":
			assert_eq(it.op, "+", "Lily Pond serves addition facts only (%s)" % it.id)
		if it.type == "number_line_jump" and it.start != 0 and not Story.is_leap(it):
			assert_eq(absi(it.target - it.start), 1, "Banana Grove hops from 0 or by one (%s)" % it.id)
		if Story.is_leap(it):
			assert_true(it.target > 10 and it.target <= 17, "Leap Frog crosses ten at Lily Pond (%s)" % it.id)
		if it.type == "balance_equation" and it.missing == "right" and not it.has("unknown"):
			assert_true(false, "Seesaw River serves no plain a + b = ? (%s)" % it.id)
	for it in Content.waiting_items():
		for s in it.skills:
			assert_false(Skills.DAG.has(s), "%s waits for a land that is not open" % it.id)


func test_selector_starts_in_the_meadow_and_never_repeats_recent() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	var recent := []
	for i in 12:
		var a := Mastery.select_next("number_meadow", {}, recent, rng)
		assert_false(a.is_empty())
		assert_false(a.id in recent, "no repeat of the last %d items" % Mastery.RECENT_WINDOW)
		assert_true(Skills.is_unlocked(a.skills[0], {}), "only unlocked skills on day one")
		recent.append(a.id)
		while recent.size() > Mastery.RECENT_WINDOW:
			recent.pop_front()
	assert_true(Mastery.select_next("fact_forest", {}, [], rng).is_empty(), "locked region offers nothing")


func test_story_and_process_praise() -> void:
	var tf := {"type": "ten_frame_build", "target": 7, "frames": 1}
	assert_eq(Story.ask(tf), "Ooh, bananas! Put 7 bananas in my basket!")
	assert_eq(Story.ask({"type": "ten_frame_build", "target": 1, "frames": 1}), "Ooh, bananas! Put 1 banana in my basket!")
	assert_eq(Story.praise(tf, true), "Wow! You put in 7 bananas, one at a time!")
	assert_eq(Story.praise({"type": "make_ten", "addend": 4}, true), "Hop, hop, hooray! 4 and 6 make 10!")
	assert_eq(Story.praise({"type": "base_ten_compose", "value": 34}, true), "Steady work! 3 tens and 4 ones make 34!")
	assert_eq(Story.praise({"type": "fact_recall", "a": 8, "op": "-", "b": 3}, false), "You kept trying! 8 - 3 = 5!")
	for it in Content.all_items():
		var p := Story.praise(it, true)
		assert_false(p.to_lower().contains("smart") or p.to_lower().contains("clever"), "process praise only")


func test_grading() -> void:
	assert_true(Story.grade({"type": "make_ten", "addend": 3}, 7))
	assert_false(Story.grade({"type": "make_ten", "addend": 3}, 6))
	var bal := {"type": "balance_equation", "left": {"a": 2, "op": "+", "b": 3}, "right": 5, "missing": "right"}
	assert_true(Story.grade(bal, 5))
	assert_eq(Story.balance_shown_label(bal), "2 + 3")
	var bal_l := {"type": "balance_equation", "left": {"a": 2, "op": "+", "b": 3}, "right": 5, "missing": "left"}
	assert_eq(Story.balance_shown_label(bal_l), "5")
	var box := {"type": "balance_equation", "left": {"a": 2, "op": "+", "b": 3}, "right": 5, "missing": "left", "unknown": "left"}
	assert_eq(Story.balance_given(box), 3, "the 3 already rests on the child's pan")
	assert_true(Story.grade(box, 2), "the child adds the box: 2")
	assert_eq(Story.balance_missing_label(box), "? + 3")
	var tf := {"type": "balance_equation", "left": 7, "right": {"a": 8, "op": "-", "b": 1}, "missing": "neither"}
	assert_true(Story.grade(tf, true), "7 = 8 - 1 is true")
	assert_false(Story.grade(tf, false))
	assert_true(Story.grade({"type": "compare_quantity", "a": 3, "b": 5}, "b"))
	assert_true(Story.grade({"type": "compare_quantity", "a": 4, "b": 4}, "same"))


func test_game_record_earns_a_wonderling_on_mastery() -> void:
	var a := {"id": "t", "type": "ten_frame_build", "target": 2, "frames": 1, "skills": ["number_sense.count"]}
	var newly := []
	for i in 30:
		newly += Game.record(a, true)
	assert_eq(newly, [], "one question answered again and again is no range: held just under 95%")
	var items := Content.all_items().filter(func(c): return "number_sense.count" in c.skills)
	for i in 30:
		newly += Game.record(items[i % items.size()], true)
	assert_eq(newly, ["number_sense.count"], "earned exactly once, when step one is reached across the skill")
	assert_true("number_sense.count" in Game.earned)
