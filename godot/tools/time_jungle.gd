extends SceneTree
## Prints the middle frame time of both Jungle maps, in ms. Needs a window (xvfb-run without a screen):
##   godot --path godot --resolution 1280x800 --disable-vsync --script res://tools/time_jungle.gd

const FRAMES := 60


func _initialize() -> void:
	root.get_node("Game").persist = false
	var main: Control = load("res://scenes/main.tscn").instantiate()
	root.add_child(main)
	_run.call_deferred()


func _run() -> void:
	var jungle: Node
	for node in root.find_children("*", "Control", true, false):
		if node.has_method("emit_disturbance"):
			jungle = node
	if jungle == null:
		push_error("time_jungle: the Jungle is not on the screen")
		quit(1)
		return
	for zone: String in ["trail", "canopy"]:
		jungle.set_zone(zone)
		for _i in 10:
			await process_frame
		var spent: Array[float] = []
		for _i in FRAMES:
			var start := Time.get_ticks_usec()
			await process_frame
			spent.append((Time.get_ticks_usec() - start) / 1000.0)
		spent.sort()
		print("%s %.1f ms" % [zone, spent[FRAMES / 2]])
	quit()
