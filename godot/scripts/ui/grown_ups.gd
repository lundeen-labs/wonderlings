class_name GrownUps
extends Control
## Grown-ups area, behind a parental question a pre-reader can't answer (a × b).
## Settings: reduce motion, calm mode, unlock every place (for the child playing now), and the
## children: add a child, switch child. Everything stays on this device.

signal closed
signal switch_requested

var _a := 0
var _b := 0
var gate: VBoxContainer
var panel: VBoxContainer
var answer_box: LineEdit
var gate_msg: Label


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = UiTheme.BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 18)
	center.add_child(stack)

	gate = VBoxContainer.new()
	gate.add_theme_constant_override("separation", 14)
	stack.add_child(gate)
	_a = Game.rng.randi_range(6, 9)
	_b = Game.rng.randi_range(6, 9)
	var q := Label.new()
	q.text = "Grown-ups only: what is %d × %d?" % [_a, _b]
	gate.add_child(q)
	answer_box = LineEdit.new()
	answer_box.custom_minimum_size = Vector2(240, 60)
	answer_box.set("accessibility_name", "answer")
	answer_box.text_submitted.connect(func(_t): _check())
	gate.add_child(answer_box)
	var go := Button.new()
	go.text = "Open"
	go.pressed.connect(_check)
	gate.add_child(go)
	gate_msg = Label.new()
	gate.add_child(gate_msg)

	panel = VBoxContainer.new()
	panel.visible = false
	panel.add_theme_constant_override("separation", 14)
	stack.add_child(panel)
	var h := Label.new()
	h.text = "Settings"
	h.add_theme_font_size_override("font_size", 44)
	panel.add_child(h)
	_toggle("play_motion", "Play animations (even when device asks for less motion)")
	_toggle("reduced_motion", "Reduce motion (no bouncing or sliding)")
	_toggle("calm_mode", "Calm mode (no confetti, quieter screens)")
	_toggle("bypass_locks", "Unlock every place")
	var kids := Label.new()
	kids.text = "Children: %d on this device" % Game.profiles().size()
	panel.add_child(kids)
	var add := Button.new()
	add.text = "Add a child"
	add.custom_minimum_size = Vector2(280, 64)
	add.pressed.connect(func():
		Game.add_profile()
		kids.text = "Children: %d on this device" % Game.profiles().size())
	panel.add_child(add)
	var switch := Button.new()
	switch.text = "Switch child"
	switch.custom_minimum_size = Vector2(280, 64)
	switch.pressed.connect(func(): switch_requested.emit())
	panel.add_child(switch)

	var back := Button.new()
	back.text = "Back to the map"
	back.custom_minimum_size = Vector2(280, 64)
	back.pressed.connect(func(): closed.emit())
	stack.add_child(back)
	answer_box.grab_focus.call_deferred()


func _toggle(key: String, text: String) -> void:
	var c := CheckButton.new()
	c.text = text
	c.button_pressed = bool(Game.get(key))
	c.toggled.connect(func(on): Game.set_setting(key, on))
	panel.add_child(c)


func _check() -> void:
	if answer_box.text.strip_edges() == str(_a * _b):
		gate.visible = false
		panel.visible = true
		panel.get_child(1).grab_focus()
	else:
		gate_msg.text = "Not quite. Please ask a grown-up."
		answer_box.text = ""
