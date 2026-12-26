class_name UiTheme
extends RefCounted
## The app theme, built in code: large type for early readers, big rounded buttons
## (≥ 64 px tall), Okabe-Ito blue for the primary action (white text 5.1:1), a dark
## focus ring that is visible on every background, never red/green for meaning.

const BG := Color("#fbf9f4")
const INK := Color("#1c1a17")
const PRIMARY := Color("#0072B2")
const PRIMARY_DARK := Color("#00456b")
const BUBBLE := Color("#fffbea")
const BUBBLE_EDGE := Color("#f2c94c")
## Wonderling earned per mastered skill (web: rewards/catalog.ts).
const WONDERLINGS := {
	"number_sense.count": "Tally", "number_sense.cardinality": "Howmany",
	"number_sense.compare": "Moreless", "fluency.make_ten": "Tenny",
	"fluency.add_within_20": "Sumo", "place_value.teen": "Teenie",
	"place_value.two_digit": "Rodney", "equality.relation": "Equa",
}


static func box(fill: Color, edge: Color, radius := 18, border := 3, pad := 14) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = fill
	sb.border_color = edge
	sb.set_border_width_all(border)
	sb.set_corner_radius_all(radius)
	sb.set_content_margin_all(pad)
	sb.anti_aliasing = true
	return sb


static func make() -> Theme:
	var t := Theme.new()
	t.default_font_size = 26
	t.set_color("font_color", "Label", INK)
	t.set_color("font_color", "Button", INK)
	t.set_color("font_hover_color", "Button", INK)
	t.set_color("font_pressed_color", "Button", Color.WHITE)
	t.set_color("font_focus_color", "Button", INK)
	t.set_color("font_disabled_color", "Button", Color(INK, 0.5))
	t.set_stylebox("normal", "Button", box(Color.WHITE, Color("#a08a5c"), 16, 3))
	t.set_stylebox("hover", "Button", box(Color("#fff6dc"), Color("#a08a5c"), 16, 3))
	t.set_stylebox("pressed", "Button", box(PRIMARY, PRIMARY_DARK, 16, 3))
	t.set_stylebox("disabled", "Button", box(Color("#f1efe9"), Color("#cfc8b8"), 16, 3))
	var focus := box(Color(0, 0, 0, 0), PRIMARY, 18, 5, 0)
	focus.set_expand_margin_all(4)
	t.set_stylebox("focus", "Button", focus)
	t.set_stylebox("panel", "PanelContainer", box(BUBBLE, BUBBLE_EDGE, 26, 3, 18))
	return t


## The big primary action button (Done / Keep going).
static func primary(b: Button) -> Button:
	b.add_theme_stylebox_override("normal", box(PRIMARY, PRIMARY_DARK, 18, 4))
	b.add_theme_stylebox_override("hover", box(PRIMARY.lightened(0.08), PRIMARY_DARK, 18, 4))
	b.add_theme_stylebox_override("pressed", box(PRIMARY_DARK, PRIMARY_DARK, 18, 4))
	b.add_theme_stylebox_override("disabled", box(PRIMARY.lerp(Color.WHITE, 0.55), PRIMARY_DARK, 18, 4))
	b.add_theme_color_override("font_color", Color.WHITE)
	b.add_theme_color_override("font_hover_color", Color.WHITE)
	b.add_theme_color_override("font_focus_color", Color.WHITE)
	b.add_theme_color_override("font_disabled_color", Color(1, 1, 1, 0.85))
	b.add_theme_font_size_override("font_size", 34)
	b.custom_minimum_size = Vector2(260, 76)
	return b
