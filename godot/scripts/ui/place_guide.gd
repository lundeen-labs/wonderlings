class_name PlaceGuide
extends Control
## The place's own animal (the one whose voice the bubble speaks) reacts to the child's
## hands: Beaker the Monkey in Banana Grove, Rhythm the Frog at Lily Pond, Atlas the
## Gorilla on Tower Cliffs, Pixel the Chameleon on Seesaw River (the web build's
## game/guides.ts JUNGLE_REGIONS). There is no companion animal: no one travels with the
## child or stands on the map (2026-12-10).
##
## The mood model is the web build's: a BASE mood follows the activity (idle, think
## during a hint, cheer in the celebration) and a short TRANSIENT reaction follows the
## child's hands (watch a lifted piece, munch when it lands, shrug when it goes home).
## The animal reacts to ACTIONS, never to whether the board is currently right, so a
## child can't "watch the animal until it smiles" instead of counting.
##
## Motion (breathing, blinking, jumps) is skipped under reduced motion / calm mode;
## the FACE still changes, so a still animal still reacts.

## Each region's own animal: its cast id, name, and the colours and feature it is drawn with.
const GUIDES := {
	"number_meadow": {"id": "beaker", "name": "Beaker the Monkey", "body": "#b7793f", "edge": "#6b4423", "feature": "ears"},
	"fact_forest": {"id": "rhythm", "name": "Rhythm the Frog", "body": "#4caf50", "edge": "#1b5e20", "feature": "eyes_up"},
	"place_valley": {"id": "atlas", "name": "Atlas the Gorilla", "body": "#5f6368", "edge": "#2b2d30", "feature": "brow"},
	"balance_bay": {"id": "pixel", "name": "Pixel the Chameleon", "body": "#26a69a", "edge": "#00695c", "feature": "crest"},
}

var region_id := "number_meadow"
## The animal's cast id ("beaker"), the same id as the web build's guide.
var animal := "beaker"
var animal_name := "Beaker the Monkey"
const REACTION_S := 0.52

var base_mood := "idle"
var mood := "idle"
var _blink := false
var _anim: Tween
var _idle: Tween
var _settle_timer: Timer
var _blink_timer: Timer


## Become the animal of this region (the place being played). Returns self.
func setup(region: String) -> PlaceGuide:
	region_id = region if GUIDES.has(region) else "number_meadow"
	var g: Dictionary = GUIDES[region_id]
	animal = g.id
	animal_name = g.name
	set_meta("animal", animal)
	tooltip_text = animal_name
	queue_redraw()
	return self


func _ready() -> void:
	if not has_meta("animal"):
		setup(region_id)
	custom_minimum_size = Vector2(120, 120)
	size = custom_minimum_size
	pivot_offset = Vector2(60, 110)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_settle_timer = Timer.new()
	_settle_timer.one_shot = true
	_settle_timer.timeout.connect(settle)
	add_child(_settle_timer)
	_blink_timer = Timer.new()
	_blink_timer.wait_time = 3.8
	_blink_timer.timeout.connect(_do_blink)
	add_child(_blink_timer)
	_blink_timer.start()
	_start_idle()


func set_phase(phase: String) -> void:
	base_mood = "think" if phase == "hinting" else ("cheer" if phase == "celebrating" else "idle")
	_set_mood(base_mood)


func react_pickup() -> void:
	if base_mood == "cheer":
		return
	_set_mood("watch")


func react_drop(landed: bool) -> void:
	if base_mood == "cheer":
		return
	_set_mood("munch" if landed else "shrug")
	_settle_timer.start(REACTION_S)


func settle() -> void:
	if mood != "watch":
		_set_mood(base_mood)


func _set_mood(m: String) -> void:
	mood = m
	set_meta("mood", m)
	queue_redraw()
	_play(m)


func _kill() -> void:
	if _anim != null and _anim.is_valid():
		_anim.kill()
	rotation = 0.0
	scale = Vector2.ONE
	position.y = get_meta("rest_y", position.y)


func _start_idle() -> void:
	if not Game.motion_allowed():
		return
	_idle = create_tween().set_loops()
	_idle.tween_property(self, "scale", Vector2(1.03, 0.97), 1.3).set_trans(Tween.TRANS_SINE)
	_idle.tween_property(self, "scale", Vector2.ONE, 1.3).set_trans(Tween.TRANS_SINE)


func _play(m: String) -> void:
	if not has_meta("rest_y"):
		set_meta("rest_y", position.y)
	_kill()
	if not Game.motion_allowed():
		return
	if _idle != null and _idle.is_valid():
		_idle.kill()
	match m:
		"munch":
			_anim = create_tween()
			_anim.tween_property(self, "scale", Vector2(1.14, 0.84), 0.1)
			_anim.tween_property(self, "scale", Vector2(0.94, 1.08), 0.12)
			_anim.tween_property(self, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_ELASTIC)
		"shrug":
			_anim = create_tween()
			_anim.tween_property(self, "rotation", -0.13, 0.15)
			_anim.tween_property(self, "rotation", 0.09, 0.15)
			_anim.tween_property(self, "rotation", 0.0, 0.15)
		"think":
			_anim = create_tween().set_loops()
			_anim.tween_property(self, "rotation", -0.07, 1.2).set_trans(Tween.TRANS_SINE)
			_anim.tween_property(self, "rotation", 0.07, 1.2).set_trans(Tween.TRANS_SINE)
		"cheer":
			var rest: float = get_meta("rest_y")
			_anim = create_tween().set_loops()
			_anim.tween_property(self, "scale", Vector2(1.12, 0.85), 0.1)
			_anim.tween_property(self, "position:y", rest - 34, 0.24).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			_anim.parallel().tween_property(self, "scale", Vector2(0.92, 1.1), 0.24)
			_anim.tween_property(self, "position:y", rest, 0.22).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
			_anim.parallel().tween_property(self, "scale", Vector2.ONE, 0.22)
		_:
			_start_idle()


func _do_blink() -> void:
	if not Game.motion_allowed() or mood == "cheer" or mood == "munch":
		return
	_blink = true
	queue_redraw()
	get_tree().create_timer(0.12).timeout.connect(func():
		_blink = false
		queue_redraw())


func _draw() -> void:
	var k := size.x / 72.0
	draw_set_transform(Vector2.ZERO, 0.0, Vector2(k, k))
	var ink := Art.INK
	var g: Dictionary = GUIDES[region_id]
	var body := Color(g.body)
	var body_edge := Color(g.edge)
	Art.draw_ellipse(self, Vector2(36, 66), 14, 4, Color(0, 0, 0, 0.22), Color(0, 0, 0, 0), 0.0)
	# arms
	if mood == "cheer":
		draw_line(Vector2(19, 38), Vector2(9, 22), body_edge, 4.0, true)
		draw_line(Vector2(53, 38), Vector2(63, 22), body_edge, 4.0, true)
	else:
		draw_line(Vector2(19, 42), Vector2(12, 50), body_edge, 4.0, true)
		draw_line(Vector2(53, 42), Vector2(60, 50), body_edge, 4.0, true)
	for fx in [26.0, 46.0]:
		draw_circle(Vector2(fx, 62), 5.5, Art.ORANGE)
		draw_arc(Vector2(fx, 62), 5.5, 0, TAU, 20, Color("#9a5b00"), 2.0, true)
	if g.feature == "ears":  # the monkey's round ears
		for ex in [16.0, 56.0]:
			draw_circle(Vector2(ex, 30), 7, body)
			draw_arc(Vector2(ex, 30), 7, 0, TAU, 20, body_edge, 2.5, true)
			draw_circle(Vector2(ex, 30), 3.5, Color("#f3d2a2"))
	elif g.feature == "crest":  # the chameleon's curled tail
		draw_arc(Vector2(60, 56), 7, -PI / 2, PI, 18, body_edge, 4.0, true)
	Art.rounded_box(self, Rect2(Vector2(18, 16), Vector2(36, 46)), body, body_edge, 18, 3)
	if g.feature == "ears":  # a pale face
		Art.draw_ellipse(self, Vector2(36, 40), 13, 11, Color("#f3d2a2"), Color(0, 0, 0, 0), 0.0)
	draw_circle(Vector2(24, 42), 3.5, Color("#f9c0c0"))
	draw_circle(Vector2(48, 42), 3.5, Color("#f9c0c0"))
	# eyes
	if mood == "cheer" or mood == "munch" or _blink:
		for ex in [28.0, 44.0]:
			draw_arc(Vector2(ex, 35), 5.0, PI + 0.3, TAU - 0.3, 12, ink, 2.5, true)
	else:
		var d := Vector2(0, 2) if mood == "watch" else (Vector2(1.5, -2) if mood == "think" else Vector2.ZERO)
		for ex in [28.0, 44.0]:
			draw_circle(Vector2(ex, 33), 6, Color.WHITE)
			draw_arc(Vector2(ex, 33), 6, 0, TAU, 20, ink, 2.0, true)
			draw_circle(Vector2(ex, 33) + d, 2.6, ink)
			draw_circle(Vector2(ex + 1.2, 31.6) + d, 0.9, Color.WHITE)
	# mouth
	match mood:
		"munch":
			Art.draw_ellipse(self, Vector2(36, 46), 6, 5, Color("#7c2d12"), ink, 2.0)
		"cheer":
			draw_colored_polygon(PackedVector2Array([Vector2(28, 42), Vector2(36, 52), Vector2(44, 42)]), Color("#7c2d12"))
		"watch":
			draw_circle(Vector2(36, 45), 2.8, ink)
		"think":
			draw_line(Vector2(32, 45), Vector2(40, 44), ink, 2.5, true)
		"shrug":
			draw_arc(Vector2(36, 50), 6, PI + 0.6, TAU - 0.6, 12, ink, 2.5, true)
		_:
			draw_arc(Vector2(36, 40), 6, 0.6, PI - 0.6, 12, ink, 2.5, true)
	match g.feature:
		"eyes_up":  # the frog's eyes bulge on top of its head
			for ex in [27.0, 45.0]:
				draw_circle(Vector2(ex, 17), 5, body)
				draw_arc(Vector2(ex, 17), 5, PI, TAU, 12, body_edge, 2.5, true)
		"brow":  # the gorilla's heavy brow
			draw_line(Vector2(22, 26), Vector2(50, 26), body_edge, 5.0, true)
		"crest":  # the chameleon's crest
			draw_colored_polygon(PackedVector2Array([Vector2(28, 17), Vector2(36, 6), Vector2(44, 17)]), body_edge)
	if mood == "think":
		draw_circle(Vector2(58, 14), 2, Art.SKY)
		draw_circle(Vector2(64, 8), 3, Art.SKY)
	draw_set_transform(Vector2.ZERO)
