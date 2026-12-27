class_name RegionCard
extends Button
## One region on the map: its name (never truncated), a progress row of stars
## (shape + count text, never colour alone), and — when locked — a lock and what to
## finish first. Locked cards stay focusable so the explanation is reachable.

var region: Dictionary = {}
var _tween: Tween


func _ready() -> void:
	custom_minimum_size = Vector2(270, 280)
	focus_mode = Control.FOCUS_ALL
	pivot_offset = custom_minimum_size / 2.0
	refresh()


func unlocked() -> bool:
	return Skills.region_unlocked(region.id, Game.mastery, Game.bypass_locks)


func refresh() -> void:
	var done := Skills.region_progress(region.id, Game.mastery, Game.ever_held())
	var total: int = region.skills.size()
	if unlocked():
		set("accessibility_name", "%s, %d of %d mastered" % [region.name, done, total])
	else:
		set("accessibility_name", "%s, locked: finish %s first" % [region.name, Skills.blocking_region_name(region.id, Game.mastery)])
	queue_redraw()


func wiggle() -> void:
	if not Game.motion_allowed():
		return
	if _tween != null and _tween.is_valid():
		_tween.kill()
	_tween = create_tween()
	for r in [-0.06, 0.05, -0.03, 0.0]:
		_tween.tween_property(self, "rotation", r, 0.07)


func _draw() -> void:
	var open := unlocked()
	var col: Color = region.color
	var fill := col.lerp(Color.WHITE, 0.78) if open else Color("#e9e6df")
	var edge := col.darkened(0.25) if open else Color("#9b958a")
	Art.rounded_box(self, Rect2(Vector2.ZERO, size), fill, edge, 28, 5)
	if has_focus():
		Art.rounded_box(self, Rect2(Vector2(-6, -6), size + Vector2(12, 12)), Color(0, 0, 0, 0), UiTheme.PRIMARY, 32, 5)
	var font := ThemeDB.fallback_font
	_center_text(font, region.name, 30, 62, Art.INK)
	# little landmark drawn per region (decorative)
	if open:
		_draw_landmark(Vector2(size.x / 2.0, 140), col)
	var done := Skills.region_progress(region.id, Game.mastery, Game.ever_held())
	var total: int = region.skills.size()
	for i in total:
		var c := Vector2(size.x / 2.0 - (total - 1) * 22 + i * 44, 205)
		_star(c, 15, Art.YELLOW if i < done else Color(1, 1, 1, 0.7))
	_center_text(font, "%d / %d" % [done, total], 22, 245, Art.INK)
	if not open:
		var who := Skills.blocking_region_name(region.id, Game.mastery)
		Art.rounded_box(self, Rect2(Vector2(16, 80), Vector2(size.x - 32, 70)), Color(1, 1, 1, 0.94), Color("#9b958a"), 14, 2)
		_draw_lock(Vector2(42, 115))
		draw_string(font, Vector2(66, 108), "Opens after", HORIZONTAL_ALIGNMENT_LEFT, size.x - 80, 20, Art.INK)
		draw_string(font, Vector2(66, 136), who, HORIZONTAL_ALIGNMENT_LEFT, size.x - 80, 22, Art.INK)


func _center_text(font: Font, text: String, fs: int, y: float, color: Color) -> void:
	var w := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	draw_string(font, Vector2((size.x - w) / 2.0, y), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, color)


func _star(c: Vector2, r: float, fill: Color) -> void:
	var pts := PackedVector2Array()
	for k in 10:
		var rr := r if k % 2 == 0 else r * 0.45
		var a := PI / 5.0 * k - PI / 2.0
		pts.append(c + Vector2(cos(a), sin(a)) * rr)
	draw_colored_polygon(pts, fill)
	pts.append(pts[0])
	draw_polyline(pts, Art.INK, 2.0, true)


func _draw_lock(c: Vector2) -> void:
	draw_arc(c + Vector2(0, -6), 8, PI, TAU, 12, Art.INK, 3.0, true)
	Art.rounded_box(self, Rect2(c + Vector2(-11, -6), Vector2(22, 18)), Art.ORANGE, Art.INK, 4, 2)


func _draw_landmark(c: Vector2, col: Color) -> void:
	match region.id:
		"number_meadow":
			for k in 5:
				var a := TAU * k / 5.0
				draw_circle(c + Vector2(cos(a), sin(a)) * 16, 11, col.lightened(0.3))
			draw_circle(c, 10, Art.YELLOW)
		"fact_forest":
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -34), c + Vector2(26, 14), c + Vector2(-26, 14)]), col)
			draw_rect(Rect2(c + Vector2(-6, 14), Vector2(12, 16)), Art.WOOD_DARK)
		"place_valley":
			draw_colored_polygon(PackedVector2Array([c + Vector2(-40, 26), c + Vector2(-8, -30), c + Vector2(22, 26)]), col)
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, 26), c + Vector2(24, -12), c + Vector2(46, 26)]), col.darkened(0.2))
		_:
			draw_line(c + Vector2(-40, -6), c + Vector2(40, -6), col.darkened(0.2), 6.0)
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -6), c + Vector2(-14, 28), c + Vector2(14, 28)]), col)
