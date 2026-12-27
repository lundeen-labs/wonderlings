extends RefCounted
## Plays a board the way a child's finger does: everything goes through the window as presses, moves and releases,
## so a piece that ignores touches, or something lying over it, shows. A new kind of board gets its moves here.

const DRAG_STEPS := 6

var tree: SceneTree


func _init(p_tree: SceneTree) -> void:
	tree = p_tree


func touch(control: Control) -> void:
	await touch_at(_middle(control))


func touch_at(at: Vector2) -> void:
	await _press(at, true)
	await _press(at, false)


func drag(from: Control, to: Control) -> void:
	var start := _middle(from)
	var end := _middle(to)
	await _press(start, true)
	for i in DRAG_STEPS:
		var event := InputEventMouseMotion.new()
		event.button_mask = MOUSE_BUTTON_MASK_LEFT
		event.position = start.lerp(end, (i + 1.0) / DRAG_STEPS)
		event.global_position = event.position
		event.relative = (end - start) / DRAG_STEPS
		tree.root.push_input(event, true)
		await tree.process_frame
	await _press(end, false)


## Puts `value` on the board. Loose pieces: the first is dragged, the rest are tapped. The number line's one piece is
## dragged when `dragging`, and called by a touch on the vine when not. False when the board has no moves here.
func answer(board: Board, value: Variant, dragging: bool) -> bool:
	if board is NumberLineBoard:
		if dragging:
			await drag(board.marker, board.slots[value])
		else:
			await touch(board.slots[value])
	elif board is CompareBoard or (board is BalanceBoard and board.judging()):
		await touch(board.buttons[value])
	elif board is BaseTenBoard:
		await _place(board, "rod", board.tens_zone, value / 10)
		await _place(board, "unit", board.ones_zone, value % 10)
	elif board is FactBoard:
		for digit in str(value):
			await touch(board.keys.filter(func(key: Button) -> bool: return key.text == digit)[0])
	elif board is TenFrameBoard or board is BalanceBoard:
		await _place(board, board.pieces[-1].kind, null, value)
	else:
		return false
	return true


## An answer a child could give that isn't right: one too many where the board surely has room, else one too few.
static func wrong(board: Board, right: Variant) -> Variant:
	if right is bool:
		return not right
	if right is String:
		return "b" if right == "a" else "a"
	var roomy: bool = (
		(board is NumberLineBoard and right < board.max_value)
		or (board is BaseTenBoard and right % 10 < 9)
		or (board is FactBoard and right < 99)
	)
	return right + 1 if roomy or right <= 1 else right - 1


func _place(board: Board, kind: String, zone: Slot, count: int) -> void:
	var waiting := board.pieces.filter(func(p: Piece) -> bool: return p.kind == kind and p.slot == null and not p.locked)
	for i in mini(count, waiting.size()):
		if i == 0:
			await drag(waiting[i], zone if zone != null else board.first_open_slot(waiting[i]))
		else:
			await touch(waiting[i])


func _middle(control: Control) -> Vector2:
	return control.get_global_transform_with_canvas() * (control.size / 2.0)


func _press(at: Vector2, down: bool) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = MOUSE_BUTTON_LEFT
	event.button_mask = MOUSE_BUTTON_MASK_LEFT if down else 0
	event.pressed = down
	event.position = at
	event.global_position = at
	tree.root.push_input(event, true)
	await tree.process_frame
