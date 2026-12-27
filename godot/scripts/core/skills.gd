class_name Skills
extends RefCounted
## The K-2 skill graph and the world-map regions — ported 1:1 from the web build
## (mastery/dag.ts, rewards/catalog.ts) so both builds lock and unlock identically.
## test/test_parity.gd checks this file against godot/data/skills.json (npm run godot:data).

const DAG := {
	"number_sense.count": [],
	"number_sense.one_more_less": ["number_sense.count"],
	"number_sense.cardinality": ["number_sense.count"],
	"number_sense.compare": ["number_sense.cardinality"],
	"fluency.make_ten": ["number_sense.cardinality"],
	"fluency.add_within_20": ["fluency.make_ten"],
	"place_value.teen": ["number_sense.cardinality"],
	"place_value.two_digit": ["place_value.teen"],
	"equality.relation": ["fluency.add_within_20"],
	"equality.unknown_position": ["equality.relation"],
}

## Gateway skills: the hard checkpoints the web build marks in its DAG (SkillNode.gateway).
const GATEWAYS := [
	"number_sense.count",
	"fluency.add_within_20",
	"place_value.two_digit",
	"equality.relation",
]

const REGIONS := [
	{"id": "number_meadow", "name": "Banana Grove", "icon": "🌸",
		"skills": ["number_sense.count", "number_sense.one_more_less", "number_sense.cardinality",
			"number_sense.compare"],
		"color": Color("#E69F00")},
	{"id": "fact_forest", "name": "Lily Pond", "icon": "🌲",
		"skills": ["fluency.make_ten", "fluency.add_within_20"], "color": Color("#009E73")},
	{"id": "place_valley", "name": "Tower Cliffs", "icon": "⛰️",
		"skills": ["place_value.teen", "place_value.two_digit"], "color": Color("#CC79A7")},
	{"id": "balance_bay", "name": "Seesaw River", "icon": "⚖️",
		"skills": ["equality.relation", "equality.unknown_position"], "color": Color("#0072B2")},
]

## P(known) at or above this counts as mastered (web: MASTERY_THRESHOLD).
const MASTERY_THRESHOLD := 0.95


static func prerequisites(skill: String) -> Array:
	return DAG.get(skill, [])


static func is_gateway(skill: String) -> bool:
	return skill in GATEWAYS


static func mastered_set(mastery: Dictionary) -> Dictionary:
	var out := {}
	for s in mastery.keys():
		if float(mastery[s]) >= MASTERY_THRESHOLD:
			out[s] = true
	return out


static func is_unlocked(skill: String, mastered: Dictionary) -> bool:
	for p in prerequisites(skill):
		if not mastered.has(p):
			return false
	return true


static func region(id: String) -> Dictionary:
	for r in REGIONS:
		if r.id == id:
			return r
	return {}


## A region is playable when at least one of its skills is unlocked — the same rule
## the item selector applies, so the map never offers a dead end.
static func region_unlocked(region_id: String, mastery: Dictionary, bypass := false) -> bool:
	if bypass:
		return true
	var mastered := mastered_set(mastery)
	for s in region(region_id).get("skills", []):
		if is_unlocked(s, mastered):
			return true
	return false


## Name of the region a locked region is waiting on (home of its first unmet prerequisite).
static func blocking_region_name(region_id: String, mastery: Dictionary) -> String:
	var mastered := mastered_set(mastery)
	for s in region(region_id).get("skills", []):
		for pre in prerequisites(s):
			if mastered.has(pre):
				continue
			for r in REGIONS:
				if pre in r.skills:
					return r.name
	return ""


## How many of a region's skills are helped: held now, or ever held (`ever_held`, skill -> true from the
## check rows), so a failed check never takes a star away (web shell/boot.ts everHeld).
static func region_progress(region_id: String, mastery: Dictionary, ever_held: Dictionary = {}) -> int:
	var mastered := mastered_set(mastery)
	var n := 0
	for s in region(region_id).get("skills", []):
		if mastered.has(s) or ever_held.has(s):
			n += 1
	return n
