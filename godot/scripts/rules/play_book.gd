class_name PlayBook
extends RefCounted
## One child's play at one place, by the step 3 rules (web shell/session.ts, sessionPick.ts, sessionLevels.ts,
## sessionChecks.ts). Writes straight into the active profile's tables (SaveFile.profile_table), so the next
## save keeps them. Picks: the warm-up while it is owed, then a due check at most once in any 5 questions
## (never the first question when the place has new work; a finished place fills the gaps with stretch practice), then practice by the band plus the place's level
## cost and the build share, with about 1 question in 5 a thinking question. Records each answer by its kind.

## What each kind of answer feeds (web rules/feeds.ts, design section 3.13): the level window, BKT, the
## step-one range, the check schedule. The attempt log takes every kind. A thinking question's board answer
## still teaches the engine; it only never moves the level.
const FEEDS := {
	"practice": {"level": true, "bkt": true, "range": true, "checks": true},
	"review": {"level": false, "bkt": true, "range": true, "checks": true},
	"check": {"level": false, "bkt": true, "range": false, "checks": true},
	"twin": {"level": false, "bkt": true, "range": false, "checks": false},
	"thinking": {"level": false, "bkt": true, "range": true, "checks": true},
	"round": {"level": false, "bkt": true, "range": false, "checks": false},
	"warmup": {"level": false, "bkt": false, "range": false, "checks": false},
}


## The feeds of one kind of answer; an unknown kind feeds as practice (web feedsFor).
static func feeds_for(kind: String) -> Dictionary:
	return FEEDS.get(kind, FEEDS.practice)
const SUBJECT := "math"

var profile: Dictionary
var mastery: Dictionary
var region_id: String
var place_rows: Array
var current: Dictionary = {}
## True when the answer before the current question set a new peak level (a drop, and climbing back after
## one, are never reported).
var level_up := false
var warmup: WarmupRun = null
var _warmup_checked := false
var _served: Array = []
var _modes: Array = []
var _used_steps: Array = []
var _since_thinking := 0
var _windows := {}
## Each skill's item ids in content order (step one's range), built once per book.
var _ladders := {}
## The attempt log as it was when the book opened (this book's answers live in _windows).
var _history: Array = []
## The closest row, the skill underneath, worked rounds, mixing and practice rounds (rules/play_steps.gd).
var steps: PlaySteps


## Open a place's book over a profile and the live mastery. A mastered skill with no check row gets its
## first check once (web checkFromLegacy; Godot saves held no dates, so it is due now). Returns the book.
static func open(p_profile: Dictionary, p_mastery: Dictionary, p_region: String, now: int) -> PlayBook:
	var book := PlayBook.new()
	book.profile = p_profile
	book.mastery = p_mastery
	book.region_id = p_region
	book.place_rows = ActivityData.for_place(p_region)
	book.steps = PlaySteps.new(book)
	book._history = SaveFile.profile_attempts(p_profile).duplicate()
	var checks := SaveFile.profile_table(p_profile, "checks")
	for skill in p_mastery.keys():
		if not checks.has(skill):
			var row := CheckRules.from_legacy({"skill": skill, "p_known": float(p_mastery[skill])}, now)
			if not row.is_empty():
				checks[skill] = row
	return book


## The place's own skills.
func place_skills() -> Array:
	return Skills.region(region_id).get("skills", [])


## Math's start level: the warm-up's, else from the grade picked (one notch easier), else inferred from what
## the child holds, else NONE (play the easiest first).
func subject_start() -> int:
	var saved := LevelRules.level_index(SaveFile.profile_table(profile, "subject_start").get(SUBJECT))
	if saved != LevelRules.NONE:
		return saved
	var pick: Variant = profile.get("grade_picked")
	if pick != null:
		return WarmupRules.play_start(WarmupRules.start_level_for_pick(pick))
	if mastery.is_empty():
		return LevelRules.NONE
	var held := func(s): return float(mastery.get(s, 0.0)) >= Rules.real("MASTERY_THRESHOLD")
	return WarmupRules.inferred_start(WarmupRun.jungle_skills(), held)


## The saved level rows as the rules read them: [{skill, level, set_at, peak?}].
func level_rows() -> Array:
	var out := []
	var levels := SaveFile.profile_table(profile, "levels")
	for skill in levels.keys():
		var r: Variant = levels[skill]
		if r is Dictionary:
			var row: Dictionary = r.duplicate()
			row["skill"] = skill
			row["set_at"] = int(r.get("set_at", 0))
			out.append(row)
	return out


## The level the place plays at now.
func target() -> int:
	return LevelRules.place_target(place_skills(), level_rows(), subject_start())


## The grade of the place's row an item belongs to, or "".
func grade_of(item: Dictionary) -> String:
	var skill: String = item.skills[0]
	for row in place_rows:
		if row.skill == skill or skill in (row.get("covers", []) as Array):
			return str(row.grade)
	return ""


## An item's extra choice cost: the place's level, and a pick question while building is short of half.
func cost(item: Dictionary) -> float:
	var pick := Rules.real("BUILD_PICK_COST") if ShareRules.build_preferred(_modes) and ShareRules.answer_mode(item) == "pick" else 0.0
	return LevelRules.level_cost(grade_of(item), target()) + pick


## The kind the item was served as ("practice" for an item the book did not serve).
func kind_of(item: Dictionary) -> String:
	return str(current.kind) if not current.is_empty() and current.item.id == item.id else "practice"


## The next question: {item, kind, thinking?: {step, line, form, read_aloud, choices?}, worked_example?}, or {}.
func pick(recent: Array, rng: RandomNumberGenerator, bypass: bool, now: int) -> Dictionary:
	if not _warmup_checked:
		_warmup_checked = true
		if WarmupRun.needed(profile, mastery):
			warmup = WarmupRun.new(profile.get("grade_picked"))
	if warmup != null:
		var w := warmup.next_item()
		if not w.is_empty():
			return _note({"item": w, "kind": "warmup"})
	var first := steps.pick_round(recent)  # a running round, then the skill underneath the child took
	if first.is_empty():
		first = steps.pick_underneath(recent)
	if not first.is_empty():
		return _note(first)
	var closest := steps.closest_practice(recent)  # the place has nothing at the child's level: its closest row
	var practice: Dictionary = closest.get("item", Mastery.select_next(region_id, mastery, recent, rng, bypass, cost))
	var review := _pick_check(recent, now)
	var allowed := ShareRules.review_allowed(_served)
	if not review.is_empty() and allowed and (practice.is_empty() or not _served.is_empty()):
		return _note({"item": review, "kind": "check"})
	if practice.is_empty():
		# A finished place: stretch practice between checks, a check only when there is nothing else at all.
		var stretch := _pick_stretch(recent)
		if not stretch.is_empty():
			return _note({"item": stretch, "kind": "practice"})
		return _note({} if review.is_empty() else {"item": review, "kind": "check"})
	var worked := steps.worked_round(practice)
	if not worked.is_empty():
		return _note(worked)
	if closest.get("kind") == "review":
		return _note(closest)
	var mixed := steps.mix(practice, recent)  # a held look-alike on its turn; a thinking line can ride on it too
	if not mixed.is_empty():
		practice = mixed.item
	var thinking := _thinking_for(practice)
	if thinking.is_empty():
		return _note({"item": practice, "kind": "practice"})
	return _note({"item": practice, "kind": "thinking", "thinking": thinking})


## Stretch practice at a finished place (web sessionPick.ts pickStretch, without the endless staircase): the
## cheapest of the place's items not played recently, then by id; {} when every item was just played.
func _pick_stretch(recent: Array) -> Dictionary:
	var items := Mastery.region_items(region_id).filter(func(c): return not (c.id in recent))
	items.sort_custom(func(a, b): return cost(a) < cost(b) or (cost(a) == cost(b) and str(a.id) < str(b.id)))
	return {} if items.is_empty() else items[0]


## A question for the oldest due check among the place's items (cheapest first, then by id), or {}.
func _pick_check(recent: Array, now: int) -> Dictionary:
	var rows := SaveFile.profile_table(profile, "checks").values().filter(func(r): return r is Dictionary)
	for row in CheckRules.due(rows, now):
		var items := Mastery.region_items(region_id).filter(func(c): return row.skill in c.skills and not (c.id in recent))
		items.sort_custom(func(a, b): return cost(a) < cost(b) or (cost(a) == cost(b) and str(a.id) < str(b.id)))
		if not items.is_empty():
			return items[0]
	return {}


## The thinking question a practice question carries on its turn (the K-1 form only, as on the web).
func _thinking_for(item: Dictionary) -> Dictionary:
	if not ThinkRules.thinking_slot(_since_thinking, "practice"):
		return {}
	var grade := grade_of(item)
	var row: Dictionary = steps.row_of(item)  # the row the item belongs to, so the line fits the board
	var ask: Variant = null if grade == "" or row.is_empty() else ThinkRules.thinking_ask(ThinkRules.thinking_form(grade), row.get("reasons"), row.get("reason_parts"))
	if ask == null:
		return {}
	var check: Variant = SaveFile.profile_table(profile, "checks").get(item.skills[0])
	var held: bool = check is Dictionary and bool(check.get("ever_held", false))
	var step := ThinkRules.thinking_step(grade, held, _used_steps, false)
	_used_steps.append(step)
	var out := {"step": step, "line": ThinkRules.thinking_line(step, str(row.child_thinks)), "form": ask.form, "read_aloud": ThinkRules.thinking_read_aloud(grade)}
	if ask.has("choices"):
		out["choices"] = ask.choices
	return out


func _note(served: Dictionary) -> Dictionary:
	current = served
	if served.is_empty():
		return served
	_served.append(served.kind)
	_modes.append(ShareRules.answer_mode(served.item))
	if served.kind == "practice":
		steps.consider_round(served.item, _served.size())
	if served.kind == "thinking":
		_since_thinking = 0
	elif served.kind == "practice":
		_since_thinking += 1
	return served


## Record one answer (first try) by the kind it was served as; returns the skills that just became mastered.
func record(item: Dictionary, correct: bool, now: int) -> Array:
	var kind := kind_of(item)
	var feeds := feeds_for(kind)
	level_up = false
	if kind == "warmup" and warmup != null:
		warmup.answer(item, correct, now)
		if warmup.done():
			warmup.finish(profile, mastery, now)
			warmup = null
		return []
	var log := SaveFile.profile_attempts(profile)
	var before := {}
	for s in item.skills:
		before[s] = Mastery.p_known(mastery, s)
	var newly: Array = Mastery.record(mastery, item, correct) if feeds.bkt else []
	if feeds.bkt:
		newly = _gate_step_one(item, correct and feeds.range, before, log)
	log.append({"id": item.id, "skills": item.skills, "correct": correct, "ts": now, "kind": kind})
	if kind == "round":
		steps.round_answered(now)  # a round ends inside, never on a clock shown
	if feeds.checks:
		_record_checks(item, kind, correct, now)
	if feeds.level:
		level_up = _record_level(item, correct, now) == "up"
	return newly


## Learned step one, the web rule (rules/checks.ts stepOneHeld): a skill crossing 95% without 4 different
## first-try rights (one from the hardest third) is held just under it. After a failed check only right answers
## since the failure count. Only kinds with `range` are range evidence. Returns the skills newly held.
func _gate_step_one(item: Dictionary, counts: bool, before: Dictionary, log: Array) -> Array:
	var newly := []
	var bar := Rules.real("MASTERY_THRESHOLD")
	var checks := SaveFile.profile_table(profile, "checks")
	for s in item.skills:
		var row: Variant = checks.get(s)
		var since: Variant = row.get("failed_at") if row is Dictionary else null
		var evidence := log.duplicate()
		if counts:  # a right answer of a kind that is range evidence (feeds_for(kind).range)
			evidence.append({"id": item.id, "skills": item.skills, "correct": true, "ts": INF})
		var shown := CheckRules.range_shown(_ladder(s), CheckRules.solved_since(s, evidence, since))
		mastery[s] = CheckRules.gated_p_known(float(before[s]), float(mastery[s]), shown)
		if float(before[s]) < bar and float(mastery[s]) >= bar:
			newly.append(s)
	return newly


## A skill's item ids in content order, easiest first (web skillLadders).
func _ladder(skill: String) -> Array:
	if not _ladders.has(skill):
		_ladders[skill] = Content.all_items().filter(func(c): return skill in c.skills).map(func(c): return c.id)
	return _ladders[skill]


## The check schedule (web sessionChecks.ts record): a check answer moves its skills' rows; a right practice
## answer passes the due skills it also uses; a skill reaching step one gets its check in 7 days.
func _record_checks(item: Dictionary, kind: String, correct: bool, now: int) -> void:
	var checks := SaveFile.profile_table(profile, "checks")
	var due := CheckRules.due(checks.values().filter(func(r): return r is Dictionary), now)
	if kind == "check":
		for row in due.filter(func(r): return r.skill in item.skills):
			var next := CheckRules.after_answer(row, correct, now)
			checks[row.skill] = next
			if row.stage == "check3" and next.stage == "learning":
				mastery[row.skill] = CheckRules.p_known_after_failed_check(float(mastery.get(row.skill, 0.0)))
	elif correct:
		var skill: String = item.skills[0]
		var due_skills := due.map(func(r): return r.skill)
		for s in ShareRules.implicit_review(item.skills, skill, due_skills, Skills.prerequisites(skill), null):
			checks[s] = CheckRules.after_answer(checks[s], true, now)
	for s in item.skills:
		var row: Variant = checks.get(s)
		var held := float(mastery.get(s, 0.0)) >= Rules.real("MASTERY_THRESHOLD")
		if held and (not (row is Dictionary) or row.stage == "learning"):
			checks[s] = CheckRules.on_held(s, now)


## The level window (practice only, web sessionLevels.ts): rebuilt from the profile's attempt log the first
## time a skill is answered in this book, so it carries over between visits; the level moves by the rules and
## is saved with its peak. A level this build cannot read is left as it is. Returns "up" only for a new peak.
func _record_level(item: Dictionary, correct: bool, now: int) -> Variant:
	var skill: String = item.skills[0]
	var levels := SaveFile.profile_table(profile, "levels")
	var saved: Dictionary = levels.get(skill, {}) if levels.get(skill) is Dictionary else {}
	if not _windows.has(skill):
		_windows[skill] = LevelRules.window_from_attempts(skill, saved, _history)
	var result := LevelRules.level_record(skill, saved, target(), _windows[skill], {"item": item.id, "right": correct}, now)
	_windows[skill] = result.window
	if result.row == null:
		return null
	var row: Dictionary = result.row
	row.erase("skill")
	levels[skill] = row
	if result.moved == "up" and not bool(result.new_peak):
		return "regained"
	return result.moved
