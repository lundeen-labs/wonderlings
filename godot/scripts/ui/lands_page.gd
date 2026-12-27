class_name LandsPage
extends Control
## "All lands": one picture button for each of the World's 14 lands.

signal land_chosen(land_id: String)

const COLUMNS := 5
const GAP := 14.0

var cards: Dictionary = {}
var _grid: GridContainer


## Columns for a canvas of `size`: 3 upright (narrow), 7 on a short screen held sideways (two rows), else 5.
static func columns_for(size: Vector2) -> int:
	if size.x < 640.0:
		return 3
	if size.y < 600.0 and size.x > size.y:
		return 7
	return COLUMNS


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = UiTheme.BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side: String in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 20)
	add_child(margin)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 12)
	margin.add_child(column)
	var title := Label.new()
	title.text = "Where shall we go? Tap a land!"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	title.add_theme_font_size_override("font_size", 32)
	column.add_child(title)
	var grid := GridContainer.new()
	_grid = grid
	grid.columns = columns_for(size)
	resized.connect(func() -> void: _grid.columns = columns_for(size))
	grid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", int(GAP))
	grid.add_theme_constant_override("v_separation", int(GAP))
	# The cards fill the page; when their names need more room than a small screen has, the grid scrolls instead
	# of running off the top (2026-12-27 fit pass).
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	column.add_child(scroll)
	scroll.add_child(grid)
	for land: Dictionary in Lands.all():
		var card := _card(land)
		grid.add_child(card)
		cards[land.land_id] = card


func _card(land: Dictionary) -> Button:
	var b := Button.new()
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.size_flags_vertical = Control.SIZE_EXPAND_FILL
	b.clip_contents = true
	b.custom_minimum_size = Vector2(0, 96)  # a card stays a big target when the grid scrolls
	b.set("accessibility_name", "%s. %s." % [land.name, land.subject])
	b.pressed.connect(func() -> void: land_chosen.emit(land.land_id))
	var picture := TextureRect.new()
	picture.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 5)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	picture.texture = Lands.thumb(land.land_id)
	b.add_child(picture)
	var plate := PanelContainer.new()
	plate.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	plate.grow_vertical = Control.GROW_DIRECTION_BEGIN
	plate.mouse_filter = Control.MOUSE_FILTER_IGNORE
	plate.add_theme_stylebox_override("panel", UiTheme.box(Color(1, 1, 1, 0.92), Color(str(land.subject_colour)), 14, 3, 6))
	b.add_child(plate)
	var words := Label.new()
	words.text = "%s\n%s" % [land.name, land.subject]
	words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	words.add_theme_font_size_override("font_size", 18)
	words.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART  # a long name wraps in a narrow card instead of widening it
	words.custom_minimum_size = Vector2(1, 0)
	plate.add_child(words)
	return b


func focus_first() -> void:
	if not cards.is_empty():
		cards.values()[0].grab_focus()
