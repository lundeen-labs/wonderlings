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
const HELLO_PAPER := Color("#fffaeb")
const HELLO_EDGE := Color("#E69F00")
## Map pixels to move an animal from its stage in the web app's data, where something moving is painted there.
const NUDGE := {
	"picture_match_market": Vector2(-66.0, 0.0), # the market's lamp post stood behind the raccoon
	"oasis": Vector2(45.0, 40.0), # off the water, onto the oasis's grass
	"weather_tower": Vector2(100.0, 158.0), # off the tower's railing, onto its deck
	"star_bridge": Vector2(-45.0, -72.0), # off the rope, onto the bridge's planks
	"planet_parade": Vector2(6.0, -18.0), # back from the front railing, onto the deck
	"comet_slide": Vector2(0.0, -20.0), # back from the front railing, onto the deck
	"igloo_village": Vector2(-34.0, -20.0), # off the tip of a small tree, onto the path
	"water_map_bay": Vector2(-115.0, -4.0), # off the walkway's railing, onto the wide deck
	"waterhole": Vector2(30.0, 40.0), # off the pool's rim, onto the grass
	"sight_word_stones": Vector2(78.0, -20.0), # off the edge of the top step, onto the path
	"kelp_forest": Vector2(0.0, -24.0), # off the pool's rocks, into the water the otter floats in
	"moon_garden": Vector2(0.0, 16.0), # out of the small crater, onto the rock in front of it
	"tile_workshop": Vector2(0.0, -26.0), # off the railing's post, onto the deck
	"word_ladder": Vector2(-40.0, 6.0), # off the ladder's foot, onto the grass beside it
	# From the front edge of the rock, deck or grass to the top of it
	"glow_cave": Vector2(0.0, -14.0),
	"cactus_garden": Vector2(-10.0, -16.0),
	"dune_ridge": Vector2(10.0, -16.0),
	"acacia_shade": Vector2(0.0, -14.0),
	"baobab_bridge": Vector2(8.0, -14.0),
	"termite_towers": Vector2(0.0, -16.0),
	"sound_pools": Vector2(0.0, -14.0),
	"puffin_cliffs": Vector2(10.0, -14.0),
}

var land: Dictionary = {}
var stations: Dictionary = {}
var motion: LandMotion
var hello_label: Label
var card_scale := 1.0 # the place cards grow on a small screen

var _behind: TextureRect
var _stations_layer: Control
var _hello_card: PanelContainer
var _tail: Control # points from the hello card to the animal that says it
var _tail_to := Vector2.ZERO
var _hello_timer: Timer
var _speaker := ""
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
	get_viewport().size_changed.connect(_on_window)
	_on_window()


func _exit_tree() -> void:
	# 21 frames for each guide add up over 13 lands, so a land's animals leave memory with it
	for place: Dictionary in land.get("places", []):
		JungleCharacter.forget_animal(place.guide_id)


## Where the painting goes in a `view`: it fills the view when every animal, its card and
## the bar still fit, and otherwise shrinks and slides just until they do.
static func placement(view: Vector2, stages: Array, p_card_scale := 1.0) -> Rect2:
	# Room an animal needs around its feet: half its width each side, its card above, the bar below
	var before := Vector2(GUIDE_PX * 0.5 + 8.0, GUIDE_PX + BANNER_PX * p_card_scale)
	var after := Vector2(GUIDE_PX * 0.5 + 8.0, BAR_PX)
	return MapFit.place(view, LandMotion.MAP_SIZE, stages, before, after)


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
	_tail = Control.new()
	_tail.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_tail.draw.connect(_draw_tail)
	add_child(_tail)
	_hello_card = PanelContainer.new()
	_hello_card.visible = false
	_hello_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hello_card.add_theme_stylebox_override("panel", UiTheme.box(HELLO_PAPER, HELLO_EDGE, 16, 3, 12))
	add_child(_hello_card)
	hello_label = Label.new()
	hello_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hello_label.add_theme_font_size_override("font_size", 22)
	hello_label.set("accessibility_live", 1)
	_hello_card.add_child(hello_label)
	_hello_timer = Timer.new()
	_hello_timer.one_shot = true
	_hello_timer.timeout.connect(func() -> void:
		_hello_card.visible = false
		_tail.queue_redraw()
	)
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


static func _stage(place: Dictionary) -> Vector2:
	return Vector2(place.stage.x, place.stage.y) + NUDGE.get(place.place_id, Vector2.ZERO)


func _on_window() -> void:
	card_scale = MapFit.card_scale(MapFit.pixels(get_viewport()))
	_layout()


func _layout() -> void:
	if size.x <= 0.0 or size.y <= 0.0:
		return
	var box := placement(size, land.places.map(_stage), card_scale)
	motion.position = box.position
	motion.size = box.size
	motion.edge_fade = 0.0 if box.grow(1.0).encloses(Rect2(Vector2.ZERO, size)) else 40.0
	for place: Dictionary in land.places:
		var st: JungleStation = stations[place.place_id]
		var feet := box.position + _stage(place) * box.size.x / LandMotion.MAP_SIZE.x
		st.position = feet - Vector2(st.size.x * 0.5, st.size.y * 0.94)
		st.keep_card_between(-st.position.x, size.x - st.position.x, card_scale)
	_place_hello()


func _process(delta: float) -> void:
	var still := not Game.motion_allowed()
	motion.still = still
	if not still:
		_phase_s += delta
	for st: JungleStation in stations.values():
		st.rig.step_animation(delta, _phase_s, 0.0, still)


## The hello card stands beside the animal that says it, clear of every animal and card.
func _place_hello() -> void:
	if not _hello_card.visible:
		return
	_hello_card.reset_size()
	var others: Array[Rect2] = []
	var speaker: Rect2
	for id: String in stations:
		var boxes: Array[Rect2] = boxes_of(id)
		if id == _speaker:
			speaker = boxes[0].merge(boxes[1])
		else:
			others.append_array(boxes)
	var area := Rect2(Vector2(10.0, 10.0), size - Vector2(20.0, 10.0 + BAR_PX))
	# Bigger words on a phone, unless only the plain size fits next to its own animal
	for grown: float in [1.0 + (card_scale - 1.0) * 0.5, 1.0]:
		var box := MapFit.beside(_hello_card.size * grown, speaker, others, area)
		_hello_card.scale = Vector2.ONE * grown
		_hello_card.position = box.position
		if box.grow(MapFit.CARD_GAP * 2.0).intersects(speaker):
			break
	var from := _hello_card.position + _hello_card.size * _hello_card.scale * 0.5
	# Point at the animal, or at its place card when the hello card is above that
	var own := boxes_of(_speaker)
	var aim := own[1] if from.y < own[1].position.y else own[0]
	_tail_to = from.clamp(aim.position, aim.end)
	_tail.queue_redraw()


func boxes_of(place_id: String) -> Array[Rect2]:
	return stations[place_id].covered_boxes()


func _draw_tail() -> void:
	if not _hello_card.visible:
		return
	var card := Rect2(_hello_card.position, _hello_card.size * _hello_card.scale)
	var from := card.get_center().lerp(_tail_to.clamp(card.position, card.end), 0.7)
	var side := (_tail_to - from).orthogonal().normalized() * 15.0
	var tip := _tail_to.move_toward(from, 4.0)
	_tail.draw_colored_polygon(PackedVector2Array([from - side, tip, from + side]), HELLO_PAPER)
	_tail.draw_polyline(PackedVector2Array([from - side, tip, from + side]), HELLO_EDGE, 3.0, true)


func _on_place(place: Dictionary) -> void:
	var said: String = place.hello
	var name_ends := said.find(". ", maxi(0, said.find("I am"))) + 1 # the invitation goes on a line of its own
	hello_label.text = said.left(name_ends) + "\n" + said.substr(name_ends + 1) if name_ends > 0 else said
	_speaker = place.place_id
	_hello_card.visible = true
	_place_hello()
	_hello_timer.start(HELLO_S)
	motion.tap(_stage(place))
	if Game.motion_allowed():
		stations[place.place_id].rig.play_state("welcome")
	place_pressed.emit(place.place_id)


func _on_picture_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		motion.tap((event.position - motion.position) * LandMotion.MAP_SIZE.x / motion.size.x)
