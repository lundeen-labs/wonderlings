class_name NumberLineBoard
extends Board
## Number line: Banana Grove's vines numbered 0..max (Beaker swings vine to vine, as in
## the web build's "vines" theme); a plain marker sits on the start vine. Drag the
## marker along the line (it stays on the line and clicks onto the nearest vine), tap a
## vine to swing there, or use the arrow keys one vine at a time: counting on, one swing
## per number. No frog here: Rhythm lives at Lily Pond only.

const PITCH := 70.0
const PAD_SIZE := Vector2(54, 24)
const MARKER := 60.0
const LINE_Y := 120.0
const MARGIN := 46.0

var max_value := 10
var marker: Piece


func build() -> void:
	max_value = 10 if maxi(activity.start, activity.target) <= 10 else 20
	for n in range(0, max_value + 1):
		var s := _make_slot(Slot.Style.PAD, PAD_SIZE, 1, ["marker"], "vine %d" % n)
		s.caption = str(n)
		s.capture = PITCH / 2.0
		add_slot(s, Vector2(MARGIN + n * PITCH - PAD_SIZE.x / 2.0, LINE_Y - PAD_SIZE.y / 2.0))
	design_size = Vector2(MARGIN * 2 + max_value * PITCH, LINE_Y + 70)
	marker = _make_piece("marker", "marker", Vector2(MARKER, MARKER), "marker")
	marker.slides = true
	var start_slot: Slot = slots[int(activity.start)]
	add_piece(marker, _seat(start_slot))
	marker.slot = start_slot
	start_slot.occupants.append(marker)
	marker.refresh()
	start_slot.refresh()
	announce("")


## The marker sits on top of its vine, not centred in it.
func _seat(s: Slot) -> Vector2:
	return s.center() + Vector2(0, -MARKER * 0.42)


func _arrange(s: Slot, landed_piece: Piece, land: bool) -> void:
	for q in s.occupants:
		q.move_to(_seat(s), land and q == landed_piece)


func _constrain_slide(p: Piece) -> void:
	var cx := clampf(p.center().x, MARGIN, MARGIN + max_value * PITCH)
	p.position = Vector2(cx, _seat(slots[0]).y) - p.size / 2.0


func nearest_pad(x: float) -> Slot:
	var n := clampi(roundi((x - MARGIN) / PITCH), 0, max_value)
	return slots[n]


func drop(p: Piece) -> void:
	for s in slots:
		s.hot = false
	place(p, nearest_pad(p.center().x))


func _on_dragged(p: Piece) -> void:
	_constrain_slide(p)
	var target := nearest_pad(p.center().x)
	for s in slots:
		s.hot = (s == target)


func step(p: Piece, dir: int) -> void:
	if not interactive:
		return
	var i := slots.find(p.slot)
	var j := clampi(i + dir, 0, max_value)
	if j != i:
		place(p, slots[j])


func hop_to(n: int) -> void:
	if interactive and n >= 0 and n <= max_value:
		place(marker, slots[n])


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if absf(event.position.y - LINE_Y) < 50:
			var s := nearest_pad(event.position.x)
			if absf(s.center().x - event.position.x) < PITCH / 2.0:
				accept_event()
				hop_to(slots.find(s))


func answer():
	return slots.find(marker.slot)


func _draw() -> void:
	draw_rect(Rect2(Vector2(0, LINE_Y - 64), Vector2(design_size.x, design_size.y - LINE_Y + 64)), Color("#cfe9f7"))
	Art.rounded_box(self, Rect2(Vector2(MARGIN - 30, LINE_Y + 8), Vector2(max_value * PITCH + 60, 20)), Color("#a0703f"), Color("#5c3d1e"), 10, 3)
