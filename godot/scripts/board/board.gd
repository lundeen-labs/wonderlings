class_name Board
extends Control
## The play surface engine every manipulative builds on. It owns the rules: which
## slot a piece may enter, tap-to-place (one tap = one piece into the first open
## slot in reading order, so one-to-one counting is preserved), drag-to-snap with a
## glowing target, send-home, and the invariant that WHAT IS DRAWN IS WHAT IS
## COUNTED (a piece is either in a slot's occupants and drawn there, or in the tray).
##
## Subclasses lay out slots/pieces in `build()`, draw decor in `_draw()`, and
## implement `answer()`. Coordinates are board-local design px; the activity screen
## scales the whole board to fit the window, so input stays exact.

signal picked(piece: Piece)
signal landed(piece: Piece, slot: Slot)
signal went_home(piece: Piece)
signal changed

var activity: Dictionary = {}
var slots: Array = []
var pieces: Array = []
## Design size of the board (set by build()).
var design_size := Vector2(640, 400)
var interactive := true
var _puff: CPUParticles2D
var _live: Label


func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_PASS
	clip_contents = false


func setup(a: Dictionary) -> Board:
	activity = a
	build()
	size = design_size
	custom_minimum_size = design_size
	_make_puff()
	_live = Label.new()
	# A live region must stay visible to assistive tech: transparent, not hidden.
	_live.self_modulate = Color(1, 1, 1, 0)
	_live.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_live.clip_text = true
	_live.size = Vector2(1, 1)
	_live.set("accessibility_live", 1)
	add_child(_live)
	return self


## Override: create slots + pieces and set design_size.
func build() -> void:
	pass


## Override: the child's answer (int, or a String for choices).
func answer():
	return null


## Override: called after every change (e.g. base-ten regroup).
func after_change() -> void:
	pass


func add_slot(s: Slot, top_left: Vector2) -> Slot:
	s.position = top_left
	slots.append(s)
	add_child(s)
	return s


func add_piece(p: Piece, center: Vector2, with_origin := true) -> Piece:
	p.position = center - p.size / 2.0
	p._rest = p.position
	p.origin = center
	p.has_origin = with_origin
	p.z_index = 10
	pieces.append(p)
	add_child(p)
	p.tapped.connect(tap)
	p.drag_started.connect(_on_drag_started)
	p.dragged.connect(_on_dragged)
	p.dropped.connect(drop)
	p.step_requested.connect(step)
	return p


func first_open_slot(p: Piece) -> Slot:
	for s in slots:
		if p.kind in s.accepts and s.has_room():
			return s
	return null


## Nearest accepting slot with room whose capture radius contains the piece centre.
func slot_under(p: Piece) -> Slot:
	var best: Slot = null
	var best_d := INF
	for s in slots:
		if not s.can_take(p):
			continue
		var d: float = s.center().distance_to(p.center())
		if d <= s.capture and d < best_d:
			best_d = d
			best = s
	return best


func tap(p: Piece) -> void:
	if not interactive or p.locked or p.slides:
		return
	if p.slot == null:
		var s := first_open_slot(p)
		if s == null:
			announce("No empty spaces left")
			return
		place(p, s)
	else:
		send_home(p)


func _on_drag_started(p: Piece) -> void:
	if not interactive:
		return
	_unseat(p)
	picked.emit(p)


func _on_dragged(p: Piece) -> void:
	if p.slides:
		_constrain_slide(p)
	var target := slot_under(p)
	for s in slots:
		s.hot = (s == target)


func drop(p: Piece) -> void:
	for s in slots:
		s.hot = false
	if not interactive:
		send_home(p)
		return
	var s := slot_under(p)
	if s != null:
		place(p, s)
	else:
		send_home(p)


## Override for sliding pieces: keep them on their track while dragged.
func _constrain_slide(_p: Piece) -> void:
	pass


## Keyboard step for sliding pieces (the number-line marker). Override.
func step(_p: Piece, _dir: int) -> void:
	pass


func place(p: Piece, s: Slot, land := true) -> void:
	_unseat(p)
	p.slot = s
	if not (p in s.occupants):
		s.occupants.append(p)
	_arrange(s, p, land)
	s.refresh()
	p.refresh()
	puff_at(p.center() if s.capacity > 1 else s.center())
	announce("%s placed in %s" % [p.label_text, s.label_text])
	landed.emit(p, s)
	after_change()
	changed.emit()


func send_home(p: Piece) -> void:
	if not p.has_origin:
		# Born in place (a ten made from ten ones) — it has no tray to go to, so a
		# tap leaves it where it is and a missed drag puts it back in its zone.
		var back = p.slot if p.slot != null else p.get_meta("last_slot", null)
		if back != null:
			place(p, back, false)
		return
	_unseat(p)
	p.move_to(p.origin, false, true)
	p.refresh()
	announce("%s back in the tray" % p.label_text)
	went_home.emit(p)
	after_change()
	changed.emit()


func _unseat(p: Piece) -> void:
	if p.slot == null:
		return
	var s: Slot = p.slot
	p.set_meta("last_slot", s)
	s.occupants.erase(p)
	p.slot = null
	_arrange(s, null, false)
	s.refresh()


func _arrange(s: Slot, landed_piece: Piece, land: bool) -> void:
	var centers := s.layout_centers()
	for i in s.occupants.size():
		var q: Piece = s.occupants[i]
		q.move_to(centers[i], land and q == landed_piece)


func placed_pieces() -> Array:
	return pieces.filter(func(p): return p.slot != null)


func count_in(s: Slot) -> int:
	return s.occupants.filter(func(p): return not p.locked).size()


func set_interactive(on: bool) -> void:
	interactive = on
	for p in pieces:
		p.mouse_filter = Control.MOUSE_FILTER_STOP if on else Control.MOUSE_FILTER_IGNORE
		p.focus_mode = Control.FOCUS_ALL if (on and not p.locked) else Control.FOCUS_NONE


func dance() -> void:
	var i := 0
	for p in placed_pieces():
		p.dance(i * 0.07)
		i += 1


func announce(text: String) -> void:
	if _live != null:
		_live.text = text


func last_announcement() -> String:
	return _live.text if _live != null else ""


func _make_puff() -> void:
	_puff = CPUParticles2D.new()
	_puff.emitting = false
	_puff.one_shot = true
	_puff.explosiveness = 1.0
	_puff.amount = 14
	_puff.lifetime = 0.45
	_puff.direction = Vector2(0, -1)
	_puff.spread = 180.0
	_puff.initial_velocity_min = 120.0
	_puff.initial_velocity_max = 240.0
	_puff.gravity = Vector2(0, 600)
	_puff.scale_amount_min = 3.0
	_puff.scale_amount_max = 6.0
	var ramp := Gradient.new()
	ramp.set_color(0, Color(Art.YELLOW, 1.0))
	ramp.set_color(1, Color(Art.SKY, 0.0))
	_puff.color_ramp = ramp
	_puff.z_index = 50
	add_child(_puff)


func puff_at(pos: Vector2) -> void:
	if not Game.motion_allowed() or _puff == null:
		return
	_puff.position = pos
	_puff.restart()
	_puff.emitting = true


func _make_slot(style: Slot.Style, sz: Vector2, cap: int, acc: Array, label: String) -> Slot:
	return Slot.new().setup(style, sz, cap, acc, label)


func _make_piece(kind: String, skin: String, sz: Vector2, label: String) -> Piece:
	return Piece.new().setup(kind, skin, sz, label)
