class_name WorldMap
extends Control
## Home screen powered by the unified 2.5D LivingJungle canvas (Jungle Trail +
## Canopy & Glade zones), floating Wonderlings Jungle header, lock explanations,
## and bottom navigation bar. Preserves 100% of test_screens.gd API contracts.

signal region_chosen(region_id: String)
signal grown_ups_requested
signal lands_requested

const CHROME_Z := 2 # above the animals' cards, which stand in front of the painted leaves

const CANOPY_FALLBACK_REGION := {
	"jaguar_rocks": "number_meadow",
	"toucan_treetops": "place_valley",
	"hammock_hollow": "fact_forest",
}

var jungle: LivingJungle
var cards: Dictionary = {}
var notice: Label
var found_label: Label
var zone_button: Button
var _notice_card: PanelContainer
var _newton: JungleCharacter


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	jungle = LivingJungle.new()
	jungle.station_pressed.connect(_on_card)
	jungle.zone_changed.connect(_on_zone_changed)
	add_child(jungle)
	cards = jungle.cards

	_build_header()
	_build_notice_pill()
	_build_bottom_bar()
	refresh()


func _build_header() -> void:
	var header := PanelContainer.new()
	header.position = Vector2(18, 14)
	header.z_index = CHROME_Z
	header.add_theme_stylebox_override(
		"panel",
		UiTheme.box(Color(1, 1, 1, 0.84), Color("#2b2340", 0.55), 18, 2, 10),
	)
	add_child(header)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	header.add_child(row)

	var title := Label.new()
	title.text = "Wonderlings Jungle"
	title.add_theme_font_size_override("font_size", 24)
	title.add_theme_color_override("font_color", Art.INK)
	row.add_child(title)

	_newton = JungleCharacter.new().setup("newton", 34.0, Color(0.42, 0.55, 0.36), false)
	row.add_child(_newton)

	var sub := Label.new()
	sub.text = "Tap a place to play!"
	sub.add_theme_font_size_override("font_size", 16)
	sub.add_theme_color_override("font_color", Color("#4a3f66"))
	row.add_child(sub)


func _build_notice_pill() -> void:
	var wrap := CenterContainer.new()
	wrap.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	wrap.offset_top = -152
	wrap.offset_bottom = -90
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.z_index = CHROME_Z
	add_child(wrap)

	_notice_card = PanelContainer.new()
	_notice_card.visible = false
	_notice_card.add_theme_stylebox_override(
		"panel",
		UiTheme.box(Color(1, 0.98, 0.92, 0.96), Color("#E69F00"), 16, 3, 12),
	)
	wrap.add_child(_notice_card)

	notice = Label.new()
	notice.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	notice.add_theme_font_size_override("font_size", 22)
	notice.add_theme_color_override("font_color", Color("#5d3800"))
	notice.set("accessibility_live", 1)
	_notice_card.add_child(notice)


func _build_bottom_bar() -> void:
	var wrap := CenterContainer.new()
	wrap.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	wrap.offset_top = -82
	wrap.offset_bottom = -14
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.z_index = CHROME_Z
	add_child(wrap)

	var bar := HBoxContainer.new()
	bar.alignment = BoxContainer.ALIGNMENT_CENTER
	bar.add_theme_constant_override("separation", 18)
	wrap.add_child(bar)

	zone_button = UiTheme.primary(Button.new())
	zone_button.custom_minimum_size = Vector2(220, 54)
	zone_button.pressed.connect(toggle_zone)
	bar.add_child(zone_button)

	var lands := Button.new()
	lands.text = "All lands"
	lands.custom_minimum_size = Vector2(160, 54)
	lands.pressed.connect(func(): lands_requested.emit())
	bar.add_child(lands)

	var progress_pill := PanelContainer.new()
	progress_pill.add_theme_stylebox_override(
		"panel",
		UiTheme.box(Color(1, 1, 1, 0.88), Color("#2b2340", 0.5), 16, 2, 10),
	)
	bar.add_child(progress_pill)
	found_label = Label.new()
	found_label.add_theme_font_size_override("font_size", 18)
	found_label.add_theme_color_override("font_color", Art.INK)
	progress_pill.add_child(found_label)

	var grown := Button.new()
	grown.text = "Grown-ups"
	grown.custom_minimum_size = Vector2(180, 54)
	grown.pressed.connect(func(): grown_ups_requested.emit())
	bar.add_child(grown)


func set_zone(next_zone: String) -> void:
	if jungle != null:
		jungle.set_zone(next_zone)
		cards = jungle.cards
	refresh()
	focus_first.call_deferred()


func toggle_zone() -> void:
	var target := "canopy" if jungle != null and jungle.zone == "trail" else "trail"
	set_zone(target)


func _on_zone_changed(_next: String) -> void:
	cards = jungle.cards
	refresh()


func refresh() -> void:
	if jungle != null:
		jungle.refresh_stations()
	if zone_button != null and jungle != null:
		zone_button.text = "Canopy & Glade" if jungle.zone == "trail" else "Jungle Trail"
	if found_label != null:
		found_label.text = "Wonderlings found: %d of %d" % [Game.earned.size(), UiTheme.WONDERLINGS.size()]
	if notice != null:
		notice.text = ""
	if _notice_card != null:
		_notice_card.visible = false


func focus_first() -> void:
	if cards.has("number_meadow"):
		cards["number_meadow"].grab_focus()
	elif cards.has("jaguar_rocks"):
		cards["jaguar_rocks"].grab_focus()


func _on_card(id: String) -> void:
	if CANOPY_FALLBACK_REGION.has(id):
		if notice != null:
			notice.text = ""
		if _notice_card != null:
			_notice_card.visible = false
		var routed: String = str(CANOPY_FALLBACK_REGION[id])
		if not Skills.region_unlocked(routed, Game.mastery, Game.bypass_locks):
			routed = "number_meadow"
		region_chosen.emit(routed)
		return
	if Skills.region_unlocked(id, Game.mastery, Game.bypass_locks):
		notice.text = ""
		_notice_card.visible = false
		region_chosen.emit(id)
	else:
		var waiting := Skills.blocking_region_name(id, Game.mastery)
		notice.text = "%s opens when you finish %s. Keep going!" % [Skills.region(id).name, waiting if waiting != "" else "the grove"]
		_notice_card.visible = true
		if cards.has(id):
			cards[id].wiggle()
