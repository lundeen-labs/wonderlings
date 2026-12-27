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


## The still picture of a land for a button.
static func thumb(id: String) -> Texture2D:
	return load(LandMotion.LAND_DIR + id + "/thumb.webp") as Texture2D
