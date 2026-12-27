class_name PatchPicture
extends Control
## A picture stretched over this control, of which only some patches are drawn. The Jungle uses it
## for the wide painting (the border round the moving map) and for the few leaves in front of the
## animals, so no time goes on pixels that are hidden or empty.

var texture: Texture2D:
	set(value):
		texture = value
		queue_redraw()
## Parts of the picture to draw, in the picture's own pixels.
var patches: Array[Rect2] = []:
	set(value):
		patches = value
		queue_redraw()


## The four strips that are left of `whole` around `hole`.
static func around(whole: Vector2, hole: Rect2) -> Array[Rect2]:
	return [
		Rect2(0.0, 0.0, whole.x, hole.position.y),
		Rect2(0.0, hole.end.y, whole.x, whole.y - hole.end.y),
		Rect2(0.0, hole.position.y, hole.position.x, hole.size.y),
		Rect2(hole.end.x, hole.position.y, whole.x - hole.end.x, hole.size.y),
	]


func _ready() -> void:
	resized.connect(queue_redraw)


func _draw() -> void:
	if texture == null:
		return
	var k := size / texture.get_size()
	for p: Rect2 in patches:
		draw_texture_rect_region(texture, Rect2(p.position * k, p.size * k), p)
