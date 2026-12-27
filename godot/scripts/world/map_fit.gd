class_name MapFit
extends RefCounted
## Where a painted map goes on a screen, so that every animal, its card and the buttons fit.


## The map fills `view` while every stage keeps its room, and otherwise shrinks and slides just
## until they do. `before` is the room a stage needs left of and above the animal's feet, `after`
## right of and below them, in screen pixels. `bleed` is how much painting there is outside the
## map on each side, in map pixels: with it the painting always reaches the edges of the screen.
static func place(
	view: Vector2, map: Vector2, stages: Array, before: Vector2, after: Vector2,
	bleed := Vector2.ZERO, lean := Vector2.ZERO,
) -> Rect2:
	var low: Vector2 = stages[0]
	var high: Vector2 = stages[0]
	for s: Vector2 in stages:
		low = low.min(s)
		high = high.max(s)
	var cover := maxf(view.x / map.x, view.y / map.y)
	var fit := (view - before - after) / (high - low).max(Vector2.ONE)
	var k := minf(cover, minf(fit.x, fit.y))
	if bleed != Vector2.ZERO:
		var painted := map + bleed * 2.0
		k = maxf(k, maxf(view.x / painted.x, view.y / painted.y))
	var at := (view - map * k) / 2.0 + lean
	at = at.min(view - after - high * k).max(before - low * k)
	if bleed != Vector2.ZERO:
		at = at.min(bleed * k).max(view - (map + bleed) * k)
	return Rect2(at, map * k)
