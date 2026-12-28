extends Node
func img() -> Image:
	await RenderingServer.frame_post_draw
	return get_viewport().get_texture().get_image()
func diff(a: Image, b: Image) -> float:
	var x := a.duplicate(); var y := b.duplicate()
	x.resize(208, 116); y.resize(208, 116)
	var s := 0.0
	for j in 116:
		for i in 208:
			var c: Color = x.get_pixel(i, j); var d: Color = y.get_pixel(i, j)
			s += absf(c.r - d.r) + absf(c.g - d.g) + absf(c.b - d.b)
	return s / (208 * 116 * 3) * 255.0
func _ready() -> void:
	var land := LandMotion.new()
	add_child(land)
	land.size = Vector2(1664, 928)
	print("missing land returns ", land.load_land("nowhere"))
	for id: String in DirAccess.get_directories_at("res://assets/lands"):
		land.still = false
		land.load_land(id)
		var a: Image = await img()
		var t0 := land.time_s
		for k in 12: await get_tree().process_frame
		var b: Image = await img()
		var live := diff(a, b)
		land.still = true
		await get_tree().process_frame
		var c: Image = await img()
		for k in 6: await get_tree().process_frame
		var d: Image = await img()
		# every switch off: everything must rest
		for q: Array in land.loops: land.set_loop(q[0], false)
		var e: Image = await img()
		land.time_s += 1.7
		land._refresh()
		await get_tree().process_frame
		var f: Image = await img()
		for q: Array in land.loops: land.set_loop(q[0], true)
		# clock restart
		land.time_s = 0.0
		land._refresh()
		await get_tree().process_frame
		var g: Image = await img()
		land.time_s = LandMotion.CLOCK_WRAP - 0.0001
		land._refresh()
		await get_tree().process_frame
		var h: Image = await img()
		var u := Time.get_ticks_usec()
		for k in 40:
			land.time_s += 0.05
			for p: Dictionary in land._data["pieces"]:
				land._product(p, "a"); land._sum(p, "dx", 0.0); land._sum(p, "dy", 0.0); land._sum(p, "rot", 0.0); land._sum(p, "sc", 1.0); land._product(p, "sx"); land._product(p, "sy"); land._sum(p, "sk", 0.0)
		print("%-10s live %.2f over %.2fs | held %.3f | all off %.3f | clock restart %.3f | piece sums %.2f ms" % [id, live, land.time_s * 0.0 + (12 / 60.0), diff(c, d), diff(e, f), diff(g, h), (Time.get_ticks_usec() - u) / 40000.0])
	get_tree().quit()
