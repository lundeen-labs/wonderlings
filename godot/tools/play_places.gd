extends Node
## Plays the game and saves what it looks like, so a session can see what it built. Run it with play.sh.
## In every place it opens one question of each kind and plays it with finger.gd, first right to see the cheer, then
## wrong to see the hint. It also opens every land's page. Prints what went wrong (a piece no finger can move, a
## right answer not accepted, a wrong one accepted, a button off the screen) and exits 1 if anything did.
## Options after `--`: --out=<folder> --only=<place or land ids, comma separated> --item=<part of a question's id>
## --tap (every animal of a land, twice, then calm mode) --film (draw every frame)

const Finger := preload("res://tools/finger.gd")
const LANDS_SCRIPT := "res://scripts/world/lands.gd" # joins the game with the moving lands
const SETTLE := 20 # frames for a screen to lay itself out and its entrance to end
const CHEER := 20 # frames into the celebration, when the card and confetti are out
const WATCH := 300 # frames a film stays on each map and land: 10 seconds of its movement
const TAP_STEP := 12 # frames between the three pictures of an answer: its hop is over in about 40
const CALM_SETTLE := 60 # frames for the last hop to end once calm mode is on
const TILE := Vector2i(384, 264)
const TILES_ACROSS := 5
const TILES_A_PAGE := 35 # 1920 x 1848: as big as a picture can be and still be read whole

var tree: SceneTree
var main: Control
var finger: Finger
var out := ""
var only: PackedStringArray = []
var wanted_item := ""
var shots: Array[Dictionary] = []
var problems: Array[String] = []
var tapping := OS.get_cmdline_user_args().has("--tap")
var filming := OS.get_cmdline_user_args().has("--film") # play.sh --movie: every frame is wanted


func _ready() -> void:
	for option in OS.get_cmdline_user_args():
		if option.begins_with("--out="):
			out = option.trim_prefix("--out=")
		elif option.begins_with("--only="):
			only = option.trim_prefix("--only=").split(",", false)
		elif option.begins_with("--item="):
			wanted_item = option.trim_prefix("--item=")
	tree = get_tree()
	finger = Finger.new(tree)
	Game.reset_for_tests() # never touches a real save, and picks the same questions every time
	Game.reduced_motion = false
	Game.bypass_locks = true
	main = (load("res://scenes/main.tscn") as PackedScene).instantiate()
	add_child(main)
	_run.call_deferred()


func _run() -> void:
	var places := Skills.REGIONS.map(func(r: Dictionary) -> String: return r.id)
	var lands: Array = []
	if ResourceLoader.exists(LANDS_SCRIPT):
		lands = load(LANDS_SCRIPT).all().map(func(l: Dictionary) -> String: return l.land_id).filter(
			func(id: String) -> bool: return id != "jungle") # its page is the map
	for id in only:
		if not id in places and not id in lands and id != "map":
			problems.append("there is no place or land called %s. Places: %s. Lands: %s" % [id, ", ".join(places), ", ".join(lands)])
	if _wanted("map"):
		await _see_maps()
	for id: String in places:
		if _wanted(id):
			await _play_place(id)
	for id: String in lands:
		if _wanted(id):
			main.show_land(id)
			await _watch("land_" + id)
			if tapping:
				await _tap_animals(id)
	if not lands.is_empty() and only.is_empty():
		main.show_lands()
		await _see("all_lands")
	if shots.is_empty():
		problems.append("no pictures were taken")
	else:
		await _save_overview()
	for problem in problems:
		printerr("play: " + problem)
	print("play: %d pictures, %d problems, in %s" % [shots.size(), problems.size(), out])
	tree.quit(1 if not problems.is_empty() else 0)


func _wanted(id: String) -> bool:
	return only.is_empty() or id in only


func _see_maps() -> void:
	main.show_map()
	await _watch("map_trail")
	main.current.set_zone("canopy")
	await _watch("map_canopy")


func _play_place(id: String) -> void:
	for question in _one_of_each_kind(id):
		var name := "%s_%s" % [id, _kind(question)]
		main.show_region(id)
		var screen: ActivityScreen = main.current
		await _frames(2)
		screen.load_activity(question)
		await _see(name + "_1_ask")
		var right: Variant = Story.answer_key(question)
		await _answer(screen, right, true, name)
		await _see(name + "_2_answered")
		await finger.touch(screen.done_button)
		if not screen.celebrating:
			problems.append("%s: Done was touched with the right answer (%s) and nothing was celebrated" % [name, question.id])
		await _frames(CHEER)
		await _shoot(name + "_3_cheer")
		screen.load_activity(question)
		await _frames(SETTLE)
		var wrong: Variant = Finger.wrong(screen.board, right)
		await _answer(screen, wrong, false, name)
		await finger.touch(screen.done_button)
		if screen.celebrating or not screen.hint_shown:
			problems.append("%s: Done was touched with a wrong answer (%s for %s) and no hint came" % [name, wrong, question.id])
		await _frames(SETTLE)
		await _shoot(name + "_4_hint")


func _answer(screen: ActivityScreen, value: Variant, dragging: bool, name: String) -> void:
	RenderingServer.render_loop_enabled = filming
	if not await finger.answer(screen.board, value, dragging):
		problems.append("%s: finger.gd doesn't know how to play this board yet" % name)
	elif screen.board.answer() != value:
		problems.append("%s: the pieces were touched for %s and the board holds %s" % [name, value, screen.board.answer()])
	RenderingServer.render_loop_enabled = true


## Taps each animal of the open land twice, like a child who wants to see it again, then once more in calm mode.
func _tap_animals(id: String) -> void:
	var scene: Control = main.current
	for place: Dictionary in scene.land.places:
		var name := "%s_%s" % [id, place.guide_id]
		for turn: String in ["tap", "again"]:
			await finger.touch(scene.stations[place.place_id])
			for step in 3:
				await _frames(TAP_STEP)
				await _shoot("%s_%s_%d" % [name, turn, step + 1])
				_check_hello(scene, place, "%s, %s" % [name, turn])
	Game.calm_mode = true
	await _frames(CALM_SETTLE)
	await finger.touch(scene.stations[scene.land.places[0].place_id])
	await _frames(SETTLE)
	await _shoot(id + "_calm")
	var before: Image = shots[-1].picture
	await _frames(45)
	await RenderingServer.frame_post_draw
	if before.get_data() != tree.root.get_texture().get_image().get_data():
		problems.append("%s: something still moves in calm mode" % id)
	_check_hello(scene, scene.land.places[0], id + ", calm mode")
	Game.calm_mode = false


func _check_hello(scene: Control, place: Dictionary, moment: String) -> void:
	if not scene._hello_card.visible or scene._speaker != place.place_id:
		problems.append("%s: the animal was touched and its hello isn't there" % moment)
		return
	var card: Rect2 = scene._hello_card.get_global_rect()
	for other: Dictionary in scene.land.places:
		for box: Rect2 in scene.boxes_of(other.place_id):
			if box.intersects(card):
				problems.append("%s: the hello card covers %s or its place card" % [moment, other.guide_id])


## The middle question of each kind the place offers, so it is neither the emptiest board nor the fullest. With
## --item, only among the questions whose id holds that text.
func _one_of_each_kind(region_id: String) -> Array:
	var skills: Array = Skills.region(region_id).skills
	var kinds := {}
	for item: Dictionary in Content.all_items():
		if (wanted_item == "" or wanted_item in item.id) and item.skills.any(func(s: String) -> bool: return s in skills):
			kinds.get_or_add(_kind(item), []).append(item)
	if kinds.is_empty():
		problems.append("%s has no questions%s" % [region_id, "" if wanted_item == "" else " with '%s' in their id" % wanted_item])
	return kinds.values().map(func(items: Array) -> Dictionary: return items[items.size() / 2])


## "True or false?" on the seesaw is played with two buttons and no stones, so it counts as a kind of its own.
func _kind(question: Dictionary) -> String:
	return question.type + ("_judge" if question.type == "balance_equation" and Story.is_judge(question) else "")


func _watch(name: String) -> void:
	await _see(name)
	if filming:
		await _frames(WATCH)


func _see(name: String) -> void:
	await _frames(SETTLE)
	await _shoot(name)


func _shoot(name: String) -> void:
	var window := Rect2(Vector2.ZERO, tree.root.get_visible_rect().size)
	for button: Button in main.find_children("*", "Button", true, false):
		if button.is_visible_in_tree() and not button.disabled and not window.grow(1).encloses(button.get_global_rect()):
			problems.append("%s: button '%s' is partly off the screen, at %s" % [name, _called(button), button.get_global_rect()])
	await RenderingServer.frame_post_draw
	var picture := tree.root.get_texture().get_image()
	picture.save_png(out.path_join(name + ".png"))
	shots.append({"name": name, "picture": picture})


func _called(button: Button) -> String:
	return button.text if button.text != "" else String(button.name)


## Lets the game run on. Only frames that are photographed or filmed are drawn: without a graphics card,
## drawing is nearly all the time this takes.
func _frames(count: int) -> void:
	RenderingServer.render_loop_enabled = filming
	for _i in count:
		await tree.process_frame
	RenderingServer.render_loop_enabled = true


## Every picture small and labelled, 35 to a page, so one or two looks cover the whole game.
func _save_overview() -> void:
	for start in range(0, shots.size(), TILES_A_PAGE):
		var page := shots.slice(start, start + TILES_A_PAGE)
		var view := SubViewport.new()
		view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		view.size = Vector2i(TILE.x * TILES_ACROSS, TILE.y * ceili(page.size() / float(TILES_ACROSS)))
		add_child(view)
		for i in page.size():
			_add_tile(view, page[i], Vector2(TILE.x * (i % TILES_ACROSS), TILE.y * (i / TILES_ACROSS)))
		await _frames(2)
		await RenderingServer.frame_post_draw
		view.get_texture().get_image().save_png(out.path_join("overview_%d.png" % (start / TILES_A_PAGE + 1)))
		view.queue_free()


func _add_tile(view: SubViewport, shot: Dictionary, corner: Vector2) -> void:
	var picture := TextureRect.new()
	picture.texture = ImageTexture.create_from_image(shot.picture)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
	picture.position = corner + Vector2(4, 24)
	picture.size = Vector2(TILE) - Vector2(8, 28)
	view.add_child(picture)
	var label := Label.new()
	label.text = shot.name
	label.add_theme_font_size_override("font_size", 14)
	label.add_theme_color_override("font_color", Art.INK)
	label.position = corner + Vector2(6, 2)
	view.add_child(label)
