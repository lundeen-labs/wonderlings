class_name WarmupRun
extends RefCounted
## The math warm-up in play (web placement/placement.ts): six questions from res://data/warmup.json on the
## staircase of WarmupRules, never saying right or wrong (the same thank-you after either). When it ends it
## saves math's start one notch below where it ended, marks math's warm-up done, logs each answer as kind
## `warmup` and seeds every Jungle skill wholly below the start at 60% with a spot question due now; it never
## marks anything held, unlocks a place or earns a Wonderling. Runs once, for a child with no progress yet.

const DATA_PATH := "res://data/warmup.json"
const VERSION := 1
const SUBJECT := "math"

static var _data: Dictionary = {}

var state: Dictionary
var asked: Array = []
var answers: Array = []


func _init(pick: Variant) -> void:
	var levels: Array = (data().get("items", {}) as Dictionary).keys().map(func(t): return LevelRules.level_index(t))
	state = WarmupRules.capped_warmup_start(pick, levels)


## warmup.json, loaded once: {items: {level text: [item ids]}, acks}. Empty when missing or of another version.
static func data() -> Dictionary:
	if _data.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(DATA_PATH))
		if parsed is Dictionary and int(parsed.get("version", 0)) == VERSION:
			_data = parsed
	return _data


## Whether a child still owes the warm-up: math's is not done, and no mastery or attempt yet (an existing
## child counts as placed, web placement/firstLaunch.ts).
static func needed(profile: Dictionary, mastery: Dictionary) -> bool:
	var done: Variant = profile.get("warmup_done", {})
	var attempts: Variant = profile.get("attempts", [])
	var has_attempts := typeof(attempts) == TYPE_ARRAY and not (attempts as Array).is_empty()
	return not (done is Dictionary and done.get(SUBJECT) == true) and mastery.is_empty() and not has_attempts


## The score-free thank-you after the n-th answer: the same words after a right or a wrong answer.
static func ack(n: int) -> String:
	var acks: Array = data().get("acks", ["Thank you for showing me!"])
	return str(acks[n % acks.size()])


## The question to ask now ({} when done): one not asked yet at the nearest level with questions.
func next_item() -> Dictionary:
	if bool(state.done):
		return {}
	var items: Dictionary = data().get("items", {})
	var levels: Array = items.keys().map(func(t): return LevelRules.level_index(t))
	var level := WarmupRules.warmup_item_level(state, levels)
	if level == LevelRules.NONE:
		return {}
	var ids: Array = items[LevelRules.level_text(level)]
	var id: Variant = null
	for i in ids:
		if not (i in asked):
			id = i
			break
	if id == null:
		id = ids[asked.size() % ids.size()]
	for it in Content.all_items():
		if it.id == id:
			return it
	return {}


## One warm-up answer (the first try).
func answer(item: Dictionary, correct: bool, now: int) -> void:
	asked.append(item.id)
	answers.append({"id": item.id, "skills": item.skills, "correct": correct, "ts": now, "kind": "warmup"})
	state = WarmupRules.warmup_step(state, correct)


func done() -> bool:
	return bool(state.done)


## The Jungle's skills with the grade of the row that teaches each (the lowest among its places' rows).
static func jungle_skills() -> Array:
	var grade := {}
	var rank: Dictionary = ActivityData.GRADE_RANK
	for region in Skills.REGIONS:
		for row in ActivityData.for_place(region.id):
			for s in [row.skill] + (row.get("covers", []) as Array):
				if not grade.has(s) or int(rank[row.grade]) < int(rank[grade[s]]):
					grade[s] = row.grade
	var out := []
	for region in Skills.REGIONS:
		for s in region.skills:
			if grade.has(s):
				out.append({"skill": s, "grade": grade[s]})
	return out


## Save the finished warm-up into the profile (and the live mastery): the start, done, the answers, the seeds.
func finish(profile: Dictionary, mastery: Dictionary, now: int) -> void:
	var start := WarmupRules.play_start(int(state.level))
	SaveFile.profile_table(profile, "subject_start")[SUBJECT] = LevelRules.level_text(start)
	SaveFile.profile_table(profile, "warmup_done")[SUBJECT] = true
	SaveFile.profile_attempts(profile).append_array(answers)
	var checks := SaveFile.profile_table(profile, "checks")
	var seed := Rules.real("PROBABLY_KNOWN_PKNOWN")
	for skill in WarmupRules.probably_known(jungle_skills(), start):
		if not checks.has(skill):
			checks[skill] = CheckRules.probably_row(skill, now)
		if float(mastery.get(skill, 0.0)) < seed:
			mastery[skill] = seed
