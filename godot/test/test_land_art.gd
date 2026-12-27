extends GutTest
## The pictures behind the moving lands: nothing that was taken out of a painting comes back, nothing
## else in it is smudged, plants never tear, water drags nothing along, the sky has no holes, no moving
## picture is drawn by code, and every animal stands on ground.
## `scripts/sprites/godot_land_layers.py --note` writes `data/holes/`; `data/solid_ground.json` is by hand.

const LANDS_DIR := "res://assets/lands/%s/"
const SIZE := Vector2i(1664, 928)
## Map pixels from the middle of an animal's shadow to its ends.
const SHADOW := Vector2(38.0, 7.0)
## As `STRETCH` in `godot_land_layers.py`, with room for coarser steps here.
const STRETCH := Vector2(0.4, 1.8)


func _ids() -> Array:
	return Lands.all().map(func(land: Dictionary) -> String: return land.land_id) + ["canopy"]


func _bytes(image: Image, width := SIZE.x, height := SIZE.y) -> PackedByteArray:
	image.convert(Image.FORMAT_RGB8)
	assert_eq(image.get_size(), Vector2i(width, height))
	return image.get_data()


## The untouched painting, from the web app's folder beside the game.
func _painting(id: String) -> PackedByteArray:
	var root := ProjectSettings.globalize_path("res://").path_join("../public/sprites/")
	if id in ["jungle", "canopy"]:
		var name := "landscape" if id == "jungle" else "canopy"
		var wide := Image.load_from_file(root + "jungle/map_%s_wide.webp" % name)
		return _bytes(wide.get_region(Rect2i(Vector2i(576, 144), SIZE)))
	return _bytes(Image.load_from_file(root + "lands/%s/map.webp" % id))


func _file(id: String, name: String) -> Image:
	return Image.load_from_file(ProjectSettings.globalize_path(LANDS_DIR % id + name))


static func _apart(a: PackedByteArray, b: PackedByteArray, i: int) -> int:
	return maxi(maxi(absi(a[i] - b[i]), absi(a[i + 1] - b[i + 1])), absi(a[i + 2] - b[i + 2]))


## How many pixels of a moving thing are back in the painting behind it, in the worst 32 x 32 square,
## and how many places changed that nobody meant to change.
static func faults(plate: PackedByteArray, painting: PackedByteArray, holes: PackedByteArray) -> Array:
	var back := {}
	var smudged := {}
	for p in range(0, holes.size() / 3):
		var kind := holes[p * 3]
		if kind == 128 or (kind == 0 and p % 3 != 0):
			continue
		var apart := _apart(plate, painting, p * 3)
		var count: Dictionary = back if kind == 255 else smudged
		if (kind == 255 and apart < 16) or (kind == 0 and apart > 48):
			var square := (p / SIZE.x / 32) * 100 + p % SIZE.x / 32
			count[square] = count.get(square, 0) + 1
	return [0 if back.is_empty() else back.values().max(), 0 if smudged.is_empty() else smudged.values().max()]


func test_nothing_taken_out_is_back_and_nothing_else_changed() -> void:
	for id: String in _ids():
		var holes := _bytes(Image.load_from_file(ProjectSettings.globalize_path("res://test/data/holes/%s.png" % id)))
		var found := faults(_bytes(_file(id, "plate.webp")), _painting(id), holes)
		assert_lt(found[0], 6, "%s: a leftover of a moving piece in the painting" % id)
		assert_lt(found[1], 6, "%s: a smudge in the painting" % id)


## The test above has to fail on the fault it is for: one star left in the painting of the space land.
func test_one_star_left_behind_is_found() -> void:
	var painting := _painting("space")
	var plate := _bytes(_file("space", "plate.webp"))
	var holes := _bytes(Image.load_from_file(ProjectSettings.globalize_path("res://test/data/holes/space.png")))
	var star := Rect2i(175, 135, 24, 24) # the left tip of the star at (199, 164)
	for y in range(star.position.y, star.end.y):
		for x in range(star.position.x, star.end.x):
			for c in 3:
				plate[(y * SIZE.x + x) * 3 + c] = painting[(y * SIZE.x + x) * 3 + c]
	assert_gt(faults(plate, painting, holes)[0], 5)


## Where a point of the painting has gone, as `land.gdshader` moves it.
static func bend(sway: PackedByteArray, clock: Array, at: Vector2, t: float) -> Vector2:
	var i := (int(at.y / 2.0) * SIZE.x / 2 + int(at.x / 2.0)) * 3
	var v := (Vector2(sway[i], sway[i + 1]) / 255.0 - Vector2.ONE * 0.50196) * 28.0
	if v.length_squared() < 0.0004:
		return Vector2.ZERO
	var b := sway[i + 2] / 255.0
	if b > 0.497:
		var q := TAU * (fposmod(t / float(clock[3]), 1.0) - (b - 0.5) * 2.04)
		return v * (0.82 * sin(q) + 0.18 * sin(2.0 * q + 1.0))
	var p := TAU * (b * 2.04 + at.x / float(clock[2]))
	var a := TAU * fposmod(t / float(clock[0]), 1.0)
	var c := TAU * fposmod(t / float(clock[1]), 1.0)
	return v * ((0.72 + 0.28 * sin(c - at.x * 0.0045)) * sin(a - p) + 0.22 * sin(2.0 * a + p * 1.7 + at.y * 0.02))


static func tears(sway: PackedByteArray, clock: Array) -> int:
	var bad := 0
	for y in range(6, SIZE.y - 6, 8):
		for x in range(6, SIZE.x - 6, 8):
			var i := (y / 2 * SIZE.x / 2 + x / 2) * 3
			if absi(sway[i] - 128) + absi(sway[i + 1] - 128) < 12:
				continue
			for k in 5:
				var t := k * 1.37
				var dx := (bend(sway, clock, Vector2(x + 2, y), t) - bend(sway, clock, Vector2(x - 2, y), t)) / 4.0
				var dy := (bend(sway, clock, Vector2(x, y + 2), t) - bend(sway, clock, Vector2(x, y - 2), t)) / 4.0
				var size := (1.0 - dx.x) * (1.0 - dy.y) - dx.y * dy.x
				if size < STRETCH.x or size > STRETCH.y:
					bad += 1
	return bad


func test_plants_and_flags_never_tear_as_they_sway() -> void:
	for id: String in _ids():
		var land: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(LANDS_DIR % id + "land.json"))
		var sway := _bytes(_file(id, "sway.png"), SIZE.x / 2, SIZE.y / 2)
		assert_eq(tears(sway, land.u.sway), 0, id)
	# A stem that bends 8 pixels beside ground that holds still tears, and has to be found
	var torn := PackedByteArray()
	torn.resize(SIZE.x / 2 * SIZE.y / 2 * 3)
	torn.fill(128)
	for y in SIZE.y / 2:
		for x in range(200, 208):
			var i := (y * SIZE.x / 2 + x) * 3
			torn[i] = 201
			torn[i + 2] = 60
	assert_gt(tears(torn, [4.0, 9.0, 400.0, 1.2]), 0)


## Small closed holes in the sky that clouds drift through: a cloud would show them as it passed.
static func sky_holes(wave: PackedByteArray) -> int:
	var w := SIZE.x / 4
	var h := SIZE.y / 4
	var seen := {}
	var found := 0
	for start in w * h:
		if seen.has(start) or wave[((start / w * 2) * w * 2 + start % w * 2) * 3 + 2] > 100:
			continue
		var stack := [start]
		seen[start] = true
		var count := 0
		var edge := false
		while not stack.is_empty():
			var at: int = stack.pop_back()
			var x := at % w
			var y := at / w
			count += 1
			edge = edge or x == 0 or y == 0 or x == w - 1 or y == h - 1
			for step: Vector2i in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
				var next := Vector2i(x, y) + step
				if next.x < 0 or next.y < 0 or next.x >= w or next.y >= h or seen.has(next.y * w + next.x):
					continue
				if wave[(next.y * 2 * w * 2 + next.x * 2) * 3 + 2] <= 100:
					seen[next.y * w + next.x] = true
					stack.append(next.y * w + next.x)
		if count < 40 and not edge:
			found += 1
	return found


func test_the_sky_behind_drifting_clouds_has_no_holes() -> void:
	var checked := 0
	for id: String in _ids():
		var land: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(LANDS_DIR % id + "land.json"))
		var clouds: Array = land.pieces.filter(
			func(p: Dictionary) -> bool: return p.get("clip", 0) == 1 and p.get("loop") == "clouds"
		)
		if clouds.is_empty():
			continue
		checked += 1
		assert_eq(sky_holes(_bytes(_file(id, "wave2.png"), SIZE.x / 2, SIZE.y / 2)), 0, id)
	assert_gt(checked, 0)


## A stem, a bud or a post in the water: a colour that is no water's.
## Pale gold is the sun on the water: wood, reeds and buds are deeper.
static func _stands_in_water(plate: PackedByteArray, at: Vector2i) -> bool:
	var i := (at.y * SIZE.x + at.x) * 3
	if plate[i + 2] > 135 and plate[i + 1] > 160:
		return false
	return plate[i + 1] - plate[i + 2] > 40 or plate[i] - plate[i + 2] > 30


## How many spots of water would draw something that stands in it out with them as they slide.
static func smeared(plate: PackedByteArray, mask: PackedByteArray, wave1: PackedByteArray, wave2: PackedByteArray) -> int:
	var bad := 0
	for y in range(2, SIZE.y - 2, 3):
		for x in range(2, SIZE.x - 2, 3):
			var i := (y * SIZE.x + x) * 3
			if mask[i] + mask[i + 1] < 60:
				continue
			var k := (y / 2 * SIZE.x / 2 + x / 2) * 3
			var slide := (Vector2(wave1[k + 2], wave2[k]) / 255.0 - Vector2.ONE * 0.50196) * 64.0
			for way: float in [-1.0, 0.0, 1.0]:
				var at := Vector2i(Vector2(x, y) + slide * way)
				if Rect2i(Vector2i.ZERO, SIZE).has_point(at) and _stands_in_water(plate, at):
					bad += 1
					break
	return bad


static func _wet(mask: PackedByteArray) -> int:
	var count := 0
	for i in range(0, mask.size(), 27):
		if mask[i] + mask[i + 1] > 60:
			count += 1
	return count


func test_water_moves_without_dragging_what_stands_in_it() -> void:
	var half := SIZE / 2
	for id: String in _ids():
		var land: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(LANDS_DIR % id + "land.json"))
		var mask := _bytes(_file(id, "mask.png"))
		if not land.u.has("flow"):
			assert_lt(_wet(mask), 20, "%s: water with no stream" % id)
			continue
		var plate := _bytes(_file(id, "plate.webp"))
		var wave1 := _bytes(_file(id, "wave1.png"), half.x, half.y)
		var wave2 := _bytes(_file(id, "wave2.png"), half.x, half.y)
		assert_lt(smeared(plate, mask, wave1, wave2), 40, id)
		if id == "jungle": # the same water let loose over the pond's stems has to be found
			for y in range(235, 295):
				for x in range(185, 255):
					mask[(y * SIZE.x + x) * 3] = 255
			assert_gt(smeared(plate, mask, wave1, wave2), 80)


## The speed of a land's open water, away from its banks, in map pixels a second: a spot slides both ways over `flow[0]`.
static func flow_speed(mask: PackedByteArray, wave1: PackedByteArray, wave2: PackedByteArray, seconds: float) -> float:
	var half := SIZE.x / 2
	var speeds := PackedFloat32Array()
	for y in range(0, SIZE.y, 4):
		for x in range(0, SIZE.x, 4):
			if mask[(y * SIZE.x + x) * 3] < 128:
				continue
			var at := (y / 2 * half + x / 2) * 3
			var slide := Vector2(wave1[at + 2] - 128, wave2[at] - 128) / 255.0 * 64.0
			speeds.append(2.0 * slide.length() / seconds)
	speeds.sort()
	return speeds[speeds.size() * 3 / 4]


## Tyler asked for water that really flows: a pond may be slower than a river, but nobody should have to
## look twice to see it move. It ran at 3.4 before.
func test_water_flows_fast_enough_to_see() -> void:
	var half := SIZE / 2
	for id: String in _ids():
		var land: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(LANDS_DIR % id + "land.json"))
		if not land.u.has("flow"):
			continue
		var mask := _bytes(_file(id, "mask.png"))
		var wave1 := _bytes(_file(id, "wave1.png"), half.x, half.y)
		var wave2 := _bytes(_file(id, "wave2.png"), half.x, half.y)
		assert_gt(flow_speed(mask, wave1, wave2, land.u.flow[0]), 9.0, id)
		assert_almost_eq(fposmod(LandMotion.CLOCK_WRAP / land.u.flow[0] + 0.5, 1.0), 0.5, 0.001, "%s: water jumps at the clock's end" % id)


func test_the_canyons_gears_turn_and_never_jump() -> void:
	var land: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(LANDS_DIR % "canyon" + "land.json"))
	assert_eq(land.gears.size(), 8)
	var wheels := _file("canyon", "gears.webp")
	for g: Dictionary in land.gears:
		assert_lt(absf(g.turn), 15.0, "too slow to notice")
		assert_eq(fposmod(LandMotion.CLOCK_WRAP, absf(g.turn)), 0.0, "a gear jumps at the clock's end")
		assert_lte(int(g.tile) + wheels.get_height(), wheels.get_width())
	assert_not_null(_file("canyon", "front.webp"), "the grass, dust and rock in front of them")


## Every small moving picture is cut out of a painting, or is a soft light, mist or speck. Pictures drawn
## by code look stuck on, so a new name here has to be looked at beside the painting first.
const CUT_OUT := [
	"star", "petal", "leaf", "bee", "bf", "blue", "orange", "book", "sail", "hub", "bubble", "sparkle", "cl",
]
const SOFT := [
	"halo", "neb", "spark", "dust", "mote", "pollen", "lamp", "sunny", "mist", "steam", "breath", "wisp", "speck",
	"snow", "rain",
]


func test_every_moving_picture_is_the_painters_or_soft() -> void:
	for id: String in _ids():
		var land: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(LANDS_DIR % id + "land.json"))
		assert_false("Mathling" in land.name, land.name)
		for name: String in land.atlas:
			var known := (CUT_OUT + SOFT).any(func(kind: String) -> bool: return name.begins_with(kind))
			assert_true(known, "%s: nobody has looked at %s" % [id, name])


static func stands(feet: Vector2, ground: Array) -> bool:
	var outline := PackedVector2Array(ground.map(func(p: Array) -> Vector2: return Vector2(p[0], p[1])))
	for step in 12:
		if not Geometry2D.is_point_in_polygon(feet + Vector2.from_angle(TAU * step / 12.0) * SHADOW, outline):
			return false
	return true


func test_every_animal_and_its_shadow_stand_on_solid_ground() -> void:
	var ground: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://test/data/solid_ground.json"))
	var count := 0
	for land: Dictionary in Lands.all().slice(1):
		for place: Dictionary in land.places:
			count += 1
			assert_true(ground.has(place.place_id), place.place_id)
			assert_true(stands(LandScene._stage(place), ground[place.place_id]), "%s is off its ground" % place.place_id)
	assert_eq(count, ground.size())
	assert_false(stands(Vector2(1180, 700), ground.star_bridge), "Twinkle's old spot, on the rope")
	assert_false(stands(Vector2(590, 360), ground.planet_parade), "Orbit's old spot, on the railing")
