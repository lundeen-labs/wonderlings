shader_type canvas_item;

// Unified GL Compatibility-safe 2D calm living-environment shader.
// Isolates slow laminar water flow (m.r), soft bush rustle (m.g), and faint wind ribbons
// while keeping ground/terrain locked and sparkles minimal (zero motion sickness).

uniform sampler2D mask_tex : hint_default_black, filter_linear;
uniform float time_sec = 0.0;
uniform float wind_gust = 0.0;
uniform float still_mode = 0.0;
uniform vec4 ripples[4]; // (u, v, age_sec, strength)
uniform vec4 covered = vec4(2.0, 2.0, -1.0, -1.0); // UV rect (left, top, right, bottom) hidden behind LandMotion: not worth drawing
varying vec4 v_mod;

void vertex() {
	v_mod = COLOR;
}

void fragment() {
	vec2 uv = UV;
	if (uv.x > covered.x && uv.y > covered.y && uv.x < covered.z && uv.y < covered.w) {
		discard;
	}
	vec3 m = texture(mask_tex, uv).rgb;
	float water = m.r;
	float foliage = m.g * (1.0 - water);
	float live = 1.0 - step(0.5, still_mode);

	// Soft masked foliage rustle and slow directional water flow; non-masked terrain holds steady
	vec2 foliage_offset = vec2(
		sin(uv.y * 12.0 + uv.x * 7.5 + time_sec * 0.62) * (wind_gust * 0.00058),
		sin(uv.x * 10.0 + time_sec * 0.46) * (wind_gust * 0.00020)
	) * foliage * live;
	vec2 water_offset = vec2(
		sin(uv.y * 22.0 - time_sec * 0.75 + uv.x * 8.0) * 0.00075,
		cos(uv.x * 18.0 - time_sec * 0.60) * 0.00045
	) * water * live;
	vec2 ripple_uv = vec2(0.0);

	// Soft water-only ripple waves + gentle shimmer from interactive taps
	float ripple_glint = 0.0;
	for (int i = 0; i < 4; i++) {
		vec4 r = ripples[i];
		if (r.w > 0.001 && r.z >= 0.0 && r.z < 2.2) {
			vec2 delta = uv - r.xy;
			delta.x *= 1.6;
			float dist = length(delta);
			float front = r.z * 0.28;
			float band = exp(-pow((dist - front) * 28.0, 2.0));
			float decay = (1.0 - r.z / 2.2) * r.w * band;
			ripple_uv += normalize(delta + vec2(0.0001)) * decay * 0.0016 * water * live;
			ripple_glint += decay * (0.04 + water * 0.10);
		}
	}

	vec2 sample_uv = clamp(uv + foliage_offset + water_offset + ripple_uv, vec2(0.001), vec2(0.999));
	vec4 col = texture(TEXTURE, sample_uv);

	float w2 = sin((uv.x + uv.y) * 34.0 - time_sec * 0.72) * cos(uv.x * 26.0 + time_sec * 0.56);
	float sparkle = smoothstep(0.65, 1.0, 0.5 + 0.5 * w2) * water * live * 0.05;
	float sunbeam = smoothstep(0.0, 1.0, 1.0 - (uv.x * 0.55 + uv.y * 0.75)) * 0.022;
	float wind_wisp = smoothstep(0.45, 0.96, sin(uv.x * 7.5 - time_sec * 0.45 + sin(uv.y * 4.5 + time_sec * 0.18) * 1.4)) * smoothstep(0.75, 0.12, uv.y) * live * (0.024 * wind_gust);
	col.rgb += vec3(0.78, 0.94, 1.0) * (sparkle + ripple_glint * live);
	col.rgb += vec3(1.0, 0.95, 0.78) * (sunbeam + wind_wisp);
	col.rgb = clamp(col.rgb, vec3(0.0), vec3(1.0));
	COLOR = col * v_mod;
}
