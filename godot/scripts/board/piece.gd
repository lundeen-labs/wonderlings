class_name Piece
extends Button
## One thing the child moves — a berry, block, tower, marker or stone. A real focusable
## Button (keyboard, switch and — on desktop builds — screen readers via AccessKit)
## drawn as its story skin. Pointer input: a press-and-move past the slop drags it,
## a short press is a TAP (tap-to-place / send home). Keyboard: Enter/Space = tap;
## the board handles arrows for pieces that slide (the number-line marker).
##
## All movement goes through the board, which owns the rules; the piece only reports
## gestures and animates.

signal tapped(piece: Piece)
signal drag_started(piece: Piece)
signal dragged(piece: Piece)
signal dropped(piece: Piece)
signal step_requested(piece: Piece, dir: int)

const DRAG_SLOP := 10.0

var kind := "counter"
var skin := "berry"
var locked := false
## True for a piece that only slides along a line (the number-line marker).
var slides := false
## Where it lives in the tray (null-equivalent: has_origin false for born-in-place pieces).
var origin := Vector2.ZERO
var has_origin := true
## The Slot it sits in, or null.
var slot: Slot = null
var label_text := "piece"
var caption := ""

var _pressing := false
var _dragging := false
var _press_pos := Vector2.ZERO
var _grab_offset := Vector2.ZERO
var _tween: Tween
## Where the board last told this piece to be (its counted position).
var _rest := Vector2.ZERO


func _init() -> void:
	flat = true
	focus_mode = Control.FOCUS_ALL
	mouse_filter = Control.MOUSE_FILTER_STOP
	pivot_offset = Vector2.ZERO
	clip_contents = false


func setup(p_kind: String, p_skin: String, p_size: Vector2, p_label: String) -> Piece:
	kind = p_kind
	skin = p_skin
	size = p_size
	custom_minimum_size = p_size
	pivot_offset = p_size / 2.0
	label_text = p_label
	_update_a11y()
	return self


func _update_a11y() -> void:
	var where := ("on %s" % slot.label_text) if slot != null else "in the tray"
	if locked:
		where = "already in the basket"
	tooltip_text = ""
	set("accessibility_name", "%s, %s" % [label_text, where])


func refresh() -> void:
	_update_a11y()
	queue_redraw()


func _draw() -> void:
	Art.draw_piece(self, skin, size, locked, caption)
	if has_focus():
		Art.rounded_box(self, Rect2(Vector2(-4, -4), size + Vector2(8, 8)), Color(0, 0, 0, 0), Art.BLUE, 10, 4)


func _notification(what: int) -> void:
	if what == NOTIFICATION_FOCUS_ENTER or what == NOTIFICATION_FOCUS_EXIT:
		queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if locked:
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_pressing = true
			_dragging = false
			_press_pos = event.global_position
			_grab_offset = event.position
			accept_event()
		elif _pressing:
			_pressing = false
			accept_event()
			if _dragging:
				_dragging = false
				lift(false)
				dropped.emit(self)
			else:
				tapped.emit(self)
	elif event is InputEventMouseMotion and _pressing:
		if not _dragging and event.global_position.distance_to(_press_pos) > DRAG_SLOP:
			_dragging = true
			lift(true)
			drag_started.emit(self)
		if _dragging:
			var parent_ctl := get_parent() as Control
			var local: Vector2 = parent_ctl.get_global_transform().affine_inverse() * event.global_position
			position = local - _grab_offset
			dragged.emit(self)
		accept_event()
	elif event.is_action_pressed("ui_accept"):
		accept_event()
		tapped.emit(self)
	elif slides and (event.is_action_pressed("ui_left") or event.is_action_pressed("ui_right")):
		accept_event()
		step_requested.emit(self, -1 if event.is_action_pressed("ui_left") else 1)


## Centre of the piece in its parent's coordinates.
func center() -> Vector2:
	return position + size / 2.0


func lift(up: bool) -> void:
	z_index = 20 if up else (5 if slot != null else 10)
	if not Game.motion_allowed():
		scale = Vector2.ONE
		return
	_kill()
	_tween = create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	_tween.tween_property(self, "scale", Vector2(1.15, 1.15) if up else Vector2.ONE, 0.14)


## Glide to `target_center` (parent coords); `land` adds the squash-and-stretch.
func move_to(target_center: Vector2, land := false, wobble := false) -> void:
	var target := target_center - size / 2.0
	_rest = target
	_kill()
	z_index = 5 if slot != null else 10
	if not Game.motion_allowed():
		position = target
		scale = Vector2.ONE
		rotation = 0.0
		return
	_tween = create_tween()
	_tween.tween_property(self, "position", target, 0.2).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	# always settle back to the neutral pose (a killed lift/wobble must not stick)
	_tween.parallel().tween_property(self, "scale", Vector2.ONE, 0.14)
	_tween.parallel().tween_property(self, "rotation", 0.0, 0.14)
	if land:
		_tween.tween_property(self, "scale", Vector2(1.25, 0.75), 0.06)
		_tween.tween_property(self, "scale", Vector2.ONE, 0.4).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)
	elif wobble:
		_tween.tween_property(self, "rotation", -0.18, 0.07)
		_tween.tween_property(self, "rotation", 0.14, 0.09)
		_tween.tween_property(self, "rotation", 0.0, 0.12)


func dance(delay: float) -> void:
	if not Game.celebration_allowed():
		return
	_kill()
	# dance from where the piece is counted, even if its glide there was cut short
	position = _rest
	scale = Vector2.ONE
	rotation = 0.0
	_tween = create_tween().set_loops(2)
	_tween.tween_interval(delay)
	_tween.tween_property(self, "position:y", _rest.y - 16, 0.16).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	_tween.parallel().tween_property(self, "scale", Vector2(1.08, 0.94), 0.16)
	_tween.tween_property(self, "position:y", _rest.y, 0.16).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)
	_tween.parallel().tween_property(self, "scale", Vector2.ONE, 0.16)
	delay = 0.0


func _kill() -> void:
	if _tween != null and _tween.is_valid():
		_tween.kill()
	_tween = null
