class_name JungleCharacter
extends Control
## Animated, shader-unified animal rig driven by sprite frames, lively facial
## micro-expressions, blinking, and cartoon squash-and-stretch habitat physics.

const FRAME_DIR := "res://assets/sprites"
const IDLE_STEP_S := 0.32
const STATE_FRAMES := {
	"idle": 4,
	"blink": 1,
	"gesture": 4,
	"demonstrate": 6,
	"welcome": 6,
	"attention": 4,
	"encourage": 4,
	"hint": 6,
	"celebrate1": 4,
}
const STATE_DURATION := {
	"demonstrate": 2.2,
	"welcome": 1.65,
	"attention": 1.45,
	"encourage": 1.45,
	"hint": 1.75,
	"celebrate1": 1.55,
	"gesture": 1.45,
}

static var _tex_cache: Dictionary = {}
static var _shader: Shader

var animal := "beaker"
var state := "idle"
var lively := true
var inviting := false
var ground_tint := Color(0.38, 0.62, 0.34)
var age_s := 0.0
var state_elapsed_s := 0.0
var face_mode := "core"
var current_frame_name := "idle_01"

var _sprite: TextureRect
var _shader_mat: ShaderMaterial
var _stagger_s := 0.0
var ai: AnimalAI


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stagger_s = float(abs(animal.hash()) % 29) * 0.11
	if ai == null:
		ai = AnimalAI.new(animal)
	_ensure_sprite()
	_apply_material()
	_refresh_frame()


func setup(p_animal: String, p_size: float, p_ground_tint: Color, p_lively := true) -> JungleCharacter:
	animal = p_animal
	lively = p_lively
	ground_tint = p_ground_tint
	custom_minimum_size = Vector2(p_size, p_size)
	size = custom_minimum_size
	pivot_offset = Vector2(p_size * 0.5, p_size * 0.94)
	_stagger_s = float(abs(animal.hash()) % 29) * 0.11
	ai = AnimalAI.new(animal)
	_ensure_sprite()
	_apply_material()
	_refresh_frame()
	return self


func react_to_player() -> void:
	if ai == null:
		ai = AnimalAI.new(animal)
	var greeting := ai.acknowledge_player()
	if greeting != "" and greeting != "idle":
		play_state(greeting, true)


func play_state(next_state: String, is_inviting := true) -> void:
	if not STATE_FRAMES.has(next_state):
		next_state = "idle"
	state = next_state
	inviting = is_inviting and next_state != "idle"
	state_elapsed_s = 0.0
	_refresh_frame()


func set_locked_dimmed(locked: bool) -> void:
	modulate = Color(0.82, 0.82, 0.85, 0.82) if locked else Color(1, 1, 1, 1)


func step_animation(delta: float, _phase_s: float, _wind_gust: float, still: bool) -> void:
	if still:
		state = "idle"
		inviting = false
		face_mode = "core"
		current_frame_name = "idle_01"
		_apply_frame_texture(current_frame_name)
		_reset_pose()
		return

	age_s += delta
	if state != "idle":
		state_elapsed_s += delta
		var dur: float = STATE_DURATION.get(state, 1.5)
		if state_elapsed_s >= dur:
			state = "idle"
			inviting = false
			state_elapsed_s = 0.0
	elif ai != null and lively:
		var next_action := ai.step(delta, true, false)
		if next_action != "" and next_action != "idle":
			play_state(next_action, false)

	_refresh_frame()
	# Solidly grounded pose (zero continuous rocking/bobbing/scaling to prevent motion sickness)
	_reset_pose()


func _reset_pose() -> void:
	if _sprite == null:
		return
	_sprite.position = Vector2.ZERO
	_sprite.scale = Vector2.ONE
	_sprite.rotation = 0.0


func _refresh_frame() -> void:
	var next_name := "idle_01"
	if state != "idle":
		var n: int = STATE_FRAMES.get(state, 4)
		var dur: float = STATE_DURATION.get(state, 1.5)
		var idx := clampi(int(floor((state_elapsed_s / maxf(0.1, dur)) * n)) + 1, 1, n)
		next_name = "%s_%02d" % [state, idx]
		face_mode = "core"
	else:
		var c := fmod(maxf(0.0, age_s + _stagger_s), 3.4)
		if c >= 3.18:
			next_name = "blink_01"
			face_mode = "core"
		elif lively and Game.motion_allowed():
			var m := _lively_mouth(c)
			if m != "":
				next_name = "mouth_%s" % m
				face_mode = "lively"
			else:
				var fidx := (int(floor(age_s / IDLE_STEP_S)) % 4) + 1
				next_name = "idle_%02d" % fidx
				face_mode = "core"
		else:
			var fidx := (int(floor(age_s / IDLE_STEP_S)) % 4) + 1
			next_name = "idle_%02d" % fidx
			face_mode = "core"

	if next_name != current_frame_name or (_sprite != null and _sprite.texture == null):
		if not _apply_frame_texture(next_name):
			_apply_frame_texture("idle_01")
			current_frame_name = "idle_01"
		else:
			current_frame_name = next_name


func _lively_mouth(c: float) -> String:
	if c >= 0.90 and c < 1.35:
		return "B"
	if c >= 1.65 and c < 2.05:
		return "E"
	if c >= 2.60 and c < 2.85:
		return "B"
	return ""


func _ensure_sprite() -> void:
	if _sprite != null:
		return
	_sprite = TextureRect.new()
	_sprite.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_sprite.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_sprite.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_sprite.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_sprite)


func _apply_material() -> void:
	if _sprite == null:
		return
	if _shader == null and ResourceLoader.exists("res://shaders/unified_character.gdshader"):
		_shader = load("res://shaders/unified_character.gdshader") as Shader
	if _shader != null:
		if _shader_mat == null:
			_shader_mat = ShaderMaterial.new()
			_shader_mat.shader = _shader
		_shader_mat.set_shader_parameter("ground_tint", Vector3(ground_tint.r, ground_tint.g, ground_tint.b))
		_shader_mat.set_shader_parameter("rim_color", Vector3(1.0, 0.95, 0.76))
		_shader_mat.set_shader_parameter("atmosphere_tint", Vector3(1.0, 0.99, 0.96))
		_shader_mat.set_shader_parameter("rim_strength", 0.24)
		_sprite.material = _shader_mat


func _apply_frame_texture(frame_name: String) -> bool:
	var tex := load_sprite_texture("%s/%s/%s.webp" % [FRAME_DIR, animal, frame_name])
	if tex != null and _sprite != null:
		_sprite.texture = tex
		return true
	return false


## Drops one animal's frames from memory. The Jungle's own cast stays: its maps share them.
static func forget_animal(p_animal: String) -> void:
	if AnimalAI.PROFILES.has(p_animal):
		return
	var prefix := "%s/%s/" % [FRAME_DIR, p_animal]
	for path: String in _tex_cache.keys():
		if path.begins_with(prefix):
			_tex_cache.erase(path)


static func load_sprite_texture(res_path: String) -> Texture2D:
	if _tex_cache.has(res_path):
		return _tex_cache[res_path]
	var tex: Texture2D = null
	var disk_path := ProjectSettings.globalize_path(res_path)
	if FileAccess.file_exists(disk_path):
		var img := Image.load_from_file(disk_path)
		if img != null and not img.is_empty():
			tex = ImageTexture.create_from_image(img)
	elif ResourceLoader.exists(res_path):
		tex = ResourceLoader.load(res_path) as Texture2D
	if tex != null:
		_tex_cache[res_path] = tex
	return tex


func _draw() -> void:
	# Grounded soft elliptical biome shadow directly beneath feet
	Art.draw_ellipse(
		self,
		Vector2(size.x * 0.5, size.y * 0.955),
		size.x * 0.28,
		maxf(5.0, size.y * 0.055),
		Color(0.06, 0.16, 0.09, 0.34),
		Color(0, 0, 0, 0),
		0.0,
	)
