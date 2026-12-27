class_name LandScene
extends Control
## One land outside the Jungle: its moving map, with each place's animal standing on
## its stage. Tapping an animal makes it wave and say hello. These lands have no
## activities in the Godot build yet; a new activity hooks in at `place_pressed`.

signal back_requested
signal land_requested(land_id: String)
signal place_pressed(place_id: String)

const GUIDE_PX := 136.0
const BANNER_PX := 44.0
## Room the bottom bar takes from the picture.
const BAR_PX := 88.0
const HELLO_S := 6.0
## Map pixels to move an animal from its stage in the web app's data, where something moving is painted there.
const NUDGE := {
	"picture_match_market": Vector2(-66.0, 0.0), # the market's lamp post stood behind the raccoon
}

var land: Dictionary = {}
var stations: Dictionary = {}
var motion: LandMotion
var hello_label: Label

var _behind: TextureRect
var _stations_layer: Control
var _hello_card: PanelContainer
var _hello_timer: Timer
var _phase_s := 0.0


func setup(land_id: String) -> LandScene:
	land = Lands.find(land_id)
	return self


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	clip_contents = true
	_build_picture()
	_build_stations()
	_build_hello()
	_build_bar()
	resized.connect(_layout)
	_layout()


func _exit_tree() -> void:
	# 21 frames for each guide add up over 13 lands, so a land's animals leave memory with it
	for place: Dictionary in land.get("places", []):
		JungleCharacter.forget_animal(place.guide_id)


## Where the painting goes in a `view`: it fills the view when every animal, its card and
## the bar still fit, and otherwise shrinks and slides just until they do.
static func placement(view: Vector2, stages: Array) -> Rect2:
	var map := LandMotion.MAP_SIZE
	var low: Vector2 = stages[0]
	var high: Vector2 = stages[0]
	for s: Vector2 in stages:
		low = low.min(s)
		high = high.max(s)
	# Room an animal needs around its feet: half its width each side, its card above, the bar below
	var before := Vector2(GUIDE_PX * 0.5 + 8.0, GUIDE_PX + BANNER_PX)
	var after := Vector2(GUIDE_PX * 0.5 + 8.0, BAR_PX)
	var cover := maxf(view.x / map.x, view.y / map.y)
	var fit := (view - before - after) / (high - low).max(Vector2.ONE)
	var k := minf(cover, minf(fit.x, fit.y))
	var at := (view - map * k) / 2.0
	at = at.min(view - after - high * k).max(before - low * k)
	return Rect2(at, map * k)


func _build_picture() -> void:
	# A soft, stretched copy fills whatever the moving map leaves free on odd screen shapes
	_behind = TextureRect.new()
	_behind.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_behind.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_behind.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_behind.texture = Lands.thumb(land.land_id)
	_behind.gui_input.connect(_on_picture_input)
	add_child(_behind)
	motion = LandMotion.new()
	add_child(motion)
	motion.load_land(land.land_id)
	_stations_layer = Control.new()
	_stations_layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_stations_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_stations_layer)


func _build_stations() -> void:
	var places: Array = land.places.duplicate()
	places.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.stage.y < b.stage.y)
	for place: Dictionary in places:
		var at := _stage(place)
		var st := JungleStation.new()
		st.subject = land.subject
		st.setup_station(
			{"id": place.place_id, "name": place.name, "skills": []},
			place.guide_id, place.topic, Color(str(land.subject_colour)),
			Color(0.5, 0.5, 0.45), at / LandMotion.MAP_SIZE, GUIDE_PX,
		)
		st.pressed.connect(_on_place.bind(place))
		st.stage_disturbed.connect(func(_u: float, _v: float, _id: String) -> void: motion.tap(at))
		_stations_layer.add_child(st)
		stations[place.place_id] = st


func _build_hello() -> void:
	var wrap := CenterContainer.new()
	wrap.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	wrap.offset_top = -152
	wrap.offset_bottom = -BAR_PX
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(wrap)
	_hello_card = PanelContainer.new()
	_hello_card.visible = false
	_hello_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hello_card.add_theme_stylebox_override("panel", UiTheme.box(Color(1, 0.98, 0.92, 0.96), Color("#E69F00"), 16, 3, 12))
	wrap.add_child(_hello_card)
	hello_label = Label.new()
	hello_label.add_theme_font_size_override("font_size", 22)
	hello_label.set("accessibility_live", 1)
	_hello_card.add_child(hello_label)
	_hello_timer = Timer.new()
	_hello_timer.one_shot = true
	_hello_timer.timeout.connect(func() -> void: _hello_card.visible = false)
	add_child(_hello_timer)


func _build_bar() -> void:
	var wrap := CenterContainer.new()
	wrap.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	wrap.offset_top = -82
	wrap.offset_bottom = -14
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(wrap)
	var bar := HBoxContainer.new()
	bar.add_theme_constant_override("separation", 14)
	wrap.add_child(bar)
	_bar_button(bar, "<", "The land before", func() -> void: land_requested.emit(Lands.neighbour(land.land_id, -1)))
	_bar_button(bar, "All lands", "All lands", func() -> void: back_requested.emit()).custom_minimum_size.x = 180
	var pill := PanelContainer.new()
	pill.add_theme_stylebox_override("panel", UiTheme.box(Color(1, 1, 1, 0.92), Color("#2b2340", 0.55), 16, 2, 10))
	bar.add_child(pill)
	var title := Label.new()
	title.text = land.name
	title.add_theme_font_size_override("font_size", 24)
	pill.add_child(title)
	_bar_button(bar, ">", "The next land", func() -> void: land_requested.emit(Lands.neighbour(land.land_id, 1)))


func _bar_button(bar: HBoxContainer, text: String, spoken: String, act: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.set("accessibility_name", spoken)
	b.custom_minimum_size = Vector2(64, 60)
	b.pressed.connect(act)
	bar.add_child(b)
	return b


func focus_first() -> void:
	if not stations.is_empty():
		stations[land.places[0].place_id].grab_focus()


func _stage(place: Dictionary) -> Vector2:
	return Vector2(place.stage.x, place.stage.y) + NUDGE.get(place.place_id, Vector2.ZERO)


func _layout() -> void:
	if size.x <= 0.0 or size.y <= 0.0:
		return
	var box := placement(size, land.places.map(_stage))
	motion.position = box.position
	motion.size = box.size
	motion.edge_fade = 0.0 if box.grow(1.0).encloses(Rect2(Vector2.ZERO, size)) else 40.0
	for place: Dictionary in land.places:
		var st: JungleStation = stations[place.place_id]
		var feet := box.position + _stage(place) * box.size.x / LandMotion.MAP_SIZE.x
		st.position = feet - Vector2(st.size.x * 0.5, st.size.y * 0.94)


func _process(delta: float) -> void:
	var still := not Game.motion_allowed()
	motion.still = still
	if not still:
		_phase_s += delta
	for st: JungleStation in stations.values():
		st.rig.step_animation(delta, _phase_s, 0.0, still)


func _on_place(place: Dictionary) -> void:
	hello_label.text = place.hello
	_hello_card.visible = true
	_hello_timer.start(HELLO_S)
	motion.tap(_stage(place))
	if Game.motion_allowed():
		stations[place.place_id].rig.play_state("welcome")
	place_pressed.emit(place.place_id)


func _on_picture_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		motion.tap((event.position - motion.position) * LandMotion.MAP_SIZE.x / motion.size.x)
