class_name Lands
extends RefCounted
## The World's 14 lands as the web app defines them: names, subjects, places, guides
## and stages. Read from res://data/lands.json, which `npm run godot:data` exports.

const DATA_PATH := "res://data/lands.json"

static var _lands: Array = []


## Every land in story order, the Jungle first.
static func all() -> Array:
	if _lands.is_empty():
		var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(DATA_PATH))
		if parsed is Dictionary:
			_lands = parsed.get("lands", [])
	return _lands


## One land, or an empty dictionary for an unknown id.
static func find(id: String) -> Dictionary:
	for land: Dictionary in all():
		if land.land_id == id:
			return land
	return {}


## The land `step` places along from `id` in story order, wrapping at both ends.
static func neighbour(id: String, step: int) -> String:
	var ids := all().map(func(l: Dictionary) -> String: return l.land_id)
	return ids[posmod(ids.find(id) + step, ids.size())] if id in ids else ""


## The lands a child has finished, in story order (the web's story/finished.ts): an open land whose every live
## place (not `charted`) has every skill in `held` (skill -> true: mastered, earned or ever held). The six
## extras are already out of each place's `skills` (the export leaves them out), so they never count.
static func finished(held: Dictionary) -> Array:
	var out: Array = []
	for land: Dictionary in all():
		if str(land.get("status", "")) == "open" and _all_places_held(land, held):
			out.append(land.land_id)
	return out


## True when the land has a live place and every live place has skills, all of them held.
static func _all_places_held(land: Dictionary, held: Dictionary) -> bool:
	var live := (land.get("places", []) as Array).filter(func(p: Dictionary) -> bool: return not bool(p.get("charted", false)))
	if live.is_empty():
		return false
	for p: Dictionary in live:
		var skills: Array = p.get("skills", [])
		if skills.is_empty() or not skills.all(func(s) -> bool: return held.has(s)):
			return false
	return true


## The held lands to keep: every saved id (unknown ones too), then each newly finished land in order. The list
## only grows, so a review slip never takes a finished land away.
static func held_after(saved: Array, finished_ids: Array) -> Array:
	var out := saved.duplicate()
	for id in finished_ids:
		if not (id in out):
			out.append(id)
	return out


## The still picture of a land for a button.
static func thumb(id: String) -> Texture2D:
	return load(LandMotion.LAND_DIR + id + "/thumb.webp") as Texture2D
