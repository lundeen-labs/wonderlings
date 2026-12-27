class_name MapFit
extends RefCounted
## Where a painted map goes on a screen, so that every animal, its card and the buttons fit.

## Place cards aim for this many screen pixels for each unit, and never grow past `BIGGEST_CARD` times.
const READABLE := 0.74
const BIGGEST_CARD := 1.5
const CARD_GAP := 10.0
const SEARCH := 40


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


## How many screen pixels one unit of the layout covers: 1 on a 1280 x 800 tablet, about 0.49 on a phone.
static func pixels(view: Viewport) -> float:
	return view.get_final_transform().get_scale().y


## How much bigger the place cards are drawn on a small screen, where the words would be tiny.
static func card_scale(pixels: float) -> float:
	return clampf(READABLE / maxf(pixels, 0.01), 1.0, BIGGEST_CARD)


## Where a card that belongs to `speaker` goes: beside it, inside `area`, on top of nothing in `others`.
## When every spot touches something it takes the one that hides least, and never hides the speaker.
static func beside(card: Vector2, speaker: Rect2, others: Array, area: Rect2) -> Rect2:
	var middle := speaker.get_center()
	var left := speaker.position.x - card.x - CARD_GAP
	var right := speaker.end.x + CARD_GAP
	var above := speaker.position.y - card.y - CARD_GAP
	var below := speaker.end.y + CARD_GAP
	var spots: Array[Vector2] = [
		Vector2(middle.x - card.x * 0.5, below),
		Vector2(right, middle.y - card.y * 0.5), Vector2(left, middle.y - card.y * 0.5),
		Vector2(right, speaker.end.y - card.y), Vector2(left, speaker.end.y - card.y),
		Vector2(right, speaker.position.y), Vector2(left, speaker.position.y),
		Vector2(middle.x - card.x * 0.5, above),
		Vector2(speaker.position.x, below), Vector2(speaker.end.x - card.x, below),
		Vector2(right, above), Vector2(left, above), Vector2(right, below), Vector2(left, below),
	]
	for spot: Vector2 in spots:
		var box := Rect2(spot.min(area.end - card).max(area.position), card)
		if _hidden(box, speaker, others) == 0.0:
			return box
	# No tidy spot is free: look everywhere for the one that hides least, then the nearest
	var best := Rect2(area.position, card)
	var least := INF
	var room := (area.size - card).max(Vector2.ZERO)
	for ix in SEARCH + 1:
		for iy in SEARCH + 1:
			var box := Rect2(area.position + room * Vector2(ix, iy) / SEARCH, card)
			var cost := _hidden(box, speaker, others) * 1000.0 + box.get_center().distance_to(middle)
			if cost < least:
				least = cost
				best = box
	return best


## How much of the animals and cards `box` would hide. The speaker counts most.
static func _hidden(box: Rect2, speaker: Rect2, others: Array) -> float:
	var hidden := box.intersection(speaker).get_area() * 1000.0
	for other: Rect2 in others:
		hidden += box.intersection(other).get_area()
	return hidden
