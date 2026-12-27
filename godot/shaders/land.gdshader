shader_type canvas_item;
// Wonderlings moving lands: one shader for all 14. Built from land_core.glsl, the same text the review page runs.
// Every clock is fract(time / period), so each motion loops without a jump.
const float LTAU = 6.28318530718;
const vec2 MAPSZ = vec2(1664.0, 928.0);
uniform float uT = 0.0;
uniform sampler2D uPlate : filter_linear, repeat_disable;
uniform sampler2D uMask : filter_linear, repeat_disable;
uniform sampler2D uWave1 : filter_linear, repeat_disable;
uniform sampler2D uWave2 : filter_linear, repeat_disable;
uniform sampler2D uSway : filter_linear, repeat_disable;
uniform vec4 uPer = vec4(3.5, 2.4, 1.5, 1.0);
uniform vec4 uLook = vec4(0.26, 0.12, 0.3, 0.18);
uniform vec4 uHeat = vec4(0.0, 0.0, 0.0, 1.0);
uniform vec4 uShade = vec4(0.0, 1.0, 1.0, 0.0);
uniform vec4 uCaus = vec4(0.0, 1.0, 0.0, 1.0);
uniform vec4 uRings[12];
uniform vec4 uSwayP = vec4(5.0, 8.0, 900.0, 2.0);
uniform vec3 uHi = vec3(0.86, 0.96, 0.95);
uniform vec3 uFallC = vec3(0.9, 0.34, 0.62);
uniform vec3 uGlowC = vec3(1.0, 0.9, 0.6);
uniform vec2 uGlow = vec2(6.0, 0.3);
uniform vec4 uTaps[4]; // a child's taps: x, y in map px, age in seconds, strength (0 = none). Only in the game, not on the review page
uniform float uEdge = 0.0; // map px over which the border melts into a wider picture behind

// Shared by the review page (WebGL2) and Godot 4: the same text is pasted into both shaders.
float osc01(float per, float ph) { return 0.5 + 0.5 * sin(LTAU * (fract(uT / per) + ph)); }
vec2 swayAt(vec2 uv) {
	vec2 px = uv * MAPSZ;
	vec3 s = texture(uSway, uv).rgb;
	vec2 v = (s.rg - vec2(0.50196)) * 28.0;
	if (s.b > 0.497) {			// flags, steam: the quick clock, wave runs from the fixed end to the free end
		float q = LTAU * (fract(uT / uSwayP.w) - (s.b - 0.5) * 2.04);
		return v * (0.82 * sin(q) + 0.18 * sin(2.0 * q + 1.0));
	}
	float ph = LTAU * (s.b * 2.04 + px.x / uSwayP.z);
	float a = LTAU * fract(uT / uSwayP.x), b = LTAU * fract(uT / uSwayP.y);
	float g = 0.72 + 0.28 * sin(b - px.x * 0.0045);
	return v * (g * sin(a - ph) + 0.22 * sin(2.0 * a + ph * 1.7 + px.y * 0.02));
}
vec3 landColor(vec2 uv) {
	vec2 px = uv * MAPSZ;
	vec3 m = texture(uMask, uv).rgb;
	float wat = m.r, fall = m.g;
	vec4 w = vec4(0.0);
	vec2 g2 = texture(uWave2, uv).rg;
	w.xyz = texture(uWave1, uv).rgb * 2.0 - 1.0;
	w.w = g2.r * 2.0 - 1.0;
	vec4 p = LTAU * vec4(fract(uT / uPer.x), fract(uT / uPer.y), fract(uT / uPer.z), fract(uT / uPer.w));
	float r1 = w.x * cos(p.x) - w.y * sin(p.x);
	float r2 = w.z * cos(p.y) - w.w * sin(p.y);
	float f1 = w.x * cos(p.z) - w.y * sin(p.z);
	float f2 = w.z * cos(p.w) - w.w * sin(p.w);
	float h = r1 * 0.62 + r2 * 0.38;
	// rings that spread and fade
	float ring = 0.0;
	for (int i = 0; i < 12; i++) {
		vec4 q = uRings[i];
		if (q.z < 1.0) { continue; }
		vec2 dd = (px - q.xy) * vec2(1.0, 1.9);
		float dist = length(dd);
		for (int k = 0; k < 2; k++) {
			float u = fract(uT / q.w + float(i) * 0.37 + float(k) * 0.5);
			float x = (dist - u * q.z) / (2.2 + 2.6 * u);
			ring += exp(-x * x) * (1.0 - u) * smoothstep(0.0, 0.12, u);
		}
	}
	ring = min(ring, 1.0) * wat;
	vec2 d = swayAt(uv) + vec2(r1 * 1.6 + ring * 1.5, r2 * 0.9) * wat;
	// heat shimmer in a band of the map
	float band = smoothstep(uHeat.x, uHeat.x + 40.0, px.y) * (1.0 - smoothstep(uHeat.y - 40.0, uHeat.y, px.y));
	float ha = LTAU * fract(uT / uHeat.w);
	d.x += uHeat.z * band * texture(uWave2, uv).b * (sin(px.y * 0.115 - ha * 2.0) * 0.7 + sin(px.y * 0.052 + px.x * 0.010 - ha) * 0.6) * (1.0 - wat);
	vec3 c = texture(uPlate, uv - d / MAPSZ).rgb;
	// flowing water: soft swells, bright dashes that travel with the stream, a breathing line at the bank
	float dash = smoothstep(uLook.x, uLook.x + 0.24, h) * (1.0 - 0.55 * smoothstep(uLook.x + 0.26, uLook.x + 0.6, h));
	float bankd = m.b * 32.0;
	float edge = (1.0 - smoothstep(0.8, 3.2, abs(bankd - 5.0 - 2.4 * r1))) * smoothstep(-0.45, 0.35, h);
	vec3 wc = c * (1.0 + uLook.y * h) + uHi * (dash * uLook.z + edge * uLook.w + ring * 0.55) * (1.15 - 0.35 * dot(c, vec3(0.333)));
	c = mix(c, wc, wat);
	// falling water: long streaks running down the sheet
	float fh = f1 * 0.60 + f2 * 0.55;
	vec3 fc = mix(c * uFallC.x, mix(c, vec3(1.0), uFallC.y), smoothstep(-0.55, 0.15, fh));
	fc = mix(fc, vec3(1.0), smoothstep(0.18, 0.62, fh) * uFallC.z);
	c = mix(c, fc, fall);
	// big soft cloud shadows
	if (uShade.x > 0.001) {
		float sx = px.x / uShade.z - fract(uT / uShade.y) * 2.0;
		float cl = sin(LTAU * (sx * 0.5) + sin(px.y * 0.0085) * 1.3) * 0.5 + sin(LTAU * sx + px.y * 0.012 + 1.7) * 0.32 + sin(px.y * 0.014 - LTAU * sx * 0.5) * 0.25;
		c *= 1.0 - uShade.x * smoothstep(0.12, 0.62, cl) * smoothstep(uShade.w, uShade.w + 90.0, px.y);
	}
	// moving net of light (under water)
	if (uCaus.x > 0.001) {
		float a = LTAU * fract(uT / uCaus.y);
		vec2 q = px * 0.021; q.y *= 1.5;
		vec2 o = q + vec2(sin(q.y * 1.3 + a), cos(q.x * 1.1 - a)) * 0.75;
		o += vec2(sin(o.y * 1.9 - a), sin(o.x * 1.7 + a)) * 0.45;
		float n = abs(sin(o.x) * sin(o.y));
		c += uCaus.x * pow(1.0 - n, 9.0) * vec3(0.95, 1.0, 0.72) * smoothstep(uCaus.z, uCaus.w, px.y);
	}
	// breathing light
	float gl = g2.g * osc01(uGlow.x, 0.13 * sin(px.x * 0.011) );
	c += (c * 0.75 + uGlowC * 0.25) * gl * uGlow.y;
	return clamp(c, 0.0, 1.0);
}

void fragment() {
	vec2 rim = min(UV, vec2(1.0) - UV) * MAPSZ;
	float keep = uEdge < 0.5 ? 1.0 : smoothstep(0.0, uEdge, min(rim.x, rim.y));
	vec3 c = landColor(UV);
	// a ring that spreads from each tap: clear on water, barely there on land
	float wat = texture(uMask, UV).r;
	for (int i = 0; i < 4; i++) {
		vec4 t = uTaps[i];
		if (t.w < 0.001) { continue; }
		float x = (length((UV * MAPSZ - t.xy) * vec2(1.0, 1.6)) - t.z * 170.0) / (9.0 + 9.0 * t.z);
		c += vec3(0.78, 0.94, 1.0) * exp(-x * x) * (1.0 - t.z / 2.2) * t.w * (0.06 + 0.6 * wat);
	}
	COLOR = vec4(clamp(c, 0.0, 1.0), keep);
}
