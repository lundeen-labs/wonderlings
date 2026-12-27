class_name Content
extends RefCounted
## Every activity as plain data — the same item families, ids and skill tags as the
## web build (content/generators.ts). An activity is a Dictionary:
##   {id, type, skills: Array[String], ...type fields}
## Types: ten_frame_build {target, frames, layout?: "chain"}, make_ten {addend},
##        number_line_jump {start, target}, base_ten_compose {value},
##        balance_equation {left: {a, op, b} | int, right: {a, op, b} | int,
##                          missing: "left"|"right"|"neither", unknown?: "left"|"right"},
##        compare_quantity {a, b}, fact_recall {a, op, b}

static var _cache: Array = []
static var _waiting: Array = []


static func all_items() -> Array:
	if _cache.is_empty():
		_cache = ten_frame_items() + make_ten_items() + number_line_items() \
			+ compare_items() + fact_items() + base_ten_items() + balance_items()
	return _cache


## Items whose skills belong to lands that are not open yet (Kelp Forest's subtraction facts,
## Hammock Hollow's hops of more than one), kept out of every session: web content/index.ts
## WAITING_CONTENT. Each idea lives in one place, and these places are not built yet.
static func waiting_items() -> Array:
	if _waiting.is_empty():
		for item in number_line_items(true) + subtraction_fact_items():
			_waiting.append(item)
	return _waiting


static func ten_frame_items() -> Array:
	var out := []
	for target in range(1, 21):
		var skill := "number_sense.count" if target <= 5 \
			else ("number_sense.cardinality" if target <= 10 else "place_value.teen")
		out.append({"id": "ten_frame_build:%d" % target, "type": "ten_frame_build",
			"target": target, "frames": 2 if target > 10 else 1, "skills": [skill]})
		# Barrel of Monkeys beside the basket at the same size: the same count, built as two
		# chains of five monkeys hooked from a branch (Banana Grove's own game, same grading).
		if target >= 3 and target <= 10:
			out.append({"id": "ten_frame_build:chain-%d" % target, "type": "ten_frame_build",
				"target": target, "frames": 1, "layout": "chain",
				"skills": ["number_sense.count" if target <= 5 else "number_sense.cardinality"]})
	return out


static func make_ten_items() -> Array:
	var out := []
	for addend in range(1, 10):
		out.append({"id": "make_ten:%d" % addend, "type": "make_ten", "addend": addend,
			"skills": ["fluency.make_ten"]})
	return out


## Hops on the number line (web content/generators.ts numberLineJumpItems, same order). Banana
## Grove keeps counting: hops from 0, and one more / one less from every start (1-9 on, 10-1 back).
## A longer hop is adding to or taking from, which belongs to Hammock Hollow; `waiting` returns those.
static func number_line_items(waiting := false) -> Array:
	var out := []
	if not waiting:
		for target in range(1, 11):
			out.append(_jump(0, target, "number_sense.count"))
		for start in range(1, 10):
			out.append(_jump(start, start + 1, "number_sense.one_more_less"))
		for start in range(10, 0, -1):
			out.append(_jump(start, start - 1, "number_sense.one_more_less"))
		# Leap Frog at Lily Pond: count on past 10 (web leapFrogItems).
		for start in range(5, 10):
			for step in range(3, 9):
				var target: int = start + step
				if target > 10 and target <= 17:
					out.append({"id": "number_line_jump:leap-%d-%d" % [start, target], "type": "number_line_jump",
						"start": start, "target": target, "skills": ["fluency.add_within_20"]})
		return out
	for start in range(1, 6):
		for jump in range(2, 6):
			out.append(_jump(start, start + jump, "operations.join_separate_10"))
	for start in range(5, 11):
		for jump in range(2, 5):
			out.append(_jump(start, start - jump, "operations.join_separate_10"))
	return out


static func _jump(start: int, target: int, skill: String) -> Dictionary:
	return {"id": "number_line_jump:%d-%d" % [start, target], "type": "number_line_jump",
		"start": start, "target": target, "skills": [skill]}


static func compare_items() -> Array:
	var out := []
	var seen := {}
	for a in range(1, 10):
		for delta in [-3, -1, 0, 1, 3]:
			var b: int = a + delta
			if b < 0 or b > 10:
				continue
			var id := "compare:%dv%d" % [a, b]
			if seen.has(id):
				continue
			seen[id] = true
			out.append({"id": id, "type": "compare_quantity", "a": a, "b": b,
				"skills": ["number_sense.compare"]})
	return out


## Lily Pond keeps the addition facts only.
static func fact_items() -> Array:
	var out := []
	for a in range(0, 11):
		for b in range(0, 11):
			if a + b <= 20:
				out.append({"id": "fact:%d+%d" % [a, b], "type": "fact_recall",
					"a": a, "op": "+", "b": b, "skills": ["fluency.add_within_20"]})
	return out


## Subtraction facts belong to Kelp Forest (subtraction.within_20), not open yet: waiting_items().
static func subtraction_fact_items() -> Array:
	var out := []
	for a in range(0, 21):
		for b in range(0, 11):
			if a - b >= 0:
				out.append({"id": "fact:%d-%d" % [a, b], "type": "fact_recall",
					"a": a, "op": "-", "b": b, "skills": ["subtraction.within_20"]})
	return out


static func base_ten_items() -> Array:
	var out := []
	for value in range(11, 100):
		out.append({"id": "base_ten:%d" % value, "type": "base_ten_compose", "value": value,
			"skills": ["place_value.two_digit"]})
	return out


## Seesaw River owns what "=" means (web content/generators.ts balanceEquationItems, same order):
## true-or-false equations (equality.relation, the gateway); then the box anywhere
## (equality.unknown_position): "? + b = c", "c = a + ?", and a box on both sides.
const SHIFTS := [1, 2, -1, -2]


static func balance_items() -> Array:
	var out := []
	for n in [3, 6, 9]:
		out.append(_judge(n, n))
	for pair in [[4, 5], [7, 6]]:
		out.append(_judge(pair[0], pair[1]))
	for t in [[5, 8, 3], [7, 8, 1], [4, 6, 2], [6, 9, 3]]:
		out.append(_judge(t[0], _expr(t[1], "-", t[2])))
		out.append(_judge(t[0] + 1, _expr(t[1], "-", t[2])))
	for t in [[5, 2, 3], [6, 2, 4], [8, 5, 3]]:
		out.append(_judge(t[0], _expr(t[1], "+", t[2])))
		out.append(_judge(t[0] - 1, _expr(t[1], "+", t[2])))
	for t in [[5, 2, 6], [3, 4, 4], [6, 1, 5]]:
		out.append(_judge(_expr(t[0], "+", t[1]), _expr(t[1], "+", t[0])))
		out.append(_judge(_expr(t[0], "+", t[1]), _expr(t[1], "+", t[2])))
	for q in [[4, 2, 3, 3], [4, 1, 3, 3], [5, 3, 4, 4], [2, 5, 3, 3], [6, 2, 5, 3], [3, 4, 2, 6]]:
		out.append(_judge(_expr(q[0], "+", q[1]), _expr(q[2], "+", q[3])))
	for a in range(1, 6):
		for b in range(1, 6):
			out.append({"id": "balance:?+%d=%d" % [b, a + b], "type": "balance_equation",
				"left": _expr(a, "+", b), "right": a + b, "missing": "left", "unknown": "left",
				"skills": ["equality.unknown_position"]})
	for a in range(1, 6):
		for b in range(1, 6):
			out.append({"id": "balance:%d=%d+?" % [a + b, a], "type": "balance_equation",
				"left": a + b, "right": _expr(a, "+", b), "missing": "right", "unknown": "right",
				"skills": ["equality.unknown_position"]})
	var i := 0
	for a in range(2, 6):
		for b in range(2, 6):
			var shift := 1
			for j in 4:
				var k: int = SHIFTS[(i + j) % 4]
				if b + k >= 1 and a - k >= 1 and b + k != a:
					shift = k
					break
			var d := b + shift
			var box := a - shift
			var item := {"type": "balance_equation", "skills": ["equality.unknown_position"]}
			match i % 3:
				0:
					item.merge({"id": "balance:%d+%d=?+%d" % [a, b, d], "left": _expr(a, "+", b),
						"right": _expr(box, "+", d), "missing": "right", "unknown": "left"})
				1:
					item.merge({"id": "balance:?+%d=%d+%d" % [d, a, b], "left": _expr(box, "+", d),
						"right": _expr(a, "+", b), "missing": "left", "unknown": "left"})
				_:
					item.merge({"id": "balance:%d+%d=%d+?" % [a, b, d], "left": _expr(a, "+", b),
						"right": _expr(d, "+", box), "missing": "right", "unknown": "right"})
			out.append(item)
			i += 1
	return out


static func _expr(a: int, op: String, b: int) -> Dictionary:
	return {"a": a, "op": op, "b": b}


static func _side_id(side) -> String:
	if side is Dictionary:
		return "%d%s%d" % [side.a, side.op, side.b]
	return str(side)


## A true-or-false equation: both pans loaded, nothing missing.
static func _judge(left, right) -> Dictionary:
	return {"id": "balance:tf:%s=%s" % [_side_id(left), _side_id(right)], "type": "balance_equation",
		"left": left, "right": right, "missing": "neither", "skills": ["equality.relation"]}


## The numeric value of a balance side (an int, or {a, op, b}).
static func side_value(side) -> int:
	if side is Dictionary:
		return side.a + side.b if side.op == "+" else side.a - side.b
	return int(side)


static func side_label(side) -> String:
	if side is Dictionary:
		return "%d %s %d" % [side.a, side.op, side.b]
	return str(side)


## The near twin of a question (web content/twin.ts): a different, similar question the animal works step by
## step after a second miss, before the child goes back to their own. Same type and skills, the nearest item
## on that ladder (content order) that poses a different problem, never one worked in the same steps, and one
## asking for another number whenever there is one, so the twin never shows the child's answer; {} when none.
static func near_twin(item: Dictionary, pool: Array = []) -> Dictionary:
	var from := pool if not pool.is_empty() else all_items()
	var ladder := from.filter(func(c): return c.type == item.type and c.skills == item.skills)
	var at := -1
	for i in ladder.size():
		if ladder[i].id == item.id:
			at = i
	var best := {}
	var best_d := INF
	var best_rank := 0
	for i in ladder.size():
		var c: Dictionary = ladder[i]
		var rank := _twin_rank(item, c)
		var d := float(i if at < 0 else absi(i - at))
		if rank > 0 and (rank > best_rank or (rank == best_rank and d < best_d)):
			best = c
			best_d = d
			best_rank = rank
	return best


## How a candidate twin compares with `item`: 0 the same problem (the item itself, the same fields or the
## same worked steps), 1 a different problem asking for the same number, 2 different (web content/twin.ts).
static func _twin_rank(item: Dictionary, c: Dictionary) -> int:
	if c.id == item.id or _problem(c) == _problem(item) or Worked.steps(c) == Worked.steps(item):
		return 0
	var asked: Variant = _number_asked(item)
	return 1 if asked != null and _number_asked(c) == asked else 2


## The number a counting or facts board asks for, or null: a twin asking for it would show the answer.
static func _number_asked(a: Dictionary) -> Variant:
	match a.type:
		"ten_frame_build":
			return int(a.target)
		"make_ten":
			return 10 - int(a.addend)
		"fact_recall":
			return int(Story.fact_value(a))
	return null


## The problem an item poses, without its id, as text.
static func _problem(item: Dictionary) -> String:
	var keys := item.keys().filter(func(k): return k != "id")
	keys.sort()
	return JSON.stringify(keys.map(func(k): return [k, item[k]]))
