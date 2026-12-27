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


## How much a screen's buttons and type grow so every target stays at least 56 CSS pixels on this window
## (Tyler's fit sizes: phone upright and sideways, tablet, desktop). The project stretches a 1280 x 800 canvas
## (`canvas_items`, `expand`), so on a phone a 64 px button can shrink to 20-30 CSS px; the factor puts it back.
## 1 on a desktop or tablet window, never below 1. `css_width` is the window's width in CSS pixels (tests pass it).
static func tap_scale(logical_width: float, css_width: float) -> float:
	if css_width <= 0.0 or logical_width <= 0.0:
		return 1.0
	return maxf(1.0, MIN_TAP * (logical_width / css_width) / BUTTON_HEIGHT)


## `tap_scale` for the window a control is shown in: its logical width, and the window's width in CSS pixels
## (physical pixels over the screen's scale; on a phone, its density over 160 dpi).
static func tap_scale_for(c: Control) -> float:
	var win := DisplayServer.window_get_size()
	var dpr := DisplayServer.screen_get_scale()
	if OS.has_feature("mobile") and dpr <= 1.0:
		dpr = maxf(1.0, DisplayServer.screen_get_dpi() / 160.0)
	return tap_scale(c.get_viewport_rect().size.x, float(win.x) / maxf(dpr, 1.0))


## The whole window's grow factor (`Window.content_scale_factor`): the project stretches a 1280 x 800 canvas, so on
## a phone or an upright tablet every button, piece and word shrinks with it (a 64 px button to 20-50 CSS px). The
## factor makes the shipped stretch scale at least MIN_TAP / BUTTON_HEIGHT CSS pixels per canvas pixel, so the
## smallest button stays at least 56 CSS px, and the screens lay out on the smaller canvas this leaves. 1 where the
## shipped stretch is already big enough (desktop, a tablet held sideways). `window_px` in physical pixels, `dpr` the
## screen's CSS-pixel ratio (tests pass both).
static func fit_factor(window_px: Vector2, dpr: float) -> float:
	if window_px.x <= 0.0 or window_px.y <= 0.0:
		return 1.0
	var stretch := minf(window_px.x / 1280.0, window_px.y / 800.0) / maxf(dpr, 1.0)  # CSS px per canvas px
	return maxf(1.0, (MIN_TAP / BUTTON_HEIGHT) / stretch)


## The screen's CSS-pixel ratio: its scale, or on a phone its density over 160 dpi.
static func screen_dpr() -> float:
	var dpr := DisplayServer.screen_get_scale()
	if OS.has_feature("mobile") and dpr <= 1.0:
		dpr = maxf(1.0, DisplayServer.screen_get_dpi() / 160.0)
	return maxf(dpr, 1.0)


## The smallest tap target, in CSS pixels, and the theme's button height it is checked against.
const MIN_TAP := 56.0
const BUTTON_HEIGHT := 64.0


## The app theme; `k` (from `tap_scale`) grows the type and the padding together.
static func make(k := 1.0) -> Theme:
	var t := Theme.new()
	t.default_font_size = roundi(26 * k)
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
	t.set_stylebox("normal", "LineEdit", box(Color.WHITE, Color("#a08a5c"), 12, 3, roundi(10 * k)))
	t.set_stylebox("focus", "LineEdit", focus)
	t.set_color("font_color", "LineEdit", INK)
	t.set_color("caret_color", "LineEdit", INK)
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
