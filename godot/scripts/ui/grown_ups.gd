class_name GrownUps
extends Control
## Grown-ups area, behind a parental question a pre-reader can't answer (a × b).
## Settings: reduce motion, calm mode, unlock every place (for the child playing now), and the
## children: add a child (its grade is asked first, as on the web; nothing is added until one is
## picked), switch child. Everything stays on this device.

signal closed
signal switch_requested

var _a := 0
var _b := 0
var gate: VBoxContainer
var panel: VBoxContainer
var answer_box: LineEdit
var gate_msg: Label
var add_button: Button
var grade_row: HFlowContainer
var kids_label: Label

## The grade choices for a new child, as on the web (profile/grades.ts GRADE_CHOICES): value, label.
const GRADE_CHOICES := [
	["K", "Kindergarten"], ["1", "1st grade"], ["2", "2nd grade"], ["3", "3rd grade"],
	["4", "4th grade"], ["5", "5th grade"], ["not_sure", "Not sure"],
]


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
	kids_label = Label.new()
	kids_label.text = "Children: %d on this device" % Game.profiles().size()
	panel.add_child(kids_label)
	add_button = Button.new()
	add_button.text = "Add a child"
	add_button.custom_minimum_size = Vector2(280, 64)
	add_button.pressed.connect(_ask_grade)
	panel.add_child(add_button)
	_build_grade_row()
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


## The new child's grade question: seven choices and Back, hidden until "Add a child" is pressed.
func _build_grade_row() -> void:
	grade_row = HFlowContainer.new()
	grade_row.visible = false
	var q := Label.new()
	q.text = "Which grade is the new child in?"
	grade_row.add_child(q)
	for choice in GRADE_CHOICES:
		var b := Button.new()
		b.text = choice[1]
		b.custom_minimum_size = Vector2(160, 64)
		var value: String = choice[0]
		b.pressed.connect(func(): add_child_with_grade(value))
		grade_row.add_child(b)
	var back := Button.new()
	back.text = "Back"
	back.custom_minimum_size = Vector2(120, 64)
	back.pressed.connect(func():
		grade_row.visible = false
		add_button.visible = true
		add_button.grab_focus())
	grade_row.add_child(back)
	panel.add_child(grade_row)


func _ask_grade() -> void:
	add_button.visible = false
	grade_row.visible = true
	grade_row.get_child(1).grab_focus()


## Add the child with the grade picked (a stray tap on "Add a child" alone adds nobody).
func add_child_with_grade(grade: String) -> String:
	var id := Game.add_profile(grade)
	kids_label.text = "Children: %d on this device" % Game.profiles().size()
	grade_row.visible = false
	add_button.visible = true
	return id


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
