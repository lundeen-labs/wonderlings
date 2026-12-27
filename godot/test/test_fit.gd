extends GutTest
## The fit pass (2026-12-27): at every size Tyler named the window grows so a 64 px button is at least 56 CSS px,
## and the play screen and lands page pick the arrangement their canvas has room for.

const SIZES := [Vector2(390, 844), Vector2(320, 568), Vector2(844, 390), Vector2(667, 375), Vector2(640, 320), Vector2(820, 1180), Vector2(1180, 820), Vector2(1440, 900)]


## The canvas a window of `win` CSS px shows once the factor is applied (stretch canvas_items, aspect expand).
func _canvas(win: Vector2) -> Vector2:
	var stretch := minf(win.x / 1280.0, win.y / 800.0) * UiTheme.fit_factor(win, 1.0)
	return win / stretch


func test_every_size_keeps_a_button_at_56_css_px() -> void:
	for win: Vector2 in SIZES:
		var css_per_px := minf(win.x / 1280.0, win.y / 800.0) * UiTheme.fit_factor(win, 1.0)
		assert_gte(UiTheme.BUTTON_HEIGHT * css_per_px, 55.9, "button height at %s" % win)


func test_desktop_and_sideways_tablet_are_unchanged() -> void:
	assert_eq(UiTheme.fit_factor(Vector2(1440, 900), 1.0), 1.0)
	assert_eq(UiTheme.fit_factor(Vector2(1180, 820), 1.0), 1.0)


func test_a_dense_phone_screen_counts_css_pixels() -> void:
	# 1170 x 2532 physical at 3x is a 390 x 844 CSS phone: the same factor times the density.
	var css := UiTheme.fit_factor(Vector2(390, 844), 1.0)
	assert_almost_eq(UiTheme.fit_factor(Vector2(1170, 2532), 3.0), css, 0.01)


func test_play_layout_per_size() -> void:
	var want := {"390x844": "narrow", "320x568": "narrow", "844x390": "short", "667x375": "short", "640x320": "short", "820x1180": "wide", "1180x820": "wide", "1440x900": "wide"}
	for win: Vector2 in SIZES:
		assert_eq(PlayLayout.mode(_canvas(win)), want["%dx%d" % [win.x, win.y]], "play layout at %s" % win)


func test_lands_page_columns_fit_the_canvas() -> void:
	for win: Vector2 in SIZES:
		var c := _canvas(win)
		var cols := LandsPage.columns_for(c)
		assert_gte((c.x - 40.0 - (cols - 1) * LandsPage.GAP) / cols, UiTheme.BUTTON_HEIGHT, "card width at %s" % win)  # at least a button wide
