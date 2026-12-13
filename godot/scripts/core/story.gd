class_name Story
extends RefCounted
## Story framing (the region's jungle guide asks for a favour, in the guide's voice from Tyler's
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
	if region_by_type(a) == "fact_forest":
		return "pond"
	return "bed" if int(a.target) < int(a.start) else "vines"


static func ask(a: Dictionary) -> String:
	match a.type:
		"ten_frame_build":
			if a.target > 10:
				return "Let's fill my crates with %d nuts together. Ten nuts fill one crate." % a.target
			if a.get("layout", "") == "chain":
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
					return "Ooh! I'm on vine %d. Swing %d more! Where do I land?" % [a.start, step]
				_:
					if int(a.target) == 10 and int(a.start) > 0:
						return "Plip, plop! I'm on lily pad %d. Leap frog to lily pad 10!" % a.start
					return "Leap frog! I'm on lily pad %d. Leap %d more! Where do I land?" % [a.start, step]
		"base_ten_compose":
			return "Let's build %d together. Bamboo sticks are tens and nuts are ones." % a.value
		"balance_equation":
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
			if a.get("layout", "") == "chain":
				return lead + "You hooked %d %s, one at a time!" % [a.target, _plural(a.target, "monkey", "monkeys")]
			return lead + "You put in %d %s, one at a time!" % [a.target, _plural(a.target, "banana", "bananas")]
		"make_ten":
			return lead + "%d and %d make 10!" % [a.addend, 10 - a.addend]
		"number_line_jump":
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
			return lead + "Both sides are %d. The seesaw is level!" % Content.side_value(_shown_side(a))
		"compare_quantity":
			return lead + "You looked carefully at %d and %d!" % [a.a, a.b]
		"fact_recall":
			return lead + "%d %s %d = %d!" % [a.a, a.op, a.b, fact_value(a)]
	return lead + "You did it!"


static func fact_value(a: Dictionary) -> int:
	return a.a + a.b if a.op == "+" else a.a - a.b


## The balance side that is SHOWN (loaded); the child builds the other one.
static func _shown_side(a: Dictionary):
	return a.left if a.missing == "right" else a.right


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
		"balance_equation": return balance_shown_value(a)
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
			return "Count each hop from %d, one lily pad at a time." % a.start
		"base_ten_compose":
			return "How many tens are in %d? How many ones are left?" % a.value
		"balance_equation":
			return "Look at the seesaw. Which side is lower? That side is heavier."
		"compare_quantity":
			return "Try matching the berries in pairs. Which pile has some left over?"
		"fact_recall":
			if misses >= 2:
				return "Count %s from %d on your fingers." % ["up" if a.op == "+" else "back", a.a]
			return "Try counting it out. Start at %d." % a.a
	return "Let's try again!"
