extends SceneTree
## Small pictures of the 14 lands for the "All lands" page, taken from the moving maps themselves, so
## the windmill has its sails and the canyon its gears. Run it after a land's files change, then import:
##   godot --path godot --resolution 1536x856 --script res://tools/land_thumbs.gd   (xvfb-run without a screen)

const SIZE := Vector2i(384, 214)
## Four times the size it is saved at, so the shrunk picture is clean.
const DRAWN := Vector2(1536.0, 856.0)
const AT_S := 7.0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var view := SubViewport.new()
	view.size = Vector2i(DRAWN)
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	root.add_child(view)
	var land := LandMotion.new()
	view.add_child(land)
	land.size = DRAWN
	land.time_s = AT_S
	for one: Dictionary in Lands.all():
		if not land.load_land(one.land_id):
			quit(1)
			return
		for _i in 3:
			await process_frame
		var picture := view.get_texture().get_image()
		picture.convert(Image.FORMAT_RGB8)
		picture.resize(SIZE.x, SIZE.y, Image.INTERPOLATE_LANCZOS)
		picture.save_webp(LandMotion.LAND_DIR + one.land_id + "/thumb.webp", true, 0.88)
		print(one.land_id)
	quit()
