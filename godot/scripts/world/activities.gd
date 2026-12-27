class_name ActivityData
extends RefCounted
## The K-5 activity list as the web app defines it (story/activities/): one activity per place
## and grade, with its animal, skill, standards, boards, what the animal does and what the child
## thinks about. Read from res://data/activities.json, which `npm run godot:data` exports.
## Nothing plays from it yet: each land's build step wires its rows.

const DATA_PATH := "res://data/activities.json"
## The file shape this reader knows. A file of another version reads as empty, never half-read.
const VERSION := 1
## A grade's place in order, the same numbers as GRADE_RANK in core/grade.ts.
const GRADE_RANK := {"PK": 0, "K": 1, "1": 2, "2": 3, "3": 4, "4": 5, "5": 6}

static var _data: Dictionary = {}


## The whole file, loaded once. Empty when the file is missing or of another version.
static func data() -> Dictionary:
	if _data.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(DATA_PATH))
		if parsed is Dictionary and int(parsed.get("version", 0)) == VERSION:
			_data = parsed
	return _data


## Every activity, in land order and then grade order.
static func rows() -> Array:
	return data().get("activities", [])


## The activity with this id ("fact_forest.g1"), or an empty dictionary.
static func by_id(id: String) -> Dictionary:
	for row: Dictionary in rows():
		if row.id == id:
			return row
	return {}


## Every activity of one place, youngest grade first.
static func for_place(place_id: String) -> Array:
	return rows().filter(func(row: Dictionary) -> bool: return row.place == place_id)


## Every activity at one grade ("K", "1" ... "5").
static func for_grade(grade: String) -> Array:
	return rows().filter(func(row: Dictionary) -> bool: return row.grade == grade)


## The one activity of a place at a grade, or an empty dictionary.
static func for_place_grade(place_id: String, grade: String) -> Dictionary:
	return by_id("%s.g%s" % [place_id, grade])


## A land's activities at a grade that count toward finishing it: every row but the extras.
static func required(land_id: String, grade: String) -> Array:
	return rows().filter(func(row: Dictionary) -> bool: return row.land == land_id and row.grade == grade and not row.extra)


## The subject a land teaches in the activity list ("math", "reading" or "science"), or "".
static func land_subject(land_id: String) -> String:
	return data().get("subjects", {}).get(land_id, "")
