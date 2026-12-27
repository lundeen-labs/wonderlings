class_name Story
extends RefCounted
## Story framing (the place's own animal asks for a favour, in the guide's voice from Tyler's
## BrainBuddies spec) and PROCESS praise (names what the child did, never who they are): the same
## copy as the web build (game/story.ts; test/test_parity.gd compares every line with
## godot/data/story.json), and the answer key + grading for every activity type.
##   Beaker the Monkey, Banana Grove: excited ("Ooh!", "Wow!")
##   Rhythm the Frog, Lily Pond: rhythmic ("Plip, plop!", "Hop, hop, hooray!")
##   Atlas the Gorilla, Tower Cliffs: supportive ("together", "Steady work!")
##   Pixel the Chameleon, Seesaw River: clever ("A puzzle for us!", "Nice thinking!")


static func _plural(n: int, one: String, many: String) -> String:
	return one if n == 1 else many


## Where an activity lives by its type alone (teen ten-frames are on Tower Cliffs), the rule
## game/guides.ts regionByType follows.
static func region_by_type(a: Dictionary) -> String:
	match a.type:
		"ten_frame_build":
			return "place_valley" if a.target > 10 else "number_meadow"
		"number_line_jump":
			# Leap Frog crosses ten at Lily Pond; the grove's vines stay within 10.
			return "fact_forest" if a.target > 10 else "number_meadow"
		"compare_quantity":
			return "number_meadow"
		"make_ten", "fact_recall":
			return "fact_forest"
		"base_ten_compose":
			return "place_valley"
		"balance_equation":
			return "balance_bay"
	return "number_meadow"


## The guide's opener on a first-try success: it names the work, never the child.
const FIRST_TRY_CHEER := {
	"number_meadow": "Wow!",
	"fact_forest": "Hop, hop, hooray!",
	"place_valley": "Steady work!",
	"balance_bay": "Nice thinking!",
}


static func _number_line_theme(a: Dictionary) -> String:
	if is_one_more_less(a):
		return "vines" # one more and one less are counting, on Beaker's vines both ways
	if region_by_type(a) == "fact_forest":
		return "pond"
	return "bed" if int(a.target) < int(a.start) else "vines"


static func ask(a: Dictionary) -> String:
	match a.type:
		"ten_frame_build":
			if a.target > 10:
				return "Let's fill my crates with %d nuts together. Ten nuts fill one crate." % a.target
			if is_chain(a):
				return "Ooh! A barrel of monkeys! Hook %d %s onto the branch!" % [a.target, _plural(a.target, "monkey", "monkeys")]
			return "Ooh, bananas! Put %d %s in my basket!" % [a.target, _plural(a.target, "banana", "bananas")]
		"make_ten":
			return "Plip, plop! %d %s on my raft. Add more to fill it up to 10!" % [a.addend, _plural(a.addend, "coconut is", "coconuts are")]
		"number_line_jump":
			var step: int = int(a.target) - int(a.start)
			match _number_line_theme(a):
				"bed":
					var fell: int = -step
					return "%d little monkeys jumping on the bed! %d fell off and bumped %s. Hop me back: how many are still jumping?" % [a.start, fell, "his head" if fell == 1 else "their heads"]
				"vines":
					if int(a.start) == 0:
						return "Wheee! Swing me to %d! Drag me along the vines." % a.target
					if is_one_more_less(a):
						return "Ooh! I'm on vine %d. Swing me to one %s!" % [a.start, _more_or_less(a)]
					return "Ooh! I'm on vine %d. Swing %d more! Where do I land?" % [a.start, step]
				_:
					if int(a.target) == 10 and int(a.start) > 0:
						return "Plip, plop! I'm on lily pad %d. Leap frog to lily pad 10!" % a.start
					return "Leap frog! I'm on lily pad %d. Leap %d more! Where do I land?" % [a.start, step]
		"base_ten_compose":
			return "Let's build %d together. Bamboo sticks are tens and nuts are ones." % a.value
		"balance_equation":
			if is_judge(a):
				return "A puzzle for us! I'm holding the seesaw still. Is it true? Will it stay level, or tip?"
			if balance_given(a) > 0:
				return "A puzzle for us! Add stones beside the ones already there until the seesaw is level."
			return "A puzzle for us! Put stones on the empty side until the seesaw is level."
		"compare_quantity":
			return "Ooh, two banana bunches! Which bunch has more? Or are they the same?"
		"fact_recall":
			return "Ribbit, ribbit! What is %d %s %d?" % [a.a, "plus" if a.op == "+" else "minus", a.b]
	return ""


static func praise(a: Dictionary, first_try: bool) -> String:
	var lead: String = (FIRST_TRY_CHEER[region_by_type(a)] + " ") if first_try else "You kept trying! "
	match a.type:
		"ten_frame_build":
			if a.target > 10:
				return lead + "You filled the crates with %d nuts, one at a time!" % a.target
			if is_chain(a):
				return lead + "You hooked %d %s, one at a time!" % [a.target, _plural(a.target, "monkey", "monkeys")]
			return lead + "You put in %d %s, one at a time!" % [a.target, _plural(a.target, "banana", "bananas")]
		"make_ten":
			return lead + "%d and %d make 10!" % [a.addend, 10 - a.addend]
		"number_line_jump":
			if is_one_more_less(a):
				return lead + "One %s than %d is %d!" % [_more_or_less(a), a.start, a.target]
			match _number_line_theme(a):
				"bed":
					return lead + "%d take away %d leaves %d %s on the bed!" % [a.start, int(a.start) - int(a.target), a.target, _plural(a.target, "monkey", "monkeys")]
				"vines":
					return lead + "You swung me to %d, one vine at a time!" % a.target
				_:
					return lead + "You leaped Rhythm to lily pad %d!" % a.target
		"base_ten_compose":
			var tens: int = a.value / 10
			var ones: int = a.value % 10
			return lead + "%d %s and %d %s make %d!" % [tens, _plural(tens, "ten", "tens"), ones, _plural(ones, "one", "ones"), a.value]
		"balance_equation":
			return lead + _balance_work(a)
		"compare_quantity":
			return lead + "You looked carefully at %d and %d!" % [a.a, a.b]
		"fact_recall":
			return lead + "%d %s %d = %d!" % [a.a, a.op, a.b, fact_value(a)]
	return lead + "You did it!"


## Leap Frog (web numberLineTheme "pond"): a hop that lives at Lily Pond, past 10.
static func is_leap(a: Dictionary) -> bool:
	return a.type == "number_line_jump" and region_by_type(a) == "fact_forest"


## Barrel of Monkeys (web layout "chain"): a Banana Grove ten-frame built as chains of monkeys.
static func is_chain(a: Dictionary) -> bool:
	return a.type == "ten_frame_build" and str(a.get("layout", "")) == "chain"


static func fact_value(a: Dictionary) -> int:
	return a.a + a.b if a.op == "+" else a.a - a.b


## A Banana Grove hop of exactly one (web game/guides.ts isOneMoreLess): "one more, one less",
## told as counting, never as a take-away story (taking from is Hammock Hollow's idea).
static func is_one_more_less(a: Dictionary) -> bool:
	return a.type == "number_line_jump" and "number_sense.one_more_less" in a.skills


static func _more_or_less(a: Dictionary) -> String:
	return "more" if a.target > a.start else "less"


## A true-or-false equation: both pans loaded, the child says whether the seesaw stays level.
static func is_judge(a: Dictionary) -> bool:
	return a.missing == "neither"


## Whether the equation is true: both sides weigh the same.
static func balance_holds(a: Dictionary) -> bool:
	return Content.side_value(a.left) == Content.side_value(a.right)


## The balance side that is SHOWN (loaded); the child builds the other one.
static func _shown_side(a: Dictionary):
	return a.left if a.missing == "right" else a.right


## The side the child loads (it holds the box).
static func _missing_side(a: Dictionary):
	return a.left if a.missing == "left" else a.right


## Stones already fixed on the child's pan: the known part of a partly-hidden side ("? + 3"), else 0.
static func balance_given(a: Dictionary) -> int:
	var side = _missing_side(a)
	if not a.has("unknown") or not side is Dictionary:
		return 0
	return side.b if a.unknown == "left" else side.a


## The number in the box: how many stones the child adds (web core/balance.ts balanceKey).
static func balance_key(a: Dictionary) -> int:
	var side = _missing_side(a)
	if not a.has("unknown") or not side is Dictionary:
		return Content.side_value(side)
	return side.a if a.unknown == "left" else side.b


## The child's pan as written, with the box: "?", "? + 3", "2 + ?".
static func balance_missing_label(a: Dictionary) -> String:
	var side = _missing_side(a)
	if not a.has("unknown") or not side is Dictionary:
		return "?"
	return "? %s %d" % [side.op, side.b] if a.unknown == "left" else "%d %s ?" % [side.a, side.op]


## The work a balance item asked for, named (web game/story.ts balanceWork).
static func _balance_work(a: Dictionary) -> String:
	if is_judge(a):
		var l := Content.side_value(a.left)
		var r := Content.side_value(a.right)
		var verdict := "are the same, so it is true" if l == r else "are not the same, so it is false"
		return "You checked both sides: %d and %d %s!" % [l, r, verdict]
	var shown := balance_shown_value(a)
	var given := balance_given(a)
	if given > 0:
		return "%d and %d make %d, just like the other side. The seesaw is level!" % [given, balance_key(a), shown]
	return "Both sides are %d. The seesaw is level!" % shown


static func balance_shown_value(a: Dictionary) -> int:
	return Content.side_value(_shown_side(a))


static func balance_shown_label(a: Dictionary) -> String:
	return Content.side_label(_shown_side(a))


## The value the child must produce, per type.
static func answer_key(a: Dictionary):
	match a.type:
		"ten_frame_build": return a.target
		"make_ten": return 10 - a.addend
		"number_line_jump": return a.target
		"base_ten_compose": return a.value
		"balance_equation": return balance_holds(a) if is_judge(a) else balance_key(a)
		"compare_quantity": return "a" if a.a > a.b else ("b" if a.b > a.a else "same")
		"fact_recall": return fact_value(a)
	return null


static func grade(a: Dictionary, answer) -> bool:
	return answer == answer_key(a)


## A short, specific nudge for a miss: describes what to look at, never the answer.
static func hint(a: Dictionary, answer, misses: int) -> String:
	match a.type:
		"ten_frame_build":
			var n := int(answer)
			if n < a.target:
				return "Let's count the berries together. Do we need more?"
			return "Let's count the berries together. Is that too many?"
		"make_ten":
			return "Count the empty spaces. Each one needs a berry!"
		"number_line_jump":
			return "Count each swing from %d, one vine at a time." % a.start
		"base_ten_compose":
			return "How many tens are in %d? How many ones are left?" % a.value
		"balance_equation":
			if is_judge(a):
				return "Work out each side. Are the two numbers the same?"
			if balance_given(a) > 0:
				return "Count the stones already on your side. How many more make it level?"
			return "Look at the seesaw. Which side is lower? That side is heavier."
		"compare_quantity":
			return "Try matching the berries in pairs. Which pile has some left over?"
		"fact_recall":
			if misses >= 2:
				return "Count %s from %d on your fingers." % ["up" if a.op == "+" else "back", a.a]
			return "Try counting it out. Start at %d." % a.a
	return "Let's try again!"
