extends Node
## Autoload "Game": the learner's state and settings, saved locally only
## (user://, no accounts, nothing leaves the device — COPPA-clean, like the web
## build's IndexedDB), plus the single motion gate every animation asks.

const SAVE_PATH := "user://wonderlings_save.json"
const SAVE_VERSION := 1
## Before the Wonderlings rename (2026-12-26) the save was user://mathlings_save.json. Godot names
## user:// after config/name, so the rename also moved the folder (app_userdata/Mathlings ->
## app_userdata/Wonderlings). load_game copies the legacy save to SAVE_PATH once (merging them when
## there are two) and never deletes an old file.
const LEGACY_SAVE_NAME := "mathlings_save.json"
const LEGACY_USER_DIR := "Mathlings"

signal settings_changed

## skill -> P(known)
var mastery: Dictionary = {}
## Ids of Wonderlings earned (one per mastered skill — deterministic, never random).
var earned: Array = []
var reduced_motion := false
var play_motion := true
var calm_mode := false
var bypass_locks := false
## Ids of the most recent activities (for the no-repeat rule).
var recent: Array = []
var rng := RandomNumberGenerator.new()
## Tests set this so they never touch the real save file.
var persist := true


func _ready() -> void:
	rng.randomize()
	load_game()


## Animation plays by default (`play_motion = true`) unless the child turned on
## in-app Reduce motion / Calm mode (or toggled `play_motion` off on a reduced-motion OS).
func motion_allowed() -> bool:
	return not (reduced_motion or calm_mode or (os_reduce_motion() and not play_motion))


## Celebration extras (confetti, dancing) are also off in calm mode.
func celebration_allowed() -> bool:
	return motion_allowed()


func os_reduce_motion() -> bool:
	if OS.has_feature("web"):
		if Engine.has_singleton("JavaScriptBridge"):
			return bool(JavaScriptBridge.eval("window.matchMedia('(prefers-reduced-motion: reduce)').matches", true))
		return false
	if DisplayServer.has_method("accessibility_should_reduce_animation"):
		return DisplayServer.call("accessibility_should_reduce_animation") == 1
	return false


func set_setting(key: String, value: bool) -> void:
	set(key, value)
	save_game()
	settings_changed.emit()


## Record a finished activity; returns the skills that just became mastered.
func record(activity: Dictionary, first_try: bool) -> Array:
	var newly := Mastery.record(mastery, activity, first_try)
	for s in newly:
		if not (s in earned):
			earned.append(s)
	recent.append(activity.id)
	while recent.size() > Mastery.RECENT_WINDOW:
		recent.pop_front()
	save_game()
	return newly


func next_activity(region_id: String) -> Dictionary:
	return Mastery.select_next(region_id, mastery, recent, rng, bypass_locks)


func save_game() -> void:
	if not persist:
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null:
		push_warning("Wonderlings: could not write save (%s)" % FileAccess.get_open_error())
		return
	f.store_string(JSON.stringify({
		"version": SAVE_VERSION, "mastery": mastery, "earned": earned,
		"reduced_motion": reduced_motion, "play_motion": play_motion, "calm_mode": calm_mode, "bypass_locks": bypass_locks,
	}))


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


func load_game() -> void:
	if not persist:
		return
	migrate_legacy_save(SAVE_PATH, legacy_save_paths())
	load_from(SAVE_PATH)


## Read a save file into the live state (unknown skills dropped, values clamped).
func load_from(path: String) -> void:
	if not FileAccess.file_exists(path):
		return
	var data = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(data) != TYPE_DICTIONARY:
		return
	var m = data.get("mastery", {})
	if typeof(m) == TYPE_DICTIONARY:
		for k in m.keys():
			if Skills.DAG.has(k):
				mastery[k] = clampf(float(m[k]), 0.0, 1.0)
	var e = data.get("earned", [])
	if typeof(e) == TYPE_ARRAY:
		earned = e.filter(func(x): return Skills.DAG.has(x))
	reduced_motion = bool(data.get("reduced_motion", false))
	play_motion = bool(data.get("play_motion", true))
	calm_mode = bool(data.get("calm_mode", false))
	bypass_locks = bool(data.get("bypass_locks", false))


func reset_for_tests() -> void:
	persist = false
	mastery = {}
	earned = []
	recent = []
	reduced_motion = true
	play_motion = true
	calm_mode = false
	bypass_locks = false
	rng.seed = 12345
