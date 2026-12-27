class_name WarmupRules
extends RefCounted
## The start level and the per-subject warm-up (web rules/warmup.ts): a six-question staircase that starts
## half a grade below the grade picked, moves a whole grade per answer until the first change of direction,
## then half a grade; play begins one notch easier than where it ended. It climbs no higher than half a grade
## above its hardest questions (warmup_ceiling). It never says right or wrong. A pick is "PK", "K" ... "5",
## "not_sure", or null (never asked). State: {level, asked, last_dir, turned, done} plus an optional ceiling.

const NONE := LevelRules.NONE


## The grade a pick plays as: "not sure" plays as 1st, preschool as kindergarten.
static func _played_as(pick: Variant) -> String:
	if str(pick) == "not_sure":
		return str(Rules.value("NOT_SURE_GRADE"))
	return "K" if str(pick) == "PK" else str(pick)


## The first level of the grade picked, or NONE when no grade was picked.
static func start_level_for_pick(pick: Variant) -> int:
	return NONE if pick == null else LevelRules.band_of(_played_as(pick))[0]


## The warm-up's first state (a null pick starts as "not sure").
static func warmup_start(pick: Variant) -> Dictionary:
	var start := start_level_for_pick(pick if pick != null else "not_sure")
	return {"level": LevelRules.clamp_level(start + Rules.num("WARMUP_START_OFFSET")), "asked": 0,
		"last_dir": 0, "turned": false, "done": false}


## The highest level a warm-up may reach: half a grade above the hardest level it has questions at, or
## where it starts when that is higher. NONE with no levels.
static func warmup_ceiling(pick: Variant, available: Array) -> int:
	if available.is_empty():
		return NONE
	var top := -1
	for level in available:
		top = maxi(top, int(level))
	var start := int(warmup_start(pick).level)
	return LevelRules.clamp_level(maxi(start, top + Rules.num("WARMUP_CEILING_ABOVE_ITEMS")))


## The warm-up's first state with its ceiling over the levels that have questions.
static func capped_warmup_start(pick: Variant, available: Array) -> Dictionary:
	var s := warmup_start(pick)
	var ceiling := warmup_ceiling(pick, available)
	if ceiling != NONE:
		s["ceiling"] = ceiling
	return s


## One warm-up answer: up on right, down on wrong; a grade per step until the first turn, then half a
## grade; never above the ceiling.
static func warmup_step(s: Dictionary, right: bool) -> Dictionary:
	if bool(s.done):
		return s.duplicate()
	var dir := 1 if right else -1
	var turned := bool(s.turned) or (int(s.last_dir) != 0 and dir != int(s.last_dir))
	var step := Rules.num("WARMUP_STEP_AFTER_TURN") if turned else Rules.num("WARMUP_STEP_BEFORE_TURN")
	var asked := int(s.asked) + 1
	var level := LevelRules.clamp_level(int(s.level) + dir * step)
	var out := {"level": level, "asked": asked, "last_dir": dir,
		"turned": turned, "done": asked >= Rules.num("WARMUP_QUESTIONS")}
	if s.has("ceiling"):
		out["ceiling"] = int(s.ceiling)
		out.level = mini(level, int(s.ceiling))
	return out


## Where play begins after a warm-up that ended at `end`: one notch easier.
static func play_start(end: int) -> int:
	return LevelRules.clamp_level(end + Rules.num("PLAY_START_OFFSET"))


## The level to ask the next warm-up question at: the nearest level with items, easier first; NONE = skip.
static func warmup_item_level(s: Dictionary, available: Array) -> int:
	var best := NONE
	for level in available:
		var d := absi(int(level) - int(s.level))
		if best == NONE or d < absi(best - int(s.level)) or (d == absi(best - int(s.level)) and int(level) < best):
			best = int(level)
	return best


## The skills wholly below a start level (probably known: seeded, spot-checked, never held). Sorted, no repeats.
## `subject_skills`: [{skill, grade}].
static func probably_known(subject_skills: Array, start: int) -> Array:
	var below := {}
	for s in subject_skills:
		if int(LevelRules.band_of(str(s.grade))[1]) < start:
			below[str(s.skill)] = true
	var out := below.keys()
	out.sort()
	return out


## The start of a child with progress and no grade picked: the first level of the lowest grade with a skill
## not yet held (all held: the grade after the highest). NONE with no skills.
static func inferred_start(subject_skills: Array, held: Callable) -> int:
	if subject_skills.is_empty():
		return NONE
	var open := NONE
	var highest := 0
	for s in subject_skills:
		var band: Array = LevelRules.band_of(str(s.grade))
		highest = maxi(highest, int(band[1]))
		if not bool(held.call(str(s.skill))) and (open == NONE or int(band[0]) < open):
			open = int(band[0])
	return open if open != NONE else LevelRules.clamp_level(highest + Rules.num("LEVEL_STEP"))


## Replay a scripted child (web rules/sim.ts levelTrace): the level after each warm-up and play answer.
## `script`: {pick, warmup: [bool], play: [{item, right}], available?: [level text]} (available caps the warm-up).
static func level_trace(script: Dictionary) -> Dictionary:
	var w := warmup_start(script.pick)
	if script.has("available"):
		var levels: Array = script.available.map(func(t): return LevelRules.level_index(t))
		w = capped_warmup_start(script.pick, levels)
	var warm := []
	for right in script.warmup:
		w = warmup_step(w, bool(right))
		warm.append(LevelRules.level_text(int(w.level)))
	var level := play_start(int(w.level))
	var start := LevelRules.level_text(level)
	var window := []
	var out := []
	for answer in script.play:
		var move := LevelRules.after_answer(level, window, answer)
		level = int(move.level)
		window = move.window
		out.append(LevelRules.level_text(level))
	return {"warmup": warm, "start": start, "play": out}
