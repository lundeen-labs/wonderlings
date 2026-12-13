class_name AnimalAI
extends RefCounted
## Independent autonomous behavior loop per companion animal.
## Each animal runs its own personality timer and non-repeating activity schedule
## so creatures act naturally on their own schedules instead of in lockstep.

const PROFILES := {
	"beaker": {
		"min_s": 3.0,
		"max_s": 5.4,
		"actions": ["demonstrate", "gesture", "hint", "welcome", "attention"],
	},
	"rhythm": {
		"min_s": 3.4,
		"max_s": 6.0,
		"actions": ["gesture", "demonstrate", "encourage", "celebrate1", "welcome"],
	},
	"atlas": {
		"min_s": 4.6,
		"max_s": 7.6,
		"actions": ["demonstrate", "gesture", "hint", "encourage", "welcome"],
	},
	"pixel": {
		"min_s": 3.8,
		"max_s": 6.6,
		"actions": ["gesture", "demonstrate", "hint", "attention", "welcome"],
	},
	"sage": {
		"min_s": 4.4,
		"max_s": 7.2,
		"actions": ["gesture", "demonstrate", "hint", "encourage", "welcome"],
	},
	"palette": {
		"min_s": 3.6,
		"max_s": 6.2,
		"actions": ["gesture"],
	},
	"zen": {
		"min_s": 6.2,
		"max_s": 10.2,
		"actions": ["gesture"],
	},
	"newton": {
		"min_s": 5.0,
		"max_s": 8.0,
		"actions": ["gesture", "welcome"],
	},
}

const DEFAULT_PROFILE := {
	"min_s": 4.0,
	"max_s": 7.0,
	"actions": ["gesture", "welcome", "attention"],
}

var animal := "beaker"
var cooldown_s := 2.0
var last_action := ""
var _step_idx := 0
var _seed := 1


func _init(p_animal := "beaker") -> void:
	animal = p_animal
	_seed = abs(p_animal.hash()) + 17
	var prof := _profile()
	var span: float = prof.max_s - prof.min_s
	# Stagger startup cleanly so all stations do not act simultaneously on frame 1
	cooldown_s = prof.min_s * 0.45 + float(_seed % 19) * (maxf(0.1, span) / 19.0)


func _profile() -> Dictionary:
	return PROFILES.get(animal, DEFAULT_PROFILE)


## Advance this animal's autonomous cooldown while idle; returns next action name or "".
func step(delta: float, is_idle: bool, still: bool) -> String:
	if still:
		return ""
	if not is_idle:
		return ""
	cooldown_s -= delta
	if cooldown_s > 0.0:
		return ""
	var action := _pick_next_action()
	var prof := _profile()
	_step_idx += 1
	var frac := float(((_seed + _step_idx * 37) % 23)) / 22.0
	cooldown_s = lerpf(prof.min_s, prof.max_s, frac)
	last_action = action
	return action


## Immediately interrupt idle with a friendly player greeting and reset autonomous timer.
func acknowledge_player() -> String:
	var prof := _profile()
	_step_idx += 1
	cooldown_s = prof.max_s
	var actions: Array = prof.actions
	var greeting := "gesture" if animal == "palette" or animal == "zen" else "welcome"
	if not (greeting in actions) and not actions.is_empty():
		greeting = str(actions[0])
	last_action = greeting
	return greeting


func _pick_next_action() -> String:
	var prof := _profile()
	var actions: Array = prof.actions
	if actions.is_empty():
		return "idle"
	if actions.size() == 1:
		return str(actions[0])
	var idx := (_seed + _step_idx) % actions.size()
	var candidate := str(actions[idx])
	if candidate == last_action:
		candidate = str(actions[(idx + 1) % actions.size()])
	return candidate
