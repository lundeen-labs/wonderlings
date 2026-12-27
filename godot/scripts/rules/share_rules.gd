class_name ShareRules
extends RefCounted
## The shares of a session (web rules/share.ts, mix.ts, rounds.ts): at most 1 review or check in any 5
## questions, oldest due first; a right answer on work that uses an older skill counts as that skill's due
## question; at least half of every 10 questions are built, not picked; a new skill plays alone for its
## first 6 questions, then every 3rd is a held look-alike; practice rounds end inside, never on a clock.
## Served kinds: practice, review, check, worked, twin, thinking, round, warmup.

const REVIEW_KINDS := ["review", "check"]
## Kinds the 1-in-5 window does not count: worked examples, practice rounds and the warm-up.
const UNCOUNTED := ["worked", "round", "warmup"]


## Whether a review or check may be served now: none among the last 4 counted questions.
static func review_allowed(last_served: Array) -> bool:
	var counted := last_served.filter(func(k): return not (str(k) in UNCOUNTED))
	var keep := Rules.num("REVIEW_WINDOW") - Rules.num("REVIEW_MAX_IN_WINDOW")
	var recent := counted.slice(maxi(0, counted.size() - keep))
	return recent.filter(func(k): return str(k) in REVIEW_KINDS).size() < Rules.num("REVIEW_MAX_IN_WINDOW")


## The due skills a question also uses, which a first-try right answer passes (sorted): skills the item is
## tagged with, direct prerequisites of its primary skill, or its skill underneath. Never the primary.
static func implicit_review(item_skills: Array, primary: String, due_skills: Array, prerequisites: Array,
		underneath: Variant) -> Array:
	var uses := item_skills + prerequisites + ([underneath] if underneath != null else [])
	var out := due_skills.filter(func(s): return s != primary and s in uses)
	out.sort()
	return out


## How a question is answered, "build" or "pick"; the true-or-false seesaw is picked.
static func answer_mode(item: Dictionary) -> String:
	if item.get("type", "") == "balance_equation" and item.get("missing", "") == "neither":
		return "pick"
	return str(Rules.value("ANSWER_BY_TYPE").get(item.get("type", ""), "build"))


## Whether the next question should be a building one: fewer than half of the last 10 were.
static func build_preferred(last_modes: Array) -> bool:
	var recent := last_modes.slice(maxi(0, last_modes.size() - Rules.num("BUILD_WINDOW")))
	if recent.is_empty():
		return false
	var built := recent.filter(func(m): return m == "build").size()
	return float(built) / recent.size() < Rules.real("BUILD_MIN_SHARE")


## The look-alike to serve now, or null for the new skill itself (`look_alikes` oldest practised first).
static func mix_slot(counted_on_new: int, practice_since_mix: int, look_alikes: Array, new_is_no_mix: bool,
		is_no_mix: Callable, is_held: Callable) -> Variant:
	if counted_on_new < Rules.num("MIX_ALONE_QUESTIONS") or practice_since_mix < Rules.num("MIX_EVERY") - 1:
		return null
	for s in look_alikes:
		if bool(is_held.call(s)) and not (new_is_no_mix and bool(is_no_mix.call(s))):
			return s
	return null


## The look-alikes of a skill, in list order (web lookAlikesOf; the pairs live in rules.json).
static func look_alikes_of(skill: String) -> Array:
	var out := []
	for pair in Rules.value("MIX_LOOK_ALIKES"):
		if pair[0] == skill:
			out.append(pair[1])
		elif pair[1] == skill:
			out.append(pair[0])
	return out


## Whether a skill is in a no-mix group (new letter sounds, new words).
static func is_no_mix(skill: String) -> bool:
	for group in (Rules.value("MIX_NO_MIX_GROUPS") as Dictionary).values():
		if skill in group:
			return true
	return false


## What a skill practises (web roundKindFor): "facts" when more than half of its questions are fact-pad ones
## (a round then asks only those), "words" for a word skill, else "other".
static func round_kind_for(skill: String, item_types: Array) -> String:
	var facts := item_types.filter(func(t): return t == "fact_recall").size()
	if not item_types.is_empty() and float(facts) / item_types.size() > Rules.real("ROUND_FACT_SHARE"):
		return "facts"
	return "words" if skill in Rules.value("MIX_NO_MIX_GROUPS").words else "other"


## Whether a round may be offered now: round_offered, and only after ROUND_OFFER_AFTER questions of the visit.
static func round_offer_now(served: int, kind: String, held: bool, offered: bool) -> bool:
	return served >= Rules.num("ROUND_OFFER_AFTER") and round_offered(kind, held, offered)


## Whether a practice round may be offered: facts or words, once held, once a session.
static func round_offered(kind: String, held: bool, offered_this_session: bool) -> bool:
	return kind != "other" and held and not offered_this_session


## The worked rounds a skill's first question opens with (web workedRoundsFor): NEW_SKILL_WORKED_ROUNDS when the
## child never met the skill, none when met before or probably known.
static func worked_rounds_for(met_before: bool, stage: Variant) -> int:
	return 0 if met_before or stage == "probably" else Rules.num("NEW_SKILL_WORKED_ROUNDS")


## Whether a round is over: about a minute inside (never shown), or 15 questions.
static func round_ends(elapsed_ms: int, answered: int) -> bool:
	return elapsed_ms >= Rules.num("ROUND_MAX_MS") or answered >= Rules.num("ROUND_MAX_QUESTIONS")
