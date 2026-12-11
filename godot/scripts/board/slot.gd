class_name Slot
extends Control
## A place pieces go: a ten-frame cell, a number-line vine, the tens/ones zones, a pan.
## Capacity-1 slots centre their piece; multi-slot zones lay pieces out in rows
## from the BOTTOM up (things rest on the floor), compressing a tall pile so it
## never spills out of the zone. Drawn in code; its text state ("empty" /
## "filled, 3 of 10") is the accessible description — never colour alone.

enum Style { CELL, ZONE, PAD, PAN }

var capacity := 1
var accepts: Array = ["counter"]
var occupants: Array = []
var style := Style.CELL
var caption := ""
var label_text := "slot"
var hot := false:
	set(v):
		if hot != v:
			hot = v
			queue_redraw()
## How far (board px) from the slot centre a dropped piece's centre may land and still snap in.
var capture := 60.0

const GAP := 6.0


func setup(p_style: Style, p_size: Vector2, p_capacity: int, p_accepts: Array, p_label: String) -> Slot:
	style = p_style
	size = p_size
	capacity = p_capacity
	accepts = p_accepts
	label_text = p_label
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	capture = maxf(p_size.x, p_size.y) * 0.75
	if p_style == Style.ZONE or p_style == Style.PAN:
		capture = Vector2(p_size.x, p_size.y).length() / 2.0 + 10.0
	_update_a11y()
	return self


func center() -> Vector2:
	return position + size / 2.0


func has_room() -> bool:
	return occupants.size() < capacity


func can_take(p: Piece) -> bool:
	return p.kind in accepts and (has_room() or p in occupants)


func state_text() -> String:
	if occupants.is_empty():
		return "empty"
	return "filled, %d of %d" % [occupants.size(), capacity]


func _update_a11y() -> void:
	set("accessibility_name", "%s: %s" % [label_text, state_text()])


func refresh() -> void:
	_update_a11y()
	queue_redraw()


## Where each occupant's centre goes (board coords), in occupant order.
func layout_centers() -> Array:
	var out := []
	var n := occupants.size()
	if n == 0:
		return out
	if capacity <= 1 or style == Style.CELL or style == Style.PAD:
		for i in n:
			out.append(center())
		return out
	var cell := Vector2.ZERO
	for p in occupants:
		cell.x = maxf(cell.x, p.size.x + GAP)
		cell.y = maxf(cell.y, p.size.y + GAP)
	var cols := maxi(1, int((size.x - GAP) / cell.x))
	var rows := int(ceil(float(n) / cols))
	var room := size.y - GAP - cell.y
	var pitch := cell.y if rows <= 1 else minf(cell.y, maxf(0.0, room) / (rows - 1))
	var left := position.x + GAP / 2.0 + cell.x / 2.0
	var bottom := position.y + size.y - GAP / 2.0 - cell.y / 2.0
	for i in n:
		var row := i / cols
		var col := i % cols
		var in_row := n - row * cols if row == rows - 1 else cols
		var row_offset := (cols - mini(in_row, cols)) * cell.x / 2.0
		out.append(Vector2(left + row_offset + col * cell.x, bottom - row * pitch))
	return out


func _draw() -> void:
	var r := Rect2(Vector2.ZERO, size)
	var filled := not occupants.is_empty()
	var border := Art.ORANGE if hot else (Art.WOOD_DARK if filled else Color("#a08a5c"))
	var w := 4.0 if hot else 2.5
	match style:
		Style.CELL:
			Art.rounded_box(self, r.grow(-2), Color("#fff3d6") if hot else Art.CREAM, border, 12, w)
		Style.ZONE, Style.PAN:
			Art.rounded_box(self, r, Color("#fff3d6") if hot else Color("#fbf4e4"), border, 16, w)
		Style.PAD:
			Art.draw_ellipse(self, size / 2.0, size.x / 2.0, size.y / 2.0,
				Color("#7fd1b5") if filled else Color("#bfe8d8"), Art.ORANGE if hot else Color("#2d6a55"), w)
	if caption != "":
		var font := ThemeDB.fallback_font
		var fs := 22
		var tw := font.get_string_size(caption, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		var y := size.y + 26.0 if style == Style.PAD else -10.0
		draw_string(font, Vector2((size.x - tw) / 2.0, y), caption, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Art.INK)
