class_name Worked
extends RefCounted
## A question worked step by step, shown on a second miss for a different, similar question (the near
## twin, Content.near_twin) before the child goes back to their own (web content/twin.ts, player/useMissBeats.ts).
## Right steps only: no wrong example is shown, and the child's own question is never solved for them.

## Shown before the steps (on screen only; the web shows the same words).
const LEAD := "Let's do one like it."


## The counting words from `from` to `to`, one step at a time ("1, 2, 3").
static func _count(from: int, to: int) -> String:
	var out := []
	var step := 1 if to >= from else -1
	for n in range(from, to + step, step):
		out.append(str(n))
	return ", ".join(out)


## The worked steps of `a`, ending on its answer.
static func steps(a: Dictionary) -> String:
	match a.type:
		"ten_frame_build":
			return "We need %d. Count as each one goes in: %s. That's %d!" % [a.target, _count(1, a.target), a.target]
		"make_ten":
			var more: int = 10 - int(a.addend)
			return "%d are on. Count on to 10: %s. We added %d!" % [a.addend, _count(int(a.addend) + 1, 10), more]
		"number_line_jump":
			return "From %d, one hop at a time: %s. We land on %d!" % [a.start, _count(int(a.start), int(a.target)), a.target]
		"base_ten_compose":
			var tens: int = int(a.value) / 10
			var ones: int = int(a.value) % 10
			return "%d is %d tens and %d ones: %d sticks and %d nuts." % [a.value, tens, ones, tens, ones]
		"balance_equation":
			if Story.is_judge(a):
				var l := Content.side_value(a.left)
				var r := Content.side_value(a.right)
				return "Work out each side: %d and %d. %s" % [l, r, "The same, so it is true!" if l == r else "Not the same, so it is false!"]
			var given := Story.balance_given(a)
			var shown := Story.balance_shown_value(a)
			if given > 0:
				return "The other side is %d. %d are there, count on to %d: we add %d." % [shown, given, shown, Story.balance_key(a)]
			return "The other side is %d. Put %d stones on the empty side: level!" % [shown, Story.balance_key(a)]
		"compare_quantity":
			if int(a.a) == int(a.b):
				return "Match them in pairs: %d and %d. None left over, so they are the same!" % [a.a, a.b]
			return "Match them in pairs: %d and %d. The bunch of %d has some left over, so it has more!" % [a.a, a.b, maxi(int(a.a), int(a.b))]
		"fact_recall":
			var v := Story.fact_value(a)
			var start := int(a.a)
			return "%d %s %d: start at %d and count %s: %s. That's %d!" % [a.a, "plus" if a.op == "+" else "minus", a.b, start,
				"up" if a.op == "+" else "back", _count(start, v), v]
	return ""
