class_name ChildrenPanel
extends VBoxContainer
## The grown-ups' "Children" part, as on the web (parent/ChildrenCard, profile/AddChildView,
## parent/GradeQuestion): every child by name ("Child N" until named) with their grade and "Change name";
## "Add a child", which asks the name, then the grade (nothing is added until a grade is picked); and, once,
## the grade of a child who already plays without one, keeping every bit of their progress ("Not now" leaves
## it unpicked and it is not asked again). Names stay in each child's own profile and are never logged.

## The grade choices, as on the web (profile/grades.ts GRADE_CHOICES): value, label.
const GRADE_CHOICES := [
	["K", "Kindergarten"], ["1", "1st grade"], ["2", "2nd grade"], ["3", "3rd grade"],
	["4", "4th grade"], ["5", "5th grade"], ["not_sure", "Not sure"],
]

## The grow factor for buttons and gaps (UiTheme.tap_scale), set before the panel enters the tree.
var k := 1.0
var question: VBoxContainer  # the one-time grade question, hidden when no child needs it
var question_label: Label
var question_id := ""
var list: VBoxContainer  # one row per child
var add_button: Button
var name_row: VBoxContainer  # the name step (adding a child, or changing a name)
var name_title: Label
var name_box: LineEdit
var name_msg: Label
var grade_row: VBoxContainer  # the new child's grade step
var grade_title: Label
var _naming := ""  # "" while adding a child, else the id of the child being renamed
var _new_name := ""  # the name typed for the child being added


func _ready() -> void:
	add_theme_constant_override("separation", roundi(14 * k))
	question = _section()
	question_label = _label("")
	question.add_child(question_label)
	question.add_child(_label("Every bit of their progress stays as it is; the grade only sets where new places start."))
	question.add_child(_grades(func(g: String): answer_question(g), "Not now", func(): answer_question(null)))
	var h := _label("Children")
	h.add_theme_font_size_override("font_size", roundi(36 * k))
	add_child(h)
	list = VBoxContainer.new()
	list.add_theme_constant_override("separation", roundi(10 * k))
	add_child(list)
	add_button = _button("Add a child", 280)
	add_button.pressed.connect(func(): ask_name(""))
	add_child(add_button)
	_build_name_row()
	grade_row = _section()
	grade_title = _label("")
	grade_row.add_child(grade_title)
	grade_row.add_child(_grades(func(g: String): add_child_with_grade(g), "Back", func(): _show_steps(false, false)))
	refresh()


## Focus the first thing to do: the grade question when it shows, else "Add a child".
func focus_first() -> void:
	var first: Control = (question.get_child(2).get_child(0) as Control) if question.visible else add_button
	first.grab_focus()


## Re-read the children: the list, and whether a child's grade is asked.
func refresh() -> void:
	for c in list.get_children():
		c.queue_free()
	var n := 0
	for p in Game.profiles():
		var row := HFlowContainer.new()
		row.add_theme_constant_override("h_separation", roundi(12 * k))
		var label := ChildName.label(p, n)
		var words := _label("%s · %s%s" % [label, grade_label(p.get("grade_picked")), " · playing now" if str(p.id) == str(Game.active_profile().id) else ""])
		words.size_flags_horizontal = Control.SIZE_EXPAND_FILL  # the words take the row's spare width
		row.add_child(words)
		var rename := _button("Change name", 220)
		rename.set("accessibility_name", "Change %s's name" % label)
		var id := str(p.id)
		rename.pressed.connect(func(): ask_name(id))
		row.add_child(rename)
		list.add_child(row)
		n += 1
	var asked := Game.grade_question_profile()
	question.visible = not asked.is_empty()
	question_id = str(asked.get("id", ""))
	if question.visible:
		question_label.text = "Which grade is %s in?" % ChildName.label(asked, _index_of(question_id))


## A grade pick in words: its label, "Preschool" for PK, or "No grade picked yet" when never asked.
static func grade_label(pick: Variant) -> String:
	if pick == null:
		return "No grade picked yet"
	if str(pick) == "PK":
		return "Preschool"
	for c in GRADE_CHOICES:
		if c[0] == str(pick):
			return c[1]
	return str(pick)


## The one-time grade question answered: a grade, or null for "not now".
func answer_question(grade: Variant) -> void:
	if question_id.is_empty():
		return
	Game.set_grade(question_id, grade)
	refresh()


## Open the name step: "" adds a child, an id renames that child.
func ask_name(id: String) -> void:
	_naming = id
	var p := Game.profile_by_id(id)
	name_title.text = "What is the new child's name?" if id.is_empty() else "Change %s's name" % ChildName.label(p, _index_of(id))
	name_box.text = ChildName.of(p)
	name_msg.text = ""
	_show_steps(true, false)
	name_box.grab_focus.call_deferred()


## The name step's button: a refused name says why; adding goes on to the grade, renaming saves.
func submit_name() -> void:
	if not _naming.is_empty():
		var saved := Game.set_child_name(_naming, name_box.text)
		if not saved.ok:
			name_msg.text = ChildName.problem_text(saved.problem)
			return
		_show_steps(false, false)
		refresh()
		return
	var check := ChildName.check(name_box.text)
	if not check.ok:
		name_msg.text = ChildName.problem_text(check.problem)
		return
	_new_name = check.name
	grade_title.text = "Which grade is %s in?" % _new_name
	_show_steps(false, true)


## Add the child with the name typed and the grade picked (a stray tap on "Add a child" alone adds nobody).
func add_child_with_grade(grade: String) -> String:
	var id := Game.add_profile(grade, _new_name)
	_new_name = ""
	_show_steps(false, false)
	refresh()
	return id


func _build_name_row() -> void:
	name_row = _section()
	name_title = _label("")
	name_row.add_child(name_title)
	name_box = LineEdit.new()
	name_box.custom_minimum_size = Vector2(360, 64) * k
	name_box.set("accessibility_name", "child's name")
	name_box.text_submitted.connect(func(_t): submit_name())
	name_row.add_child(name_box)
	name_msg = _label("")
	name_row.add_child(name_msg)
	var buttons := HFlowContainer.new()
	buttons.add_theme_constant_override("h_separation", roundi(12 * k))
	var go := _button("Next", 160)
	go.pressed.connect(submit_name)
	buttons.add_child(go)
	var back := _button("Back", 160)
	back.pressed.connect(func(): _show_steps(false, false))
	buttons.add_child(back)
	name_row.add_child(buttons)


## Show the name step, the grade step, or neither (then "Add a child" again).
func _show_steps(naming: bool, grading: bool) -> void:
	name_row.visible = naming
	grade_row.visible = grading
	add_button.visible = not (naming or grading)
	if grading:
		(grade_row.get_child(1).get_child(0) as Control).grab_focus.call_deferred()
	elif not naming:
		add_button.grab_focus.call_deferred()


## The grade buttons, then one more button (`last`), flowing onto as many lines as the width needs.
func _grades(pick: Callable, last: String, on_last: Callable) -> HFlowContainer:
	var flow := HFlowContainer.new()
	flow.add_theme_constant_override("h_separation", roundi(12 * k))
	flow.add_theme_constant_override("v_separation", roundi(12 * k))
	for choice in GRADE_CHOICES:
		var b := _button(choice[1], 200)
		var value: String = choice[0]
		b.pressed.connect(func(): pick.call(value))
		flow.add_child(b)
	var other := _button(last, 160)
	other.pressed.connect(on_last)
	flow.add_child(other)
	return flow


func _section() -> VBoxContainer:
	var v := VBoxContainer.new()
	v.visible = false
	v.add_theme_constant_override("separation", roundi(10 * k))
	add_child(v)
	return v


func _label(text: String) -> Label:
	var l := Label.new()
	l.text = text
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size.x = 300 * k
	return l


func _button(text: String, width: float) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(width, UiTheme.BUTTON_HEIGHT) * k
	return b


func _index_of(id: String) -> int:
	var i := 0
	for p in Game.profiles():
		if str(p.id) == id:
			return i
		i += 1
	return 0
