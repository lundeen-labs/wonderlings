class_name ThinkRules
extends RefCounted
## Thinking questions (web rules/thinking.ts): about 1 question in 5 asks the child to think, with the
## row's "child thinks" line framed by one of five step names. K-1 tap or move, 2-3 pick a reason, 4-5
## build it. Find the mistake only in 4-5 once held (K-3 only on a board with a visible mistake). A
## thinking answer never touches level, BKT or checks.

## The step names, the same words in every land.
const THINK_NAMES := {
	"guess_first": "Guess first",
	"show_why": "Show why",
	"compare_two": "Compare two",
	"change_one": "Change one thing",
	"find_mistake": "Find the mistake",
}


## Whether this question is a thinking one: at least 4 since the last, and a practice question.
static func thinking_slot(served_since_thinking: int, kind: String) -> bool:
	return kind == "practice" and served_since_thinking >= Rules.num("THINK_EVERY") - 1


## The next step in order after the ones used, skipping find-the-mistake unless allowed.
static func thinking_step(grade: String, held: bool, used: Array, visible_mistake: bool) -> String:
	var mistake_grade: bool = grade in Rules.value("FIND_MISTAKE_GRADES")
	var mistake_ok := (mistake_grade and held) or (not mistake_grade and visible_mistake)
	var steps := (Rules.value("THINK_STEPS") as Array).filter(func(s): return s != "find_mistake" or mistake_ok)
	var at := -1 if used.is_empty() else steps.find(used[used.size() - 1])
	return str(steps[(at + 1) % steps.size()])


## How a grade answers a thinking question.
static func thinking_form(grade: String) -> String:
	return str(Rules.value("THINK_FORMS").get(grade, ""))


## The line as asked: the step name, then the row's "child thinks" line.
static func thinking_line(step: String, child_thinks: String) -> String:
	return "%s: %s" % [THINK_NAMES[step], child_thinks]
