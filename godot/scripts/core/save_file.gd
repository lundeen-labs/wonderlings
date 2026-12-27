class_name SaveFile
extends RefCounted
## The save file's format and its moves, kept apart from the live game state (game.gd). Local only:
## user://, no accounts, nothing leaves the device.
##
## The child's `name` (2026-12-27) is kept only in that child's profile, on this device: never in `device`,
## never printed. An older profile with no name gets `name: null` and is shown as "Child N" until a grown-up
## names it; `grade_asked` marks the one-time grade question as answered.
##
## v1 (2026-10 to 2026-12): one learner, {version, mastery, earned, reduced_motion, play_motion,
## calm_mode, bypass_locks}. v2 (2026-12-27, child profiles): {version: 2, active_profile, device,
## profiles: [{id, order, grade_picked, read_aloud, levels, held_lands, attempts, mastery, earned,
## settings, extra}], extra}. Step 3 (2026-12-27) adds, inside each profile and with no version bump (an
## older v2 profile is filled in, every key it holds kept): `levels` {skill: {level, set_at, peak}} (level
## text, "K.0".."5.5"), `checks` {skill: {stage, due_at, right, wrong, held_at?, ever_held, from?}},
## `subject_start` {subject: level text}, `warmup_done` {subject: true}, and `attempts` entries
## {id, skills, correct, ts, kind}. A v1 file becomes profile 1 with every key kept: skills this build does
## not know stay in `mastery` and `earned`, and any other top-level key goes into the profile's
## `extra`. Nothing here deletes a file.

const SAVE_VERSION := 2
const FIRST_PROFILE_ID := "child-1"
## Before the Wonderlings rename (2026-12-26) the save was user://mathlings_save.json. Godot names
## user:// after config/name, so the rename also moved the folder (app_userdata/Mathlings ->
## app_userdata/Wonderlings). The legacy save is copied to the save path once (merging them when
## there are two) and no old file is deleted.
const LEGACY_SAVE_NAME := "mathlings_save.json"
const LEGACY_USER_DIR := "Mathlings"
## The keys a v1 file holds; any other top-level key is kept in the profile's `extra`.
const V1_KEYS := ["version", "mastery", "earned", "reduced_motion", "play_motion", "calm_mode", "bypass_locks"]
## The four on/off settings each profile keeps, with their defaults.
const SETTING_DEFAULTS := {"reduced_motion": false, "play_motion": true, "calm_mode": false, "bypass_locks": false}
## The keys a v2 root holds; any other top-level key is kept in the root's `extra`.
const V2_KEYS := ["version", "active_profile", "device", "profiles", "extra"]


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


## A fresh profile: no name (shown as "Child N", core/child_name.gd), grade not asked, read-aloud by grade,
## nothing learned yet. `grade_asked` turns true once a grown-up answers the grade question or says "not now".
static func new_profile(id: String, order: int) -> Dictionary:
	return {
		"id": id, "order": order, "name": null, "grade_picked": null, "grade_asked": false, "read_aloud": "auto", "levels": {},
		"held_lands": [], "attempts": [], "mastery": {}, "earned": [],
		"checks": {}, "subject_start": {}, "warmup_done": {},
		"settings": SETTING_DEFAULTS.duplicate(), "extra": {},
	}


## A v1 save as a v2 root: the old dict becomes profile 1. `mastery` and `earned` are copied as they
## are (every key), the four flags go into `settings`, and any other top-level key into `extra`.
static func migrate_v1(data: Dictionary) -> Dictionary:
	var profile := new_profile(FIRST_PROFILE_ID, 0)
	var m = data.get("mastery", {})
	if typeof(m) == TYPE_DICTIONARY:
		profile.mastery = (m as Dictionary).duplicate(true)
	var e = data.get("earned", [])
	if typeof(e) == TYPE_ARRAY:
		profile.earned = (e as Array).duplicate(true)
	for k in SETTING_DEFAULTS.keys():
		if data.has(k):
			profile.settings[k] = bool(data[k])
	for k in data.keys():
		if not (k in V1_KEYS):
			profile.extra[k] = data[k]
	return {"version": SAVE_VERSION, "active_profile": FIRST_PROFILE_ID, "device": {}, "profiles": [profile], "extra": {}}


## A profile in the v1 shape, so merge_saves (which reads v1 dicts) can merge it with a legacy file.
static func to_v1_profile(profile: Dictionary) -> Dictionary:
	var out := {"version": 1, "mastery": profile.get("mastery", {}), "earned": profile.get("earned", [])}
	var settings: Dictionary = profile.get("settings", {})
	for k in SETTING_DEFAULTS.keys():
		out[k] = bool(settings.get(k, SETTING_DEFAULTS[k]))
	return out


## Any save as a v2 root: v1 (or no version) migrates, v2 is filled in where a field is missing and
## an unknown top-level key stays where it is, untouched (only V2_KEYS are read). Returns {root,
## read_only}: a file of a later version is kept as it is and marked read-only, so this build never
## writes over it.
static func normalize(data: Dictionary) -> Dictionary:
	var version := int(data.get("version", 1))
	if version > SAVE_VERSION:
		return {"root": data, "read_only": true}
	if version < 2:
		return {"root": migrate_v1(data), "read_only": false}
	var root := data.duplicate(true)
	if typeof(root.get("extra")) != TYPE_DICTIONARY:
		root["extra"] = {}
	if typeof(root.get("device")) != TYPE_DICTIONARY:
		root["device"] = {}
	var profiles: Array = []
	var raw = root.get("profiles", [])
	if typeof(raw) == TYPE_ARRAY:
		for p in raw:
			if typeof(p) == TYPE_DICTIONARY:
				profiles.append(_fill_profile(p, profiles.size()))
	if profiles.is_empty():
		profiles.append(new_profile(FIRST_PROFILE_ID, 0))
	root["profiles"] = profiles
	if not _has_profile(profiles, str(root.get("active_profile", ""))):
		root["active_profile"] = str(profiles[0].id)
	return {"root": root, "read_only": false}


## A profile with every field present (missing ones from new_profile); its own keys are kept.
static func _fill_profile(p: Dictionary, index: int) -> Dictionary:
	var out := new_profile(str(p.get("id", "child-%d" % (index + 1))), int(p.get("order", index)))
	for k in p.keys():
		out[k] = p[k]
	for k in SETTING_DEFAULTS.keys():
		if typeof(out.settings) == TYPE_DICTIONARY and not out.settings.has(k):
			out.settings[k] = SETTING_DEFAULTS[k]
	return out


## One of a profile's tables (levels, checks, subject_start, warmup_done) as a Dictionary the rules can
## write into. A value of another shape (from a later build) is never dropped: it moves into the
## profile's `extra` under the same key, and a fresh table takes its place.
static func profile_table(profile: Dictionary, key: String) -> Dictionary:
	var v: Variant = profile.get(key)
	if typeof(v) == TYPE_DICTIONARY:
		return v
	if v != null:
		if typeof(profile.get("extra")) != TYPE_DICTIONARY:
			profile["extra"] = {}
		if not profile.extra.has(key):
			profile.extra[key] = v
	profile[key] = {}
	return profile[key]


## A profile's attempt log as an Array to append to; another shape moves into `extra`, like profile_table.
static func profile_attempts(profile: Dictionary) -> Array:
	return profile_list(profile, "attempts")


## One of a profile's lists (attempts, held_lands) as an Array; a value of another shape (from a later build)
## moves into the profile's `extra` under the same key, never dropped, and a fresh list takes its place.
static func profile_list(profile: Dictionary, key: String) -> Array:
	var v: Variant = profile.get(key)
	if typeof(v) == TYPE_ARRAY:
		return v
	if v != null:
		if typeof(profile.get("extra")) != TYPE_DICTIONARY:
			profile["extra"] = {}
		if not profile.extra.has(key):
			profile.extra[key] = v
	profile[key] = []
	return profile[key]


static func _has_profile(profiles: Array, id: String) -> bool:
	for p in profiles:
		if str(p.id) == id:
			return true
	return false


## Before the first v2 write over a v1 file, copy it beside itself as <name>.v1.json, once. The v1
## file is copied, never moved or deleted. Returns the backup's path ("" when nothing was copied).
static func backup_v1(path: String) -> String:
	if not FileAccess.file_exists(path):
		return ""
	var json := JSON.new()
	if json.parse(FileAccess.get_file_as_string(path)) != OK or typeof(json.data) != TYPE_DICTIONARY:
		return ""
	if int(json.data.get("version", 1)) >= 2:
		return ""
	var backup := path.get_basename() + ".v1.json"
	if FileAccess.file_exists(backup):
		return ""
	if DirAccess.copy_absolute(path, backup) != OK:
		push_warning("Wonderlings: could not keep a copy of the old save")
		return ""
	return backup


## Keep an unreadable save before anything can write over it: copied beside it as
## <name>.broken-<unix time>.json (the original stays too). Returns the copy's path, or "" when
## there was nothing to keep or the copy failed.
static func keep_broken(path: String) -> String:
	if not FileAccess.file_exists(path):
		return ""
	var copy := "%s.broken-%d.json" % [path.get_basename(), int(Time.get_unix_time_from_system())]
	if DirAccess.copy_absolute(path, copy) != OK:
		push_warning("Wonderlings: could not keep a copy of the unreadable save")
		return ""
	return copy


## Write `text` to `path` through a temporary file renamed over it, so a crash or power loss part
## way through leaves the old save whole instead of a truncated one. Returns true when written.
static func write_atomic(path: String, text: String) -> bool:
	var tmp := path + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		push_warning("Wonderlings: could not write save (%s)" % FileAccess.get_open_error())
		return false
	f.store_string(text)
	f.flush()
	var ok := f.get_error() == OK
	f.close()
	if not ok:
		push_warning("Wonderlings: the save did not finish writing; the old save is kept")
		DirAccess.remove_absolute(tmp)
		return false
	if DirAccess.rename_absolute(tmp, path) != OK:
		push_warning("Wonderlings: could not put the new save in place; the old save is kept")
		DirAccess.remove_absolute(tmp)
		return false
	return true
