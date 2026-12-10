class_name Art
extends RefCounted
## Vector art for every piece skin — drawn in code, no image assets. Each skin is a
## distinct SHAPE as well as a colour (Okabe-Ito, deuteranopia-safe): berries are
## round with a leaf, blocks are cubes, towers are ten stacked cubes (the ten is
## visible, not implied), the number-line marker is a ringed disc, stones are flat ovals.

const INK := Color("#1f2937")
const BLUE := Color("#0072B2")
const SKY := Color("#56B4E9")
const ORANGE := Color("#E69F00")
const GREEN := Color("#009E73")
const PURPLE := Color("#CC79A7")
const YELLOW := Color("#F0E442")
const STONE := Color("#8E9AAF")
const CREAM := Color("#f6ead0")
const WOOD := Color("#c98b4b")
const WOOD_DARK := Color("#6b4f1d")


static func ellipse_points(c: Vector2, rx: float, ry: float, n := 28) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in n:
		var t := TAU * i / n
		pts.append(c + Vector2(cos(t) * rx, sin(t) * ry))
	return pts


static func draw_ellipse(ci: CanvasItem, c: Vector2, rx: float, ry: float, fill: Color, outline := INK, w := 2.0) -> void:
	var pts := ellipse_points(c, rx, ry)
	ci.draw_colored_polygon(pts, fill)
	var closed := pts.duplicate()
	closed.append(pts[0])
	ci.draw_polyline(closed, outline, w, true)


static func rounded_box(ci: CanvasItem, rect: Rect2, fill: Color, border: Color, radius: float, width := 2.0) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = fill
	sb.border_color = border
	sb.set_border_width_all(int(width))
	sb.set_corner_radius_all(int(radius))
	sb.anti_aliasing = true
	ci.draw_style_box(sb, rect)


## Draw a piece skin centred in `size` (local coords of the piece Control).
static func draw_piece(ci: CanvasItem, skin: String, size: Vector2, locked := false, caption := "") -> void:
	var c := size / 2.0
	var r := minf(size.x, size.y) / 2.0 - 2.0
	match skin:
		"berry":
			ci.draw_circle(c + Vector2(0, 1), r, SKY if locked else BLUE)
			ci.draw_arc(c + Vector2(0, 1), r, 0, TAU, 40, INK, 2.0, true)
			draw_ellipse(ci, c + Vector2(-r * 0.35, -r * 0.3), r * 0.28, r * 0.17, Color(1, 1, 1, 0.7), Color(1, 1, 1, 0), 0.0)
			if not locked:
				ci.draw_colored_polygon(PackedVector2Array([
					c + Vector2(0, -r + 2), c + Vector2(r * 0.55, -r * 1.05),
					c + Vector2(r * 0.85, -r * 0.8), c + Vector2(r * 0.2, -r * 0.7)]), GREEN)
			ci.draw_polyline(PackedVector2Array([c + Vector2(-4, r * 0.45), c + Vector2(0, r * 0.3), c + Vector2(4, r * 0.45)]), INK, 1.5, true)
		"block":
			rounded_box(ci, Rect2(Vector2(2, 2), size - Vector2(4, 4)), ORANGE, INK, 5, 2)
			ci.draw_rect(Rect2(Vector2(5, 5), Vector2(size.x - 10, (size.y - 10) * 0.32)), Color(1, 1, 1, 0.35))
		"tower":
			var seg := (size.y - 4) / 10.0
			for i in 10:
				rounded_box(ci, Rect2(Vector2(2, 2 + i * seg), Vector2(size.x - 4, seg)), PURPLE, INK, 3, 2)
		"marker":
			ci.draw_circle(c, r, ORANGE)
			ci.draw_arc(c, r, 0, TAU, 32, INK, 2.0, true)
			ci.draw_circle(c, r * 0.4, Color.WHITE)
			ci.draw_arc(c, r * 0.4, 0, TAU, 24, INK, 1.5, true)
		"stone":
			draw_ellipse(ci, c + Vector2(0, 1), r, r * 0.8, STONE)
			draw_ellipse(ci, c + Vector2(-r * 0.3, -r * 0.25), r * 0.3, r * 0.14, Color(1, 1, 1, 0.45), Color(1, 1, 1, 0), 0.0)
		_:
			ci.draw_circle(c, r, SKY)
	if caption != "":
		var font := ThemeDB.fallback_font
		var fs := int(maxf(14, r))
		var w := font.get_string_size(caption, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
		ci.draw_string_outline(font, c + Vector2(-w / 2.0, fs * 0.35), caption, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 4, INK)
		ci.draw_string(font, c + Vector2(-w / 2.0, fs * 0.35), caption, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color.WHITE)
