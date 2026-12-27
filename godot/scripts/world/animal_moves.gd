class_name AnimalMoves
extends RefCounted
## How an animal moves from its one standing picture: a slow breath, and one short movement for each
## `AnimalAI` action. The older painted frames change an animal's colours, size or body from one to the
## next, so they are not played. Every movement is worked out for the exact moment, so it is as smooth as
## the screen, and it starts and ends standing still.

## How long each movement takes.
const SECONDS := {
	"welcome": 1.65,
	"gesture": 1.45,
	"attention": 1.45,
	"encourage": 1.45,
	"hint": 1.75,
	"demonstrate": 2.2,
	"celebrate1": 1.55,
}
## These never leave their spot: a frog painted with its lily pad, a sloth in a hammock, an otter afloat.
const STAY_DOWN := ["rhythm", "zen", "otto"]
## The breath the art pipeline used to paint (0 to 2.2% taller from the feet), as one smooth curve.
const BREATH := 0.022
const BREATH_S := 2.6


## How much taller a breathing animal is at `age_s`, as a share of its height.
static func breath(age_s: float) -> float:
	return BREATH * (0.5 - 0.5 * cos(TAU * age_s / BREATH_S))


## The pose at `x` (0 to 1) of a move. `lift` is how far the feet are off the ground, as a share of the
## picture; `lean` turns it about the feet, in radians; `stretch` makes it taller and slimmer (or, below
## 0, shorter and wider), as a share of its height.
static func pose(move: String, x: float, animal := "") -> Dictionary:
	var p := {"lift": 0.0, "lean": 0.0, "stretch": 0.0}
	if x <= 0.0 or x >= 1.0:
		return p
	match move:
		"welcome": # crouch, hop, a smaller hop, settle
			p.lift = 0.11 * _hop(x, 0.14, 0.42) + 0.055 * _hop(x, 0.52, 0.74)
			p.stretch = (
				-0.085 * _swell(x, 0.0, 0.2) + 0.05 * _swell(x, 0.12, 0.44)
				- 0.06 * _swell(x, 0.4, 0.56) - 0.03 * _swell(x, 0.72, 0.92)
			)
			p.lean = 0.045 * sin(TAU * x) * _swell(x, 0.0, 1.0)
		"gesture": # a friendly sway to each side
			p.lean = 0.085 * sin(TAU * x) * _swell(x, 0.0, 1.0)
		"attention": # stand tall and look
			p.stretch = 0.06 * _hold(x)
			p.lean = 0.035 * _hold(x)
		"encourage": # two nods
			p.stretch = -0.05 * _swell(x, 0.0, 0.5) - 0.05 * _swell(x, 0.45, 0.95)
		"hint": # a thoughtful tilt
			p.lean = -0.08 * _hold(x)
		"demonstrate": # sway, sway, nod
			p.lean = 0.07 * sin(TAU * 2.0 * x) * _swell(x, 0.0, 0.85)
			p.stretch = -0.045 * _swell(x, 0.7, 1.0)
		"celebrate1": # three hops
			p.lift = 0.1 * _hop(x, 0.1, 0.35) + 0.08 * _hop(x, 0.4, 0.62) + 0.05 * _hop(x, 0.67, 0.85)
			p.stretch = (
				-0.07 * _swell(x, 0.0, 0.16) - 0.05 * _swell(x, 0.33, 0.43)
				- 0.05 * _swell(x, 0.6, 0.7) - 0.03 * _swell(x, 0.83, 0.97)
			)
	if animal in STAY_DOWN:
		p.lean += 0.4 * p.lift * sin(TAU * x)
		p.lift = 0.0
	return p


## Up and down once between `a` and `b`, like something thrown.
static func _hop(x: float, a: float, b: float) -> float:
	var t := (x - a) / (b - a)
	return 4.0 * t * (1.0 - t) if t > 0.0 and t < 1.0 else 0.0


## Grows and fades once between `a` and `b`, with soft ends.
static func _swell(x: float, a: float, b: float) -> float:
	var t := (x - a) / (b - a)
	return pow(sin(PI * t), 2.0) if t > 0.0 and t < 1.0 else 0.0


## Eases in, holds, and eases out.
static func _hold(x: float) -> float:
	return smoothstep(0.0, 0.28, x) * (1.0 - smoothstep(0.68, 1.0, x))
