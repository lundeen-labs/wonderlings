shader_type canvas_item;
render_mode blend_premul_alpha, unshaded;
// Tinker Canyon's gears, turning. Each gear is a wheel with thickness, seen from the side: the shader looks from
// its front to its back and shows the first metal it meets. The colour and light on the metal come from the
// painting (TEXTURE) and stay put while the wheel turns under them, as light does; alpha there is the painted hub.
const float GTAU = 6.28318530718;
const int DEEP = 16;		// looks from front to back, less than a map pixel apart
const int MOST = 12;
uniform vec4 uWhere[MOST];	// middle x and y, how narrow it is seen, how narrow its hole is seen
uniform vec4 uWheel[MOST];	// tooth end, tooth foot, hole, number of teeth
uniform vec4 uTooth[MOST];	// half a tooth at its foot and end, number of spokes, half a spoke
uniform vec4 uTurn[MOST];	// thickness across and down, angle of a tooth, angle of a spoke
varying flat int one;
varying vec2 at;

void vertex() {
	one = int(COLOR.r * 255.0 + 0.5);
	at = VERTEX;
}

float rounded(vec2 p, vec2 size, float r) {
	vec2 d = abs(p) - size + r;
	return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec2 folded(vec2 p, float parts, float lean) {
	float s = GTAU / parts;
	float a = mod(atan(p.y, p.x) - lean + s * 0.5, s) - s * 0.5;
	return length(p) * vec2(cos(a), sin(a));
}

// How far a spot is from the metal of the rim, less than 0 inside it
float rim(vec2 p) {
	vec4 wheel = uWheel[one], tooth = uTooth[one];
	vec2 q = vec2(p.x / uWhere[one].z, p.y);
	vec2 t = folded(q, wheel.w, uTurn[one].z);
	float half_wide = mix(tooth.x, tooth.y, clamp((t.x - wheel.y) / (wheel.x - wheel.y), 0.0, 1.0));
	float end = rounded(vec2(t.x - (wheel.y - 4.0 + wheel.x) * 0.5, t.y * tooth.x / half_wide), vec2((wheel.x - wheel.y + 4.0) * 0.5, tooth.x), 1.6);
	float ring = length(q) - wheel.y;
	float k = clamp(0.5 + 0.5 * (end - ring) / 2.0, 0.0, 1.0);	// the foot of a tooth is a soft corner
	float body = mix(end, ring, k) - 2.0 * k * (1.0 - k);
	return max(body, wheel.z - length(vec2(p.x / uWhere[one].w, p.y)));
}

float spoke(vec2 p) {
	if (uTooth[one].z < 0.5) { return 99.0; }
	vec2 q = vec2(p.x / uWhere[one].z, p.y);
	vec2 t = folded(q, uTooth[one].z, uTurn[one].w);
	return max(max(abs(t.y) - uTooth[one].w, -t.x), length(q) - uWheel[one].z - 1.0);
}

float metal(vec2 p, bool spokes) {
	return spokes ? min(rim(p), spoke(p)) : rim(p);
}

void fragment() {
	vec4 paint = texture(TEXTURE, UV);
	vec2 p = at - uWhere[one].xy;
	vec2 deep = uTurn[one].xy;
	vec3 seen = vec3(0.0);
	float left = 1.0;
	for (int i = paint.a > 0.99 ? DEEP + 1 : 0; i <= DEEP; i++) {	// the hub hides what is behind it
		float back = float(i) / float(DEEP);
		vec2 q = p - deep * back;
		bool spokes = back > 0.29 && back < 0.71;
		float d = metal(q, spokes);
		float here = clamp(0.5 - d, 0.0, 1.0) * left;
		if (here < 0.004) { continue; }
		vec2 n = vec2(metal(q + vec2(0.7, 0.0), spokes) - metal(q - vec2(0.7, 0.0), spokes),
			metal(q + vec2(0.0, 0.7), spokes) - metal(q - vec2(0.0, 0.7), spokes));
		n /= max(length(n), 0.001);
		float lit = dot(n, vec2(-0.30, -0.954));	// the sun stands high on the left
		vec3 c = paint.rgb;
		bool face = i == 0 || (spokes && float(i - 1) / float(DEEP) <= 0.29 && spoke(q) < rim(q));
		if (face) {		// the flat front: a bright line where its edge turns to the sun
			float edge = smoothstep(-2.8, -0.6, d);
			c *= i == 0 ? 1.0 : 0.8;	// the spokes lie in the rim's shade
			c = mix(c, c * 1.25 + vec3(0.25, 0.24, 0.17), edge * smoothstep(0.0, 0.8, lit));
			c *= 1.0 - 0.18 * edge * smoothstep(0.2, 1.0, -lit);
		} else {		// its thickness: bright on top, dark on the far side
			c = mix(c * vec3(0.40, 0.27, 0.25), c * 1.25 + vec3(0.26, 0.27, 0.17), smoothstep(0.35, 0.8, lit));
		}
		seen += c * here;
		left -= here;
		if (left < 0.01) { break; }
	}
	seen = mix(seen, paint.rgb, paint.a);
	COLOR = vec4(seen, mix(1.0 - left, 1.0, paint.a));
}
