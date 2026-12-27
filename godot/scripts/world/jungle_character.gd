class_name JungleCharacter
extends Control
## One animal on its stage: its own standing picture, lit like the painting around it, that breathes,
## blinks, and moves by `AnimalMoves`. It shows no other pictures, so it is the same animal all the time.

const FRAME_DIR := "res://assets/sprites"
const STILL := "idle_01"
## The standing picture with its eyes shut (`scripts/sprites/godot_blinks.py`). Moss and Shelly have none and don't blink.
const SHUT := "shut_01"
const BLINK_EVERY_S := 3.4
const BLINK_S := 0.16
## Where the feet are, as a share of the picture's height.
const FEET := 0.93

static var _tex_cache: Dictionary = {}
static var _shader: Shader

var animal := "beaker"
var state := "idle"
var lively := true
var inviting := false
var ground_tint := Color(0.38, 0.62, 0.34)
var age_s := 0.0
var state_elapsed_s := 0.0
var current_frame_name := STILL

var _sprite: TextureRect
var _shader_mat: ShaderMaterial
var _stagger_s := 0.0
var _lift := 0.0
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
	if not AnimalMoves.SECONDS.has(next_state):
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
		_refresh_frame(true)
		_apply_pose(0.0, 0.0, 0.0)
		return

	age_s += delta
	if state != "idle":
		state_elapsed_s += delta
		if state_elapsed_s >= AnimalMoves.SECONDS[state]:
			state = "idle"
			inviting = false
			state_elapsed_s = 0.0
	elif ai != null and lively:
		var next_action := ai.step(delta, true, false)
		if next_action != "" and next_action != "idle":
			play_state(next_action, false)

	_refresh_frame()
	var tall := AnimalMoves.breath(age_s + _stagger_s) if lively else 0.0
	if state == "idle":
		_apply_pose(0.0, 0.0, tall)
	else:
		var p := AnimalMoves.pose(state, state_elapsed_s / AnimalMoves.SECONDS[state], animal)
		_apply_pose(p.lift, p.lean, p.stretch + tall)


func _apply_pose(lift: float, lean: float, stretch: float) -> void:
	if _sprite == null:
		return
	_sprite.pivot_offset = Vector2(size.x * 0.5, size.y * FEET)
	_sprite.position = Vector2(0.0, -lift * size.y)
	_sprite.rotation = lean
	# The breath only makes an animal taller; a bigger stretch slims it too, so it keeps its bulk
	var slim := maxf(0.0, absf(stretch) - AnimalMoves.BREATH) * signf(stretch)
	_sprite.scale = Vector2(1.0 - slim * 0.7, 1.0 + stretch)
	if not is_equal_approx(lift, _lift):
		_lift = lift
		queue_redraw() # the shadow shrinks under a hop


func _refresh_frame(eyes_open := false) -> void:
	var since := fmod(age_s + _stagger_s, BLINK_EVERY_S)
	var next_name := STILL if eyes_open or since < BLINK_EVERY_S - BLINK_S else SHUT
	if next_name == current_frame_name and _sprite != null and _sprite.texture != null:
		return
	if not _apply_frame_texture(next_name):
		next_name = STILL
		_apply_frame_texture(STILL)
	current_frame_name = next_name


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
	var near := 1.0 - _lift * 2.5
	Art.draw_ellipse(
		self,
		Vector2(size.x * 0.5, size.y * 0.955),
		size.x * 0.28 * near,
		maxf(5.0, size.y * 0.055) * near,
		Color(0.06, 0.16, 0.09, 0.34),
		Color(0, 0, 0, 0),
		0.0,
	)
