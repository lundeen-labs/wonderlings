extends Node
# args after --: out dir, times (comma), lands...
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var land := LandMotion.new()
	add_child(land)
	land.size = Vector2(1664, 928)
	land.still = true
	for i in range(2, a.size()):
		var ok := land.load_land(a[i])
		print(a[i], " loaded ", ok, " loops ", land.loops.size())
		for t: String in a[1].split(","):
			land.time_s = float(t)
			land._refresh()
			await get_tree().process_frame
			await RenderingServer.frame_post_draw
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("%s/%s_%s.png" % [a[0], a[i], t])
	get_tree().quit()
