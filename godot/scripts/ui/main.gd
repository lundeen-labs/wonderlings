extends Control
## App shell: home (world map) → a region's play session → back; home → grown-ups;
## home → all lands → one land.
## Optional automation for verification: `-- --autoplay=<region> --shot=<path>`
## plays one item by tapping and saves screenshots (used by tools/verify.sh).
## `-- --lands --shot=<path>` saves a picture of the lands page and of every land.
## `-- --profiles --shot=<path>` saves the child picker and the grown-ups' children steps (fit checks).
## `-- --boards --shot=<path>` saves every board kind, then the same board after a miss (fit checks).

var current: Control


func _ready() -> void:
	theme = UiTheme.make()
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_fit_window()
	get_tree().root.size_changed.connect(_fit_window)
	var args := _user_args()
	if Game.profiles().size() > 1 and not args.has("autoplay") and not args.has("lands") and not args.has("profiles") and not args.has("boards"):
		show_picker()
	else:
		show_map()
	if args.has("autoplay"):
		_autoplay(args.get("autoplay"), args.get("shot", "user://shot"))
	elif args.has("lands"):
		_tour_lands(args.get("shot", "user://shot"))
	elif args.has("profiles"):
		_tour_profiles(args.get("shot", "user://shot"))
	elif args.has("boards"):
		_tour_boards(args.get("shot", "user://shot"))


## Grow the whole window on a phone or an upright tablet so no button falls under 56 CSS px (UiTheme.fit_factor).
func _fit_window() -> void:
	var w := get_window()
	var k := UiTheme.fit_factor(Vector2(DisplayServer.window_get_size()), UiTheme.screen_dpr())
	if not is_equal_approx(w.content_scale_factor, k):
		w.content_scale_factor = k


func _swap(next: Control) -> void:
	if current != null:
		current.queue_free()
	current = next
	add_child(next)


func show_map() -> void:
	var m := WorldMap.new()
	m.region_chosen.connect(show_region)
	m.grown_ups_requested.connect(show_grown_ups)
	m.lands_requested.connect(show_lands)
	_swap(m)
	m.focus_first.call_deferred()


func show_region(id: String) -> void:
	var s := ActivityScreen.new()
	s.exit_requested.connect(show_map)
	_swap(s)
	s.start(id)


func show_lands() -> void:
	var p := LandsPage.new()
	p.land_chosen.connect(show_land)
	_swap(p)
	p.focus_first.call_deferred()


## The Jungle has its own playable map; every other land opens as a LandScene.
func show_land(id: String) -> void:
	if id == "jungle":
		show_map()
		return
	var l := LandScene.new().setup(id)
	l.back_requested.connect(show_lands)
	l.land_requested.connect(show_land)
	_swap(l)
	l.focus_first.call_deferred()


func show_grown_ups() -> void:
	var g := GrownUps.new()
	g.closed.connect(show_map)
	g.switch_requested.connect(show_picker)
	_swap(g)


## "Who is playing?": shown at launch with two or more children, and from the grown-ups' area.
func show_picker() -> void:
	var p := ChildPicker.new()
	p.chosen.connect(func(_id): show_map())
	_swap(p)


func _user_args() -> Dictionary:
	var out := {}
	for a in OS.get_cmdline_user_args():
		var kv: PackedStringArray = a.trim_prefix("--").split("=", true, 1)
		out[kv[0]] = kv[1] if kv.size() > 1 else ""
	return out


## Verification driver: trail map shot → canopy shot → region → place the right
## number of pieces by tapping → shot → Done → celebration shot → miss → hint shot.
func _autoplay(region: String, shot: String) -> void:
	Game.persist = false
	Game.reduced_motion = false
	Game.play_motion = true
	if region != "number_meadow":
		Game.bypass_locks = true
	SaveFile.profile_table(Game.active_profile(), "warmup_done")["math"] = true  # the shots show play, not the warm-up
	await _frames(20)
	await _shot(shot + "_map.png")
	if current is WorldMap:
		(current as WorldMap).set_zone("canopy")
		await _frames(25)
		await _shot(shot + "_canopy.png")
		(current as WorldMap).set_zone("trail")
		await _frames(15)
	show_region(region)
	await _frames(20)
	var screen := current as ActivityScreen
	var key = Story.answer_key(screen.activity)
	_solve(screen, key)
	await _frames(30)
	await _shot(shot + "_board.png")
	screen.submit()
	await _frames(30)
	await _shot(shot + "_celebrate.png")
	screen.advance()
	await _frames(20)
	screen.submit()  # empty / wrong on purpose
	await _frames(20)
	await _shot(shot + "_hint.png")
	get_tree().quit()


## Verification driver: the lands page, then every land with its animals.
func _tour_lands(shot: String) -> void:
	Game.persist = false
	Game.reduced_motion = false
	Game.play_motion = true
	show_lands()
	await _frames(10)
	await _shot(shot + "_all.png")
	for land: Dictionary in Lands.all():
		show_land(land.land_id)
		await _frames(30)
		await _shot("%s_%s.png" % [shot, land.land_id])
	get_tree().quit()


## Verification driver: two children in memory (Mia plays without a grade, one unnamed), the picker, then
## the grown-ups' area with its grade question, scrolled to the end, and the add-a-child name and grade steps.
func _tour_profiles(shot: String) -> void:
	Game.persist = false
	Game.reset_for_tests()
	Game.mastery = {"number_sense.count": 0.8}
	Game.set_child_name("child-1", "Mia")
	Game.add_profile("2")
	show_picker()
	await _frames(10)
	await _shot(shot + "_picker.png")
	show_grown_ups()
	var g := current as GrownUps
	g.answer_box.text = str(g._a * g._b)
	g._check()
	await _frames(10)
	await _shot(shot + "_grownups_top.png")
	var scroll := g.get_child(1) as ScrollContainer
	scroll.scroll_vertical = 100000
	await _frames(10)
	await _shot(shot + "_grownups_end.png")
	g.children.ask_name("")
	g.children.name_box.text = "Mia2"
	g.children.submit_name()
	await _frames(5)
	scroll.ensure_control_visible(g.children.name_row)
	await _frames(10)
	await _shot(shot + "_name_step.png")
	g.children.name_box.text = "Ana"
	g.children.submit_name()
	await _frames(5)
	scroll.ensure_control_visible(g.children.grade_row)
	await _frames(10)
	await _shot(shot + "_grade_step.png")
	get_tree().quit()


## Verification driver: one item of every board kind, as served in its place, then the same item after a miss.
func _tour_boards(shot: String) -> void:
	Game.persist = false
	Game.bypass_locks = true
	SaveFile.profile_table(Game.active_profile(), "warmup_done")["math"] = true
	var firsts := {}
	for item: Dictionary in Content.all_items():
		if not firsts.has(item.type):
			firsts[item.type] = item
	for kind: String in firsts:
		show_region(Story.region_by_type(firsts[kind]))
		var screen := current as ActivityScreen
		screen.load_activity(firsts[kind])
		await _frames(20)
		await _shot("%s_%s.png" % [shot, kind])
		screen.submit()  # empty / wrong on purpose: the hint bubble
		await _frames(20)
		await _shot("%s_%s_hint.png" % [shot, kind])
	get_tree().quit()


func _solve(screen: ActivityScreen, key) -> void:
	var b := screen.board
	match screen.activity.type:
		"ten_frame_build", "make_ten", "balance_equation":
			var n := int(key)
			for p in b.pieces:
				if n <= 0:
					break
				if not p.locked and p.slot == null:
					b.tap(p)
					n -= 1
		"number_line_jump":
			(b as NumberLineBoard).hop_to(int(key))
		"base_ten_compose":
			var bt := b as BaseTenBoard
			var tens := int(key) / 10
			var ones := int(key) % 10
			for p in bt.pieces.duplicate():
				if p.kind == "rod" and tens > 0 and p.slot == null:
					bt.tap(p)
					tens -= 1
			for p in bt.pieces.duplicate():
				if p.kind == "unit" and ones > 0 and p.slot == null:
					bt.tap(p)
					ones -= 1
		"compare_quantity":
			(b as CompareBoard).select(str(key))
		_:
			for ch in str(key):
				(b as FactBoard).press(ch)


func _frames(n: int) -> void:
	for i in n:
		await get_tree().process_frame


func _shot(path: String) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	if img != null:
		img.save_png(path)
