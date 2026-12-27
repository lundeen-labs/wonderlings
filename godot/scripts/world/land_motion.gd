class_name LandMotion
extends Control
## One moving land. Give it an id ("reef", "town", ...) and it draws the painted
## map with its water, plants, light and small moving pieces. It does the same sums
## as the review page, and every motion loops without a jump.
##
##   var land := LandMotion.new()
##   add_child(land)
##   land.load_land("reef")

const MAP_SIZE := Vector2(1664.0, 928.0)
## Every period divides this many seconds, so the clock can start again unseen.
const CLOCK_WRAP := 5040.0
const STOP := 1.0e9
const TAP_S := 2.2
const LAND_DIR := "res://assets/lands/"
const BASE_SHADER := "res://shaders/land.gdshader"
const PIECE_SHADER := "res://shaders/land_pieces.gdshader"

## Hold everything still (reduced motion). Pieces keep their places.
@export var still := false
## Melts the land's border into a wider picture behind it, in map pixels. 0 = hard edge.
@export var edge_fade := 0.0:
	set(value):
		edge_fade = value
		_ensure_nodes()
		_base_mat.set_shader_parameter("uEdge", value)
		_piece_mat.set_shader_parameter("uEdge", value)

var land_id := ""
var loops: Array = []
var time_s := 0.0

var _taps: Array[Vector4] = [Vector4.ZERO, Vector4.ZERO, Vector4.ZERO, Vector4.ZERO]
var _next_tap := 0
var _data: Dictionary = {}
var _off: Dictionary = {}
var _held: Dictionary = {}
var _base: TextureRect
var _pieces: Node2D
var _atlas: Texture2D
var _base_mat: ShaderMaterial
var _piece_mat: ShaderMaterial
var _wheels: LandGears


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	clip_contents = true # clouds and petals start outside the map
	_ensure_nodes()
	resized.connect(_layout)
	_layout()


func _process(delta: float) -> void:
	if _data.is_empty() or still or not is_visible_in_tree():
		return
	time_s = fposmod(time_s + delta, CLOCK_WRAP)
	_age_taps(delta)
	_refresh()


## Loads a land's pictures and numbers. Returns false when a file is missing.
func load_land(id: String) -> bool:
	_ensure_nodes()
	var dir := LAND_DIR + id + "/"
	var file := FileAccess.open(dir + "land.json", FileAccess.READ)
	if file == null:
		push_warning("LandMotion: no land.json for " + id)
		return false
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if not parsed is Dictionary:
		push_warning("LandMotion: land.json is damaged for " + id)
		return false
	var tex := {}
	for key: String in ["plate.webp", "mask.png", "wave1.png", "wave2.png", "sway.png", "atlas.webp"]:
		var t := load(dir + key) as Texture2D
		if t == null:
			push_warning("LandMotion: missing " + dir + key)
			return false
		tex[key] = t
	land_id = id
	_data = parsed
	loops = _data.get("loops", [])
	_off.clear()
	_held.clear()
	_taps.fill(Vector4.ZERO)
	_atlas = tex["atlas.webp"]
	_base.texture = tex["plate.webp"]
	_base_mat.set_shader_parameter("uPlate", tex["plate.webp"])
	_base_mat.set_shader_parameter("uMask", tex["mask.png"])
	_base_mat.set_shader_parameter("uWave1", tex["wave1.png"])
	_base_mat.set_shader_parameter("uWave2", tex["wave2.png"])
	_base_mat.set_shader_parameter("uSway", tex["sway.png"])
	_piece_mat.set_shader_parameter("uMask", tex["mask.png"])
	_piece_mat.set_shader_parameter("uWave2", tex["wave2.png"])
	_wheels.show_land(dir, _data)
	_apply_numbers()
	_refresh()
	return true


## Switches one named motion on or off, for example set_loop("mill", false).
func set_loop(id: String, on: bool) -> void:
	if on:
		_off.erase(id)
	else:
		_off[id] = true
	for part: String in _data.get("parts", {}).get(id, []):
		_held[part] = not on
	_apply_numbers()
	_refresh()


## A ring spreads from a tap. `at` is in map pixels (0 to 1664, 0 to 928). Does nothing while still.
func tap(at: Vector2) -> void:
	if still or _data.is_empty():
		return
	_taps[_next_tap] = Vector4(at.x, at.y, 0.0, 1.0)
	_next_tap = (_next_tap + 1) % _taps.size()


func _age_taps(delta: float) -> void:
	for i in _taps.size():
		if _taps[i].w > 0.0:
			_taps[i].z += delta
			if _taps[i].z >= TAP_S:
				_taps[i] = Vector4.ZERO


func _ensure_nodes() -> void:
	if _base != null:
		return
	_base_mat = ShaderMaterial.new()
	_base_mat.shader = load(BASE_SHADER)
	_base = TextureRect.new()
	_base.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_base.stretch_mode = TextureRect.STRETCH_SCALE
	_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_base.material = _base_mat
	add_child(_base)
	_wheels = LandGears.new()
	add_child(_wheels)
	_piece_mat = ShaderMaterial.new()
	_piece_mat.shader = load(PIECE_SHADER)
	_pieces = Node2D.new()
	_pieces.material = _piece_mat
	_pieces.draw.connect(_draw_pieces)
	add_child(_pieces)


func _layout() -> void:
	if _base == null:
		return
	_base.position = Vector2.ZERO
	_base.size = size
	_pieces.scale = size / MAP_SIZE
	_wheels.scale = _pieces.scale


func _refresh() -> void:
	_base_mat.set_shader_parameter("uT", time_s)
	_base_mat.set_shader_parameter("uTaps", _taps)
	if not _off.has("gears"):
		_wheels.turn_to(time_s)
	_pieces.queue_redraw()


func _v4(a: Array) -> Vector4:
	return Vector4(a[0], a[1], a[2], a[3])


func _v3(a: Array) -> Vector3:
	return Vector3(a[0], a[1], a[2])


func _is_held(part: String) -> bool:
	return _held.get(part, false)


func _apply_numbers() -> void:
	if _data.is_empty():
		return
	var u: Dictionary = _data["u"]
	var per := _v4(u["per"])
	if _is_held("water"):
		per.x = STOP
		per.y = STOP
	if _is_held("fall"):
		per.z = STOP
		per.w = STOP
	var sway := _v4(u["sway"])
	if _is_held("sway"):
		sway.x = STOP
		sway.y = STOP
	if _is_held("flag"):
		sway.w = STOP
	var glow := Vector2(u["glow"][0], u["glow"][1])
	if _is_held("glow"):
		glow.x = STOP
	var rings: Array[Vector4] = []
	for r: Array in u["rings"]:
		rings.append(Vector4(0.0, 0.0, 0.0, 1.0) if _is_held("rings") else _v4(r))
	_base_mat.set_shader_parameter("uPer", per)
	_base_mat.set_shader_parameter("uSwayP", sway)
	_base_mat.set_shader_parameter("uGlow", glow)
	_base_mat.set_shader_parameter("uRings", rings)
	var flow := _v4(u.get("flow", [STOP, STOP, 0.0, 0.0]))
	if _is_held("water"):
		flow.x = STOP
	if _is_held("fall"):
		flow.y = STOP
	_base_mat.set_shader_parameter("uFlow", flow)
	_base_mat.set_shader_parameter("uGlowC", _v3(u["glowc"]))
	var none := Vector4(0.0, 1.0, 1.0, 0.0)
	_base_mat.set_shader_parameter(
		"uHeat", Vector4(0.0, 0.0, 0.0, 1.0) if _is_held("heat") else _v4(u["heat"])
	)
	_base_mat.set_shader_parameter("uShade", none if _is_held("shade") else _v4(u["shade"]))
	_base_mat.set_shader_parameter(
		"uCaus", Vector4(0.0, 1.0, 0.0, 1.0) if _is_held("caus") else _v4(u["caus"])
	)


## The small clocks behind every piece. x runs 0 to 1.
func _wave(kind: String, x: float) -> float:
	var f := 0.0
	match kind:
		"sin":
			f = sin(TAU * x)
		"cos":
			f = cos(TAU * x)
		"saw":
			f = x
		"par":
			f = 4.0 * x * (1.0 - x)
		"fade":
			f = minf(1.0, minf(x * 5.0, (1.0 - x) * 5.0))
		"pop":
			f = x / 0.12 if x < 0.12 else maxf(0.0, 1.0 - (x - 0.12) / 0.88)
		"abs":
			f = absf(cos(TAU * x))
		"tw":
			f = pow(maxf(0.0, cos(TAU * x)), 3.0)
		"ease":
			f = 0.5 - 0.5 * cos(TAU * x)
		"half":
			f = 1.0 if x < 0.5 else 0.0
		"flap":
			f = 0.36 + 0.64 * absf(cos(PI * x))
	return f


func _sum(p: Dictionary, key: String, start: float) -> float:
	var s := start
	for q: Array in p.get(key, []):
		s += q[1] * _wave(q[0], fposmod(time_s / q[2] + q[3], 1.0))
	return s


func _product(p: Dictionary, key: String) -> float:
	var s := 1.0
	for q: Array in p.get(key, []):
		if q[0] == "k":
			s *= q[1]
			continue
		var f := _wave(q[0], fposmod(time_s / q[2] + q[3], 1.0))
		s *= 1.0 + q[1] * (1.0 - f) if q[1] < 0.0 else q[1] * f
	return s


func _draw_pieces() -> void:
	if _data.is_empty() or _atlas == null:
		return
	var points := PackedVector2Array()
	var uvs := PackedVector2Array()
	var colors := PackedColorArray()
	var indices := PackedInt32Array()
	var sheet: Dictionary = _data["atlas"]
	var sheet_size := _atlas.get_size()
	for p: Dictionary in _data["pieces"]:
		if _off.has(p.get("loop", "")) or not sheet.has(p["i"]):
			continue
		var alpha := _product(p, "a")
		if alpha <= 0.003:
			continue
		var r: Array = sheet[p["i"]]
		var at := Vector2(_sum(p, "dx", p["x"]), _sum(p, "dy", p["y"]))
		var turn := deg_to_rad(_sum(p, "rot", p.get("r", 0.0)))
		var grow: float = _sum(p, "sc", 1.0) * p["s"]
		var sx := grow * _product(p, "sx") * (-1.0 if p.get("flip", false) else 1.0)
		var sy := grow * _product(p, "sy")
		var x0: float = -p["px"] * r[2] * sx
		var x1: float = (1.0 - p["px"]) * r[2] * sx
		var y0: float = -p["py"] * r[3] * sy
		var y1: float = (1.0 - p["py"]) * r[3] * sy
		# a page seen edge-on fades out instead of breaking into dots
		alpha *= minf(1.0, minf(absf(x1 - x0), absf(y1 - y0)) / 3.0)
		if alpha <= 0.003:
			continue
		var skew := _sum(p, "sk", 0.0)
		var squash: float = p.get("qx", 1.0)
		var c := cos(turn)
		var n := sin(turn)
		var first := points.size()
		for corner: Vector2 in [
			Vector2(x0, y0), Vector2(x1, y0), Vector2(x1, y1), Vector2(x0, y1)
		]:
			var x := corner.x + skew * corner.y
			points.append(at + Vector2((x * c - corner.y * n) * squash, x * n + corner.y * c))
		var a := Vector2(r[0], r[1]) / sheet_size
		var b := Vector2(r[0] + r[2], r[1] + r[3]) / sheet_size
		uvs.append_array([a, Vector2(b.x, a.y), b, Vector2(a.x, b.y)])
		var clip: float = p.get("clip", 0.0)
		var how := Color(minf(1.0, alpha), p.get("add", 0.0), clip * 0.5, 1.0)
		colors.append_array([how, how, how, how])
		indices.append_array([first, first + 1, first + 2, first, first + 2, first + 3])
	if points.is_empty():
		return
	RenderingServer.canvas_item_add_triangle_array(
		_pieces.get_canvas_item(), indices, points, colors, uvs,
		PackedInt32Array(), PackedFloat32Array(), _atlas.get_rid()
	)
