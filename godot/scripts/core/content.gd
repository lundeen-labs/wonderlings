class_name Content
extends RefCounted
## Every activity as plain data — the same item families, ids and skill tags as the
## web build (content/generators.ts). An activity is a Dictionary:
##   {id, type, skills: Array[String], ...type fields}
## Types: ten_frame_build {target, frames}, make_ten {addend},
##        number_line_jump {start, target}, base_ten_compose {value},
##        balance_equation {left: {a, op, b} | int, right: int, missing: "left"|"right"},
##        compare_quantity {a, b}, fact_recall {a, op, b}

static var _cache: Array = []


static func all_items() -> Array:
	if _cache.is_empty():
		_cache = ten_frame_items() + make_ten_items() + number_line_items() \
			+ compare_items() + fact_items() + base_ten_items() + balance_items()
	return _cache


static func ten_frame_items() -> Array:
	var out := []
	for target in range(1, 21):
		var skill := "number_sense.count" if target <= 5 \
			else ("number_sense.cardinality" if target <= 10 else "place_value.teen")
		out.append({"id": "ten_frame_build:%d" % target, "type": "ten_frame_build",
			"target": target, "frames": 2 if target > 10 else 1, "skills": [skill]})
		if target >= 3 and target <= 10:
			out.append({"id": "ten_frame_build:chain-%d" % target, "type": "ten_frame_build",
				"target": target, "frames": 1, "layout": "chain", "skills": [skill]})
	return out


static func make_ten_items() -> Array:
	var out := []
	for addend in range(1, 10):
		out.append({"id": "make_ten:%d" % addend, "type": "make_ten", "addend": addend,
			"skills": ["fluency.make_ten"]})
	return out


static func number_line_items() -> Array:
	var out := []
	for target in range(1, 11):
		out.append(_jump(0, target))
	for start in range(1, 6):
		for jump in range(1, 6):
			out.append(_jump(start, start + jump))
	for start in range(5, 11):
		for jump in range(1, 5):
			out.append(_jump(start, start - jump))
	for start in range(5, 10):
		for step in range(3, 9):
			var target: int = start + step
			if target > 10 and target <= 17:
				out.append({"id": "number_line_jump:leap-%d-%d" % [start, target], "type": "number_line_jump",
					"start": start, "target": target, "skills": ["fluency.add_within_20"]})
	return out


static func _jump(start: int, target: int) -> Dictionary:
	return {"id": "number_line_jump:%d-%d" % [start, target], "type": "number_line_jump",
		"start": start, "target": target, "skills": ["number_sense.count"]}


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


static func fact_items() -> Array:
	var out := []
	for a in range(0, 11):
		for b in range(0, 11):
			if a + b <= 20:
				out.append({"id": "fact:%d+%d" % [a, b], "type": "fact_recall",
					"a": a, "op": "+", "b": b, "skills": ["fluency.add_within_20"]})
	for a in range(0, 21):
		for b in range(0, 11):
			if a - b >= 0:
				out.append({"id": "fact:%d-%d" % [a, b], "type": "fact_recall",
					"a": a, "op": "-", "b": b, "skills": ["fluency.add_within_20"]})
	return out


static func base_ten_items() -> Array:
	var out := []
	for value in range(11, 100):
		out.append({"id": "base_ten:%d" % value, "type": "base_ten_compose", "value": value,
			"skills": ["place_value.two_digit"]})
	return out


static func balance_items() -> Array:
	var out := []
	for a in range(1, 6):
		for b in range(1, 6):
			for missing in ["right", "left"]:
				out.append({"id": "balance:%d+%d:%s" % [a, b, missing[0]], "type": "balance_equation",
					"left": {"a": a, "op": "+", "b": b}, "right": a + b, "missing": missing,
					"skills": ["equality.relation"]})
	return out


## The numeric value of a balance side (an int, or {a, op, b}).
static func side_value(side) -> int:
	if side is Dictionary:
		return side.a + side.b if side.op == "+" else side.a - side.b
	return int(side)


static func side_label(side) -> String:
	if side is Dictionary:
		return "%d %s %d" % [side.a, side.op, side.b]
	return str(side)
