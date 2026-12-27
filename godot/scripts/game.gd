extends Node
## Autoload "Game": the learner's state and settings, saved locally only
## (user://, no accounts, nothing leaves the device — COPPA-clean, like the web
## build's IndexedDB), plus the single motion gate every animation asks.

const SAVE_PATH := "user://wonderlings_save.json"
## The save file's format and moves (v1 -> v2 child profiles, the legacy copy, merging two old saves)
## are in SaveFile (core/save_file.gd). The live state below is the active profile's.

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
## The whole save (v2 root): every profile, with keys this build does not know kept as they are.
var save_root: Dictionary = SaveFile.migrate_v1({})
## True when the save was written by a later build: it is played from memory and never written over.
var read_only := false
## The place being played, by the level and practice rules (step 3); reopened when the place or child changes.
var book: PlayBook = null
## A fixed clock for tests (milliseconds); -1 reads the real time.
var clock_ms := -1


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


## Record a finished activity by the kind it was served as (step 3: practice, check, thinking, warmup;
## rules/play_book.gd); returns the skills that just became mastered.
func record(activity: Dictionary, first_try: bool) -> Array:
	if book == null:
		book = PlayBook.open(active_profile(), mastery, Story.region_by_type(activity), now_ms())
	var newly := book.record(activity, first_try, now_ms())
	for s in newly:
		if not (s in earned):
			earned.append(s)
	recent.append(activity.id)
	while recent.size() > Mastery.RECENT_WINDOW:
		recent.pop_front()
	sync_held_lands()
	save_game()
	return newly


## The next question at a place, by the level and practice rules; {} when nothing is left. The book is
## opened when the place changes (a mastered skill with no check row gets its first check then).
func next_activity(region_id: String) -> Dictionary:
	if book == null or book.region_id != region_id:
		book = PlayBook.open(active_profile(), mastery, region_id, now_ms())
	var served := book.pick(recent, rng, bypass_locks, now_ms())
	return served.get("item", {})


## What the current question is: {item, kind, thinking?}, or {} before any (rules/play_book.gd).
func served() -> Dictionary:
	return book.current if book != null else {}


## The clock the rules read, in milliseconds. Tests set `clock_ms` to hold it still.
func now_ms() -> int:
	return clock_ms if clock_ms >= 0 else int(Time.get_unix_time_from_system() * 1000.0)


func save_game() -> void:
	if persist:
		save_to(SAVE_PATH)


## Write the whole save to `path` (tests pass a temp file), through a temporary file renamed over it
## (SaveFile.write_atomic), so a crash mid-write cannot truncate it. A v1 file there is first copied
## beside it as .v1.json (once); a later version's save is never written over. Returns true when written.
func save_to(path: String) -> bool:
	if read_only:
		push_warning("Wonderlings: this save was written by a newer version; it is not written over")
		return false
	_store_live()
	SaveFile.backup_v1(path)
	return SaveFile.write_atomic(path, JSON.stringify(save_root))


## Every profile in the save, in order.
func profiles() -> Array:
	var list: Array = save_root.get("profiles", [])
	var out := list.duplicate()
	out.sort_custom(func(a, b): return int(a.get("order", 0)) < int(b.get("order", 0)))
	return out


## The profile playing now (the first one when the saved id is missing).
## The skills the active child ever held (their check rows say so): stars and stamps they keep after a failed check.
func ever_held() -> Dictionary:
	var out := {}
	var checks: Variant = active_profile().get("checks", {})
	if checks is Dictionary:
		for skill in checks.keys():
			if checks[skill] is Dictionary and bool(checks[skill].get("ever_held", false)):
				out[skill] = true
	return out


## Fill the active child's `held_lands` from the finished rule (Lands.finished) and what they hold: skills
## mastered, Wonderlings earned and checks ever held. Run on load, on a switch and after every answer, so an
## old save gets its held lands the first time it opens. Only adds. Returns the held lands.
func sync_held_lands() -> Array:
	var held := Skills.mastered_set(mastery)
	for s in earned:
		held[s] = true
	for s in ever_held():
		held[s] = true
	var p := active_profile()
	var saved := SaveFile.profile_list(p, "held_lands")
	p["held_lands"] = Lands.held_after(saved, Lands.finished(held))
	return p.held_lands


func active_profile() -> Dictionary:
	var list: Array = save_root.get("profiles", [])
	for p in list:
		if str(p.get("id", "")) == str(save_root.get("active_profile", "")):
			return p
	if list.is_empty():
		list.append(SaveFile.new_profile(SaveFile.FIRST_PROFILE_ID, 0))
		save_root["profiles"] = list
	return list[0]


## Copy the live state into the active profile: known skills updated, unknown keys left as they are.
func _store_live() -> void:
	var p := active_profile()
	if typeof(p.get("mastery")) != TYPE_DICTIONARY:
		p["mastery"] = {}
	for k in mastery.keys():
		if Skills.DAG.has(k):
			p.mastery[k] = mastery[k]
	p["earned"] = earned.duplicate()
	if typeof(p.get("settings")) != TYPE_DICTIONARY:
		p["settings"] = {}
	for k in SaveFile.SETTING_DEFAULTS.keys():
		p.settings[k] = bool(get(k))


## Make a profile the live state: every numeric mastery value (unknown skills too), every earned id,
## and the four settings.
func _apply_profile(p: Dictionary) -> void:
	mastery = {}
	var m = p.get("mastery", {})
	if typeof(m) == TYPE_DICTIONARY:
		for k in m.keys():
			if typeof(m[k]) in [TYPE_INT, TYPE_FLOAT]:
				mastery[k] = clampf(float(m[k]), 0.0, 1.0)
	var e = p.get("earned", [])
	earned = (e as Array).duplicate() if typeof(e) == TYPE_ARRAY else []
	var settings = p.get("settings", {})
	if typeof(settings) != TYPE_DICTIONARY:
		settings = {}
	for k in SaveFile.SETTING_DEFAULTS.keys():
		set(k, bool(settings.get(k, SaveFile.SETTING_DEFAULTS[k])))
	recent = []
	book = null


## Play as another profile: the current one is kept, the other becomes the live state, and the
## choice is saved. Returns false when there is no such profile.
func switch_profile(id: String) -> bool:
	for p in save_root.get("profiles", []):
		if str(p.get("id", "")) == id:
			_store_live()
			save_root["active_profile"] = id
			_apply_profile(p)
			sync_held_lands()
			save_game()
			settings_changed.emit()
			return true
	return false


## Add a profile (ids count up, never reused) with the grade a grown-up picked ("K" to "5" or
## "not_sure"; null = never asked) and the name they typed (already checked by ChildName.check; "" for
## none), and return its id. The live profile does not change. The name stays in that profile only.
func add_profile(grade: Variant = null, child_name := "") -> String:
	var list: Array = save_root.get("profiles", [])
	var top := 0
	for p in list:
		top = maxi(top, int(str(p.get("id", "child-0")).trim_prefix("child-")))
	var id := "child-%d" % (top + 1)
	var profile := SaveFile.new_profile(id, list.size())
	profile["grade_picked"] = grade
	profile["grade_asked"] = grade != null
	if not child_name.is_empty():
		profile["name"] = child_name
	list.append(profile)
	save_root["profiles"] = list
	save_game()
	return id


## The profile with this id, or {} when there is none.
func profile_by_id(id: String) -> Dictionary:
	for p in save_root.get("profiles", []):
		if str(p.get("id", "")) == id:
			return p
	return {}


## Name a child (a grown-up typed it). The name is checked by the web's rules first; returns the check
## ({ok, name} or {ok: false, problem}). Saved only in that child's profile, never logged.
func set_child_name(id: String, raw: String) -> Dictionary:
	var check := ChildName.check(raw)
	var p := profile_by_id(id)
	if check.ok and not p.is_empty():
		p["name"] = check.name
		save_game()
	return check


## Answer a child's grade question: a grade ("K".."5", "not_sure") is saved; null ("not now") keeps it
## unpicked. Either way it is marked asked, so it is never asked again. No progress is touched.
func set_grade(id: String, grade: Variant) -> void:
	var p := profile_by_id(id)
	if p.is_empty():
		return
	if grade != null:
		p["grade_picked"] = grade
	p["grade_asked"] = true
	save_game()


## The first child the grown-ups' area asks for a grade, once: no grade picked, never asked, and already
## playing (some mastery or an attempt; the live state for the child playing now). {} when none.
func grade_question_profile() -> Dictionary:
	for p in profiles():
		if p.get("grade_picked") != null or bool(p.get("grade_asked", false)):
			continue
		var m: Variant = mastery if str(p.get("id", "")) == str(save_root.get("active_profile", "")) else p.get("mastery", {})
		var a: Variant = p.get("attempts", [])
		if (m is Dictionary and not m.is_empty()) or (a is Array and not a.is_empty()):
			return p
	return {}


## Wonderlings earned for skills this build knows (an id from a later build is kept but not counted).
func known_earned() -> Array:
	return earned.filter(func(x): return Skills.DAG.has(x))


func load_game() -> void:
	if not persist:
		return
	SaveFile.migrate_legacy_save(SAVE_PATH, SaveFile.legacy_save_paths())
	load_from(SAVE_PATH)


## Read a save file into the live state: any version becomes a v2 root (SaveFile.normalize) and the
## active profile is played. Unknown skills and keys stay in the save; a later version's file is
## played from memory and never written over. A file that does not read (cut short, or not JSON) is
## first copied aside (SaveFile.keep_broken), so the next save, which starts fresh, cannot lose it.
func load_from(path: String) -> void:
	if not FileAccess.file_exists(path):
		return
	var json := JSON.new()
	if json.parse(FileAccess.get_file_as_string(path)) != OK or typeof(json.data) != TYPE_DICTIONARY:
		push_warning("Wonderlings: the save could not be read; a copy is kept beside it")
		SaveFile.keep_broken(path)
		return
	var n := SaveFile.normalize(json.data)
	save_root = n.root
	read_only = n.read_only
	if read_only:
		push_warning("Wonderlings: this save is from a newer version; playing without saving")
		var list = save_root.get("profiles", [])
		_apply_profile(list[0] if typeof(list) == TYPE_ARRAY and not list.is_empty() and typeof(list[0]) == TYPE_DICTIONARY else {})
		return
	_apply_profile(active_profile())
	sync_held_lands()  # kept in memory; written with the next save


func reset_for_tests() -> void:
	persist = false
	save_root = SaveFile.migrate_v1({})
	read_only = false
	mastery = {}
	earned = []
	recent = []
	book = null
	clock_ms = -1
	reduced_motion = true
	play_motion = true
	calm_mode = false
	bypass_locks = false
	rng.seed = 12345
