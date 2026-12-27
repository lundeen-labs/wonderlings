class_name Mastery
extends RefCounted
## Bayesian Knowledge Tracing + item selection — the same model and parameters as
## the web build (mastery/bkt.ts, mastery/select.ts). Mastery state is a Dictionary
## skill -> P(known).
##
## One deliberate improvement over the web selector: it picked the FIRST closest
## item, so every item of a skill tied and the child saw the same question again
## and again. Here ties within a small epsilon are broken at random (seeded RNG
## passed in, so tests are deterministic) and recently-seen items are skipped.

const P_INIT := 0.2
const P_TRANSIT := 0.15
const P_SLIP := 0.1
const P_GUESS := 0.2
## Target P(success) band — aim for the middle of [0.75, 0.85] (desirable difficulty).
const BAND_MIN := 0.75
const BAND_MAX := 0.85
const TIE_EPS := 0.001
## Don't repeat any of the last N items while there is anything else to play.
const RECENT_WINDOW := 6


static func p_known(mastery: Dictionary, skill: String) -> float:
	return float(mastery.get(skill, P_INIT))


static func update(p: float, correct: bool, guess := P_GUESS) -> float:
	var num: float
	var den: float
	if correct:
		num = p * (1.0 - P_SLIP)
		den = p * (1.0 - P_SLIP) + (1.0 - p) * guess
	else:
		num = p * P_SLIP
		den = p * P_SLIP + (1.0 - p) * (1.0 - guess)
	var posterior := p if den == 0.0 else num / den
	var learn := P_TRANSIT if correct else 0.0
	return clampf(posterior + (1.0 - posterior) * learn, 0.0, 1.0)


## The chance of a lucky right answer: a true-or-false seesaw has two buttons, a coin flip
## (web shell/session.ts bktParamsFor).
static func guess_for(activity: Dictionary) -> float:
	if activity.get("type", "") == "balance_equation" and activity.get("missing", "") == "neither":
		return 0.5
	return P_GUESS


static func predict(p: float) -> float:
	return p * (1.0 - P_SLIP) + (1.0 - p) * P_GUESS


## Update every skill an activity exercises. The signal is FIRST-TRY correctness:
## a miss followed by a fix is a slip, not evidence of knowing (web: firstTry).
static func record(mastery: Dictionary, activity: Dictionary, first_try_correct: bool) -> Array:
	var newly_mastered := []
	for s in activity.skills:
		var before := p_known(mastery, s)
		var after := update(before, first_try_correct, guess_for(activity))
		mastery[s] = after
		if before < Skills.MASTERY_THRESHOLD and after >= Skills.MASTERY_THRESHOLD:
			newly_mastered.append(s)
	return newly_mastered


static func playable(items: Array, mastery: Dictionary, bypass := false) -> Array:
	var mastered := Skills.mastered_set(mastery)
	var out := []
	for it in items:
		var all_unlocked := true
		var all_mastered := true
		for s in it.skills:
			if not Skills.is_unlocked(s, mastered):
				all_unlocked = false
			if not mastered.has(s):
				all_mastered = false
		if (bypass or all_unlocked) and not all_mastered:
			out.append(it)
	return out


## Every item that exercises one of a region's skills, in content order.
static func region_items(region_id: String) -> Array:
	var region_skills: Array = Skills.region(region_id).get("skills", [])
	var in_region := []
	for it in Content.all_items():
		for s in it.skills:
			if s in region_skills:
				in_region.append(it)
				break
	return in_region


## Pick the next activity for a region: closest predicted success to the band
## centre plus `cost` (step 3: the place's level and the build share, rules/play_book.gd),
## random among ties, never one of the recent items if avoidable.
static func select_next(region_id: String, mastery: Dictionary, recent: Array,
		rng: RandomNumberGenerator, bypass := false, cost := Callable()) -> Dictionary:
	var pool := playable(region_items(region_id), mastery, bypass)
	if pool.is_empty():
		return {}
	var fresh := pool.filter(func(it): return not (it.id in recent))
	if not fresh.is_empty():
		pool = fresh
	var target := (BAND_MIN + BAND_MAX) / 2.0
	var best_dist := INF
	var ties := []
	for it in pool:
		var total := 0.0
		for s in it.skills:
			total += predict(p_known(mastery, s))
		var dist := absf(total / it.skills.size() - target) + (float(cost.call(it)) if cost.is_valid() else 0.0)
		if dist < best_dist - TIE_EPS:
			best_dist = dist
			ties = [it]
		elif absf(dist - best_dist) <= TIE_EPS:
			ties.append(it)
	return ties[rng.randi_range(0, ties.size() - 1)]
