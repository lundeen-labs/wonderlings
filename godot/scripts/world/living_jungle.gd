class_name LivingJungle
extends Control
## Unified 2.5D animated Jungle canvas hosting both Jungle Trail (4 road-free
## stages) and Canopy & Glade (3 boulder/bough/hammock stages) with GPU terrain
## shaders, interactive ripples, Y-sorted animals, foreground foliage rims,
## sunlit pollen motes, and an automated "Come Play With Me!" relay.

signal station_pressed(station_id: String)
signal zone_changed(zone_name: String)

const PAINT_W := 1664.0
const PAINT_H := 928.0
const PAD_X := 576.0
const PAD_Y := 144.0
const FULL_W := PAINT_W + PAD_X * 2.0
const FULL_H := PAINT_H + PAD_Y * 2.0
## The part of the wide backdrop that LandMotion hides completely (its 40 px border melts, so that stays drawn).
const LAND_EDGE := 40.0
const UNDER_LAND := Vector4(
	(PAD_X + LAND_EDGE) / FULL_W, (PAD_Y + LAND_EDGE) / FULL_H,
	(PAD_X + PAINT_W - LAND_EDGE) / FULL_W, (PAD_Y + PAINT_H - LAND_EDGE) / FULL_H,
)

const TRAIL_STATIONS := [
	{
		"id": "number_meadow",
		"name": "Banana Grove",
		"guide": "beaker",
		"topic": "Counting",
		"dot": Color("#E69F00"),
		"ground": Color(0.55, 0.39, 0.21),
		"stage": Vector2(380.0, 708.0),
	},
	{
		"id": "fact_forest",
		"name": "Lily Pond",
		"guide": "rhythm",
		"topic": "Adding to 20",
		"dot": Color("#009E73"),
		"ground": Color(0.22, 0.62, 0.36),
		"stage": Vector2(440.0, 268.0),
	},
	{
		"id": "place_valley",
		"name": "Tower Cliffs",
		"guide": "atlas",
		"topic": "Tens & Ones",
		"dot": Color("#CC79A7"),
		"ground": Color(0.45, 0.60, 0.25),
		"stage": Vector2(1150.0, 294.0),
	},
	{
		"id": "balance_bay",
		"name": "Seesaw River",
		"guide": "pixel",
		"topic": "Equal Sides",
		"dot": Color("#56B4E9"),
		"ground": Color(0.28, 0.58, 0.62),
		"stage": Vector2(1462.0, 684.0),
	},
]

const CANOPY_STATIONS := [
	{
		"id": "jaguar_rocks",
		"name": "Jaguar Rocks",
		"guide": "sage",
		"topic": "Quick Looks",
		"dot": Color("#E69F00"),
		"ground": Color(0.62, 0.56, 0.36),
		"stage": Vector2(465.0, 538.0),
	},
	{
		"id": "toucan_treetops",
		"name": "Toucan Treetops",
		"guide": "palette",
		"topic": "Patterns & Sorting",
		"dot": Color("#CC79A7"),
		"ground": Color(0.32, 0.52, 0.22),
		"stage": Vector2(840.0, 248.0),
	},
	{
		"id": "hammock_hollow",
		"name": "Hammock Hollow",
		"guide": "zen",
		"topic": "Adding & Taking Away",
		"dot": Color("#009E73"),
		"ground": Color(0.56, 0.44, 0.28),
		"stage": Vector2(1212.0, 752.0),
	},
]

var zone := "trail"
var cards: Dictionary = {}
var active_stations: Array = []

var _paint_root: Control
var _backdrop: TextureRect
var _land: LandMotion # the moving trail map, over the inner 1664 x 928 of the wide backdrop
var _stations_layer: Control
var _foreground: TextureRect
var _pollen: CPUParticles2D
var _env_shader: Shader
var _env_mat: ShaderMaterial

var _phase_s := 0.0
var _wind_gust := 0.0
var _tap_gust := 0.0
var _ripples: Array = []


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	clip_contents = true
	_paint_root = Control.new()
	_paint_root.mouse_filter = Control.MOUSE_FILTER_PASS
	add_child(_paint_root)

	_backdrop = TextureRect.new()
	_backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_backdrop.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_backdrop.stretch_mode = TextureRect.STRETCH_SCALE
	_backdrop.mouse_filter = Control.MOUSE_FILTER_PASS
	_backdrop.gui_input.connect(_on_backdrop_input)
	_paint_root.add_child(_backdrop)

	_land = LandMotion.new()
	_land.edge_fade = LAND_EDGE
	_paint_root.add_child(_land)

	_stations_layer = Control.new()
	_stations_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_stations_layer.mouse_filter = Control.MOUSE_FILTER_PASS
	_paint_root.add_child(_stations_layer)

	_foreground = TextureRect.new()
	_foreground.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_foreground.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_foreground.stretch_mode = TextureRect.STRETCH_SCALE
	_foreground.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_paint_root.add_child(_foreground)

	_pollen = CPUParticles2D.new()
	_pollen.amount = 5
	_pollen.lifetime = 10.0
	_pollen.preprocess = 2.0
	_pollen.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	_pollen.direction = Vector2(0.85, -0.08)
	_pollen.spread = 16.0
	_pollen.initial_velocity_min = 6.0
	_pollen.initial_velocity_max = 12.0
	_pollen.gravity = Vector2(1.5, -0.4)
	_pollen.scale_amount_min = 1.8
	_pollen.scale_amount_max = 3.2
	_pollen.color = Color(1.0, 0.96, 0.72, 0.16)
	add_child(_pollen)

	_apply_env_shader()
	resized.connect(_layout_canvas)
	_rebuild_zone()
	_layout_canvas.call_deferred()


func set_zone(next_zone: String) -> void:
	var normalized := "canopy" if next_zone == "canopy" else "trail"
	if normalized == zone and not active_stations.is_empty():
		return
	zone = normalized
	_ripples.clear()
	_rebuild_zone()
	_layout_canvas()
	zone_changed.emit(zone)


func get_station(id: String) -> JungleStation:
	return cards.get(id)


func refresh_stations() -> void:
	for st in active_stations:
		st.refresh()


func emit_disturbance(u: float, v: float, animal_id := "") -> void:
	_ripples.append(Vector4(clampf(u, 0.0, 1.0), clampf(v, 0.0, 1.0), 0.0, 0.95))
	if _ripples.size() > 4:
		_ripples.pop_front()
	_land.tap(Vector2(u * FULL_W - PAD_X, v * FULL_H - PAD_Y))
	if Game.motion_allowed():
		_tap_gust = minf(0.65, _tap_gust + 0.18)
	if animal_id != "":
		for st in active_stations:
			if st.guide_id == animal_id and st.rig != null and Game.motion_allowed():
				st.rig.react_to_player()


func _rebuild_zone() -> void:
	cards.clear()
	active_stations.clear()
	if _stations_layer == null:
		return
	for c in _stations_layer.get_children():
		c.queue_free()

	var is_canopy := zone == "canopy"
	var map_name := "map_canopy_wide.webp" if is_canopy else "map_landscape_wide.webp"
	var mask_name := "mask_map_canopy.webp" if is_canopy else "mask_map_landscape.webp"
	var fg_name := "fg_map_canopy_wide.webp" if is_canopy else "fg_map_landscape_wide.webp"

	_backdrop.texture = JungleCharacter.load_sprite_texture("res://assets/sprites/jungle/" + map_name)
	_foreground.texture = JungleCharacter.load_sprite_texture("res://assets/sprites/jungle/" + fg_name)
	var mask_tex := JungleCharacter.load_sprite_texture("res://assets/sprites/jungle/" + mask_name)
	if _env_mat != null and mask_tex != null:
		_env_mat.set_shader_parameter("mask_tex", mask_tex)

	# Only the trail map has motion data; the canopy keeps living_environment.gdshader
	_land.visible = not is_canopy and (_land.land_id == "jungle" or _land.load_land("jungle"))
	if _env_mat != null:
		_env_mat.set_shader_parameter("covered", UNDER_LAND if _land.visible else Vector4(2.0, 2.0, -1.0, -1.0))

	var defs := CANOPY_STATIONS if is_canopy else TRAIL_STATIONS
	# Y-sort stations so characters lower on screen sit in front naturally
	var sorted := defs.duplicate()
	sorted.sort_custom(func(a, b): return a.stage.y < b.stage.y)
	for def in sorted:
		var reg: Dictionary = Skills.region(def.id)
		if reg.is_empty():
			reg = {"id": def.id, "name": def.name, "skills": []}
		var u: float = (def.stage.x + PAD_X) / FULL_W
		var v: float = (def.stage.y + PAD_Y) / FULL_H
		var g_share := 0.11 if is_canopy else 0.10
		var st := JungleStation.new().setup_station(
			reg,
			def.guide,
			def.topic,
			def.dot,
			def.ground,
			Vector2(u, v),
			PAINT_W * g_share * 0.82,
		)
		st.set_meta("stage_px", def.stage)
		st.pressed.connect(func(): station_pressed.emit(def.id))
		st.stage_disturbed.connect(func(su, sv, gid): emit_disturbance(su, sv, gid))
		_stations_layer.add_child(st)
		cards[def.id] = st
		active_stations.append(st)


func _layout_canvas() -> void:
	if _paint_root == null or size.x <= 0.0 or size.y <= 0.0:
		return
	var vw := size.x
	var vh := size.y
	# Cover the viewport while centering the inner 1664x928 stage rectangle inside Chrome insets
	var inner_scale := maxf(vw / PAINT_W, vh / PAINT_H)
	inner_scale = minf(inner_scale, minf(vw / 1200.0, vh / 640.0) * 1.08)
	inner_scale = maxf(inner_scale, maxf(vw / FULL_W, vh / FULL_H))
	var full_draw := Vector2(FULL_W * inner_scale, FULL_H * inner_scale)
	var center_y_offset := 8.0
	_paint_root.position = Vector2((vw - full_draw.x) * 0.5, (vh - full_draw.y) * 0.5 + center_y_offset)
	_paint_root.size = full_draw
	_land.position = Vector2(PAD_X, PAD_Y) * inner_scale
	_land.size = LandMotion.MAP_SIZE * inner_scale

	for st in active_stations:
		var pt: Vector2 = st.get_meta("stage_px", Vector2(PAINT_W * 0.5, PAINT_H * 0.5))
		var full_pt := Vector2(pt.x + PAD_X, pt.y + PAD_Y) * inner_scale
		st.position = Vector2(full_pt.x - st.size.x * 0.5, full_pt.y - st.size.y * 0.94)

	if _pollen != null:
		_pollen.position = Vector2(vw * 0.5, vh * 0.45)
		_pollen.emission_rect_extents = Vector2(vw * 0.48, vh * 0.42)


func _apply_env_shader() -> void:
	if _env_shader == null and ResourceLoader.exists("res://shaders/living_environment.gdshader"):
		_env_shader = load("res://shaders/living_environment.gdshader") as Shader
	if _env_shader != null:
		_env_mat = ShaderMaterial.new()
		_env_mat.shader = _env_shader
		_env_mat.set_shader_parameter("ripples", [Vector4.ZERO, Vector4.ZERO, Vector4.ZERO, Vector4.ZERO])
		_backdrop.material = _env_mat


func _process(delta: float) -> void:
	step_motion(delta)


func step_motion(delta: float) -> void:
	var still := not Game.motion_allowed()
	if _pollen != null:
		_pollen.emitting = not still
		_pollen.visible = not still
	if not still:
		_phase_s += delta
		var base_cycle := 17.6
		var idx := floorf(_phase_s / base_cycle)
		var jitter := fposmod(absf(sin(idx * 12.9898 + 78.233)), 1.0)
		var start := 0.1 + jitter * 0.52
		var width := 0.22
		var u := fposmod(_phase_s, base_cycle) / base_cycle
		var bell := 0.0
		if u >= start and u <= start + width:
			bell = 0.5 - 0.5 * cos(((u - start) / width) * TAU)
		var ambient := 0.45 * bell
		_tap_gust = lerpf(_tap_gust, 0.0, clampf(delta * 1.4, 0.0, 1.0))
		if _tap_gust < 0.005:
			_tap_gust = 0.0
		_wind_gust = minf(0.65, maxf(ambient, _tap_gust))
		for i in range(_ripples.size() - 1, -1, -1):
			var r: Vector4 = _ripples[i]
			r.z += delta
			if r.z >= 2.2:
				_ripples.remove_at(i)
			else:
				_ripples[i] = r
	else:
		_wind_gust = 0.0
		_tap_gust = 0.0
		_ripples.clear()

	_land.still = still
	if _env_mat != null:
		_env_mat.set_shader_parameter("time_sec", _phase_s)
		_env_mat.set_shader_parameter("wind_gust", _wind_gust)
		_env_mat.set_shader_parameter("still_mode", 1.0 if still else 0.0)
		var uniform_ripples: Array[Vector4] = [Vector4.ZERO, Vector4.ZERO, Vector4.ZERO, Vector4.ZERO]
		for i in mini(_ripples.size(), 4):
			uniform_ripples[i] = _ripples[i]
		_env_mat.set_shader_parameter("ripples", uniform_ripples)

	# Keep foreground stationary (zero wind-sway offset to prevent motion sickness)
	if _foreground != null:
		_foreground.position.x = 0.0

	for st in active_stations:
		if st.rig != null:
			st.rig.step_animation(delta, _phase_s, _wind_gust, still)


func _on_backdrop_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var bsize := _backdrop.size
		if bsize.x > 0.0 and bsize.y > 0.0:
			emit_disturbance(event.position.x / bsize.x, event.position.y / bsize.y)
