class_name CheckRules
extends RefCounted
## Learned step two and the review schedule that replaces the 14-day half-life (web rules/checks.ts). A held
## skill gets a 3-question check 7 days later (2 right pass, 2 wrong end it), then one question at 21 days
## and one at 56; a miss there brings the 3-question check back; a failed check returns the skill to normal
## learning (rewards stay, `ever_held` keeps later skills open). Rows: {skill, stage, due_at (ms or null),
## right, wrong, held_at?, ever_held, from?, failed_at?}. Old saves keep their dates (`from_legacy`). Step one
## (step_one_held) is the web rule: 4 different first-try rights, one from the hardest third, and 95%.


static func _spot(i: int) -> int:
	return int(Rules.value("CHECK_SPOT_DAYS")[i])


## The row a skill gets when it reaches step one: the 3-question check, due 7 days later.
static func on_held(skill: String, now: int) -> Dictionary:
	return {"skill": skill, "stage": "check3", "due_at": now + Rules.days(Rules.num("CHECK_FIRST_DAYS")),
		"right": 0, "wrong": 0, "held_at": now, "ever_held": true}


## The row of a probably-known skill (below the warm-up's start): one spot question, due now.
static func probably_row(skill: String, now: int) -> Dictionary:
	return {"skill": skill, "stage": "probably", "due_at": now, "right": 0, "wrong": 0, "ever_held": false,
		"from": "warmup"}


static func _moved(row: Dictionary, stage: String, due_at: Variant, ever_held: bool) -> Dictionary:
	var out := row.duplicate()
	out.stage = stage
	out.due_at = due_at
	out.right = 0
	out.wrong = 0
	out.ever_held = ever_held
	return out


## A check row after one check answer on its skill.
static func after_answer(row: Dictionary, right: bool, now: int) -> Dictionary:
	var held := bool(row.ever_held)
	match str(row.stage):
		"check3":
			var next := row.duplicate()
			next.right = int(row.right) + (1 if right else 0)
			next.wrong = int(row.wrong) + (0 if right else 1)
			if int(next.right) >= Rules.num("CHECK_PASS"):
				return _moved(next, "spot21", now + Rules.days(_spot(0)), held)
			if int(next.wrong) >= Rules.num("CHECK_PASS"):
				var failed := _moved(next, "learning", null, held)
				failed["failed_at"] = now  # step one needs fresh evidence after this
				return failed
			return next
		"spot21":
			return _moved(row, "spot56", now + Rules.days(_spot(1)), held) if right else _moved(row, "check3", now, held)
		"spot56":
			return _moved(row, "kept", null, held) if right else _moved(row, "check3", now, held)
		"probably":
			return _moved(row, "spot56", now + Rules.days(_spot(1)), true) if right else _moved(row, "check3", now, held)
	return row.duplicate()


## The P(known) a skill keeps after its 3-question check fails: just under step one, so it is learned again.
## It stays there until step one is shown again on answers after the failure (`failed_at`, solved_since).
static func p_known_after_failed_check(p_known: float) -> float:
	return gated_p_known(0.0, p_known, false)


## Whether a skill's questions were answered right across their range (web mastery/evidence.ts rangeShown):
## at least MASTERY_MIN_ITEMS different ones (all of them when fewer), one from the hardest third. `ladder`:
## the skill's item ids in content order, easiest first; `solved`: ids answered right on the first try.
static func range_shown(ladder: Array, solved: Array) -> bool:
	if ladder.is_empty():
		return true
	var need := mini(Rules.num("MASTERY_MIN_ITEMS"), ladder.size())
	var hard: Dictionary = Rules.value("MASTERY_HARD_FROM")
	var hard_from := int(floor(float((ladder.size() - 1) * int(hard.num)) / int(hard.den)))
	var done := 0
	var has_hard := false
	for i in ladder.size():
		if ladder[i] in solved:
			done += 1
			has_hard = has_hard or i >= hard_from
	return done >= need and has_hard


## Learned step one (web rules/checks.ts stepOneHeld): the range shown and 95%.
static func step_one_held(p_known: float, ladder: Array, solved: Array) -> bool:
	return p_known >= Rules.real("MASTERY_THRESHOLD") and range_shown(ladder, solved)


## The P(known) to store after an update: BKT's own, except that crossing 95% without the range behind it is
## held just under it. A skill already held stays so (web gatedPKnown).
static func gated_p_known(before: float, after: float, shown: bool) -> float:
	var bar := Rules.real("MASTERY_THRESHOLD")
	if before >= bar or shown:
		return after
	return minf(after, bar - Rules.real("STEP_ONE_MARGIN"))


## One skill's items answered right after `since` (NONE-like null: all), each once (web solvedSince).
static func solved_since(skill: String, attempts: Array, since: Variant) -> Array:
	var out := {}
	for a in attempts:
		if a is Dictionary and bool(a.get("correct", false)) and skill in (a.get("skills", []) as Array) \
				and (since == null or float(a.get("ts", 0)) > float(since)):
			out[str(a.get("activity_id", a.get("id")))] = true
	return out.keys()


## The checks due now, oldest due first, ties by skill id.
static func due(rows: Array, now: int) -> Array:
	var out := rows.filter(func(r): return r.get("due_at") != null and int(r.due_at) <= now)
	out.sort_custom(func(a, b):
		if int(a.due_at) != int(b.due_at):
			return int(a.due_at) < int(b.due_at)
		return str(a.skill) < str(b.skill))
	return out


## Learned for good: the 7-day check has passed (21, 56 or kept).
static func learned_for_good(row: Dictionary) -> bool:
	return str(row.stage) in ["spot21", "spot56", "kept"]


## When the retired 14-day half-life would have reviewed a skill, kept only so old saves wait no longer.
static func legacy_review_due_at(p_known: float, last_seen_at: int) -> int:
	var floor_p := float(Rules.value("BKT_DEFAULTS").pInit)
	var bar := Rules.real("LEGACY_REVIEW_THRESHOLD")
	if p_known <= bar:
		return last_seen_at
	var half_life := float(Rules.days(Rules.num("LEGACY_HALF_LIFE_DAYS")))
	return last_seen_at + roundi(half_life * log((p_known - floor_p) / (bar - floor_p)) / log(2.0))


## The check row an old save's mastered skill gets, written once: the 3-question check, due at the earlier
## of last seen + 7 days and the half-life's date; due now with no last-seen time (every Godot save before
## step 3). {} for a skill that is not mastered. `m`: {skill, p_known, last_seen_at?}.
static func from_legacy(m: Dictionary, now: int) -> Dictionary:
	if float(m.p_known) < Rules.real("MASTERY_THRESHOLD"):
		return {}
	var row := {"skill": m.skill, "stage": "check3", "due_at": now, "right": 0, "wrong": 0, "ever_held": true,
		"from": "legacy"}
	if m.get("last_seen_at") != null:
		var seen := int(m.last_seen_at)
		row.due_at = mini(seen + Rules.days(Rules.num("CHECK_FIRST_DAYS")), legacy_review_due_at(float(m.p_known), seen))
		row["held_at"] = seen
	return row
