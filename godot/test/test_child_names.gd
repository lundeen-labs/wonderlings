extends GutTest
## Child names in the Godot save (Tyler, 2026-12-27): the web's name rules on the shared cases
## (data/names.json), a name only in that child's profile, old saves shown as "Child N" until named, the
## picker showing names, adding a child (name, then grade), changing a name, the one-time grade question for
## a child who already plays, and buttons that grow on a phone. No real save is touched.


func before_each() -> void:
	Game.reset_for_tests()


func after_each() -> void:
	Game.reset_for_tests()


func test_every_shared_name_case_matches_the_web() -> void:
	var cases: Array = ChildName.rules().get("cases", [])
	assert_gt(cases.size(), 10, "names.json has its cases")
	for c: Dictionary in cases:
		var got := ChildName.check(str(c.raw))
		assert_eq(got.ok, c.ok, "ok for %s" % c.raw)
		if c.ok:
			assert_eq(got.name, c.name, "the cleaned name for %s" % c.raw)
		else:
			assert_eq(got.problem, c.problem, "the problem for %s" % c.raw)


func test_an_old_save_with_no_names_shows_child_n_and_writes_no_name() -> void:
	Game.save_root = SaveFile.normalize({"version": 1, "mastery": {"number_sense.count": 0.5}}).root
	Game.add_profile("K")
	var list := Game.profiles()
	assert_eq(ChildName.label(list[0], 0), "Child 1")
	assert_eq(ChildName.label(list[1], 1), "Child 2")
	assert_eq(list[0].name, null, "nothing is written in place of a name")
	var v2: Dictionary = SaveFile.normalize({"version": 2, "profiles": [{"id": "child-1"}]}).root
	assert_true(v2.profiles[0].has("name") and v2.profiles[0].name == null, "an older v2 profile gets name: null")


func test_the_picker_shows_each_name() -> void:
	Game.add_profile("1", "Leo")
	var picker := ChildPicker.new()
	picker.k = 1.0
	add_child_autofree(picker)
	assert_eq(picker.buttons[0].text, "Child 1")
	assert_eq(picker.buttons[1].text, "Leo")


func test_a_refused_name_says_why_and_adds_nobody() -> void:
	var c := ChildrenPanel.new()
	add_child_autofree(c)
	c.ask_name("")
	c.name_box.text = "Mia2"
	c.submit_name()
	assert_eq(c.name_msg.text, ChildName.problem_text("characters"))
	assert_false(c.grade_row.visible)
	assert_eq(Game.profiles().size(), 1)


func test_a_name_lives_only_in_its_profile() -> void:
	var id := Game.add_profile("2", "Ana")
	var root := JSON.stringify(Game.save_root)
	assert_eq(root.count("Ana"), 1, "written once")
	assert_eq(Game.profile_by_id(id).name, "Ana")
	assert_false(JSON.stringify(Game.save_root.device).contains("Ana"))
	assert_false(JSON.stringify(Game.save_root.extra).contains("Ana"))


func test_a_grown_up_can_name_or_rename_a_child() -> void:
	var c := ChildrenPanel.new()
	add_child_autofree(c)
	c.ask_name("child-1")
	assert_true(c.name_row.visible)
	c.name_box.text = "  Mia   Rose "
	c.submit_name()
	assert_eq(Game.active_profile().name, "Mia Rose")
	assert_false(c.name_row.visible)
	assert_eq(Game.set_child_name("child-1", "").problem, "empty")
	assert_eq(Game.active_profile().name, "Mia Rose", "a refused name changes nothing")


func test_the_grade_of_a_child_who_plays_is_asked_once_and_keeps_progress() -> void:
	Game.mastery = {"number_sense.count": 0.8}
	Game.set_child_name("child-1", "Mia")
	var fresh := Game.add_profile()  # no progress: asked when added, not here
	var c := ChildrenPanel.new()
	add_child_autofree(c)
	assert_true(c.question.visible)
	assert_eq(c.question_label.text, "Which grade is Mia in?")
	c.answer_question("2")
	assert_eq(Game.active_profile().grade_picked, "2")
	assert_true(Game.active_profile().grade_asked)
	assert_almost_eq(float(Game.mastery["number_sense.count"]), 0.8, 0.0001, "progress untouched")
	assert_false(c.question.visible, "never asked again")
	assert_true(Game.profile_by_id(fresh).grade_picked == null, "the child with no progress is not asked")


func test_not_now_keeps_the_grade_unpicked_and_is_not_asked_again() -> void:
	Game.mastery = {"number_sense.count": 0.8}
	var c := ChildrenPanel.new()
	add_child_autofree(c)
	c.answer_question(null)
	assert_eq(Game.active_profile().grade_picked, null)
	assert_true(Game.active_profile().grade_asked)
	assert_eq(Game.grade_question_profile(), {})


func test_buttons_grow_on_a_phone_to_stay_56_css_pixels() -> void:
	assert_eq(UiTheme.tap_scale(1280, 1440), 1.0, "desktop")
	assert_eq(UiTheme.tap_scale(1280, 1180), 1.0, "tablet sideways")
	for size in [[1731.0, 844.0], [2048.0, 640.0], [1280.0, 390.0], [1280.0, 320.0]]:
		var k: float = UiTheme.tap_scale(size[0], size[1])
		assert_gte(UiTheme.BUTTON_HEIGHT * k / (size[0] / size[1]), 55.99, "a button is 56 CSS px at %s" % [size])
