extends GutTest
## The K-5 activity list (res://data/activities.json, exported from story/activities/): it loads,
## and it agrees with the lands file on every place and animal.

const GRADES := ["K", "1", "2", "3", "4", "5"]


func _place_guides() -> Dictionary:
	var guides := {}
	for land: Dictionary in Lands.all():
		for place: Dictionary in land.places:
			guides[place.place_id] = {"land": land.land_id, "guide": place.guide_id}
	return guides


func test_it_holds_all_204_activities_once() -> void:
	assert_eq(ActivityData.rows().size(), 204)
	var ids := {}
	for row: Dictionary in ActivityData.rows():
		assert_false(ids.has(row.id), "%s is listed once" % row.id)
		ids[row.id] = true
		assert_eq(row.id, "%s.g%s" % [row.place, row.grade])


func test_every_place_exists_and_its_own_animal_teaches_there() -> void:
	var guides := _place_guides()
	for row: Dictionary in ActivityData.rows():
		assert_true(guides.has(row.place), "%s is a place in lands.json" % row.place)
		if guides.has(row.place):
			assert_eq(row.land, guides[row.place].land, row.id)
			assert_eq(row.animal, guides[row.place].guide, row.id)


func test_every_animal_has_an_activity() -> void:
	var guides := _place_guides()
	var taught := {}
	for row: Dictionary in ActivityData.rows():
		taught[row.animal] = true
	for place_id: String in guides:
		assert_true(taught.has(guides[place_id].guide), "%s teaches something" % guides[place_id].guide)


func test_every_land_has_a_required_activity_at_every_grade() -> void:
	for land: Dictionary in Lands.all():
		for grade: String in GRADES:
			assert_gt(ActivityData.required(land.land_id, grade).size(), 0, "%s at grade %s" % [land.land_id, grade])


func test_the_six_extras_have_no_standard_and_are_never_required() -> void:
	var extras := ActivityData.rows().filter(func(row: Dictionary) -> bool: return row.extra)
	assert_eq(extras.size(), 6)
	for row: Dictionary in extras:
		assert_eq(row.standards.size(), 0, row.id)
		assert_false(row in ActivityData.required(row.land, row.grade), row.id)


func test_every_activity_has_its_thinking_line_and_known_boards_and_standards() -> void:
	var boards: Dictionary = ActivityData.data().boards
	var standards: Dictionary = ActivityData.data().standards
	for row: Dictionary in ActivityData.rows():
		assert_false(String(row.child_thinks).strip_edges().is_empty(), "%s asks the child to think" % row.id)
		assert_false(String(row.animal_does).strip_edges().is_empty(), "%s says what the animal does" % row.id)
		for use: Dictionary in row.boards:
			assert_true(boards.has(use.board), "%s board %s" % [row.id, use.board])
		for code: String in row.standards:
			assert_true(standards.has(code), "%s standard %s" % [row.id, code])


func test_lookups_and_grade_order() -> void:
	assert_eq(ActivityData.for_place("fact_forest").size(), 3)
	assert_eq(ActivityData.for_place_grade("cleanup_creek", "K").animal, "newton")
	assert_true(ActivityData.for_place_grade("fact_forest", "5").is_empty())
	assert_eq(ActivityData.for_grade("K").size(), ActivityData.rows().filter(func(r: Dictionary) -> bool: return r.grade == "K").size())
	assert_eq(ActivityData.land_subject("space"), "science")
	assert_eq(ActivityData.land_subject("waterfall"), "reading")
	var exported: Dictionary = ActivityData.data().grade_rank
	assert_eq(exported.size(), ActivityData.GRADE_RANK.size())
	for grade: String in ActivityData.GRADE_RANK:
		assert_eq(int(exported[grade]), ActivityData.GRADE_RANK[grade], "grade %s ranks the same as on the web" % grade)
