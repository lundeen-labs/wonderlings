extends GutTest
## The shared rule cases (res://data/rule_cases.json, copied from the web's rules/cases.json by
## `npm run godot:data`): every case runs through Godot's own rules (scripts/rules/) and must give the
## web's answer. The fixture keeps camelCase keys and levels as text; the dispatchers below translate to
## the GDScript rules' snake_case and indices. A case is never skipped: a function with no dispatcher
## fails, and the run counts every case it ran (scripts/godot-rules.test.ts checks the same table).

const CASES_PATH := "res://data/rule_cases.json"
const NONE := LevelRules.NONE

var _fixture: Dictionary


func before_all() -> void:
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(CASES_PATH))
	_fixture = parsed if parsed is Dictionary else {}


## Every rule function the fixture names, by its web name. Keep in step with rules/cases.test.ts DISPATCH.
func _dispatchers() -> Dictionary:
	return {
		"levelIndex": func(i): return {"index": _or_null(LevelRules.level_index(i.text))},
		"levelAfterAnswer": func(i):
			var move := LevelRules.after_answer(_idx(i.level), i.window, i.answer)
			move.level = LevelRules.level_text(move.level)
			return move,
		"levelRecord": func(i):
			return LevelRules.level_record(i.skill, _row_in(i.saved) if i.saved is Dictionary else null,
				_idx_or_none(i.fallback), i.window, i.answer, int(i.now)),
		"windowFromAttempts": func(i):
			var saved: Variant = _row_in(i.saved) if i.saved is Dictionary else null
			return {"window": LevelRules.window_from_attempts(i.skill, saved, i.attempts)},
		"shownLevel": func(i): return {"shown": LevelRules.shown_level(i.row)},
		"landLevels": func(i): return LevelRules.land_levels(i.skills, i.rows),
		"placeTarget": func(i): return {"level": _text(LevelRules.place_target(i.skills, i.rows, _idx_or_none(i.start)))},
		"startLevelForPick": func(i): return {"level": _text(WarmupRules.start_level_for_pick(i.pick))},
		"warmupStart": func(i): return _state_out(WarmupRules.warmup_start(i.pick)),
		"warmupStep": func(i): return _state_out(WarmupRules.warmup_step(_state_in(i.state), i.right)),
		"warmupCeiling": func(i):
			var levels: Array = i.available.map(func(t): return _idx(t))
			return {"level": _text(WarmupRules.warmup_ceiling(i.pick, levels))},
		"playStart": func(i): return {"level": LevelRules.level_text(WarmupRules.play_start(_idx(i.end)))},
		"warmupItemLevel": func(i):
			var levels: Array = i.available.map(func(t): return _idx(t))
			return {"level": _text(WarmupRules.warmup_item_level(_state_in(i.state), levels))},
		"probablyKnown": func(i): return {"skills": WarmupRules.probably_known(i.skills, _idx(i.start))},
		"inferredStart": func(i):
			return {"level": _text(WarmupRules.inferred_start(i.skills, func(s): return s in i.held))},
		"closestActivity": func(i):
			var c := MissRules.closest_activity(i.rows, _idx(i.target))
			return null if c.is_empty() else c,
		"offerAfterMiss": func(i): return MissRules.offer_after_miss(i.misses, i.cpa, i.underneath),
		"underneathSkill": func(i):
			var pre: Array = i.prerequisites.get(i.row.skill, [])
			return {"skill": MissRules.underneath_skill(i.row, pre, i.place_rows)},
		"cpaStage": func(i): return {"stage": MissRules.cpa_stage(int(i.right), i.renderable)},
		"mixSlot": func(i):
			return {"skill": ShareRules.mix_slot(int(i.counted), int(i.since), i.look_alikes, i.new_is_no_mix,
				func(s): return s in i.no_mix, func(s): return s in i.held)},
		"checkAfterAnswer": func(i): return CheckRules.after_answer(_row_in(i.row), i.right, int(i.now)),
		"stepOneHeld": func(i): return {"held": CheckRules.step_one_held(float(i.p_known), i.ladder, i.solved)},
		"gatedPKnown": func(i): return {"p_known": CheckRules.gated_p_known(float(i.before), float(i.after), i.shown)},
		"pKnownAfterFailedCheck": func(i): return {"p_known": CheckRules.p_known_after_failed_check(float(i.p_known))},
		"solvedSince": func(i):
			var solved := CheckRules.solved_since(i.skill, i.attempts, i.since)
			solved.sort()
			return {"solved": solved},
		"onHeld": func(i): return CheckRules.on_held(i.skill, int(i.now)),
		"learnedForGood": func(i): return {"for_good": CheckRules.learned_for_good(i.row)},
		"dueChecks": func(i):
			return {"skills": CheckRules.due(i.rows.map(func(r): return _row_in(r)), int(i.now)).map(func(r): return r.skill)},
		"checkFromLegacy": func(i):
			var row := CheckRules.from_legacy(i.mastery, int(i.now))
			return null if row.is_empty() else row,
		"reviewAllowed": func(i): return {"allowed": ShareRules.review_allowed(i.last)},
		"implicitReview": func(i):
			var pre: Array = i.prerequisites.get(i.primary, [])
			return {"skills": ShareRules.implicit_review(i.item.skills, i.primary, i.due, pre, i.underneath)},
		"answerMode": func(i): return {"mode": ShareRules.answer_mode(i.item)},
		"buildPreferred": func(i): return {"build": ShareRules.build_preferred(i.modes)},
		"thinkingSlot": func(i): return {"thinking": ThinkRules.thinking_slot(int(i.since), i.kind)},
		"thinkingStep": func(i): return {"step": ThinkRules.thinking_step(i.grade, i.held, i.used, i.visible_mistake)},
		"thinkingForm": func(i): return {"form": ThinkRules.thinking_form(i.grade)},
		"roundEnds": func(i): return {"ends": ShareRules.round_ends(int(i.elapsed_ms), int(i.answered))},
		"roundOffered": func(i): return {"offered": ShareRules.round_offered(i.kind, i.held, i.offered)},
		"roundKindFor": func(i): return {"kind": ShareRules.round_kind_for(i.skill, i.types)},
		"roundOfferNow": func(i): return {"offered": ShareRules.round_offer_now(int(i.served), i.kind, i.held, i.offered)},
		"thinkingReadAloud": func(i): return {"mode": ThinkRules.thinking_read_aloud(i.grade)},
		"thinkingAsk": func(i): return {"ask": ThinkRules.thinking_ask(i.form, i.reasons, i.parts)},
		"offerOnMiss": func(i): return MissRules.offer_on_miss(i.window, i.item, i.cpa, i.underneath),
		"feeds": func(i): return PlayBook.feeds_for(i.kind).duplicate(),
		"workedRoundsFor": func(i): return {"rounds": ShareRules.worked_rounds_for(i.met_before, i.stage)},
		"levelTrace": func(i): return WarmupRules.level_trace(i),
		"ladderStep": func(i): return {"step": MissRules.ladder_step(int(i.misses))},
		"levelCost": func(i):
			var grade := "" if i.grade == null else str(i.grade)
			return {"cost": LevelRules.level_cost(grade, _idx_or_none(i.target))},
	}


static func _idx(text: Variant) -> int:
	var i := LevelRules.level_index(text)
	assert(i != NONE, "unknown level %s" % text)
	return i


static func _idx_or_none(text: Variant) -> int:
	return NONE if text == null else _idx(text)


static func _or_null(i: int) -> Variant:
	return null if i == NONE else i


static func _text(i: int) -> Variant:
	return null if i == NONE else LevelRules.level_text(i)


static func _state_in(s: Dictionary) -> Dictionary:
	var out := s.duplicate()
	out.level = _idx(s.level)
	out.asked = int(s.asked)
	out.last_dir = int(s.last_dir)
	if s.has("ceiling"):
		out.ceiling = _idx(s.ceiling)
	return out


static func _state_out(s: Dictionary) -> Dictionary:
	var out := s.duplicate()
	out.level = LevelRules.level_text(s.level)
	if s.has("ceiling"):
		out.ceiling = LevelRules.level_text(s.ceiling)
	return out


## A check row from the fixture: whole numbers as ints (JSON numbers arrive as floats).
static func _row_in(r: Dictionary) -> Dictionary:
	var out := r.duplicate()
	for k in ["due_at", "right", "wrong", "held_at", "set_at", "failed_at"]:
		if out.get(k) != null:
			out[k] = int(out[k])
	return out


## "dueAt" -> "due_at", for every key at every depth (values, such as skill ids, are left alone).
static func snake(v: Variant) -> Variant:
	if v is Array:
		return v.map(func(x): return snake(x))
	if v is Dictionary:
		var out := {}
		for k in v.keys():
			out[str(k).to_snake_case() if str(k).find(".") < 0 else str(k)] = snake(v[k])
		return out
	return v


## "due_at" -> "dueAt", the fixture's spelling.
static func camel(v: Variant) -> Variant:
	if v is Array:
		return v.map(func(x): return camel(x))
	if v is Dictionary:
		var out := {}
		for k in v.keys():
			out[str(k).to_camel_case() if str(k).find(".") < 0 else str(k)] = camel(v[k])
		return out
	return v


## Equal as JSON: numbers by value (within 1e-9), arrays in order, objects key by key.
static func same(a: Variant, b: Variant) -> bool:
	if typeof(a) in [TYPE_INT, TYPE_FLOAT] and typeof(b) in [TYPE_INT, TYPE_FLOAT]:
		return absf(float(a) - float(b)) <= 1e-9
	if a is Array and b is Array:
		if a.size() != b.size():
			return false
		for i in a.size():
			if not same(a[i], b[i]):
				return false
		return true
	if a is Dictionary and b is Dictionary:
		if a.size() != b.size():
			return false
		for k in b.keys():
			if not a.has(k) or not same(a[k], b[k]):
				return false
		return true
	return typeof(a) == typeof(b) and a == b


func test_every_function_has_a_godot_dispatcher_and_no_other() -> void:
	var fns: Array = _fixture.get("fns", [])
	assert_gt(fns.size(), 0, "rule_cases.json lists its functions (run npm run godot:data)")
	var mine := _dispatchers().keys()
	mine.sort()
	var theirs := fns.duplicate()
	theirs.sort()
	assert_eq(mine, theirs, "the GDScript dispatchers are exactly the fixture's functions")


func test_every_shared_case_gives_the_web_answer() -> void:
	var table := _dispatchers()
	var cases: Array = _fixture.get("cases", [])
	var ran := {}
	var wrong := []
	for c in cases:
		var id := "%s: %s" % [c.fn, c.id]
		if not table.has(c.fn):
			wrong.append("%s has no dispatcher" % id)
			continue
		var out: Variant = camel(table[c.fn].call(snake(c["in"])))
		ran[id] = true
		if not same(out, c.out):
			wrong.append("%s gave %s, the web gives %s" % [id, JSON.stringify(out), JSON.stringify(c.out)])
	assert_eq(wrong, [], "every shared rule case matches the web")
	assert_eq(ran.size(), cases.size(), "every case ran, none skipped")
	assert_gt(cases.size(), 100, "the fixture holds the shared cases")
