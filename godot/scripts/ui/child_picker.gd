class_name ChildPicker
extends Control
## "Who is playing?" when the save holds two or more children (save v2 profiles). One big button per
## child with the child's name, or "Child 1", "Child 2"... until a grown-up names them (ChildName), and
## nothing about grade, level or progress. Choosing one makes it the live profile (Game.switch_profile)
## and emits `chosen`. The list scrolls when it is taller than the window, and its buttons grow on a phone
## (UiTheme.tap_scale) so each stays at least 56 CSS pixels.

signal chosen(id: String)

var buttons: Array[Button] = []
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
	var center := CenterContainer.new()
	center.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	center.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.add_child(center)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", roundi(18 * k))
	center.add_child(stack)
	var h := Label.new()
	h.text = "Who is playing?"
	h.add_theme_font_size_override("font_size", roundi(44 * k))
	stack.add_child(h)
	var n := 0
	for p in Game.profiles():
		var id := str(p.get("id", ""))
		var label := ChildName.label(p, n)
		n += 1
		var b := Button.new()
		b.text = label
		b.custom_minimum_size = Vector2(320, 72) * k
		b.set("accessibility_name", "Play as %s" % label)
		b.pressed.connect(func(): pick(id))
		stack.add_child(b)
		buttons.append(b)
	if not buttons.is_empty():
		buttons[0].grab_focus.call_deferred()


## Play as `id` and tell the shell.
func pick(id: String) -> void:
	if Game.switch_profile(id):
		chosen.emit(id)
