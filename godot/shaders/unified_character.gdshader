shader_type canvas_item;

// Unified GL Compatibility-safe character shader so hand-painted sprites sit inside
// the same sunlit atmosphere and bounce light as the painted terrain beneath their feet.

uniform vec3 ground_tint = vec3(0.38, 0.62, 0.34);
uniform vec3 rim_color = vec3(1.0, 0.95, 0.76);
uniform vec3 atmosphere_tint = vec3(1.0, 0.99, 0.96);
uniform float rim_strength = 0.24;
varying vec4 v_mod;

void vertex() {
	v_mod = COLOR;
}

void fragment() {
	vec4 tex = texture(TEXTURE, UV);
	vec3 rgb = tex.rgb;

	// Directional upper-left sun rim near sprite edge silhouette
	vec2 sun_step = TEXTURE_PIXEL_SIZE * vec2(2.6, 2.6);
	float neighbor_a = texture(TEXTURE, UV - sun_step).a;
	float edge_rim = clamp(tex.a - neighbor_a, 0.0, 1.0) * step(0.15, tex.a);
	float top_left = clamp(1.15 - (UV.x * 0.45 + UV.y * 0.75), 0.0, 1.0);
	rgb = mix(rgb, rim_color, edge_rim * top_left * rim_strength);

	// Ground bounce light upward into bottom 26% of character silhouette
	float foot_bounce = smoothstep(0.70, 0.98, UV.y) * 0.14 * tex.a;
	rgb = mix(rgb, rgb * 0.75 + ground_tint * 0.48, foot_bounce);

	// Global scene atmospheric harmonization so black levels and warmth match the backdrop
	rgb *= atmosphere_tint;
	COLOR = vec4(rgb, tex.a) * v_mod;
}
