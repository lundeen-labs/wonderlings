class_name JungleStation
extends Button
## Interactive stage station on a painted Jungle map. Shows a high-contrast
## subject/topic banner card above the guide, animated JungleCharacter rig,
## lock explanations when locked, and ripple emission on focus/tap.

signal stage_disturbed(u: float, v: float, animal_id: String)

## The card's lower edge, just above the animal's head.
const CARD_BOTTOM := 41.0

var region: Dictionary = {}
var stage_uv := Vector2(0.5, 0.5)
var guide_id := "beaker"
var topic_title := ""
var subject := "Math"
var dot_color := Color("#E69F00")
var ground_tint := Color(0.38, 0.62, 0.34)
var guide_size := 148.0

var rig: JungleCharacter
var _banner: PanelContainer
var _banner_row: HBoxContainer
var _dot: ColorRect
var _lock_pill: PanelContainer
var _lock_sub: Label
var _focused_or_hovered := false
var _wiggle_tween: Tween
var _card_room := Vector2(-INF, INF)
var _card_scale := 1.0


func setup_station(
	p_region: Dictionary,
	p_guide: String,
	p_topic: String,
	p_dot_color: Color,
	p_ground_tint: Color,
	p_stage_uv: Vector2,
	p_guide_size: float,
) -> JungleStation:
	region = p_region
	guide_id = p_guide
	topic_title = p_topic
	dot_color = p_dot_color
	ground_tint = p_ground_tint
	stage_uv = p_stage_uv
	guide_size = p_guide_size
	return self


func _ready() -> void:
	flat = true
	focus_mode = Control.FOCUS_ALL
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	custom_minimum_size = Vector2(guide_size, guide_size + 44.0)
	size = custom_minimum_size
	pivot_offset = Vector2(size.x * 0.5, size.y * 0.94)

	# Transparent button styles so painted scenery shows cleanly behind character
	for st in ["normal", "hover", "pressed", "focus", "disabled"]:
		add_theme_stylebox_override(st, StyleBoxEmpty.new())

	_build_banner()
	rig = JungleCharacter.new().setup(guide_id, guide_size, ground_tint, true)
	rig.position = Vector2((size.x - guide_size) * 0.5, 44.0)
	add_child(rig)
	_build_lock_badge()

	focus_entered.connect(_on_highlight.bind(true))
	focus_exited.connect(_on_highlight.bind(false))
	mouse_entered.connect(_on_highlight.bind(true))
	mouse_exited.connect(_on_highlight.bind(false))
	refresh()


func _build_banner() -> void:
	_banner = PanelContainer.new()
	_banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_banner.add_theme_stylebox_override(
		"panel",
		UiTheme.box(Color(1, 1, 1, 0.97), Color("#2b2340", 0.65), 14, 2, 8),
	)
	_banner_row = HBoxContainer.new()
	_banner_row.add_theme_constant_override("separation", 6)
	_banner_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_banner.add_child(_banner_row)

	_dot = ColorRect.new()
	_dot.color = dot_color
	_dot.custom_minimum_size = Vector2(10, 10)
	_dot.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_banner_row.add_child(_dot)

	var tag := Label.new()
	tag.text = subject.to_upper()
	tag.add_theme_font_size_override("font_size", 11)
	tag.add_theme_color_override("font_color", Color.WHITE)
	var tag_box := PanelContainer.new()
	tag_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tag_box.add_theme_stylebox_override("panel", UiTheme.box(Color("#2b2340"), Color("#2b2340"), 8, 0, 5))
	tag_box.add_child(tag)
	_banner_row.add_child(tag_box)

	var lbl := Label.new()
	lbl.text = topic_title
	lbl.add_theme_font_size_override("font_size", 15)
	lbl.add_theme_color_override("font_color", Art.INK)
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_banner_row.add_child(lbl)

	add_child(_banner)
	_position_banner.call_deferred()


func _position_banner() -> void:
	if _banner == null:
		return
	_banner.reset_size()
	_banner.scale = Vector2.ONE * _card_scale
	var bw := _banner.size.x * _card_scale
	var bx := (size.x - bw) * 0.5
	# Align inward near horizontal painting edges so long labels never clip off screen
	if stage_uv.x > 0.73:
		bx = size.x - bw + 6.0
	elif stage_uv.x < 0.28:
		bx = -6.0
	_banner.position = Vector2(maxf(minf(bx, _card_room.y - bw), _card_room.x), CARD_BOTTOM - _banner.size.y * _card_scale)


## Keeps the card on the screen, `card_scale` times its size. `left` and `right` are the screen's edges,
## measured from this station.
func keep_card_between(left: float, right: float, card_scale := 1.0) -> void:
	_card_room = Vector2(left + 8.0, right - 8.0)
	_card_scale = card_scale
	_position_banner()
	_position_lock_pill()


## Where the animal and its card are, measured like this station's own `position`.
func covered_boxes() -> Array[Rect2]:
	return [
		Rect2(position + rig.position + rig.size * Vector2(0.06, 0.1), rig.size * Vector2(0.88, 0.9)),
		Rect2(position + _banner.position, _banner.size * _banner.scale),
	]


## Draws the card and the lock note in front of leaves painted over the animals, so the words stay clear.
func lift_labels() -> void:
	_banner.z_index = 1
	_lock_pill.z_index = 1


func _build_lock_badge() -> void:
	_lock_pill = PanelContainer.new()
	_lock_pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lock_pill.add_theme_stylebox_override(
		"panel",
		UiTheme.box(Color(1, 0.99, 0.96), Color("#9b958a"), 12, 2, 6),
	)
	_lock_pill.position = Vector2(size.x * 0.14, size.y * 0.98)
	_lock_sub = Label.new()
	_lock_sub.add_theme_font_size_override("font_size", 12)
	_lock_sub.add_theme_color_override("font_color", Art.INK)
	_lock_pill.add_child(_lock_sub)
	add_child(_lock_pill)


func _position_lock_pill() -> void:
	_lock_pill.reset_size()
	_lock_pill.scale = Vector2.ONE * _card_scale
	_lock_pill.position.x = (size.x - _lock_pill.size.x * _card_scale) * 0.5


func unlocked() -> bool:
	var id: String = region.get("id", "number_meadow")
	if Skills.region(id).is_empty():
		return true
	return Skills.region_unlocked(id, Game.mastery, Game.bypass_locks)


func refresh() -> void:
	var id: String = region.get("id", "number_meadow")
	var name_str: String = region.get("name", topic_title)
	var is_open := unlocked()
	if rig != null:
		rig.set_locked_dimmed(not is_open)
	if is_open:
		_lock_pill.visible = false
		if not Skills.region(id).is_empty():
			var done := Skills.region_progress(id, Game.mastery, Game.ever_held())
			var total: int = region.get("skills", []).size()
			set("accessibility_name", "%s: %s, %s (%d of %d)" % [name_str, subject, topic_title, done, total])
		else:
			set("accessibility_name", "%s: %s, %s" % [name_str, subject, topic_title])
	else:
		var waiter := Skills.blocking_region_name(id, Game.mastery)
		_lock_sub.text = "After %s" % waiter if waiter != "" else "Locked"
		_lock_pill.visible = true
		_position_lock_pill()
		set("accessibility_name", "%s, locked: finish %s first" % [name_str, waiter])


func play_safe_state(next_state: String, is_inviting := true) -> void:
	if rig == null:
		return
	var safe := next_state
	if guide_id == "palette" or guide_id == "zen":
		safe = "gesture" if safe != "idle" else "idle"
	rig.play_state(safe, is_inviting)


func _on_highlight(active: bool) -> void:
	_focused_or_hovered = active
	if active:
		stage_disturbed.emit(stage_uv.x, stage_uv.y, guide_id)
		if rig != null and Game.motion_allowed():
			rig.react_to_player()
	var target_scale := Vector2(1.06, 1.06) if active else Vector2.ONE
	if not Game.motion_allowed():
		scale = target_scale
		return
	create_tween().tween_property(self, "scale", target_scale, 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func wiggle() -> void:
	if not Game.motion_allowed():
		return
	if _wiggle_tween != null and _wiggle_tween.is_valid():
		_wiggle_tween.kill()
	_wiggle_tween = create_tween()
	for r in [-0.06, 0.05, -0.03, 0.0]:
		_wiggle_tween.tween_property(self, "rotation", r, 0.07)
