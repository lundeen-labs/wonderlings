shader_type canvas_item;
render_mode blend_premul_alpha, unshaded;
// Petals, puffs, gears, sails: vertex colour carries alpha (r), how much it adds light (g) and what it hides behind (b).
uniform sampler2D uMask : filter_linear, repeat_disable;
uniform sampler2D uWave2 : filter_linear, repeat_disable;
uniform float uEdge = 0.0;
varying vec2 map_uv;
varying vec3 how;

void vertex() {
	map_uv = VERTEX / vec2(1664.0, 928.0);
	how = COLOR.rgb;
}

void fragment() {
	vec4 c = texture(TEXTURE, UV);
	float a = c.a * how.x;
	if (how.z > 0.75) {			// only over water
		vec2 w = texture(uMask, map_uv).rg;
		a *= max(w.r, w.g);
	} else if (how.z > 0.25) {	// only inside the land's own clip mask (behind hills, in the sky)
		a *= texture(uWave2, map_uv).b;
	}
	if (uEdge > 0.5) {
		vec2 rim = min(map_uv, vec2(1.0) - map_uv) * vec2(1664.0, 928.0);
		a *= smoothstep(0.0, uEdge, min(rim.x, rim.y));
	}
	COLOR = vec4(c.rgb * a, a * (1.0 - how.y));
}
