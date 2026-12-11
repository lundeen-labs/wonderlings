extends GutTest
## Board engine: tap-to-place, drag-to-snap, send-home, the drawn==counted
## invariant, locked pieces, the number-line marker, regrouping ten ones, the balance, and the
## pointer path driven with real input events.

var holder: Control


func before_each() -> void:
	Game.reset_for_tests()
	holder = Control.new()
	holder.size = Vector2(1400, 1000)
	add_child_autofree(holder)


func _board(a: Dictionary) -> Board:
	var b := ActivityScreen.make_board(a)
	holder.add_child(b)
	return b


func _tf(target: int) -> Dictionary:
	return {"id": "tf", "type": "ten_frame_build", "target": target, "frames": 2 if target > 10 else 1, "skills": ["number_sense.count"]}


func test_tap_places_in_reading_order_and_tap_again_sends_home() -> void:
	var b := _board(_tf(3)) as TenFrameBoard
	assert_eq(b.slots.size(), 10)
	assert_eq(b.pieces.size(), 10)
	b.tap(b.pieces[7])
	b.tap(b.pieces[2])
	assert_eq(b.pieces[7].slot, b.slots[0], "first tap fills cell 1")
	assert_eq(b.pieces[2].slot, b.slots[1], "second tap fills cell 2")
	assert_eq(b.answer(), 2)
	b.tap(b.pieces[7])
	assert_null(b.pieces[7].slot)
	assert_eq(b.slots[0].occupants.size(), 0)
	assert_eq(b.answer(), 1)
	assert_string_contains(b.last_announcement(), "back in the tray")


func test_drag_off_a_slot_and_miss_returns_to_tray_drawn_equals_counted() -> void:
	var b := _board(_tf(2)) as TenFrameBoard
	var p: Piece = b.pieces[0]
	b.tap(p)
	assert_eq(b.answer(), 1)
	b._on_drag_started(p)
	p.position = Vector2(5000, 5000)
	b.drop(p)
	assert_null(p.slot)
	assert_eq(b.answer(), 0)
	assert_eq(p.position + p.size / 2.0, p.origin, "drawn in the tray, not in the cell")


func test_drop_near_a_cell_snaps_into_it() -> void:
	var b := _board(_tf(2)) as TenFrameBoard
	var p: Piece = b.pieces[0]
	b._on_drag_started(p)
	p.position = b.slots[6].center() + Vector2(20, -15) - p.size / 2.0
	b.drop(p)
	assert_eq(p.slot, b.slots[6])


func test_teen_numbers_get_two_baskets() -> void:
	var b := _board(_tf(14)) as TenFrameBoard
	assert_eq(b.slots.size(), 20)
	assert_eq(b.frame_rects.size(), 2)


func test_make_ten_counts_only_added_berries_and_locks_prefill() -> void:
	var b := _board({"id": "mt", "type": "make_ten", "addend": 4, "skills": ["fluency.make_ten"]}) as TenFrameBoard
	var locked := b.pieces.filter(func(p): return p.locked)
	assert_eq(locked.size(), 4)
	assert_eq(b.answer(), 0, "the 4 already there don't count as the child's answer")
	b.tap(locked[0])
	assert_eq(locked[0].slot, b.slots[0], "locked berries never move")
	for p in b.pieces:
		if not p.locked:
			b.tap(p)
	assert_eq(b.answer(), 6, "the basket fills at 10, so only 6 fit")
	assert_true(Story.grade(b.activity, b.answer()))


func test_number_line_marker_steps_hops_and_answers_position() -> void:
	var b := _board({"id": "nl", "type": "number_line_jump", "start": 2, "target": 5, "skills": ["number_sense.count"]}) as NumberLineBoard
	assert_eq(b.answer(), 2, "the marker starts on its start vine")
	b.step(b.marker, 1)
	b.step(b.marker, 1)
	assert_eq(b.answer(), 4)
	b.tap(b.marker)
	assert_eq(b.answer(), 4, "a tap doesn't move the marker")
	b.hop_to(5)
	assert_eq(b.answer(), 5)
	b._on_drag_started(b.marker)
	b.marker.position = Vector2(b.MARGIN + 7.3 * b.PITCH, 999) - b.marker.size / 2.0
	b._on_dragged(b.marker)
	b.drop(b.marker)
	assert_eq(b.answer(), 7, "drag clicks onto the nearest pad, and stays on the line")


func test_base_ten_regroups_ten_ones_into_a_ten() -> void:
	var b := _board({"id": "bt", "type": "base_ten_compose", "value": 34, "skills": ["place_value.two_digit"]}) as BaseTenBoard
	for p in b.pieces.filter(func(q): return q.kind == "rod").slice(0, 3):
		b.tap(p)
	for p in b.pieces.filter(func(q): return q.kind == "unit").slice(0, 4):
		b.tap(p)
	assert_eq(b.answer(), 34)
	var units := b.pieces.filter(func(q): return q.kind == "unit" and q.slot == null)
	for p in units.slice(0, 6):
		b.tap(p)
	assert_eq(b.tens(), 4, "ten ones joined into a ten")
	assert_eq(b.ones(), 0)
	assert_eq(b.answer(), 40, "value is conserved across the regroup")
	var fresh := b.pieces.filter(func(q): return q.kind == "unit" and q.slot == null)
	assert_eq(fresh.size(), 10, "the tray refills with blocks")
	var born: Piece = b.tens_zone.occupants.back()
	assert_false(born.has_origin)
	b.tap(born)
	assert_eq(born.slot, b.tens_zone, "a ten made from ones has no tray: a tap leaves it in place")


func test_zone_layout_rests_pieces_side_by_side_and_inside() -> void:
	var b := _board({"id": "bt", "type": "base_ten_compose", "value": 3, "skills": ["place_value.two_digit"]}) as BaseTenBoard
	for p in b.pieces.filter(func(q): return q.kind == "unit").slice(0, 9):
		b.tap(p)
	var centers := b.ones_zone.layout_centers()
	var seen := {}
	for c in centers:
		seen[c] = true
		assert_true(Rect2(b.ones_zone.position, b.ones_zone.size).has_point(c), "inside the zone")
	assert_eq(seen.size(), 9, "no two blocks on one spot")


func test_balance_state_and_tilt() -> void:
	var a := {"id": "bal", "type": "balance_equation", "left": {"a": 2, "op": "+", "b": 1}, "right": 3, "missing": "right", "skills": ["equality.relation"]}
	var b := _board(a) as BalanceBoard
	assert_eq(b.state(), "needs more")
	assert_lt(b.beam_angle, 0.0, "the loaded left side is lower")
	for p in b.pieces.slice(0, 3):
		b.tap(p)
	assert_eq(b.state(), "balanced")
	assert_eq(b.beam_angle, 0.0)
	b.tap(b.pieces[3])
	assert_eq(b.state(), "too many")
	assert_gt(b.beam_angle, 0.0)


func test_balance_given_stones_and_true_false() -> void:
	var a := {"id": "box", "type": "balance_equation", "left": {"a": 2, "op": "+", "b": 3}, "right": 5, "missing": "left", "unknown": "left", "skills": ["equality.unknown_position"]}
	var b := _board(a) as BalanceBoard
	assert_eq(b.given(), 3, "three stones already on the child's pan")
	for p in b.pieces.slice(0, 2):
		b.tap(p)
	assert_eq(b.state(), "balanced", "2 more beside the 3 make 5")
	var tf := {"id": "tf", "type": "balance_equation", "left": 4, "right": {"a": 3, "op": "+", "b": 3}, "missing": "neither", "skills": ["equality.relation"]}
	var j := _board(tf) as BalanceBoard
	assert_eq(j.answer(), null, "no verdict yet")
	j.choose(false)
	assert_true(Story.grade(tf, j.answer()), "4 = 3 + 3 is false")


func test_compare_and_fact_boards() -> void:
	var c := _board({"id": "c", "type": "compare_quantity", "a": 3, "b": 5, "skills": ["number_sense.compare"]}) as CompareBoard
	c.select("b")
	assert_eq(c.answer(), "b")
	var f := _board({"id": "f", "type": "fact_recall", "a": 7, "op": "+", "b": 5, "skills": ["fluency.add_within_20"]}) as FactBoard
	f.press("1")
	f.press("3")
	f.press("back")
	f.press("2")
	assert_eq(f.answer(), 12)


func test_not_interactive_ignores_input() -> void:
	var b := _board(_tf(2)) as TenFrameBoard
	b.set_interactive(false)
	b.tap(b.pieces[0])
	assert_null(b.pieces[0].slot)
	assert_eq(b.pieces[0].focus_mode, Control.FOCUS_NONE)


func test_real_pointer_events_tap_and_drag() -> void:
	var b := _board(_tf(2)) as TenFrameBoard
	await wait_process_frames(2)
	var p: Piece = b.pieces[0]
	var at := p.get_global_rect().get_center()
	var down := InputEventMouseButton.new()
	down.button_index = MOUSE_BUTTON_LEFT
	down.pressed = true
	down.position = p.size / 2.0
	down.global_position = at
	p._gui_input(down)
	var up := down.duplicate()
	up.pressed = false
	p._gui_input(up)
	assert_eq(p.slot, b.slots[0], "a short press is a tap: placed")
	# now drag piece 1 onto cell 9
	var q: Piece = b.pieces[1]
	var start := q.get_global_rect().get_center()
	var target: Vector2 = b.get_global_transform() * b.slots[8].center()
	var d2 := down.duplicate()
	d2.global_position = start
	d2.position = q.size / 2.0
	q._gui_input(d2)
	for k in 6:
		var mv := InputEventMouseMotion.new()
		mv.global_position = start.lerp(target, (k + 1) / 6.0)
		mv.button_mask = MOUSE_BUTTON_MASK_LEFT
		q._gui_input(mv)
	var u2 := d2.duplicate()
	u2.pressed = false
	u2.global_position = target
	q._gui_input(u2)
	assert_eq(q.slot, b.slots[8], "dragged onto cell 9")
	assert_eq(b.answer(), 2)


func test_a_ten_made_from_ones_can_be_put_away_by_dragging_it_out() -> void:
	var b := _board({"id": "bt", "type": "base_ten_compose", "value": 12, "skills": ["place_value.two_digit"]}) as BaseTenBoard
	for p in b.pieces.filter(func(q): return q.kind == "unit").slice(0, 10):
		b.tap(p)
	assert_eq(b.tens(), 1)
	var born: Piece = b.tens_zone.occupants.back()
	b._on_drag_started(born)
	born.position = Vector2(-4000, -4000)
	b.drop(born)
	assert_eq(b.tens(), 0, "the overshoot is undone")
	assert_false(born in b.pieces)
	assert_eq(b.answer(), 0)


func test_marker_ignores_vine_clicks_while_the_board_is_locked() -> void:
	var b := _board({"id": "nl", "type": "number_line_jump", "start": 2, "target": 5, "skills": ["number_sense.count"]}) as NumberLineBoard
	b.set_interactive(false)
	var ev := InputEventMouseButton.new()
	ev.button_index = MOUSE_BUTTON_LEFT
	ev.pressed = true
	ev.position = b.slots[6].center()
	b._gui_input(ev)
	assert_eq(b.answer(), 2)


func test_a_missed_drag_returns_the_piece_to_its_neutral_pose() -> void:
	Game.reduced_motion = false
	var b := _board(_tf(2)) as TenFrameBoard
	var p: Piece = b.pieces[0]
	p.lift(true)
	b._on_drag_started(p)
	p.position = Vector2(5000, 5000)
	b.drop(p)
	await wait_seconds(0.5)
	assert_almost_eq(p.scale.x, 1.0, 0.01, "not stuck lifted")
	assert_almost_eq(p.rotation, 0.0, 0.01)
	assert_almost_eq(p.position + p.size / 2.0, p.origin, Vector2(1, 1))


func test_board_announcements_live_in_a_visible_region() -> void:
	var b := _board(_tf(2)) as TenFrameBoard
	b.tap(b.pieces[0])
	assert_true(b._live.is_visible_in_tree(), "screen readers only hear visible live regions")
	assert_string_contains(b.last_announcement(), "placed in cell 1")
	assert_string_contains(str(b.pieces[0].get("accessibility_name")), "on cell 1")


func test_base_ten_pieces_are_big_enough_to_touch() -> void:
	var s := ActivityScreen.new()
	s.size = Vector2(1280, 800)
	add_child_autofree(s)
	s.load_activity({"id": "bt", "type": "base_ten_compose", "value": 34, "skills": ["place_value.two_digit"]})
	await wait_process_frames(3)
	var unit: Piece = s.board.pieces.filter(func(q): return q.kind == "unit")[0]
	var px := unit.size.x * s.board.scale.x
	assert_gt(px, 36.0, "a single block is at least ~36 screen px at 1280x800 (was ~20)")

