class_name ActivityScreen
extends Control
## One region's play session: the place's own animal asks for a favour in a speech
## bubble, the board sits in the middle, Done commits. A right answer HOLDS a
## celebration beat (the animal jumps, confetti, placed pieces dance, process praise naming what the child did)
## before the next activity — the fix for the old "flashcard" feel. A miss gives a
## small board nudge, the animal thinks, and a specific hint appears ABOVE the board (in
## view). The mastery signal is first-try correctness.

signal exit_requested

const CELEBRATE_S := 1.4
const CELEBRATE_CALM_S := 0.9

const REGION_SCENES := {
	"number_meadow": "grove_01.webp",
	"fact_forest": "pond_01.webp",
	"place_valley": "cliffs_01.webp",
	"balance_bay": "river_01.webp",
}

var region_id := ""
var activity: Dictionary = {}
var _scene_bg: TextureRect
var board: Board
var misses := 0
var celebrating := false

var guide: PlaceGuide
var bubble_label: Label
var hint_panel: PanelContainer
var back_button: Button
var hint_label: Label
var offers: PlayOffers
var board_holder: Control
var done_button: Button
var overlay: PanelContainer
var praise_title: Label
var praise_label: Label
var reward_label: Label
var continue_button: Button
var confetti: Array = []
var _beat_timer: Timer
## The pieces the screen arranges for its shape (PlayLayout): the back button and guide, the bubble, the Done row.
var _root: VBoxContainer
var _head: HBoxContainer
var _bubble: PanelContainer
var _done_row: HBoxContainer
var _guide_holder: Control
var _mode := ""


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = UiTheme.BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)

	_scene_bg = TextureRect.new()
	_scene_bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_scene_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_scene_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_scene_bg.modulate = Color(1, 1, 1, 0.24)
	_scene_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_scene_bg)

	var root := VBoxContainer.new()
	_root = root
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 12)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 22)
	add_child(margin)
	margin.add_child(root)

	var top := HBoxContainer.new()
	_head = top
	top.add_theme_constant_override("separation", 16)
	root.add_child(top)
	var back := Button.new()
	back_button = back
	back.text = "< Map"
	back.custom_minimum_size = Vector2(130, 64)
	back.set("accessibility_name", "Back to the map")
	back.pressed.connect(func(): exit_requested.emit())
	top.add_child(back)

	# The place's animal lives in a fixed-size holder so its jumps never fight the container layout.
	var guide_holder := Control.new()
	_guide_holder = guide_holder
	guide_holder.custom_minimum_size = Vector2(124, 128)
	guide_holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	top.add_child(guide_holder)
	guide = PlaceGuide.new().setup(region_id if region_id != "" else "number_meadow")
	guide.position = Vector2(2, 8)
	guide_holder.add_child(guide)
	var bubble := PanelContainer.new()
	_bubble = bubble
	bubble.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bubble.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	top.add_child(bubble)
	bubble_label = Label.new()
	bubble_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bubble_label.add_theme_font_size_override("font_size", 34)
	bubble_label.custom_minimum_size = Vector2(420, 0)
	bubble_label.set("accessibility_live", 1)
	bubble.add_child(bubble_label)

	hint_panel = PanelContainer.new()
	hint_panel.add_theme_stylebox_override("panel", UiTheme.box(Color("#eaf6fd"), Color("#56B4E9"), 20, 3, 14))
	# The hint row is always laid out (transparent until needed), so a miss never
	# changes the board's size or shrinks the pieces under the child's finger.
	hint_panel.custom_minimum_size = Vector2(0, 66)
	_show_hint(false)
	root.add_child(hint_panel)
	hint_label = Label.new()
	hint_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hint_label.add_theme_font_size_override("font_size", 28)
	hint_label.set("accessibility_live", 1)
	hint_panel.add_child(hint_label)

	board_holder = Control.new()
	board_holder.size_flags_vertical = Control.SIZE_EXPAND_FILL
	board_holder.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	board_holder.mouse_filter = Control.MOUSE_FILTER_PASS
	board_holder.resized.connect(_fit_board)
	root.add_child(board_holder)

	var row := HBoxContainer.new()
	_done_row = row
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	root.add_child(row)
	done_button = UiTheme.primary(Button.new())
	done_button.text = "Done"
	done_button.set("accessibility_name", "Done")
	done_button.pressed.connect(submit)
	row.add_child(done_button)
	offers = PlayOffers.new(self)  # step 3: the skill underneath, practice rounds (under Done, wrapping)
	root.add_child(offers)

	_build_overlay()
	resized.connect(_arrange)
	_arrange.call_deferred()
	_beat_timer = Timer.new()
	_beat_timer.one_shot = true
	_beat_timer.timeout.connect(advance)
	add_child(_beat_timer)


## Lay the screen out for its shape (PlayLayout.mode): "wide" keeps one row of back, animal and bubble over the
## board; "narrow" (upright) puts the bubble under them; "short" (a phone held sideways) puts the words and Done in a
## left column and gives the board the whole height on the right, as the web app does on a short screen.
func _arrange() -> void:
	var mode := PlayLayout.mode(size)
	if mode == _mode or size.x <= 0.0:
		return
	_mode = mode
	PlayLayout.arrange(mode, {
		"root": _root, "head": _head, "bubble": _bubble, "hint": hint_panel, "board": board_holder,
		"done": _done_row, "offers": offers, "label": bubble_label, "guide": _guide_holder,
	})
	_fit_board.call_deferred()


func _build_overlay() -> void:
	overlay = PanelContainer.new()
	overlay.add_theme_stylebox_override("panel", UiTheme.box(Color(1, 1, 1, 0.97), Color("#E69F00"), 28, 5, 26))
	overlay.visible = false
	overlay.z_index = 60
	add_child(overlay)
	var v := VBoxContainer.new()
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 12)
	overlay.add_child(v)
	praise_title = Label.new()
	praise_title.add_theme_font_size_override("font_size", 48)
	praise_title.add_theme_color_override("font_color", UiTheme.PRIMARY_DARK)
	praise_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(praise_title)
	praise_label = Label.new()
	praise_label.add_theme_font_size_override("font_size", 32)
	praise_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	praise_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	praise_label.custom_minimum_size = Vector2(560, 0)
	praise_label.set("accessibility_live", 1)
	v.add_child(praise_label)
	reward_label = Label.new()
	reward_label.add_theme_font_size_override("font_size", 28)
	reward_label.add_theme_color_override("font_color", Color("#8a5a00"))
	reward_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(reward_label)
	continue_button = UiTheme.primary(Button.new())
	continue_button.text = "Keep going >"
	continue_button.set("accessibility_name", "Keep going")
	continue_button.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	continue_button.pressed.connect(advance)
	v.add_child(continue_button)
	for i in 2:
		var p := CPUParticles2D.new()
		p.one_shot = true
		p.emitting = false
		p.explosiveness = 0.95
		p.amount = 70
		p.lifetime = 1.5
		p.direction = Vector2(0, -1)
		p.spread = 70.0
		p.initial_velocity_min = 520.0
		p.initial_velocity_max = 900.0
		p.gravity = Vector2(0, 1100)
		p.angular_velocity_min = -360.0
		p.angular_velocity_max = 360.0
		p.scale_amount_min = 7.0
		p.scale_amount_max = 13.0
		var g := Gradient.new()
		g.offsets = PackedFloat32Array([0.0, 0.2, 0.4, 0.6, 0.8, 1.0])
		g.colors = PackedColorArray([Art.ORANGE, Art.SKY, Art.YELLOW, Art.BLUE, Art.PURPLE, Art.GREEN])
		p.color_initial_ramp = g
		p.z_index = 70
		add_child(p)
		confetti.append(p)


func start(p_region: String) -> void:
	region_id = p_region
	if _scene_bg != null:
		var file_name: String = REGION_SCENES.get(region_id, "grove_01.webp")
		_scene_bg.texture = JungleCharacter.load_sprite_texture("res://assets/sprites/jungle/" + file_name)
	next_activity()


func next_activity() -> void:
	load_activity(Game.next_activity(region_id))


func load_activity(a: Dictionary) -> void:
	activity = a
	misses = 0
	celebrating = false
	overlay.visible = false
	_show_hint(false)
	if board != null:
		board.queue_free()
		board = null
	if a.is_empty():
		bubble_label.text = "You've practised everything here for now! Let's visit another place."
		done_button.visible = false
		guide.set_phase("celebrating")
		back_button.grab_focus.call_deferred()
		return
	var served := _served_now()
	# The animal of the place being played; a warm-up question is asked by the animal whose board it is.
	var place := Story.region_by_type(a) if served.get("kind") == "warmup" or region_id == "" else region_id
	guide.setup(place)
	done_button.visible = true
	done_button.disabled = false
	bubble_label.text = Story.ask(a)
	_show_steps(served)
	guide.set_phase("awaitingAttempt")
	board = make_board(a)
	board.picked.connect(func(_p): guide.react_pickup())
	board.landed.connect(func(_p, _s): guide.react_drop(true))
	board.went_home.connect(func(_p): guide.react_drop(false))
	board_holder.add_child(board)
	_fit_board()
	_focus_first.call_deferred()


static func make_board(a: Dictionary) -> Board:
	match a.type:
		"ten_frame_build", "make_ten":
			return TenFrameBoard.new().setup(a)
		"number_line_jump":
			return NumberLineBoard.new().setup(a)
		"base_ten_compose":
			return BaseTenBoard.new().setup(a)
		"balance_equation":
			return BalanceBoard.new().setup(a)
		"compare_quantity":
			return CompareBoard.new().setup(a)
		_:
			return FactBoard.new().setup(a)


var hint_shown := false


func _show_hint(on: bool) -> void:
	hint_shown = on
	hint_panel.modulate = Color(1, 1, 1, 1 if on else 0)
	if not on and hint_label != null:
		hint_label.text = ""


## Safety net: if focus is ever lost (a focused piece was freed), the next
## Tab / arrow / Enter puts it back on the board.
func _unhandled_input(event: InputEvent) -> void:
	if get_viewport().gui_get_focus_owner() != null:
		return
	if event.is_action_pressed("ui_focus_next") or event.is_action_pressed("ui_accept") \
			or event.is_action_pressed("ui_left") or event.is_action_pressed("ui_right") \
			or event.is_action_pressed("ui_up") or event.is_action_pressed("ui_down"):
		get_viewport().set_input_as_handled()
		_focus_first()
		if get_viewport().gui_get_focus_owner() == null:
			back_button.grab_focus()


func _focus_first() -> void:
	if board == null:
		return
	for c in board.get_children():
		if c is Button and c.focus_mode != Control.FOCUS_NONE and c.visible:
			c.grab_focus()
			return


func _fit_board() -> void:
	if board == null or board_holder.size.x <= 0:
		return
	var ds := board.design_size + Vector2(40, 60)
	var k := minf(board_holder.size.x / ds.x, board_holder.size.y / ds.y)
	k = minf(k, 1.6)  # no floor: on a small screen the board shrinks to its holder and never runs under Done
	board.scale = Vector2(k, k)
	board.position = (board_holder.size - board.design_size * k) / 2.0 + Vector2(0, 20 * k)


## What the rules served for the question on the board ({} when it was loaded by hand).
func _served_now() -> Dictionary:
	var served := Game.served()
	return served if not served.is_empty() and served.get("item", {}).get("id") == activity.get("id") else {}


func submit() -> void:
	if board == null or celebrating:
		return
	var ans = board.answer()
	if _served_now().get("kind") == "warmup":
		_warmup_answer(Story.grade(activity, ans))
	elif Story.grade(activity, ans):
		celebrate()
	else:
		misses += 1
		if misses == 1 and Game.book != null:  # a first-try miss: the offer after misses on two different questions
			offers.show_offer(Game.book.steps.offer_on_miss(activity, Game.book.steps.cpa(activity)))
		hint_label.text = _miss_hint(ans) if offers.line == "" else "%s %s" % [_miss_hint(ans), offers.line]
		_show_hint(true)
		guide.set_phase("hinting")
		_nudge_board()


## The hint after a miss (MissRules.ladder_step): a nudge; on the second miss a different, similar question
## worked step by step (then the child goes back to their own); after that the narrowed hint.
func _miss_hint(ans) -> String:
	if MissRules.ladder_step(misses) == "worked":
		var twin := Content.near_twin(activity)
		if not twin.is_empty():
			return "%s %s %s" % [Worked.LEAD, Story.ask(twin), Worked.steps(twin)]
	return Story.hint(activity, ans, misses)


var warmup_answers := 0


## A warm-up answer: never right or wrong, the same thank-you either way, straight on to the next question.
func _warmup_answer(correct: bool) -> void:
	Game.record(activity, correct)
	var thanks := WarmupRun.ack(warmup_answers)
	warmup_answers += 1
	next_activity()
	if hint_label.text == "":
		hint_label.text = thanks
		_show_hint(true)


func _nudge_board() -> void:
	if not Game.motion_allowed():
		return
	var x := board.position.x
	var t := create_tween()
	for d in [-12.0, 10.0, -6.0, 0.0]:
		t.tween_property(board, "position:x", x + d, 0.06)


func celebrate() -> void:
	celebrating = true
	_show_hint(false)
	board.set_interactive(false)
	done_button.disabled = true
	guide.set_phase("celebrating")
	var first_try := misses == 0
	praise_title.text = "Yes! You did it." if first_try else "You worked it out!"
	praise_label.text = Story.praise(activity, first_try)
	var newly := Game.record(activity, first_try)
	reward_label.text = ""
	if not newly.is_empty():
		var names := newly.map(func(s): return UiTheme.WONDERLINGS.get(s, s))
		reward_label.text = "You found a new Wonderling: %s!" % ", ".join(names)
	overlay.visible = true
	praise_label.custom_minimum_size.x = minf(560.0, maxf(220.0, size.x - 120.0))  # the praise wraps on a narrow screen
	overlay.reset_size()
	overlay.position = Vector2((size.x - overlay.size.x) / 2.0, clampf(size.y * 0.22, 8.0, maxf(8.0, size.y - overlay.size.y - 8.0)))
	continue_button.grab_focus()
	if Game.celebration_allowed():
		board.dance()
		confetti[0].position = Vector2(size.x * 0.22, size.y * 0.95)
		confetti[1].position = Vector2(size.x * 0.78, size.y * 0.95)
		for p in confetti:
			p.restart()
			p.emitting = true
		overlay.scale = Vector2(0.6, 0.6)
		overlay.pivot_offset = overlay.size / 2.0
		create_tween().tween_property(overlay, "scale", Vector2.ONE, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	_beat_timer.start(CELEBRATE_CALM_S if (Game.calm_mode or Game.reduced_motion) else CELEBRATE_S + 1.2)


func advance() -> void:
	if not celebrating:
		return
	_beat_timer.stop()
	next_activity()


## What the rules add before the first try (step 3; PlayOffers.before_try): worked example, thinking line, round.
func _show_steps(served: Dictionary) -> void:
	hint_label.text = offers.before_try(served, Game.book.steps if Game.book != null else null)
	_show_hint(hint_label.text != "")
