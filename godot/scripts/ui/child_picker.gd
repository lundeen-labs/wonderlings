class_name ChildPicker
extends Control
## "Who is playing?" when the save holds two or more children (save v2 profiles). One big button per
## child, "Child 1", "Child 2"... (the Godot save holds no names), and nothing about grade, level or
## progress. Choosing one makes it the live profile (Game.switch_profile) and emits `chosen`.

signal chosen(id: String)

var buttons: Array[Button] = []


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
	var h := Label.new()
	h.text = "Who is playing?"
	h.add_theme_font_size_override("font_size", 44)
	stack.add_child(h)
	var n := 0
	for p in Game.profiles():
		n += 1
		var id := str(p.get("id", ""))
		var b := Button.new()
		b.text = "Child %d" % n
		b.custom_minimum_size = Vector2(320, 72)
		b.set("accessibility_name", "Play as child %d" % n)
		b.pressed.connect(func(): pick(id))
		stack.add_child(b)
		buttons.append(b)
	if not buttons.is_empty():
		buttons[0].grab_focus.call_deferred()


## Play as `id` and tell the shell.
func pick(id: String) -> void:
	if Game.switch_profile(id):
		chosen.emit(id)
