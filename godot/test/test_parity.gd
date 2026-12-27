extends GutTest
## Parity with the web build. godot/data/*.json is exported from the TypeScript source of
## truth (`npm run godot:data`); these tests fail when the GDScript skill graph, item families
## or story copy drift from it. Fix drift on the GDScript side: TypeScript is authoritative.

const SKILLS_PATH := "res://data/skills.json"
const STORY_PATH := "res://data/story.json"
## How many mismatches a failure message lists before it says "and N more".
const REPORT_LIMIT := 8

var _skills: Dictionary
var _story: Dictionary


func before_all() -> void:
	_skills = _load_json(SKILLS_PATH)
	_story = _load_json(STORY_PATH)


func _load_json(path: String) -> Dictionary:
	var file := FileAccess.open(path, FileAccess.READ)
	assert_not_null(file, "%s must exist (run npm run godot:data)" % path)
	if file == null:
		return {}
	var parsed = JSON.parse_string(file.get_as_text())
	assert_true(parsed is Dictionary, "%s must hold a JSON object" % path)
	return parsed if parsed is Dictionary else {}


## JSON numbers arrive as floats; the GDScript data uses ints.
static func _int(value) -> int:
	return int(value)


static func _sorted_strings(values: Array) -> Array:
	var out := []
	for v in values:
		out.append(str(v))
	out.sort()
	return out


## A TypeScript Expr (a number, or {left, op, right}) in the GDScript shape (int, or {a, op, b}).
static func _expr(value):
	if value is Dictionary:
		return {"a": _int(value.left), "op": str(value.op), "b": _int(value.right)}
	return _int(value)


## One exported activity as the GDScript build spells it: {id, type, skills, ...fields}.
static func to_godot(record: Dictionary) -> Dictionary:
	var p: Dictionary = record.parameters
	var item := {"id": record.activity_id, "type": record.activity_type,
		"skills": _sorted_strings(record.skill_ids)}
	match record.activity_type:
		"ten_frame_build":
			item["target"] = _int(p.target)
			item["frames"] = _int(p.frames)
			if p.has("layout"):
				item["layout"] = str(p.layout)
		"make_ten":
			item["addend"] = _int(p.addend)
		"number_line_jump":
			item["start"] = _int(p.start)
			item["target"] = _int(p.target)
		"base_ten_compose":
			item["value"] = _int(p.value)
		"balance_equation":
			item["left"] = _expr(p.left)
			item["right"] = _expr(p.right)
			item["missing"] = str(p.missing)
			if p.has("unknown"):
				item["unknown"] = str(p.unknown)
		"compare_quantity":
			item["a"] = _int(p.a)
			item["b"] = _int(p.b)
		"fact_recall":
			item["a"] = _int(p.fact[0])
			item["op"] = str(p.fact[1])
			item["b"] = _int(p.fact[2])
	return item


static func _implemented_types() -> Dictionary:
	var types := {}
	for item in Content.all_items():
		types[item.type] = true
	return types


func _report(mismatches: Array) -> String:
	var shown := mismatches.slice(0, REPORT_LIMIT)
	var text := "\n".join(shown)
	if mismatches.size() > REPORT_LIMIT:
		text += "\n... and %d more" % (mismatches.size() - REPORT_LIMIT)
	return text


# ---- Activity list ----

func test_activity_list_is_the_exported_one() -> void:
	var exported := _load_json(ActivityData.DATA_PATH)
	assert_eq(int(exported.get("version", 0)), ActivityData.VERSION, "activities.json is the version ActivityData reads")
	assert_eq(exported.get("activities", []).size(), 204, "activities.json holds the 204 activities")
	assert_eq(ActivityData.rows().size(), 204, "ActivityData reads all of them")


# ---- Skill graph ----

func test_skill_ids_are_identical() -> void:
	var exported := []
	for s in _skills.skills:
		exported.append(s.skill_id)
	assert_eq(_sorted_strings(Skills.DAG.keys()), _sorted_strings(exported),
		"the GDScript skill ids must equal the exported skill ids")


func test_prerequisite_edges_are_identical() -> void:
	var mismatches := []
	for s in _skills.skills:
		var expected := _sorted_strings(s.prerequisite_skill_ids)
		var actual := _sorted_strings(Skills.prerequisites(s.skill_id))
		if expected != actual:
			mismatches.append("%s: expected prerequisites %s, GDScript has %s" % [s.skill_id, expected, actual])
	assert_eq(mismatches.size(), 0, _report(mismatches))


func test_gateways_are_identical() -> void:
	var exported := []
	for s in _skills.skills:
		if s.is_gateway:
			exported.append(s.skill_id)
	assert_eq(_sorted_strings(Skills.GATEWAYS), _sorted_strings(exported),
		"the GDScript gateway skills must equal the exported gateway skills")
	for s in _skills.skills:
		assert_eq(Skills.is_gateway(s.skill_id), bool(s.is_gateway), "is_gateway(%s)" % s.skill_id)


func test_regions_are_identical() -> void:
	var exported_ids := []
	for r in _skills.regions:
		exported_ids.append(r.region_id)
	var godot_ids := []
	for r in Skills.REGIONS:
		godot_ids.append(r.id)
	assert_eq(godot_ids, exported_ids, "region ids and their map order")
	for r in _skills.regions:
		var region := Skills.region(r.region_id)
		assert_eq(str(region.get("name", "")), str(r.region_name), "name of %s" % r.region_id)
		assert_eq(_sorted_strings(region.get("skills", [])), _sorted_strings(r.skill_ids),
			"skills of %s" % r.region_id)
	for s in _skills.skills:
		var home := ""
		for region in Skills.REGIONS:
			if s.skill_id in region.skills:
				home = region.id
		assert_eq(home, str(s.region_id), "home region of %s" % s.skill_id)


# ---- Item families ----

func test_every_exported_type_is_implemented() -> void:
	var implemented := _implemented_types()
	var missing := {}
	for record in _story.activities:
		if not implemented.has(record.activity_type):
			missing[record.activity_type] = true
	assert_eq(missing.keys(), [], "activity types the web build has and the Godot build lacks")


func test_item_families_are_identical() -> void:
	var implemented := _implemented_types()
	var expected := {}
	for record in _story.activities:
		if implemented.has(record.activity_type):
			expected[record.activity_id] = to_godot(record)
	var actual := {}
	for item in Content.all_items():
		var copy: Dictionary = item.duplicate(true)
		copy["skills"] = _sorted_strings(copy.skills)
		actual[item.id] = copy
	var mismatches := []
	for id in expected.keys():
		if not actual.has(id):
			mismatches.append("%s is exported but missing from Content" % id)
		elif JSON.stringify(actual[id], "", true) != JSON.stringify(expected[id], "", true):
			mismatches.append("%s: expected %s, Content has %s" % [id, JSON.stringify(expected[id], "", true), JSON.stringify(actual[id], "", true)])
	for id in actual.keys():
		if not expected.has(id):
			mismatches.append("%s is in Content but not exported" % id)
	assert_eq(mismatches.size(), 0, _report(mismatches))


func test_number_line_step_is_start_to_target() -> void:
	# The web build stores a signed `step`; the Godot build derives it, so the two must agree.
	var mismatches := []
	for record in _story.activities:
		if record.activity_type != "number_line_jump":
			continue
		var p: Dictionary = record.parameters
		if _int(p.step) != _int(p.target) - _int(p.start):
			mismatches.append("%s: step %s != target - start" % [record.activity_id, p.step])
	assert_eq(mismatches.size(), 0, _report(mismatches))


# ---- Story copy ----

func test_story_copy_is_identical_for_every_implemented_activity() -> void:
	var implemented := _implemented_types()
	var checked := 0
	var mismatches := []
	for record in _story.activities:
		if not implemented.has(record.activity_type):
			continue
		checked += 1
		var item := to_godot(record)
		var pairs := [
			["ask", Story.ask(item), record.story_ask],
			["first-try praise", Story.praise(item, true), record.first_try_praise],
			["retry praise", Story.praise(item, false), record.retry_praise],
		]
		for pair in pairs:
			if pair[1] != pair[2]:
				mismatches.append("%s %s:\n  web:   %s\n  godot: %s" % [record.activity_id, pair[0], pair[2], pair[1]])
	assert_gt(checked, 0, "at least one activity was compared")
	assert_eq(mismatches.size(), 0, _report(mismatches))
