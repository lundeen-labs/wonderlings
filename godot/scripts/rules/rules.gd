class_name Rules
extends RefCounted
## The level and practice rules' constants, read from res://data/rules.json, which `npm run godot:data`
## exports from the web's rules/constants.ts (the one constants file). Every value carries its tag (E:
## research backs it, O: our own starting number, E+O, kept) and a reason. Godot never edits the file:
## the web is the source, so both engines play by the same numbers.

const DATA_PATH := "res://data/rules.json"
## The file shape this reader knows. A file of another version reads as empty, never half-read.
const VERSION := 1

static var _rules: Dictionary = {}


## Every rule by name: {value, tag, why}. Empty when the file is missing or of another version.
static func all() -> Dictionary:
	if _rules.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(DATA_PATH))
		if parsed is Dictionary and int(parsed.get("version", 0)) == VERSION:
			_rules = parsed.get("rules", {})
	return _rules


## One rule's value (JSON numbers arrive as floats). A missing name is an error and reads as null.
static func value(rule_name: String) -> Variant:
	var r: Variant = all().get(rule_name)
	if not (r is Dictionary):
		push_error("Wonderlings: no rule named %s in %s" % [rule_name, DATA_PATH])
		return null
	return r.get("value")


## A whole-number rule as an int.
static func num(rule_name: String) -> int:
	return int(value(rule_name))


## A fractional rule as a float.
static func real(rule_name: String) -> float:
	return float(value(rule_name))


## One rule's tag ("E", "O", "E+O" or "kept").
static func tag(rule_name: String) -> String:
	return str(all().get(rule_name, {}).get("tag", ""))


## Whole days in milliseconds.
static func days(n: int) -> int:
	return n * num("DAY_MS")
