class_name SaveFile
extends RefCounted
## The save file's moves, kept apart from the live game state (game.gd). Local only: user://, no
## accounts, nothing leaves the device. Nothing here deletes a file.

## Before the Wonderlings rename (2026-12-26) the save was user://mathlings_save.json. Godot names
## user:// after config/name, so the rename also moved the folder (app_userdata/Mathlings ->
## app_userdata/Wonderlings). The legacy save is copied to the save path once (merging them when
## there are two) and no old file is deleted.
const LEGACY_SAVE_NAME := "mathlings_save.json"
const LEGACY_USER_DIR := "Mathlings"


## Where a pre-rename save may be, most likely first: the old file name in the new user:// folder,
## then the old file in the old project folder beside it.
static func legacy_save_paths() -> Array:
	return [
		"user://" + LEGACY_SAVE_NAME,
		OS.get_user_data_dir().get_base_dir().path_join(LEGACY_USER_DIR).path_join(LEGACY_SAVE_NAME),
	]


## One-time move to the renamed save. If `save_path` is missing, reads every legacy file that holds
## a JSON object and writes them to `save_path`: one file is copied as it is; several are merged
## (`merge_saves`), because main's build renamed the app on 2026-12-08 without moving the save, so a
## player can have a nearly empty new-folder save beside the fuller one in the old folder. Returns
## the legacy paths read ([] when nothing was written). The legacy files are left where they were.
## Paths are parameters so tests use a temp folder, never real saves.
static func migrate_legacy_save(save_path: String, legacy_paths: Array) -> Array:
	if FileAccess.file_exists(save_path):
		return []
	var found: Array = []  # [{path, text, data, time}], in legacy_paths order
	for legacy in legacy_paths:
		var path := str(legacy)
		if path == save_path or not FileAccess.file_exists(path):
			continue
		var text := FileAccess.get_file_as_string(path)
		var json := JSON.new()  # parse() reports a broken file quietly; parse_string() logs an error
		if json.parse(text) != OK or typeof(json.data) != TYPE_DICTIONARY:
			continue
		found.append({"path": path, "text": text, "data": json.data, "time": FileAccess.get_modified_time(path)})
	if found.is_empty():
		return []
	var text: String = found[0].text if found.size() == 1 else JSON.stringify(merge_saves(found))
	DirAccess.make_dir_recursive_absolute(save_path.get_base_dir())
	var out := FileAccess.open(save_path, FileAccess.WRITE)
	if out == null:
		push_warning("Wonderlings: could not copy the old save (%s)" % FileAccess.get_open_error())
		return []
	out.store_string(text)
	out.close()
	return found.map(func(f): return f.path)


## Several legacy saves as one, so no progress is lost: for each skill the highest mastery, every
## Wonderling earned in any of them (first seen first), and the settings of the newest file (by
## modified time; on a tie the earlier path, the more likely one). `saves`: [{data, time}].
static func merge_saves(saves: Array) -> Dictionary:
	var newest: Dictionary = saves[0]
	for s in saves:
		if int(s.time) > int(newest.time):
			newest = s
	var merged: Dictionary = (newest.data as Dictionary).duplicate(true)
	var mastery := {}
	var earned: Array = []
	for s in saves:
		var m = s.data.get("mastery", {})
		if typeof(m) == TYPE_DICTIONARY:
			for k in m.keys():
				if typeof(m[k]) in [TYPE_INT, TYPE_FLOAT]:
					mastery[k] = maxf(float(mastery.get(k, 0.0)), float(m[k]))
		var e = s.data.get("earned", [])
		if typeof(e) == TYPE_ARRAY:
			for id in e:
				if not (id in earned):
					earned.append(id)
	merged["mastery"] = mastery
	merged["earned"] = earned
	return merged
