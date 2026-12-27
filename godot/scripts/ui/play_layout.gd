class_name PlayLayout
extends RefCounted
## How the play screen (ActivityScreen) arranges itself for the window's shape (2026-12-27 fit pass). The project
## stretches a 1280 x 800 canvas and main.gd grows it on a phone (UiTheme.fit_factor), which leaves a canvas as
## small as 366 x 649 upright or 731 x 366 held sideways. One row of back button, animal and a 420-wide bubble over
## the board does not fit those: upright the bubble goes under the row, held sideways the words go in a left column.

## Below this canvas height the screen is "short" (a phone held sideways): words left, board right at full height.
const SHORT_HEIGHT := 600.0
## Below this canvas width the screen is "narrow" (upright): the bubble gets its own row under the back button.
const NARROW_WIDTH := 820.0
## The words column's share of a short screen's width.
const SHORT_WORDS_SHARE := 0.42


## "short", "narrow" or "wide" for a screen of `size` canvas pixels.
static func mode(size: Vector2) -> String:
	if size.y < SHORT_HEIGHT and size.x > size.y:
		return "short"
	if size.x < NARROW_WIDTH:
		return "narrow"
	return "wide"


## Re-parent the screen's parts for `mode`. `parts` holds root (VBox), head (back + animal row), bubble, hint,
## board, done (the Done row), offers, label (the bubble's Label) and guide (the animal's holder).
static func arrange(mode: String, parts: Dictionary) -> void:
	var root: VBoxContainer = parts.root
	for key in ["head", "bubble", "hint", "board", "done", "offers"]:
		var c: Control = parts[key]
		if c.get_parent() != null:
			c.get_parent().remove_child(c)
	for old in root.get_children():  # a previous arrangement's columns
		root.remove_child(old)
		old.queue_free()
	var label: Label = parts.label
	var hint: Control = parts.hint
	var guide: Control = parts.guide
	var bubble: Control = parts.bubble
	(parts.board as Control).size_flags_stretch_ratio = 1.0
	match mode:
		"wide":
			label.custom_minimum_size = Vector2(420, 0)
			label.add_theme_font_size_override("font_size", 34)
			hint.custom_minimum_size = Vector2(0, 66)  # always laid out, so a miss never resizes the board
			guide.custom_minimum_size = Vector2(124, 128)
			parts.head.add_child(bubble)
			for key in ["head", "hint", "board", "done", "offers"]:
				root.add_child(parts[key])
		"narrow":
			label.custom_minimum_size = Vector2(0, 0)
			label.add_theme_font_size_override("font_size", 30)
			hint.custom_minimum_size = Vector2(0, 66)
			guide.custom_minimum_size = Vector2(124, 128)
			for key in ["head", "bubble", "hint", "board", "done", "offers"]:
				root.add_child(parts[key])
		_:
			label.custom_minimum_size = Vector2(0, 0)
			label.add_theme_font_size_override("font_size", 28)
			hint.custom_minimum_size = Vector2(0, 0)  # in the words column: the board does not move when it shows
			guide.custom_minimum_size = Vector2(124, 128)
			var split := HBoxContainer.new()
			split.size_flags_vertical = Control.SIZE_EXPAND_FILL
			split.add_theme_constant_override("separation", 16)
			root.add_child(split)
			var words := VBoxContainer.new()
			words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			words.size_flags_stretch_ratio = SHORT_WORDS_SHARE
			words.add_theme_constant_override("separation", 10)
			split.add_child(words)
			words.add_child(parts.head)
			# The bubble and the hint scroll inside the column when a long line meets a short screen; Done never moves.
			var scroll := ScrollContainer.new()
			scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
			scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
			words.add_child(scroll)
			var said := VBoxContainer.new()
			said.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			said.add_theme_constant_override("separation", 8)
			scroll.add_child(said)
			said.add_child(bubble)
			said.add_child(hint)
			var play := VBoxContainer.new()
			play.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			play.size_flags_stretch_ratio = 1.0 - SHORT_WORDS_SHARE
			play.add_theme_constant_override("separation", 8)
			split.add_child(play)
			for key in ["board", "done", "offers"]:
				play.add_child(parts[key])
