class_name PlayOffers
extends HFlowContainer
## The step 3 offers beside Done (web player/HintBubble.tsx and shell/RoundCard.tsx): "Try an easier one" (the
## skill underneath, after misses on two different questions) and the practice-round offer with only the child's
## own last count ("Last time: 7"), then the round's count when it ends. No clock is shown, nothing is won.
## Buttons are the theme's (at least 56 CSS pixels to tap) and wrap onto a second line on a narrow screen; the
## row sits under Done, empty and without height when nothing stands.

const ROUND_OFFER := "Want a quick round of facts?"
var _buttons: Array = []
var line := ""
var screen: Control  # the activity screen: its question, next_activity() and _show_steps()


func _init(p_screen: Control = null) -> void:
	screen = p_screen
	alignment = FlowContainer.ALIGNMENT_CENTER
	add_theme_constant_override("h_separation", 16)
	add_theme_constant_override("v_separation", 8)


## Take the skill underneath: the question is recorded as missed, then up to 3 of its questions come next.
func _take_underneath() -> void:
	Game.book.steps.take_underneath(screen.activity)
	clear()
	Game.record(screen.activity, false)
	screen.next_activity()


## Yes: the round's first question replaces this one. Not now: the offer goes for this visit.
func _answer_round(yes: bool) -> void:
	Game.book.steps.answer_round(yes, Game.now_ms())
	if yes:
		screen.next_activity()
	else:
		screen._show_steps(screen._served_now())


func _round_seen() -> void:
	Game.book.steps.round_done = -1
	screen._show_steps(screen._served_now())


func clear() -> void:
	for b in _buttons:
		b.queue_free()
	_buttons.clear()
	line = ""


func _add(text: String, on_press: Callable) -> void:
	var b := UiTheme.primary(Button.new())
	b.text = text
	b.set("accessibility_name", text)
	b.pressed.connect(on_press)
	add_child(b)
	_buttons.append(b)


## After a first-try miss: the offer the rules brought (only the skill underneath is a button here: Godot
## boards draw objects only, so there is no picture version to offer).
func show_offer(offer: Variant) -> void:
	clear()
	if offer is Dictionary and offer.get("kind") == "underneath":
		line = "Want to try an easier one first?"
		_add("Try an easier one", _take_underneath)


## Before a question is tried: the round offer, or the count of a round just ended. Returns the line to show.
func show_round(offer: Dictionary, done: int) -> String:
	clear()
	if done >= 0:
		line = "You answered %d!" % done
		_add("OK", _round_seen)
	elif not offer.is_empty():
		var last: Variant = offer.get("last_count")
		line = ROUND_OFFER if last == null else "%s Last time: %d" % [ROUND_OFFER, int(last)]
		_add("Yes!", _answer_round.bind(true))
		_add("Not now", _answer_round.bind(false))
	return line


## The words before the first try: a new skill's worked example beside its near twin, the thinking line (read
## aloud for K-1 where the device has a voice, Speech.say), and the round offer or its count, with its buttons.
func before_try(served: Dictionary, steps: PlaySteps) -> String:
	var lines := []
	if served.has("worked_example"):
		lines.append("%s %s %s" % [Worked.LEAD, Story.ask(served.worked_example), Worked.steps(served.worked_example)])
	if served.has("thinking"):
		lines.append(str(served.thinking.line))
		if served.thinking.get("read_aloud") == "always":
			Speech.say(str(served.thinking.line))
	clear()
	if steps != null and not steps.round_active():
		var round_line := show_round(steps.round_offer, steps.round_done)
		if round_line != "":
			lines.append(round_line)
	return " ".join(lines)
