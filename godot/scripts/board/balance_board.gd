class_name BalanceBoard
extends Board
## Balance: a seesaw with the known side already loaded (its stones drawn, its
## expression written above it). The child puts stones on the empty pan; the beam
## tilts toward the heavier side and levels when both sides are equal — the
## scale's own physics, as on a real balance — with the state also in words.
## "? + 3 = 5": the 3 already rests on the child's pan as fixed stones; the child adds the box.
## A true-or-false equation ("7 = 8 - 1") loads both pans and holds the beam still; the child
## picks True (it stays level) or False (it tips), the same as the web build's JudgeChoices.

const W := 780.0
const PIVOT := Vector2(390, 150)
const HALF := 260.0
const DROP := 120.0
const PLATE := Vector2(220, 16)
const STONE := 44.0

var pan: Slot
var beam_angle := 0.0
var _beam_tween: Tween
## True-or-false items only: the child's verdict (null until chosen) and its two buttons.
var verdict = null
var buttons: Dictionary = {}


func shown_side() -> String:
	return "left" if activity.missing == "right" else "right"


func judging() -> bool:
	return Story.is_judge(activity)


func pan_x(side: String) -> float:
	return PIVOT.x - HALF if side == "left" else PIVOT.x + HALF


func build() -> void:
	if judging():
		_build_judge()
		return
	var px := pan_x(activity.missing)
	var plate_y := PIVOT.y + DROP
	pan = _make_slot(Slot.Style.PAN, Vector2(PLATE.x, 150), 20, ["weight"], "your side of the seesaw")
	add_slot(pan, Vector2(px - PLATE.x / 2.0, plate_y - 150))
	var tray_top := plate_y + 120
	for i in 12:
		var c := Vector2(W / 2.0 - 5 * 56 / 2.0 - 56 + (i % 6) * 56 + 28, tray_top + (i / 6) * 56)
		add_piece(_make_piece("weight", "stone", Vector2(STONE, STONE), "stone %d" % (i + 1)), c)
	design_size = Vector2(W, tray_top + 56 + 30)
	changed.connect(_update_tilt)
	_update_tilt()


func _build_judge() -> void:
	var y := PIVOT.y + DROP + 90
	_verdict_button(true, Vector2(40, y), "True: it stays level")
	_verdict_button(false, Vector2(W / 2.0 + 20, y), "False: it tips")
	design_size = Vector2(W, y + 110)


func _verdict_button(value: bool, pos: Vector2, text: String) -> void:
	var b := Button.new()
	b.text = text
	b.toggle_mode = true
	b.position = pos
	b.size = Vector2(W / 2.0 - 60, 80)
	b.add_theme_font_size_override("font_size", 30)
	b.set("accessibility_name", text)
	b.pressed.connect(func(): choose(value))
	add_child(b)
	buttons[value] = b


func choose(value: bool) -> void:
	if not interactive:
		return
	verdict = value
	for k in buttons:
		buttons[k].button_pressed = (k == value)
	announce("chose %s" % ("true" if value else "false"))
	changed.emit()


func set_interactive(on: bool) -> void:
	super.set_interactive(on)
	for k in buttons:
		buttons[k].disabled = not on


## Stones already fixed on the child's pan (the known part of "? + 3"); they cannot be moved.
func given() -> int:
	return 0 if judging() else Story.balance_given(activity)


func placed() -> int:
	return pan.occupants.size()


func state() -> String:
	var key := Story.balance_key(activity)
	if placed() == key:
		return "balanced"
	return "needs more" if placed() < key else "too many"


func _update_tilt() -> void:
	var key := Story.balance_key(activity)
	var desc := "the other side has %s; %s" % [Story.balance_shown_label(activity), state()]
	if given() > 0:
		desc = "%d stones already on your side; %s" % [given(), desc]
	pan.set("accessibility_description", desc)
	if is_inside_tree():
		announce(state())
	var right_heavy := (placed() - key) if activity.missing == "right" else (key - placed())
	var target := 0.0 if right_heavy == 0 else signf(right_heavy) * 0.12
	if _beam_tween != null and _beam_tween.is_valid():
		_beam_tween.kill()
	if not Game.motion_allowed() or not is_inside_tree():
		beam_angle = target
		queue_redraw()
		return
	_beam_tween = create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	_beam_tween.tween_method(_set_beam, beam_angle, target, 0.5)


func _set_beam(v: float) -> void:
	beam_angle = v
	queue_redraw()


func answer():
	return verdict if judging() else placed()


func _draw() -> void:
	var floor_y := PIVOT.y + DROP + 60
	draw_rect(Rect2(Vector2(30, floor_y), Vector2(W - 60, 10)), Color("#c7b89a"))
	draw_colored_polygon(PackedVector2Array([PIVOT + Vector2(-46, floor_y - PIVOT.y), PIVOT, PIVOT + Vector2(46, floor_y - PIVOT.y)]), Color("#a0703f"))
	draw_set_transform(PIVOT, beam_angle)
	Art.rounded_box(self, Rect2(Vector2(-HALF - 14, -7), Vector2(HALF * 2 + 28, 14)), Art.WOOD, Color("#5c3d1e"), 7, 3)
	draw_set_transform(Vector2.ZERO, 0.0)
	var plate_y := PIVOT.y + DROP
	for side in ["left", "right"]:
		var x := pan_x(side)
		draw_line(Vector2(x, PIVOT.y), Vector2(x, plate_y), Color("#5c3d1e"), 2.0)
		Art.rounded_box(self, Rect2(Vector2(x - PLATE.x / 2.0, plate_y), PLATE), Color("#8a6a3c"), Color("#3d2a12"), 8, 3)
	var font := ThemeDB.fallback_font
	if judging():
		# both pans loaded and held level; each side's expression above it
		for side in ["left", "right"]:
			_draw_stones(pan_x(side), plate_y, Content.side_value(activity[side]), Art.STONE)
			_draw_label(font, pan_x(side), Content.side_label(activity[side]))
		# the whole sentence with its = sign, as the web JudgeBoard shows it at every tier
		var q := "%s = %s   Is it true?" % [Content.side_label(activity.left), Content.side_label(activity.right)]
		var qw := font.get_string_size(q, HORIZONTAL_ALIGNMENT_LEFT, -1, 30).x
		draw_string(font, Vector2(W / 2.0 - qw / 2.0, 40), q, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Art.INK)
		return
	# the known side's stones, resting on its plate
	var kx := pan_x(shown_side())
	_draw_stones(kx, plate_y, Story.balance_shown_value(activity), Art.STONE)
	_draw_label(font, kx, Story.balance_shown_label(activity))
	if given() > 0:
		# the fixed part of the child's side, drawn darker so it reads as already there
		var mx := pan_x(activity.missing)
		_draw_stones(mx - PLATE.x / 2.0 + 30, plate_y, given(), Art.STONE.darkened(0.25))
		_draw_label(font, mx, Story.balance_missing_label(activity))
	var st := state()
	var sw := font.get_string_size(st, HORIZONTAL_ALIGNMENT_LEFT, -1, 30).x
	draw_string(font, Vector2(W / 2.0 - sw / 2.0, 40), st, HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Art.INK)


func _draw_stones(cx_mid: float, plate_y: float, n: int, color: Color) -> void:
	for i in n:
		var col := i % 5
		var row := i / 5
		var in_row := mini(n - row * 5, 5)
		var cx := cx_mid - (in_row - 1) * 21.0 + col * 42.0
		Art.draw_ellipse(self, Vector2(cx, plate_y - 16 - row * 32), 19, 15, color)


func _draw_label(font: Font, x: float, label: String) -> void:
	var tw := font.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 40).x
	draw_string(font, Vector2(x - tw / 2.0, PIVOT.y - 40), label, HORIZONTAL_ALIGNMENT_LEFT, -1, 40, Art.INK)
