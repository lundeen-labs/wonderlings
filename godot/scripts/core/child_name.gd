class_name ChildName
extends RefCounted
## A child's name in the Godot save, by the web's rules (profile/profile.ts checkName), read from
## res://data/names.json, which `npm run godot:data` exports with shared cases (test_child_names.gd runs them).
## The name is child data: it lives only in that child's profile in the save on this device, never in the
## device part of the save, never printed or logged, and Godot has no sync. A child with no name is shown as
## "Child N" (its place in the picker) until a grown-up names them; nothing is written for that.

const DATA_PATH := "res://data/names.json"
## Letters of any alphabet, marks, spaces, hyphens and apostrophes (straight and curly): all a name may hold.
const ALLOWED := "^[\\p{L}\\p{M} '’-]+$"
## At least one real letter.
const HAS_LETTER := "\\p{L}"

static var _rules: Dictionary = {}


## The rules file, loaded once ({} when it is missing).
static func rules() -> Dictionary:
	if _rules.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(DATA_PATH))
		if parsed is Dictionary:
			_rules = parsed
	return _rules


## Check and clean a name a grown-up typed: {ok: true, name} (trimmed, runs of spaces made one) or
## {ok: false, problem} with the first rule broken ("empty", "too-long", "characters", "no-letters",
## "not-allowed"), in the web's order.
static func check(raw: String) -> Dictionary:
	var spaces := RegEx.create_from_string("\\s+")
	var name := spaces.sub(raw.strip_edges(), " ", true)
	if name.is_empty():
		return {"ok": false, "problem": "empty"}
	if name.length() > int(rules().get("max_length", 20)):
		return {"ok": false, "problem": "too-long"}
	if RegEx.create_from_string(ALLOWED).search(name) == null:
		return {"ok": false, "problem": "characters"}
	if RegEx.create_from_string(HAS_LETTER).search(name) == null:
		return {"ok": false, "problem": "no-letters"}
	var blocked: Array = rules().get("blocked_words", [])
	for word in RegEx.create_from_string("[ '’-]+").sub(name.to_lower(), " ", true).split(" ", false):
		if word in blocked:
			return {"ok": false, "problem": "not-allowed"}
	return {"ok": true, "name": name}


## The sentence a grown-up sees for a refused name.
static func problem_text(problem: String) -> String:
	return str(rules().get("problem_text", {}).get(problem, "Please choose a different name."))


## The name a profile holds, or "" when it has none (or holds something that is not text).
static func of(profile: Dictionary) -> String:
	var v: Variant = profile.get("name")
	return v if v is String else ""


## How a child is shown: their name, or "Child N" for the child at 0-based `index` in the picker.
static func label(profile: Dictionary, index: int) -> String:
	var n := of(profile)
	return n if not n.is_empty() else "Child %d" % (index + 1)
