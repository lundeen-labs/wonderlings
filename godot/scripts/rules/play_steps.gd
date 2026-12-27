class_name PlaySteps
extends RefCounted
## The step 3 rules a place's play adds on top of PlayBook's picking (web shell/sessionOffers.ts,
## sessionRounds.ts and the worked-round, mixing and underneath slots of sessionPick.ts), from the same
## rules.json and shared cases: the closest row when the place has nothing at the child's level (an easier row
## as review, a harder one as new), the skill underneath after misses on two different questions (only when
## this place has questions for it), worked rounds for a new skill (its example worked beside a near twin, twice),
## a held look-alike mixed in on its turn, the object-picture-number stage (Godot boards draw objects only), and
## practice rounds for held facts skills (offered once a visit after 4 questions; about a minute inside, no clock).

var book: PlayBook
var underneath_queue: Array = []
var _worked := {}  # skill -> worked rounds still owed this visit
var _counted_on_new := 0
var _practice_since_mix := 0
var _round_offered := {}  # skill -> true once offered this visit
var round_offer: Dictionary = {}  # {skill, last_count} standing now
var _round: Dictionary = {}  # {skill, started, answered} while a round runs
var round_done: int = -1  # the count of a round just ended, until seen


func _init(p_book: PlayBook) -> void:
	book = p_book


## The place's rows that have questions here.
func playable_rows() -> Array:
	var items := Mastery.region_items(book.region_id)
	return book.place_rows.filter(func(r): return items.any(func(c): return in_row(c, r)))


static func in_row(item: Dictionary, row: Dictionary) -> bool:
	var skill: String = item.skills[0]
	return row.skill == skill or skill in (row.get("covers", []) as Array)


## The row an item belongs to, or {}.
func row_of(item: Dictionary) -> Dictionary:
	for r in book.place_rows:
		if in_row(item, r):
			return r
	return {}


## The playable row closest to the place's level: {row, mode} ("level", "review" below, "new" above), or {}.
func closest() -> Dictionary:
	var rows := playable_rows()
	var c := MissRules.closest_activity(rows, book.target())
	if c.is_empty():
		return {}
	for r in rows:
		if r.id == c.row_id:
			return {"row": r, "mode": c.mode}
	return {}


## Practice from the closest row only when the place has nothing at the child's level: the cheapest item of
## that row not played recently; {} when the place plays at its level (PlayBook's own practice then).
func closest_practice(recent: Array) -> Dictionary:
	var c := closest()
	if c.is_empty() or c.mode == "level":
		return {}
	var items := Mastery.region_items(book.region_id).filter(func(i): return in_row(i, c.row) and not (i.id in recent))
	items.sort_custom(func(a, b): return book.cost(a) < book.cost(b) or (book.cost(a) == book.cost(b) and str(a.id) < str(b.id)))
	if items.is_empty():
		return {}
	return {"item": items[0], "kind": "review" if c.mode == "review" else "practice"}


## The skill underneath an item, only when this place has questions for it (no other animal teaches here).
func underneath(item: Dictionary) -> Variant:
	var row := row_of(item)
	if row.is_empty():
		return null
	var skill: Variant = MissRules.underneath_skill(row, Skills.prerequisites(item.skills[0]), book.place_rows)
	if skill == null or not Mastery.region_items(book.region_id).any(func(c): return skill in c.skills):
		return null
	return skill


## The offer a first-try miss on `item` brings (web offerOnMiss): first-try misses on this skill since its
## level last moved, on items of range-feeding kinds, plus this one.
func offer_on_miss(item: Dictionary, cpa_now: String) -> Variant:
	var skill: String = item.skills[0]
	var since := int(SaveFile.profile_table(book.profile, "levels").get(skill, {}).get("set_at", 0)) if SaveFile.profile_table(book.profile, "levels").get(skill) is Dictionary else 0
	var window := []
	for a in SaveFile.profile_attempts(book.profile):
		if skill in a.skills and int(a.ts) >= since and PlayBook.feeds_for(str(a.get("kind", "practice"))).range:
			window.append({"item": str(a.id), "right": bool(a.correct)})
	return MissRules.offer_on_miss(window, str(item.id), cpa_now, underneath(item))


## Take the skill underneath: up to UNDERNEATH_QUESTIONS of its questions next, as review.
func take_underneath(item: Dictionary) -> bool:
	var skill: Variant = underneath(item)
	if skill == null:
		return false
	for i in Rules.num("UNDERNEATH_QUESTIONS"):
		underneath_queue.append(skill)
	return true


func pick_underneath(recent: Array) -> Dictionary:
	while not underneath_queue.is_empty():
		var skill: String = underneath_queue.pop_front()
		var items := Mastery.region_items(book.region_id).filter(func(c): return skill in c.skills and not (c.id in recent))
		items.sort_custom(func(a, b): return book.cost(a) < book.cost(b) or (book.cost(a) == book.cost(b) and str(a.id) < str(b.id)))
		if not items.is_empty():
			return {"item": items[0], "kind": "review"}
	return {}


## The stage to draw an item at: by first-try rights in its skill since its level moved, among the stages the
## board draws (Godot boards draw objects only, so this is "concrete" until they draw more).
func cpa(item: Dictionary, renderable: Array = ["concrete"]) -> String:
	var skill: String = item.skills[0]
	var right := 0
	for a in SaveFile.profile_attempts(book.profile):
		if skill in a.skills and bool(a.correct) and PlayBook.feeds_for(str(a.get("kind", "practice"))).range:
			right += 1
	return MissRules.cpa_stage(right, renderable)


## A new skill's worked round: {item: near twin, kind: "twin", worked_example: practice} while owed (web workedFor).
func worked_round(practice: Dictionary) -> Dictionary:
	if closest().get("mode") == "review":  # a place's easier row played as review: never a new skill's first sight
		return {}
	var skill: String = practice.skills[0]
	if not _worked.has(skill):
		var met := SaveFile.profile_attempts(book.profile).any(func(a): return skill in a.skills)
		var check: Variant = SaveFile.profile_table(book.profile, "checks").get(skill)
		var stage: Variant = check.get("stage") if check is Dictionary else null
		_worked[skill] = ShareRules.worked_rounds_for(met, stage)
	if int(_worked[skill]) <= 0:
		return {}
	var twin := Content.near_twin(practice)
	if twin.is_empty():
		return {}
	_worked[skill] = int(_worked[skill]) - 1
	return {"item": twin, "kind": "twin", "worked_example": practice}


## A held look-alike's question on its turn, or {} (ShareRules.mix_slot).
func mix(practice: Dictionary, recent: Array) -> Dictionary:
	var skill: String = practice.skills[0]
	_counted_on_new += 1
	var held := func(s): return Mastery.p_known(book.mastery, s) >= Rules.real("MASTERY_THRESHOLD")
	var look: Variant = ShareRules.mix_slot(_counted_on_new, _practice_since_mix, ShareRules.look_alikes_of(skill),
		ShareRules.is_no_mix(skill), func(s): return ShareRules.is_no_mix(s), held)
	if look == null:
		_practice_since_mix += 1
		return {}
	var items := Mastery.region_items(book.region_id).filter(func(c): return look in c.skills and not (c.id in recent))
	if items.is_empty():
		_practice_since_mix += 1
		return {}
	_practice_since_mix = 0
	return {"item": items[0], "kind": "practice"}


## After a practice question: offer a round once per skill per visit, for a held facts skill.
func consider_round(item: Dictionary, served_count: int) -> void:
	var skill: String = item.skills[0]
	if not round_offer.is_empty() or not _round.is_empty() or _round_offered.has(skill):
		return
	var types := Mastery.region_items(book.region_id).filter(func(c): return skill in c.skills).map(func(c): return str(c.type))
	var kind := ShareRules.round_kind_for(skill, types)
	var held := Mastery.p_known(book.mastery, skill) >= Rules.real("MASTERY_THRESHOLD")
	if ShareRules.round_offer_now(served_count, kind, held, false):
		_round_offered[skill] = true
		var last: Variant = SaveFile.profile_table(book.profile, "last_round_count").get(skill)
		round_offer = {"skill": skill, "last_count": last}


## Yes or no to the round offer.
func answer_round(yes: bool, now: int) -> void:
	if yes and not round_offer.is_empty():
		_round = {"skill": round_offer.skill, "started": now, "answered": 0}
	round_offer = {}


func round_active() -> bool:
	return not _round.is_empty()


## The round's next fact question, or {}.
func pick_round(recent: Array) -> Dictionary:
	if _round.is_empty():
		return {}
	var skill: String = _round.skill
	var items := Mastery.region_items(book.region_id).filter(func(c): return skill in c.skills and c.type == "fact_recall" and not (c.id in recent))
	if items.is_empty():
		items = Mastery.region_items(book.region_id).filter(func(c): return skill in c.skills and c.type == "fact_recall")
	return {} if items.is_empty() else {"item": items[randi() % items.size()], "kind": "round"}


## A round answer: when the round ends (about a minute inside, or 15), its count is kept as the child's last.
func round_answered(now: int) -> void:
	if _round.is_empty():
		return
	_round.answered = int(_round.answered) + 1
	if ShareRules.round_ends(now - int(_round.started), int(_round.answered)):
		round_done = int(_round.answered)
		SaveFile.profile_table(book.profile, "last_round_count")[_round.skill] = round_done
		_round = {}
