class_name AnimalActor
extends Control
## One animal, alive (MA1-T66): its idle routine every few seconds and its signature action on
## demand, from the chibi spec exported to res://data/animals.json (`npm run godot:data`).
##
## Painted frames come from res://data/sprites.json (written on the PC by
## scripts/sprites/godot_import.py after packing). An animal with painted frames plays them
## (idle loops; `routine` and `signature` play once) through an AnimatedSprite2D whose
## SpriteFrames are built at runtime. An animal without them is drawn as a chibi stand-in in its
## body colours, and the motion sketch plays on it: every beat's body motion, prop action and
## effect, the routine's length split evenly across its beats, all with Tweens.
##
## Reduced motion / calm mode (Game.motion_allowed(), the gate PlaceGuide and every board ask):
## nothing moves, painted frames hold still, but the beats still run on time and beat_changed
## still fires, so captions and tests see the same story.
##
## A host can draw its own figure in place of the generic stand-in (set_stand_in_drawer): the
## figure is drawn inside the rig, so the routine's motion carries it. PlaceGuide does this to keep
## its mood faces.

signal routine_started
signal routine_finished
signal signature_started
signal signature_finished
signal beat_changed(index: int, text: String)

const ANIMALS_PATH := "res://data/animals.json"
const SPRITES_PATH := "res://data/sprites.json"
## Every body motion the sketch may ask for (scripts/godot-data.test.ts holds the same list).
const MOTIONS := [
	"idle", "bounce", "hop", "jump", "squash", "stretch", "tilt_left", "tilt_right",
	"lean_forward", "lean_back", "spin", "wiggle", "nod", "shake_head", "sway", "crouch",
	"peek", "shrink", "flip", "dash_left", "dash_right", "wobble", "puff", "sleepy", "freeze",
]
const PROP_ACTIONS := ["none", "hold", "appear", "drop", "hide", "orbit", "toss_up", "catch", "juggle"]
const EFFECTS := ["none", "sparkles", "notes", "exclaim", "hearts", "ripple", "question", "puff_cloud", "splash", "zzz"]
## Painted sequence names (scripts/sprites/pack.py).
const SEQUENCE_IDLE := "idle"
const SEQUENCE_ROUTINE := "routine"
const SEQUENCE_SIGNATURE := "signature"

static var _animals_cache: Dictionary = {}
static var _sprites_cache: Dictionary = {}
static var _sprites_loaded := false

var animal_id := ""
## This animal's animals.json entry ({} when the id is unknown).
var data: Dictionary = {}
## This animal's sprites.json entry: sequence name -> {frames, fps, loop}. Empty means stand-in.
var sequences: Dictionary = {}
var painted := false
## "idle", "routine" or "signature".
var state := "idle"
var beat_index := -1
## Plays the idle routine by itself every every_s seconds while idle.
var auto_routine := true
## Time multiplier for the beat clock (tests speed it up; 1.0 in the game).
var speed := 1.0
## Whether the prop is out (held, juggled...) right now.
var prop_visible := false
var eyes_closed := false
var rng := RandomNumberGenerator.new()

var rig: Node2D
var stand_in: _Canvas
var prop_node: _Canvas
var sprite: AnimatedSprite2D
var _effects: Node2D
var _sequence: Tween
var _moves: Array = []
var _idle_timer: Timer
var _drawer: Callable


# ---- Data ----

static func _read_json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
	return parsed if parsed is Dictionary else {}


## Every animal from animals.json, keyed by id (cached for the default path).
static func load_animals(path := ANIMALS_PATH) -> Dictionary:
	if path != ANIMALS_PATH:
		return _read_json(path)
	if _animals_cache.is_empty():
		_animals_cache = _read_json(path)
	return _animals_cache


## The painted-frame manifest ({version, animals, lands}); {} when it is missing.
static func load_sprites(path := SPRITES_PATH) -> Dictionary:
	if path != SPRITES_PATH:
		return _read_json(path)
	if not _sprites_loaded:
		_sprites_cache = _read_json(path)
		_sprites_loaded = true
	return _sprites_cache


## The routine/signature as stored: {beats, length_s, steps, ...}.
func routine() -> Dictionary:
	return data.get("idle_routine", {})


func signature() -> Dictionary:
	return data.get("signature", {})


## Seconds each beat of a routine lasts in the game: its length split evenly.
static func beat_seconds(r: Dictionary) -> float:
	var beats: Array = r.get("beats", [])
	if beats.is_empty():
		return 0.0
	return float(r.get("length_s", 0.0)) / beats.size()


## Seconds until the next idle routine: uniform in this animal's every_s [min, max].
func next_idle_delay() -> float:
	var every: Array = routine().get("every_s", [12, 18])
	return rng.randf_range(float(every[0]), float(every[1]))


# ---- Setup ----

## Become `id`. `manifest` overrides sprites.json (tests inject one); `animals` overrides animals.json.
func setup(id: String, manifest = null, animals = null) -> AnimalActor:
	animal_id = id
	var all: Dictionary = animals if animals is Dictionary else load_animals()
	data = all.get(id, {})
	var sprites: Dictionary = manifest if manifest is Dictionary else load_sprites()
	var entry = sprites.get("animals", {}).get(id, {})
	sequences = entry if entry is Dictionary else {}
	set_meta("animal", id)
	tooltip_text = str(data.get("name", id))
	_build_nodes()
	painted = _build_sprite()
	stand_in.visible = not painted
	stop()
	return self


## Draw `drawer.call(canvas_item)` as the stand-in figure (in this actor's local coordinates)
## instead of the generic chibi. Painted frames, when present, still win.
func set_stand_in_drawer(drawer: Callable) -> void:
	_drawer = drawer
	redraw()


func redraw() -> void:
	if stand_in != null:
		stand_in.queue_redraw()
	if prop_node != null:
		prop_node.queue_redraw()


func _ready() -> void:
	if custom_minimum_size == Vector2.ZERO:
		custom_minimum_size = Vector2(120, 120)
	if size == Vector2.ZERO:
		size = custom_minimum_size
	mouse_filter = Control.MOUSE_FILTER_STOP
	_build_nodes()
	_layout()
	resized.connect(_layout)
	_idle_timer = Timer.new()
	_idle_timer.one_shot = true
	_idle_timer.timeout.connect(_on_idle_timer)
	add_child(_idle_timer)
	schedule_idle()


func _build_nodes() -> void:
	if rig != null:
		return
	rig = Node2D.new()
	rig.name = "Rig"
	add_child(rig)
	stand_in = _Canvas.new()
	stand_in.name = "StandIn"
	stand_in.painter = _paint_stand_in
	rig.add_child(stand_in)
	prop_node = _Canvas.new()
	prop_node.name = "Prop"
	prop_node.painter = _paint_prop
	prop_node.visible = false
	rig.add_child(prop_node)
	_effects = Node2D.new()
	_effects.name = "Effects"
	add_child(_effects)
	_layout()


## The rig pivots at the feet; its children draw in the actor's own coordinates.
func _pivot() -> Vector2:
	var s := size if size != Vector2.ZERO else custom_minimum_size
	return Vector2(s.x / 2.0, s.y * 0.92)


func _layout() -> void:
	if rig == null:
		return
	var p := _pivot()
	rig.position = p
	stand_in.position = -p
	prop_node.position = _prop_rest()
	if sprite != null:
		var s := size if size != Vector2.ZERO else custom_minimum_size
		sprite.position = Vector2(0, -s.y * 0.42)
		var tex := sprite.sprite_frames.get_frame_texture(sprite.animation, 0) if sprite.sprite_frames != null else null
		if tex != null and tex.get_height() > 0:
			var k := minf(s.x / tex.get_width(), s.y / tex.get_height()) * 0.95
			sprite.scale = Vector2(k, k)
	redraw()


## Where the prop rests in the rig (beside the body, at hand height).
func _prop_rest() -> Vector2:
	var s := size if size != Vector2.ZERO else custom_minimum_size
	return Vector2(s.x * 0.3, -s.y * 0.32)


## Builds the AnimatedSprite2D from `sequences`; false when there is nothing painted to play.
func _build_sprite() -> bool:
	if sprite != null:
		sprite.queue_free()
		sprite = null
	if sequences.is_empty():
		return false
	var frames := SpriteFrames.new()
	if frames.has_animation("default"):
		frames.remove_animation("default")
	for seq in sequences.keys():
		var spec = sequences[seq]
		if not spec is Dictionary:
			continue
		var textures := []
		for path in spec.get("frames", []):
			var tex := _texture(str(path))
			if tex != null:
				textures.append(tex)
		if textures.is_empty():
			continue
		frames.add_animation(seq)
		frames.set_animation_speed(seq, float(spec.get("fps", 12)))
		frames.set_animation_loop(seq, bool(spec.get("loop", seq == SEQUENCE_IDLE)))
		for tex in textures:
			frames.add_frame(seq, tex)
	if not frames.has_animation(SEQUENCE_IDLE):
		return false
	sprite = AnimatedSprite2D.new()
	sprite.name = "Painted"
	sprite.sprite_frames = frames
	sprite.animation = SEQUENCE_IDLE
	rig.add_child(sprite)
	rig.move_child(sprite, 0)
	_layout()
	return true


static func _texture(path: String) -> Texture2D:
	if ResourceLoader.exists(path):
		var res = load(path)
		if res is Texture2D:
			return res
	if FileAccess.file_exists(path):
		var img := Image.load_from_file(ProjectSettings.globalize_path(path))
		if img != null and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null


## The painted sequence names this animal has.
func painted_sequences() -> Array:
	if sprite == null:
		return []
	return Array(sprite.sprite_frames.get_animation_names())


func _motion() -> bool:
	return Game.motion_allowed()


# ---- Playing ----

## Play the idle routine now. Returns false while the signature is playing (it is not interrupted).
func play_routine() -> bool:
	if state == "signature" or routine().get("beats", []).is_empty():
		return false
	_end_current()
	state = "routine"
	routine_started.emit()
	_play(routine(), SEQUENCE_ROUTINE)
	return true


## Play the signature action now (interrupting the idle routine). Returns false if it is already playing.
func play_signature() -> bool:
	if state == "signature" or signature().get("beats", []).is_empty():
		return false
	_end_current()
	state = "signature"
	signature_started.emit()
	_play(signature(), SEQUENCE_SIGNATURE)
	return true


func is_playing() -> bool:
	return state != "idle"


## Back to idle at once, without finishing signals.
func stop() -> void:
	if _sequence != null and _sequence.is_valid():
		_sequence.kill()
	_kill_moves()
	_reset_pose()
	state = "idle"
	beat_index = -1
	prop_visible = false
	eyes_closed = false
	if prop_node != null:
		prop_node.visible = false
	_play_idle_frames()


## Finish whatever is playing (emitting its finished signal) before starting something else.
func _end_current() -> void:
	var was := state
	stop()
	if was == "routine":
		routine_finished.emit()
	elif was == "signature":
		signature_finished.emit()


func _play(r: Dictionary, sequence_name: String) -> void:
	if _idle_timer != null:
		_idle_timer.stop()
	var beats: Array = r.get("beats", [])
	var steps: Array = r.get("steps", [])
	var each := beat_seconds(r) / maxf(speed, 0.001)
	if painted and _motion():
		if sprite.sprite_frames.has_animation(sequence_name):
			sprite.play(sequence_name)
			if each > 0.0 and sprite.sprite_frames.get_frame_count(sequence_name) > 0:
				# Stretch the painted sequence over the routine's length.
				var natural: float = sprite.sprite_frames.get_frame_count(sequence_name) / maxf(sprite.sprite_frames.get_animation_speed(sequence_name), 0.001)
				sprite.speed_scale = natural / (each * beats.size())
	_sequence = create_tween()
	for i in beats.size():
		var step: Dictionary = steps[i] if i < steps.size() and steps[i] is Dictionary else {}
		_sequence.tween_callback(_begin_beat.bind(i, str(beats[i]), step, each))
		_sequence.tween_interval(maxf(each, 0.001))
	_sequence.tween_callback(_finish)


func _begin_beat(index: int, text: String, step: Dictionary, seconds: float) -> void:
	beat_index = index
	beat_changed.emit(index, text)
	if painted:
		return  # the painted frames carry the motion
	var motion := str(step.get("motion", "idle"))
	_settle_beat()
	_apply_prop(str(step.get("prop", "none")), seconds)
	_spawn_effect(str(step.get("effect", "none")), seconds)
	eyes_closed = motion == "sleepy"
	redraw()
	if _motion():
		_apply_motion(motion, seconds)


func _finish() -> void:
	var was := state
	stop()
	if was == "routine":
		routine_finished.emit()
	elif was == "signature":
		signature_finished.emit()
	schedule_idle()


func _play_idle_frames() -> void:
	if sprite == null:
		return
	sprite.speed_scale = 1.0
	sprite.animation = SEQUENCE_IDLE
	if _motion():
		sprite.play(SEQUENCE_IDLE)
	else:
		sprite.stop()
		sprite.frame = 0


# ---- Idle scheduler ----

## Start the countdown to the next idle routine (only while idle and auto_routine is on).
func schedule_idle() -> void:
	if _idle_timer == null or not auto_routine or state != "idle":
		return
	_idle_timer.start(next_idle_delay())


func _on_idle_timer() -> void:
	if auto_routine and state == "idle":
		play_routine()


func _gui_input(event: InputEvent) -> void:
	var tapped: bool = (event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT) \
		or (event is InputEventScreenTouch and event.pressed)
	if tapped:
		play_signature()
		accept_event()


# ---- Motion sketch (stand-in only) ----

func _reset_pose() -> void:
	if rig == null:
		return
	rig.position = _pivot()
	rig.rotation = 0.0
	rig.scale = Vector2.ONE
	rig.modulate = Color.WHITE
	if prop_node != null:
		prop_node.position = _prop_rest()
		prop_node.scale = Vector2.ONE
		prop_node.modulate = Color.WHITE
		prop_node.rotation = 0.0


## Start every beat from rest: stop the last beat's tweens and put the body back, so no motion
## (a flip's leftover turn, a half-finished hop) bleeds into the next beat. The prop keeps its
## place and visibility; _apply_prop restores its look when the new beat shows it.
func _settle_beat() -> void:
	_kill_moves()
	if rig == null:
		return
	rig.position = _pivot()
	rig.rotation = 0.0
	rig.scale = Vector2.ONE
	rig.modulate = Color.WHITE


func _kill_moves() -> void:
	for t in _moves:
		if t != null and t.is_valid():
			t.kill()
	_moves.clear()
	if _effects != null:
		for c in _effects.get_children():
			c.queue_free()


func _move() -> Tween:
	var t := create_tween()
	_moves.append(t)
	return t


## One beat's body motion over `d` seconds, always ending back at rest.
func _apply_motion(motion: String, d: float) -> void:
	var rest := _pivot()
	var h := size.y if size.y > 0 else 120.0
	var t := _move()
	match motion:
		"bounce":
			for i in 2:
				t.tween_property(rig, "position:y", rest.y - h * 0.08, d / 4).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
				t.tween_property(rig, "position:y", rest.y, d / 4).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		"hop":
			t.tween_property(rig, "position:y", rest.y - h * 0.2, d / 2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			t.tween_property(rig, "position:y", rest.y, d / 2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		"jump":
			t.tween_property(rig, "scale", Vector2(1.15, 0.85), d * 0.2)
			t.tween_property(rig, "position:y", rest.y - h * 0.4, d * 0.35).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			t.parallel().tween_property(rig, "scale", Vector2(0.9, 1.1), d * 0.35)
			t.tween_property(rig, "position:y", rest.y, d * 0.3).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
			t.parallel().tween_property(rig, "scale", Vector2.ONE, d * 0.3)
		"squash":
			t.tween_property(rig, "scale", Vector2(1.22, 0.78), d / 2)
			t.tween_property(rig, "scale", Vector2.ONE, d / 2).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)
		"stretch":
			t.tween_property(rig, "scale", Vector2(0.86, 1.2), d / 2)
			t.tween_property(rig, "scale", Vector2.ONE, d / 2)
		"tilt_left", "tilt_right":
			var angle := -0.26 if motion == "tilt_left" else 0.26
			t.tween_property(rig, "rotation", angle, d * 0.3)
			t.tween_interval(d * 0.4)
			t.tween_property(rig, "rotation", 0.0, d * 0.3)
		"lean_forward", "lean_back":
			var lean := 0.2 if motion == "lean_forward" else -0.2
			t.tween_property(rig, "rotation", lean, d * 0.3)
			t.parallel().tween_property(rig, "position:x", rest.x + lean * h * 0.4, d * 0.3)
			t.tween_interval(d * 0.4)
			t.tween_property(rig, "rotation", 0.0, d * 0.3)
			t.parallel().tween_property(rig, "position:x", rest.x, d * 0.3)
		"spin":
			t.tween_property(rig, "scale:x", -1.0, d / 2).set_trans(Tween.TRANS_SINE)
			t.tween_property(rig, "scale:x", 1.0, d / 2).set_trans(Tween.TRANS_SINE)
		"wiggle":
			for a in [0.14, -0.14, 0.1, -0.1, 0.0]:
				t.tween_property(rig, "rotation", a, d / 5)
		"nod":
			for i in 2:
				t.tween_property(rig, "scale", Vector2(1.03, 0.92), d / 4)
				t.tween_property(rig, "scale", Vector2.ONE, d / 4)
		"shake_head":
			for x in [-0.06, 0.06, -0.05, 0.05, 0.0]:
				t.tween_property(rig, "position:x", rest.x + x * h, d / 5)
		"sway":
			t.tween_property(rig, "rotation", 0.12, d / 3).set_trans(Tween.TRANS_SINE)
			t.tween_property(rig, "rotation", -0.12, d / 3).set_trans(Tween.TRANS_SINE)
			t.tween_property(rig, "rotation", 0.0, d / 3).set_trans(Tween.TRANS_SINE)
		"crouch":
			t.tween_property(rig, "scale", Vector2(1.12, 0.74), d * 0.3)
			t.tween_interval(d * 0.4)
			t.tween_property(rig, "scale", Vector2.ONE, d * 0.3)
		"peek":
			t.tween_property(rig, "position:y", rest.y + h * 0.3, d * 0.3)
			t.parallel().tween_property(rig, "modulate:a", 0.35, d * 0.3)
			t.tween_interval(d * 0.2)
			t.tween_property(rig, "position:y", rest.y, d * 0.5).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			t.parallel().tween_property(rig, "modulate:a", 1.0, d * 0.5)
		"shrink":
			t.tween_property(rig, "scale", Vector2(0.62, 0.62), d * 0.4)
			t.tween_interval(d * 0.2)
			t.tween_property(rig, "scale", Vector2.ONE, d * 0.4)
		"flip":
			# Up and down take half the beat each; the full turn runs alongside both, so the flip
			# lands inside its own beat and the turn is cleared before the next one starts.
			t.tween_property(rig, "position:y", rest.y - h * 0.3, d / 2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			t.tween_property(rig, "position:y", rest.y, d / 2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
			var turn := _move()
			turn.tween_property(rig, "rotation", TAU, d)
			turn.tween_callback(func(): rig.rotation = 0.0)
		"dash_left", "dash_right":
			var dx := -0.5 if motion == "dash_left" else 0.5
			t.tween_property(rig, "position:x", rest.x + dx * h, d * 0.35).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			t.tween_interval(d * 0.15)
			t.tween_property(rig, "position:x", rest.x, d * 0.5).set_trans(Tween.TRANS_QUAD)
		"wobble":
			for a in [0.2, -0.16, 0.12, -0.08, 0.04, 0.0]:
				t.tween_property(rig, "rotation", a, d / 6)
		"puff":
			t.tween_property(rig, "scale", Vector2(1.25, 1.2), d * 0.4).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			t.tween_interval(d * 0.2)
			t.tween_property(rig, "scale", Vector2.ONE, d * 0.4)
		"sleepy":
			t.tween_property(rig, "rotation", 0.14, d / 2).set_trans(Tween.TRANS_SINE)
			t.parallel().tween_property(rig, "scale", Vector2(1.03, 0.96), d / 2)
			t.tween_property(rig, "rotation", 0.0, d / 2).set_trans(Tween.TRANS_SINE)
			t.parallel().tween_property(rig, "scale", Vector2.ONE, d / 2)
		"freeze":
			t.tween_interval(d)  # holds perfectly still for the beat
		_:  # "idle": a soft breath
			t.tween_property(rig, "scale", Vector2(1.03, 0.97), d / 2).set_trans(Tween.TRANS_SINE)
			t.tween_property(rig, "scale", Vector2.ONE, d / 2).set_trans(Tween.TRANS_SINE)


## One beat's prop action. The prop's visibility follows the action even under reduced motion.
func _apply_prop(action: String, d: float) -> void:
	var rest := _prop_rest()
	var h := size.y if size.y > 0 else 120.0
	match action:
		"none":
			return
		"hide", "drop":
			prop_visible = false
		_:
			prop_visible = true
			# A showing action starts from the prop's normal look: an earlier drop faded it out and an
			# earlier hide shrank it, and only stop() would otherwise put them back.
			prop_node.modulate = Color.WHITE
			prop_node.scale = Vector2.ONE
	if not _motion():
		prop_node.visible = prop_visible
		return
	prop_node.visible = true
	if action == "hold":
		prop_node.position = rest
		return
	var t := _move()
	match action:
		"appear":
			prop_node.scale = Vector2(0.1, 0.1)
			t.tween_property(prop_node, "scale", Vector2.ONE, d * 0.4).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		"drop":
			t.tween_property(prop_node, "position:y", rest.y + h * 0.3, d * 0.6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
			t.parallel().tween_property(prop_node, "modulate:a", 0.0, d * 0.6)
			t.tween_callback(func(): prop_node.visible = false)
		"hide":
			t.tween_property(prop_node, "scale", Vector2(0.1, 0.1), d * 0.5)
			t.tween_callback(func(): prop_node.visible = false)
		"orbit":
			var steps := 8
			for i in steps + 1:
				var a := TAU * i / steps
				t.tween_property(prop_node, "position", Vector2(cos(a) * h * 0.35, -h * 0.45 + sin(a) * h * 0.2), d / (steps + 1))
		"toss_up":
			t.tween_property(prop_node, "position:y", rest.y - h * 0.5, d / 2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			t.tween_property(prop_node, "position:y", rest.y, d / 2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		"catch":
			prop_node.position = rest - Vector2(0, h * 0.6)
			t.tween_property(prop_node, "position", rest, d * 0.6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		"juggle":
			for i in 3:
				t.tween_property(prop_node, "position", rest + Vector2(-h * 0.2, -h * 0.45), d / 6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
				t.tween_property(prop_node, "position", rest, d / 6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)


## One beat's effect: drawn above the head, floating up and fading (held still under reduced motion).
func _spawn_effect(effect: String, d: float) -> void:
	if effect == "none" or effect == "":
		return
	var fx := _Canvas.new()
	fx.set_meta("effect", effect)
	fx.painter = _paint_effect.bind(effect)
	var s := size if size != Vector2.ZERO else custom_minimum_size
	fx.position = Vector2(s.x * 0.72, s.y * 0.12)
	_effects.add_child(fx)
	var t := _move()
	if _motion():
		t.tween_property(fx, "position:y", fx.position.y - s.y * 0.15, d)
		t.parallel().tween_property(fx, "modulate:a", 0.0, d).set_ease(Tween.EASE_IN)
	else:
		t.tween_interval(d)
	t.tween_callback(fx.queue_free)


# ---- Drawing ----

func _color(key: String, fallback: String) -> Color:
	var c := str(data.get("body", {}).get(key, fallback))
	return Color.from_string(c, Color(fallback))


func _paint_stand_in(ci: CanvasItem) -> void:
	if painted:
		return
	if _drawer.is_valid():
		_drawer.call(ci)
		return
	var s := size if size != Vector2.ZERO else custom_minimum_size
	var u := minf(s.x, s.y) / 100.0
	var body := _color("color", "#9e9e9e")
	var belly := _color("belly", "#f5f5f5")
	var accent := _color("accent", "#E69F00")
	var edge := body.darkened(0.55)
	var shape := str(data.get("body", {}).get("shape", "round"))
	var cx := s.x / 2.0
	var feet := s.y * 0.92
	var head_r := 22.0 * u
	var body_c := Vector2(cx, feet - 20 * u)
	var body_rx := 22.0 * u
	var body_ry := 18.0 * u
	match shape:
		"tall":
			body_ry = 24.0 * u
			body_c.y = feet - 26 * u
		"long":
			body_rx = 30.0 * u
			body_ry = 15.0 * u
			body_c.y = feet - 16 * u
		"tiny":
			body_rx = 15.0 * u
			body_ry = 12.0 * u
			body_c.y = feet - 13 * u
			head_r = 26.0 * u
		"finned":
			body_rx = 26.0 * u
			body_ry = 17.0 * u
	var head_c := Vector2(cx, body_c.y - body_ry - head_r * 0.7)
	# ground shadow
	Art.draw_ellipse(ci, Vector2(cx, feet + 2 * u), body_rx * 0.9, 4 * u, Color(0, 0, 0, 0.18), Color(0, 0, 0, 0), 0.0)
	# shape extras behind the body
	match shape:
		"winged":
			for side in [-1.0, 1.0]:
				Art.draw_ellipse(ci, body_c + Vector2(side * body_rx * 1.05, -4 * u), 12 * u, 7 * u, accent, edge, 2.5 * u)
		"long":
			ci.draw_line(body_c + Vector2(body_rx * 0.9, 0), body_c + Vector2(body_rx * 1.5, -10 * u), edge, 5 * u, true)
		"finned":
			ci.draw_colored_polygon(PackedVector2Array([body_c + Vector2(body_rx * 0.8, 0), body_c + Vector2(body_rx * 1.4, -10 * u), body_c + Vector2(body_rx * 1.4, 10 * u)]), accent)
	Art.draw_ellipse(ci, body_c, body_rx, body_ry, body, edge, 3 * u)
	Art.draw_ellipse(ci, body_c + Vector2(0, 3 * u), body_rx * 0.55, body_ry * 0.62, belly, Color(0, 0, 0, 0), 0.0)
	# feet
	for fx in [-0.45, 0.45]:
		Art.draw_ellipse(ci, Vector2(cx + fx * body_rx, feet - 2 * u), 6 * u, 3.5 * u, body.darkened(0.15), edge, 2 * u)
	# head
	for ex in [-0.7, 0.7]:  # ears / tufts in the accent colour
		ci.draw_circle(head_c + Vector2(ex * head_r, -head_r * 0.7), head_r * 0.28, accent)
	ci.draw_circle(head_c, head_r, body)
	ci.draw_arc(head_c, head_r, 0, TAU, 40, edge, 3 * u, true)
	Art.draw_ellipse(ci, head_c + Vector2(0, head_r * 0.28), head_r * 0.62, head_r * 0.5, belly, Color(0, 0, 0, 0), 0.0)
	# cheeks
	for chx in [-0.55, 0.55]:
		ci.draw_circle(head_c + Vector2(chx * head_r, head_r * 0.3), head_r * 0.14, Color("#f9b4b4"))
	# eyes
	for ex in [-0.33, 0.33]:
		var e := head_c + Vector2(ex * head_r, -head_r * 0.05)
		if eyes_closed:
			ci.draw_arc(e, head_r * 0.14, 0.3, PI - 0.3, 10, Art.INK, 2.5 * u, true)
		else:
			ci.draw_circle(e, head_r * 0.17, Art.INK)
			ci.draw_circle(e + Vector2(head_r * 0.06, -head_r * 0.06), head_r * 0.06, Color.WHITE)
	# a small smile
	ci.draw_arc(head_c + Vector2(0, head_r * 0.25), head_r * 0.18, 0.4, PI - 0.4, 12, Art.INK, 2.5 * u, true)


func _paint_prop(ci: CanvasItem) -> void:
	var prop: Dictionary = data.get("prop", {})
	var col := Color.from_string(str(prop.get("color", "#E69F00")), Art.ORANGE)
	var edge := col.darkened(0.5)
	var s := size if size != Vector2.ZERO else custom_minimum_size
	var r := minf(s.x, s.y) * 0.09
	match str(prop.get("shape", "circle")):
		"oval":
			Art.draw_ellipse(ci, Vector2.ZERO, r * 1.3, r * 0.8, col, edge, 2.0)
		"square":
			Art.rounded_box(ci, Rect2(Vector2(-r, -r), Vector2(r * 2, r * 2)), col, edge, r * 0.3, 2.0)
		"stick":
			ci.draw_line(Vector2(0, r * 1.4), Vector2(0, -r * 1.4), edge, r * 0.7, true)
			ci.draw_line(Vector2(0, r * 1.3), Vector2(0, -r * 1.3), col, r * 0.45, true)
		"leaf":
			ci.draw_colored_polygon(PackedVector2Array([Vector2(-r * 1.4, 0), Vector2(0, -r * 0.8), Vector2(r * 1.4, 0), Vector2(0, r * 0.8)]), col)
		"ring":
			ci.draw_arc(Vector2.ZERO, r, 0, TAU, 24, col, r * 0.45, true)
		"drop":
			ci.draw_circle(Vector2(0, r * 0.3), r * 0.8, col)
			ci.draw_colored_polygon(PackedVector2Array([Vector2(-r * 0.7, 0), Vector2(0, -r * 1.3), Vector2(r * 0.7, 0)]), col)
		"star":
			var pts := PackedVector2Array()
			for i in 10:
				var a := -PI / 2 + TAU * i / 10
				pts.append(Vector2(cos(a), sin(a)) * (r * 1.3 if i % 2 == 0 else r * 0.55))
			ci.draw_colored_polygon(pts, col)
		_:
			ci.draw_circle(Vector2.ZERO, r, col)
			ci.draw_arc(Vector2.ZERO, r, 0, TAU, 24, edge, 2.0, true)


func _paint_effect(ci: CanvasItem, effect: String) -> void:
	var font := ThemeDB.fallback_font
	var glyph := ""
	var col := Art.ORANGE
	match effect:
		"sparkles":
			for p in [Vector2(0, 0), Vector2(14, 10), Vector2(-10, 14)]:
				var pts := PackedVector2Array()
				for i in 8:
					var a := TAU * i / 8
					pts.append(p + Vector2(cos(a), sin(a)) * (7.0 if i % 2 == 0 else 2.5))
				ci.draw_colored_polygon(pts, Art.YELLOW)
			return
		"ripple", "splash":
			for i in 3:
				ci.draw_arc(Vector2.ZERO, 6.0 + i * 6.0, 0, TAU, 24, Art.SKY, 2.0, true)
			return
		"puff_cloud":
			for p in [Vector2(-8, 0), Vector2(0, -6), Vector2(8, 0)]:
				ci.draw_circle(p, 8, Color(1, 1, 1, 0.9))
			return
		"notes":
			glyph = "♪"
			col = Art.BLUE
		"exclaim":
			glyph = "!"
		"question":
			glyph = "?"
			col = Art.BLUE
		"hearts":
			glyph = "♥"
			col = Art.PURPLE
		"zzz":
			glyph = "z z"
			col = Art.BLUE
	if glyph != "":
		ci.draw_string(font, Vector2(-8, 8), glyph, HORIZONTAL_ALIGNMENT_LEFT, -1, 26, col)


## A Node2D that hands its drawing to a Callable(canvas_item).
class _Canvas extends Node2D:
	var painter: Callable

	func _draw() -> void:
		if painter.is_valid():
			painter.call(self)
