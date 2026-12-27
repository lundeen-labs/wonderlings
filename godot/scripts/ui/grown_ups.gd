class_name GrownUps
extends Control
## Grown-ups area, behind a parental question a pre-reader can't answer (a × b).
## First the children (ChildrenPanel), then the settings: reduce motion, calm mode, unlock every place (for
## the child playing now). The children: each child by name, change a name, add a child (name, then grade; nothing is
## added until a grade is picked), the one-time grade question, switch child. Everything stays on this
## device. The page scrolls when it is taller than the window, and grows its buttons on a phone
## (UiTheme.tap_scale) so every target stays at least 56 CSS pixels.

signal closed
signal switch_requested

var _a := 0
var _b := 0
var gate: VBoxContainer
var panel: VBoxContainer
var answer_box: LineEdit
var gate_msg: Label
var children: ChildrenPanel
var stack: VBoxContainer  # the page's column, as wide as the window allows up to a reading width
## The grow factor for this window (UiTheme.tap_scale_for); tests may set it before adding the screen.
var k := 0.0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if k <= 0.0:
		k = UiTheme.tap_scale_for(self)
	theme = UiTheme.make(k)
	var bg := ColorRect.new()
	bg.color = UiTheme.BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var scroll := ScrollContainer.new()
	scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(scroll)
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, roundi(24 * k))
	scroll.add_child(margin)
	stack = VBoxContainer.new()
	stack.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	resized.connect(_fit)
	stack.add_theme_constant_override("separation", roundi(18 * k))
	margin.add_child(stack)

	gate = VBoxContainer.new()
	gate.add_theme_constant_override("separation", roundi(14 * k))
	stack.add_child(gate)
	_a = Game.rng.randi_range(6, 9)
	_b = Game.rng.randi_range(6, 9)
	var q := Label.new()
	q.text = "Grown-ups only: what is %d × %d?" % [_a, _b]
	gate.add_child(q)
	answer_box = LineEdit.new()
	answer_box.custom_minimum_size = Vector2(240, 64) * k
	answer_box.set("accessibility_name", "answer")
	answer_box.text_submitted.connect(func(_t): _check())
	gate.add_child(answer_box)
	var go := _button("Open")
	go.pressed.connect(_check)
	gate.add_child(go)
	gate_msg = Label.new()
	gate.add_child(gate_msg)

	panel = VBoxContainer.new()
	panel.visible = false
	panel.add_theme_constant_override("separation", roundi(14 * k))
	stack.add_child(panel)
	children = ChildrenPanel.new()  # first: the one-time grade question is the first thing a grown-up sees
	children.k = k
	panel.add_child(children)
	var switch := _button("Switch child")
	switch.pressed.connect(func(): switch_requested.emit())
	panel.add_child(switch)
	var h := Label.new()
	h.text = "Settings"
	h.add_theme_font_size_override("font_size", roundi(44 * k))
	panel.add_child(h)
	_toggle("play_motion", "Play animations (even when device asks for less motion)")
	_toggle("reduced_motion", "Reduce motion (no bouncing or sliding)")
	_toggle("calm_mode", "Calm mode (no confetti, quieter screens)")
	_toggle("bypass_locks", "Unlock every place")

	var back := _button("Back to the map")
	back.pressed.connect(func(): closed.emit())
	stack.add_child(back)
	answer_box.grab_focus.call_deferred()
	_fit()


## The column's width: the window's width less the margins, at most a comfortable reading width.
func _fit() -> void:
	if stack != null:
		stack.custom_minimum_size.x = minf(900.0 * k, maxf(0.0, size.x - 48.0 * k))


func _button(text: String) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(280, UiTheme.BUTTON_HEIGHT) * k
	return b


func _toggle(key: String, text: String) -> void:
	var c := CheckButton.new()
	c.text = text
	c.custom_minimum_size.y = UiTheme.BUTTON_HEIGHT * k
	c.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	c.custom_minimum_size.x = 300 * k
	c.button_pressed = bool(Game.get(key))
	c.toggled.connect(func(on): Game.set_setting(key, on))
	panel.add_child(c)


func _check() -> void:
	if answer_box.text.strip_edges() == str(_a * _b):
		gate.visible = false
		panel.visible = true
		children.focus_first()
	else:
		gate_msg.text = "Not quite. Please ask a grown-up."
		answer_box.text = ""
