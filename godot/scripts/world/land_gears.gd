class_name LandGears
extends Node2D
## The turning gears of a land, drawn between its painting and its small moving pieces.
## A land has them when its land.json holds `gears`; `scripts/sprites/godot_land_gears.py` writes them.

const SHADER := "res://shaders/land_gears.gdshader"
const MOST := 12

var _gears: Array = []
var _wheels: Texture2D
var _mat: ShaderMaterial
var _front: Sprite2D


func _init() -> void:
	_mat = ShaderMaterial.new()
	_front = Sprite2D.new()
	_front.centered = false
	add_child(_front)


## Shows a land's gears, or none when it has none.
func show_land(dir: String, data: Dictionary) -> void:
	_gears = data.get("gears", [])
	visible = not _gears.is_empty()
	if not visible:
		return
	_wheels = load(dir + "gears.webp")
	_front.texture = load(dir + "front.webp")
	_front.position = Vector2(data["front"][0], data["front"][1])
	var where: Array[Vector4] = []
	var wheel: Array[Vector4] = []
	var tooth: Array[Vector4] = []
	for g: Dictionary in _gears:
		where.append(Vector4(g["x"], g["y"], g["wide"], g["eye"]))
		wheel.append(Vector4(g["tip"], g["root"], g["hole"], g["teeth"]))
		tooth.append(Vector4(g["half"], g["top"], g["spokes"], g["spoke"]))
	_mat.shader = load(SHADER)
	material = _mat
	_mat.set_shader_parameter("uWhere", _filled(where))
	_mat.set_shader_parameter("uWheel", _filled(wheel))
	_mat.set_shader_parameter("uTooth", _filled(tooth))
	turn_to(0.0)
	queue_redraw()


## Turns every gear to where it is at this moment of the land's clock.
func turn_to(time_s: float) -> void:
	if not visible:
		return
	var turn: Array[Vector4] = []
	for g: Dictionary in _gears:
		var angle: float = deg_to_rad(g["phase"]) + TAU * fposmod(time_s / g["turn"], 1.0)
		turn.append(Vector4(g["deep"][0], g["deep"][1], angle, angle + deg_to_rad(g["lean"])))
	_mat.set_shader_parameter("uTurn", _filled(turn))


func _filled(list: Array[Vector4]) -> Array[Vector4]:
	list.resize(MOST)
	return list


func _draw() -> void:
	for i in _gears.size():
		var g: Dictionary = _gears[i]
		var tile := _wheels.get_height()
		var corner := Vector2(roundf(g["x"]), roundf(g["y"])) - Vector2(tile, tile) * 0.5
		# no bigger than the wheel and its thickness: every pixel here costs the shader a look through it
		var reach := Vector2(g["tip"] * maxf(g["wide"], g["eye"]) + 2.0, g["tip"] + 2.0)
		var front := Rect2(Vector2(g["x"], g["y"]) - reach, reach * 2.0)
		var back := Rect2(front.position + Vector2(g["deep"][0], g["deep"][1]), front.size)
		var seen := front.merge(back)
		draw_texture_rect_region(
			_wheels, seen, Rect2(seen.position - corner + Vector2(g["tile"], 0.0), seen.size),
			Color8(i, 0, 0, 255)
		)
