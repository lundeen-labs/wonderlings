extends GutTest
## Godot reads the same rule constants as the web (res://data/rules.json, exported from rules/constants.ts).
## The numbers Godot still keeps as GDScript constants (BKT priors, the success band, the no-repeat window,
## the mastery bar) must equal the file, so the old copies cannot drift.


func test_the_rules_file_loads_with_every_rule_tagged() -> void:
	var all := Rules.all()
	assert_gt(all.size(), 40, "rules.json holds the rules (run npm run godot:data)")
	for rule_name in all.keys():
		assert_true(Rules.tag(rule_name) in ["E", "O", "E+O", "kept"], "%s has a tag" % rule_name)
		assert_ne(str(all[rule_name].get("why", "")), "", "%s has a reason" % rule_name)


func test_godot_constants_equal_the_rules_file() -> void:
	var bkt: Dictionary = Rules.value("BKT_DEFAULTS")
	assert_almost_eq(Mastery.P_INIT, float(bkt.pInit), 1e-9)
	assert_almost_eq(Mastery.P_TRANSIT, float(bkt.pTransit), 1e-9)
	assert_almost_eq(Mastery.P_SLIP, float(bkt.pSlip), 1e-9)
	assert_almost_eq(Mastery.P_GUESS, float(bkt.pGuess), 1e-9)
	var band: Dictionary = Rules.value("SUCCESS_BAND")
	assert_almost_eq(Mastery.BAND_MIN, float(band.min), 1e-9)
	assert_almost_eq(Mastery.BAND_MAX, float(band.max), 1e-9)
	assert_eq(Mastery.RECENT_WINDOW, Rules.num("RECENT_ITEM_WINDOW"))
	assert_almost_eq(Skills.MASTERY_THRESHOLD, Rules.real("MASTERY_THRESHOLD"), 1e-9)


func test_the_scale_reads_off_the_file() -> void:
	assert_eq(LevelRules.grades(), ["K", "1", "2", "3", "4", "5"])
	assert_eq(LevelRules.band_of("2"), [4, 5])
	assert_eq(LevelRules.grade_of_level(5), "2")
	assert_eq(LevelRules.half_of_level(4), "first")
	assert_eq(LevelRules.half_of_level(5), "second")
	assert_eq(LevelRules.level_text(99), "5.5", "clamped to the top")


func test_every_godot_question_kind_has_an_answer_mode() -> void:
	var modes: Dictionary = Rules.value("ANSWER_BY_TYPE")
	for item in Content.all_items():
		assert_true(modes.has(item.type), "%s has an answer mode" % item.type)
