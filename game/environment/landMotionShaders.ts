/**
 * WebGL2 GLSL ES 3.00 ports of Godot's three moving-land shaders (`land.gdshader`,
 * `land_gears.gdshader`, `land_pieces.gdshader`) for all 15 approved moving maps.
 * Loaded lazily via `landMotionEngine.ts` so the app entry bundle stays lean.
 */

export const LAND_BASE_VERT = `#version 300 es
in vec2 aPos;
uniform float uT;
uniform vec4 uPer;
flat out vec4 turn_cos;
flat out vec4 turn_sin;
const float LTAU = 6.28318530718;
void main() {
  vec4 p = LTAU * vec4(fract(uT / uPer.x), fract(uT / uPer.y), fract(uT / uPer.z), fract(uT / uPer.w));
  turn_cos = cos(p);
  turn_sin = sin(p);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const LAND_BASE_FRAG = `#version 300 es
precision highp float;
const float LTAU = 6.28318530718;
const vec2 MAPSZ = vec2(1664.0, 928.0);
uniform vec2 uView;
uniform vec4 uRect;
uniform float uT;
uniform sampler2D uPlate;
uniform sampler2D uMask;
uniform sampler2D uWave1;
uniform sampler2D uWave2;
uniform sampler2D uSway;
uniform vec4 uFlow;
uniform vec4 uHeat;
uniform vec4 uShade;
uniform vec4 uCaus;
uniform vec4 uRings[12];
uniform vec4 uSwayP;
uniform vec3 uGlowC;
uniform vec2 uGlow;
uniform vec4 uTaps[4];
uniform float uEdge;
flat in vec4 turn_cos;
flat in vec4 turn_sin;
out vec4 outColor;

float osc01(float per, float ph) {
  return 0.5 + 0.5 * sin(LTAU * (fract(uT / per) + ph));
}

vec2 swayAt(vec2 uv) {
  vec2 px = uv * MAPSZ;
  vec3 s = texture(uSway, uv).rgb;
  vec2 v = (s.rg - vec2(0.50196)) * 28.0;
  if (dot(v, v) < 0.0004) return vec2(0.0);
  if (s.b > 0.497) {
    float q = LTAU * (fract(uT / uSwayP.w) - (s.b - 0.5) * 2.04);
    return v * (0.82 * sin(q) + 0.18 * sin(2.0 * q + 1.0));
  }
  float ph = LTAU * (s.b * 2.04 + px.x / uSwayP.z);
  float a = LTAU * fract(uT / uSwayP.x);
  float b = LTAU * fract(uT / uSwayP.y);
  float g = 0.72 + 0.28 * sin(b - px.x * 0.0045);
  return v * (g * sin(a - ph) + 0.22 * sin(2.0 * a + ph * 1.7 + px.y * 0.02));
}

vec3 stream(vec2 uv, vec2 slide, float per, float late) {
  float u = fract(uT / per + late);
  float v = fract(u + 0.5);
  vec3 a = texture(uPlate, clamp(uv - slide * (2.0 * u - 1.0) / MAPSZ, vec2(0.0), vec2(1.0))).rgb;
  vec3 b = texture(uPlate, clamp(uv - slide * (2.0 * v - 1.0) / MAPSZ, vec2(0.0), vec2(1.0))).rgb;
  return mix(b, a, 1.0 - abs(2.0 * u - 1.0));
}

float glitter(vec2 px) {
  vec2 q = px * vec2(0.034, 0.083);
  q += 0.9 * vec2(sin(q.y * 1.3 + 2.1) + 0.6 * turn_cos.x, sin(q.x * 1.7 + 0.4) + 0.6 * turn_sin.x);
  float n = 0.5 + 0.5 * sin(q.x + 1.3 * sin(q.y * 0.61)) * cos(q.y + 1.1 * sin(q.x * 0.73));
  return n * n - 0.2;
}

vec3 landColor(vec2 uv) {
  vec2 px = uv * MAPSZ;
  vec2 m = texture(uMask, uv).rg;
  float wat = m.r;
  float fall = m.g;
  vec3 g2 = texture(uWave2, uv).rgb;
  vec2 d = swayAt(uv);
  vec3 w = vec3(0.0);
  float ring = 0.0;
  if (wat + fall > 0.0) {
    w = texture(uWave1, uv).rgb;
  }
  if (wat > 0.0) {
    for (int i = 0; i < 12; i++) {
      vec4 q = uRings[i];
      if (q.z < 1.0) continue;
      vec2 dd = (px - q.xy) * vec2(1.0, 1.9);
      float dist = length(dd);
      if (dist > q.z + 14.0) continue;
      for (int k = 0; k < 2; k++) {
        float u = fract(uT / q.w + float(i) * 0.37 + float(k) * 0.5);
        float x = (dist - u * q.z) / (3.0 + 3.0 * u);
        ring += exp(-x * x) * (1.0 - u) * smoothstep(0.0, 0.2, u);
      }
    }
    ring = min(ring, 1.0) * wat;
  }
  if (uHeat.z > 0.0) {
    float band = smoothstep(uHeat.x, uHeat.x + 40.0, px.y) * (1.0 - smoothstep(uHeat.y - 40.0, uHeat.y, px.y));
    float ha = LTAU * fract(uT / uHeat.w);
    d.x += uHeat.z * band * g2.b * (sin(px.y * 0.115 - ha * 2.0) * 0.7 + sin(px.y * 0.052 + px.x * 0.010 - ha) * 0.6) * (1.0 - wat);
  }
  vec3 c = texture(uPlate, clamp(uv - d / MAPSZ, vec2(0.0), vec2(1.0))).rgb;
  if (wat + fall > 0.0) {
    vec2 slide = (vec2(w.b, g2.r) - vec2(0.50196)) * 64.0;
    vec3 wave = vec3(w.rg * 2.0 - 1.0, 1.0) * min(1.0, length(slide) / 6.0);
    if (wat > 0.0) {
      float late = 0.5 + 0.25 * sin(px.x * 0.021 + px.y * 0.013) + 0.25 * sin(px.y * 0.031 - px.x * 0.009);
      vec3 wc = stream(uv, slide, uFlow.x, late);
      wc *= 1.0 + 0.16 * ring;
      wc += wc * (1.0 - wc) * 2.0 * uFlow.z * wave.z * glitter(px) * (0.9 + 1.1 * smoothstep(0.35, 0.8, wc.g));
      c = mix(c, wc, wat);
    }
    if (fall > 0.0) {
      float late = 0.5 + 0.5 * sin(px.x * 0.017 + 0.6 * sin(px.y * 0.011));
      float h = wave.x * turn_cos.z - wave.y * turn_sin.z;
      vec3 fc = stream(uv, slide, uFlow.y, late) * (1.0 + uFlow.w * h);
      c = mix(c, fc, fall);
    }
  }
  if (uShade.x > 0.001) {
    float sx = px.x / uShade.z - fract(uT / uShade.y) * 2.0;
    float cl = sin(LTAU * (sx * 0.5) + sin(px.y * 0.0085) * 1.3) * 0.5 + sin(LTAU * sx + px.y * 0.012 + 1.7) * 0.32 + sin(px.y * 0.014 - LTAU * sx * 0.5) * 0.25;
    c *= 1.0 - uShade.x * smoothstep(0.12, 0.62, cl) * smoothstep(uShade.w, uShade.w + 90.0, px.y);
  }
  if (uCaus.x > 0.001) {
    float a = LTAU * fract(uT / uCaus.y);
    vec2 q = px * 0.021;
    q.y *= 1.5;
    vec2 o = q + vec2(sin(q.y * 1.3 + a), cos(q.x * 1.1 - a)) * 0.75;
    o += vec2(sin(o.y * 1.9 - a), sin(o.x * 1.7 + a)) * 0.45;
    float n = abs(sin(o.x) * sin(o.y));
    c += uCaus.x * pow(1.0 - n, 9.0) * vec3(0.95, 1.0, 0.72) * smoothstep(uCaus.z, uCaus.w, px.y);
  }
  if (g2.g > 0.0) {
    float gl = g2.g * osc01(uGlow.x, 0.13 * sin(px.x * 0.011));
    c += (c * 0.75 + uGlowC * 0.25) * gl * uGlow.y;
  }
  return clamp(c, 0.0, 1.0);
}

void main() {
  vec2 screenPx = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  vec2 uv = (screenPx - uRect.xy) / uRect.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  vec2 rim = min(uv, vec2(1.0) - uv) * MAPSZ;
  float keep = uEdge < 0.5 ? 1.0 : smoothstep(0.0, uEdge, min(rim.x, rim.y));
  vec3 c = landColor(uv);
  if (uTaps[0].w + uTaps[1].w + uTaps[2].w + uTaps[3].w > 0.0) {
    float wat = texture(uMask, uv).r;
    for (int i = 0; i < 4; i++) {
      vec4 t = uTaps[i];
      if (t.w < 0.001) continue;
      float x = (length((uv * MAPSZ - t.xy) * vec2(1.0, 1.6)) - t.z * 170.0) / (9.0 + 9.0 * t.z);
      c += vec3(0.78, 0.94, 1.0) * exp(-x * x) * (1.0 - t.z / 2.2) * t.w * (0.06 + 0.6 * wat);
    }
  }
  outColor = vec4(clamp(c, 0.0, 1.0), keep);
}`;

export const LAND_GEARS_VERT = `#version 300 es
in vec2 aPos;
in vec2 aUv;
in float aGear;
uniform vec2 uView;
uniform vec4 uRect;
flat out int vOne;
out vec2 vAt;
out vec2 vUv;
void main() {
  vOne = int(aGear + 0.5);
  vAt = aPos;
  vUv = aUv;
  vec2 screen = uRect.xy + (aPos / vec2(1664.0, 928.0)) * uRect.zw;
  vec2 clip = vec2((screen.x / uView.x) * 2.0 - 1.0, 1.0 - (screen.y / uView.y) * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;

export const LAND_GEARS_FRAG = `#version 300 es
precision highp float;
const float GTAU = 6.28318530718;
const int DEEP = 16;
const int MOST = 12;
uniform sampler2D uGears;
uniform vec4 uWhere[MOST];
uniform vec4 uWheel[MOST];
uniform vec4 uTooth[MOST];
uniform vec4 uTurn[MOST];
flat in int vOne;
in vec2 vAt;
in vec2 vUv;
out vec4 outColor;

float rounded(vec2 p, vec2 size, float r) {
  vec2 d = abs(p) - size + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

vec2 folded(vec2 p, float parts, float lean) {
  float s = GTAU / parts;
  float a = mod(atan(p.y, p.x) - lean + s * 0.5, s) - s * 0.5;
  return length(p) * vec2(cos(a), sin(a));
}

float rim(vec2 p) {
  vec4 wheel = uWheel[vOne];
  vec4 tooth = uTooth[vOne];
  vec2 q = vec2(p.x / uWhere[vOne].z, p.y);
  vec2 t = folded(q, wheel.w, uTurn[vOne].z);
  float halfWide = mix(tooth.x, tooth.y, clamp((t.x - wheel.y) / (wheel.x - wheel.y), 0.0, 1.0));
  float end = rounded(vec2(t.x - (wheel.y - 4.0 + wheel.x) * 0.5, t.y * tooth.x / halfWide), vec2((wheel.x - wheel.y + 4.0) * 0.5, tooth.x), 1.6);
  float ring = length(q) - wheel.y;
  float k = clamp(0.5 + 0.5 * (end - ring) / 2.0, 0.0, 1.0);
  float body = mix(end, ring, k) - 2.0 * k * (1.0 - k);
  return max(body, wheel.z - length(vec2(p.x / uWhere[vOne].w, p.y)));
}

float spoke(vec2 p) {
  if (uTooth[vOne].z < 0.5) return 99.0;
  vec2 q = vec2(p.x / uWhere[vOne].z, p.y);
  vec2 t = folded(q, uTooth[vOne].z, uTurn[vOne].w);
  return max(max(abs(t.y) - uTooth[vOne].w, -t.x), length(q) - uWheel[vOne].z - 1.0);
}

float metal(vec2 p, bool spokes) {
  return spokes ? min(rim(p), spoke(p)) : rim(p);
}

void main() {
  vec4 paint = texture(uGears, vUv);
  vec2 p = vAt - uWhere[vOne].xy;
  vec2 deep = uTurn[vOne].xy;
  vec3 seen = vec3(0.0);
  float left = 1.0;
  int startI = paint.a > 0.99 ? DEEP + 1 : 0;
  for (int i = 0; i <= DEEP; i++) {
    if (i < startI) continue;
    float back = float(i) / float(DEEP);
    vec2 q = p - deep * back;
    bool spokes = back > 0.29 && back < 0.71;
    float d = metal(q, spokes);
    float here = clamp(0.5 - d, 0.0, 1.0) * left;
    if (here < 0.004) continue;
    vec2 n = vec2(
      metal(q + vec2(0.7, 0.0), spokes) - metal(q - vec2(0.7, 0.0), spokes),
      metal(q + vec2(0.0, 0.7), spokes) - metal(q - vec2(0.0, 0.7), spokes)
    );
    n /= max(length(n), 0.001);
    float lit = dot(n, vec2(-0.30, -0.954));
    vec3 c = paint.rgb;
    bool face = i == 0 || (spokes && float(i - 1) / float(DEEP) <= 0.29 && spoke(q) < rim(q));
    if (face) {
      float edge = smoothstep(-2.8, -0.6, d);
      c *= i == 0 ? 1.0 : 0.8;
      c = mix(c, c * 1.25 + vec3(0.25, 0.24, 0.17), edge * smoothstep(0.0, 0.8, lit));
      c *= 1.0 - 0.18 * edge * smoothstep(0.2, 1.0, -lit);
    } else {
      c = mix(c * vec3(0.40, 0.27, 0.25), c * 1.25 + vec3(0.26, 0.27, 0.17), smoothstep(0.35, 0.8, lit));
    }
    seen += c * here;
    left -= here;
    if (left < 0.01) break;
  }
  seen = mix(seen, paint.rgb, paint.a);
  outColor = vec4(seen, mix(1.0 - left, 1.0, paint.a));
}`;

export const LAND_PIECES_VERT = `#version 300 es
in vec2 aPos;
in vec2 aUv;
in vec3 aHow;
uniform vec2 uView;
uniform vec4 uRect;
out vec2 vUv;
out vec2 vMapUv;
out vec3 vHow;
void main() {
  vUv = aUv;
  vMapUv = aPos / vec2(1664.0, 928.0);
  vHow = aHow;
  vec2 screen = uRect.xy + vMapUv * uRect.zw;
  vec2 clip = vec2((screen.x / uView.x) * 2.0 - 1.0, 1.0 - (screen.y / uView.y) * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}`;

export const LAND_PIECES_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform sampler2D uMask;
uniform sampler2D uWave2;
uniform float uEdge;
in vec2 vUv;
in vec2 vMapUv;
in vec3 vHow;
out vec4 outColor;
void main() {
  vec4 c = texture(uAtlas, vUv);
  float a = c.a * vHow.x;
  if (vHow.z > 0.75) {
    vec2 w = texture(uMask, clamp(vMapUv, vec2(0.0), vec2(1.0))).rg;
    a *= max(w.r, w.g);
  } else if (vHow.z > 0.25) {
    a *= texture(uWave2, clamp(vMapUv, vec2(0.0), vec2(1.0))).b;
  }
  if (uEdge > 0.5) {
    vec2 rim = min(vMapUv, vec2(1.0) - vMapUv) * vec2(1664.0, 928.0);
    a *= smoothstep(0.0, uEdge, min(rim.x, rim.y));
  }
  outColor = vec4(c.rgb * a, a * (1.0 - vHow.y));
}`;
