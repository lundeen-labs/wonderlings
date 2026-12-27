class_name LevelRules
extends RefCounted
## The level scale and its moves (web rules/level.ts). A level is a half-grade index, 0 (K.0) to 11 (5.5),
## stored as text so the scale can change without a migration; the rules work on indices. NONE (-1) stands
## for the web's null: unknown text, no target yet. A drop is never shown: the land sees the peak.
## Rows are {skill, level, set_at, peak?}; window entries {item, right}.

const NONE := -1


static func names() -> Array:
	return Rules.value("LEVEL_NAMES")


static func top() -> int:
	return names().size() - 1


## Keep an index on the scale.
static func clamp_level(i: float) -> int:
	return clampi(roundi(i), 0, top())


## "1.5" -> 3; text this build does not know -> NONE.
static func level_index(text: Variant) -> int:
	return names().find(str(text)) if text != null else NONE


## 3 -> "1.5", clamped to the scale.
static func level_text(i: int) -> String:
	return str(names()[clamp_level(i)])


## The grades in order, read off the scale: "K", "1" ... "5".
static func grades() -> Array:
	var out := []
	var per := Rules.num("LEVELS_PER_GRADE")
	for i in range(0, names().size(), per):
		out.append(str(names()[i]).get_slice(".", 0))
	return out


## The two levels of a grade: "2" -> [4, 5].
static func band_of(grade: String) -> Array:
	var per := Rules.num("LEVELS_PER_GRADE")
	var low := grades().find(grade) * per
	return [low, low + per - 1]


## The grade a level is in: 5 -> "2".
static func grade_of_level(i: int) -> String:
	return str(grades()[clamp_level(i) / Rules.num("LEVELS_PER_GRADE")])


## x.0 plays the easier half of a skill's questions, x.5 the harder half.
static func half_of_level(i: int) -> String:
	return "first" if clamp_level(i) % Rules.num("LEVELS_PER_GRADE") == 0 else "second"


## The level after one counted (practice) answer: down on two different questions missed in a row or under
## 60% once there are 6 answers; up at 8 or more right and 85%; a move clears the window.
static func after_answer(level: int, window: Array, answer: Dictionary) -> Dictionary:
	var w := window.duplicate(true)
	w.append(answer)
	var right := w.filter(func(c): return bool(c.right)).size()
	var n_tail := Rules.num("LEVEL_DOWN_MISSES_IN_ROW")
	var tail := w.slice(maxi(0, w.size() - n_tail))
	var items := {}
	var all_missed := true
	for c in tail:
		items[str(c.item)] = true
		all_missed = all_missed and not bool(c.right)
	var two_missed := tail.size() == n_tail and all_missed and items.size() == tail.size()
	var low_share := w.size() >= Rules.num("LEVEL_DOWN_AFTER") \
		and float(right) / w.size() < Rules.real("LEVEL_DOWN_ACCURACY")
	if two_missed or low_share:
		return {"level": clamp_level(level - Rules.num("LEVEL_STEP")), "moved": "down", "window": []}
	if right >= Rules.num("LEVEL_UP_RIGHT") and float(right) / w.size() >= Rules.real("LEVEL_UP_ACCURACY"):
		return {"level": clamp_level(level + Rules.num("LEVEL_STEP")), "moved": "up", "window": []}
	return {"level": level, "moved": null, "window": w}


## The level shown for a skill: its peak, so a drop is never seen. Unknown text is shown as it is.
static func shown_level(row: Dictionary) -> String:
	var level := level_index(row.get("level"))
	var peak := level_index(row.get("peak")) if row.has("peak") else NONE
	if level == NONE:
		return str(row.get("peak", row.get("level")))
	return level_text(maxi(level, peak))


## The peak to save with a new level: the higher of the old peak (or level) and the new level.
static func peak_after(row: Dictionary, next: int) -> String:
	var before := level_index(shown_level(row)) if not row.is_empty() else NONE
	return level_text(maxi(before, next))


## One counted answer applied to a skill's saved row (web rules/levelRecord.ts levelRecord): {row, moved,
## new_peak, window}. `saved` is {} or null for no row; `fallback` the place's level (NONE: no start yet). A row
## whose level or peak this build cannot read is left as it is (row null); a move keeps the row's other
## fields, and new_peak is true only past the old peak.
static func level_record(skill: String, saved: Variant, fallback: int, window: Array, answer: Dictionary, now: int) -> Dictionary:
	var has_row: bool = saved is Dictionary and not (saved as Dictionary).is_empty()
	var level := level_index(saved.get("level")) if has_row else fallback
	var unreadable: bool = has_row and (level == NONE or (saved.has("peak") and level_index(saved.peak) == NONE))
	if unreadable or level == NONE:
		return {"row": null, "moved": null, "new_peak": false, "window": window.duplicate(true)}
	var move := after_answer(level, window, answer)
	if move.moved == null:
		return {"row": null, "moved": null, "new_peak": false, "window": move.window}
	var before: Dictionary = saved if has_row else {"level": level_text(level)}
	var row: Dictionary = (saved as Dictionary).duplicate(true) if has_row else {}
	row["skill"] = skill
	row["level"] = level_text(int(move.level))
	row["set_at"] = now
	row["peak"] = peak_after(before, int(move.level))
	var new_peak := int(move.level) > level_index(shown_level(before))
	return {"row": row, "moved": move.moved, "new_peak": new_peak, "window": move.window}


## A skill's window rebuilt from the attempt log (web windowFromAttempts): its practice answers (primary
## skill) after the row was last set, oldest first; answers with no kind predate the levels and never count.
static func window_from_attempts(skill: String, saved: Variant, attempts: Array) -> Array:
	var since := -INF
	if saved is Dictionary and saved.has("set_at"):
		since = float(saved.set_at)
	var mine := attempts.filter(func(a): return a is Dictionary and str(a.get("kind", "")) == "practice" \
		and not (a.skills as Array).is_empty() and str(a.skills[0]) == skill and float(a.ts) > since)
	mine.sort_custom(func(a, b): return float(a.ts) < float(b.ts))
	return mine.map(func(a): return {"item": str(a.get("activity_id", a.get("id"))), "right": bool(a.correct)})


## A land's own skills with their shown levels (peaks only), in the land's order; unplayed skills left out.
static func land_levels(land_skills: Array, rows: Array) -> Array:
	var by_skill := {}
	for r in rows:
		by_skill[str(r.skill)] = r
	var out := []
	for skill in land_skills:
		if by_skill.has(skill):
			out.append({"skill": skill, "shown": shown_level(by_skill[skill])})
	return out


## The level a place plays at: the most recently set known level among its skills, else the subject start.
static func place_target(place_skills: Array, rows: Array, subject_start: int) -> int:
	var best_at := -INF
	var best := NONE
	for r in rows:
		var level := level_index(r.get("level"))
		if not (r.skill in place_skills) or level == NONE:
			continue
		if best == NONE or float(r.set_at) > best_at:
			best_at = float(r.set_at)
			best = level
	return best if best != NONE else subject_start


## The extra choice cost of a question at `item_grade` when the place plays at `target`: each half grade the
## grade's first level sits above the target. Easier questions, unknown grades ("") or targets cost nothing.
static func level_cost(item_grade: String, target: int) -> float:
	if item_grade == "" or target == NONE:
		return 0.0
	var above: int = band_of(item_grade)[0] - target
	return above * Rules.real("LEVEL_COST_PER_HALF") if above > 0 else 0.0
