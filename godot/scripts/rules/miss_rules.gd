class_name MissRules
extends RefCounted
## The miss ladder and the offers (web player/lifecycle.ts ladderStep, rules/miss.ts, closest.ts, cpa.ts).
## Miss 1: a nudge (never the answer). Miss 2: a different, similar question worked step by step, then back
## to the child's own (Content.near_twin). Miss 3+: narrowed. Two different questions missed first try offer
## the picture version, then the skill underneath; objects, then pictures, then numbers inside a skill.

const NONE := LevelRules.NONE


## The hint step after `misses` misses on one question.
static func ladder_step(misses: int) -> String:
	var worked := Rules.num("WORKED_EXAMPLE_THRESHOLD")
	if misses > worked:
		return "narrowed"
	return "worked" if misses >= worked else "nudge"


## The offer after a first-try miss: {kind: "picture", level} or {kind: "underneath", skill}, or null.
## `misses`: item ids missed first try since the skill's level last changed.
static func offer_after_miss(misses: Array, cpa_now: String, underneath: Variant) -> Variant:
	var distinct := {}
	for m in misses:
		distinct[str(m)] = true
	if distinct.size() < Rules.num("OFFER_AFTER_DIFFERENT_MISSES"):
		return null
	var order: Array = Rules.value("CPA_ORDER")
	var at := order.find(cpa_now)
	if at > 0:
		return {"kind": "picture", "level": order[at - 1]}
	return null if underneath == null else {"kind": "underneath", "skill": underneath}


## The offer if the current question is missed first try (web offerOnMiss): the first-try misses in the
## skill's level window plus this question.
static func offer_on_miss(window: Array, item_id: String, cpa_now: String, underneath: Variant) -> Variant:
	var misses := window.filter(func(c): return not bool(c.right)).map(func(c): return str(c.item))
	misses.append(item_id)
	return offer_after_miss(misses, cpa_now, underneath)


## The skill underneath a row ({skill, grade, builds_on?}): a NEW row's builds-on, else the first code
## prerequisite, else the skill of the place's next lower row (a different skill), else null.
static func underneath_skill(row: Dictionary, prerequisites: Array, place_rows: Array) -> Variant:
	if row.get("builds_on") != null and str(row.builds_on) != "":
		return row.builds_on
	if not prerequisites.is_empty():
		return prerequisites[0]
	var rank: Dictionary = ActivityData.GRADE_RANK
	var best: Variant = null
	for r in place_rows:
		if int(rank[r.grade]) < int(rank[row.grade]) and r.skill != row.skill:
			if best == null or int(rank[r.grade]) > int(rank[best.grade]):
				best = r
	return null if best == null else best.skill


## The stage to show after `right` first-try right answers in a skill, among the stages the board draws.
static func cpa_stage(right: int, renderable: Array) -> String:
	var order: Array = Rules.value("CPA_ORDER")
	var want := mini(order.size() - 1, maxi(0, right) / Rules.num("CPA_STEP_AFTER_RIGHT"))
	for i in range(want, -1, -1):
		if order[i] in renderable:
			return str(order[i])
	for level in order:
		if level in renderable:
			return str(level)
	return str(order[0])


## The place's row ({id, grade}) closest to `target`, the easier on a tie: {row_id, mode} with mode "level",
## "review" (a row below) or "new" (a row above); {} when the place has none.
static func closest_activity(rows: Array, target: int) -> Dictionary:
	var rank: Dictionary = ActivityData.GRADE_RANK
	var want := int(rank[LevelRules.grade_of_level(target)])
	var best: Variant = null
	for row in rows:
		var r := int(rank[row.grade])
		var d := absi(r - want)
		if best == null or d < absi(int(best.rank) - want) or (d == absi(int(best.rank) - want) and r < int(best.rank)):
			best = {"id": row.id, "rank": r}
	if best == null:
		return {}
	var mode := "level" if int(best.rank) == want else ("review" if int(best.rank) < want else "new")
	return {"row_id": best.id, "mode": mode}
