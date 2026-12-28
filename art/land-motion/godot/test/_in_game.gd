extends Node
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var j := LivingJungle.new()
	j.size = Vector2(1664, 928)
	add_child(j)
	await get_tree().process_frame
	await get_tree().process_frame
	var land := LandMotion.new()
	j._paint_root.add_child(land)
	j._paint_root.move_child(land, 1)
	var k: float = j._paint_root.size.x / LivingJungle.FULL_W
	land.position = Vector2(LivingJungle.PAD_X, LivingJungle.PAD_Y) * k
	land.size = LandMotion.MAP_SIZE * k
	land.edge_fade = 40.0
	print("in game, jungle loads: ", land.load_land("jungle"), " motion allowed: ", Game.motion_allowed())
	for i in 30: await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(a[0])
	get_tree().quit()
