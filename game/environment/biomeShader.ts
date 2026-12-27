/**
 * WebGL2 shader programs powering interactive 14-biome landscapes:
 * - Biome-specific weather layers (sunbeams, underwater caustics, aurora borealis, nebula, overcast, sky breeze)
 * - Biome particles (pollen, rising bubbles, snow, slanted rain + raindrop rings, petals, dust, stardust, mist)
 * - Up to 4 live interactive tap/animal ripples (`uRipples`) bending water & parting canopy foliage
 * - Up to 8 resident animal habitat anchors (`uHabitats`) rendering subtle ground contact & aquatic ripples
 */

export const LIVING_VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

export const LIVING_FRAG = `#version 300 es
precision highp float;

uniform sampler2D uPaint;
uniform sampler2D uMask;
uniform sampler2D uLoop;     // a seamless video loop's current frame (game/environment/loops.ts)
uniform float uLoopOn;       // 1 while a loop frame is ready, else 0
uniform vec2 uView;
uniform vec4 uRect;
uniform float uTime;
uniform float uCalm;
uniform int uWeatherKind;
uniform int uParticleKind;
uniform vec3 uLightTint;
uniform vec3 uParticleTint;
uniform vec2 uStrength;      // x: waterStrength, y: foliageStrength
uniform float uWindGust;
uniform vec4 uRipples[4];    // xy = uv, z = ageSec, w = strength (0 = inactive)
uniform vec4 uHabitats[8];   // xy = uv, z = radiusUv, w = aquatic (1.0) vs terrestrial (0.2)

out vec4 outColor;

float hash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }

float motes(vec2 px, float cell, float sx, float sy, float t) {
  vec2 q = px / cell + vec2(-t * sx, t * sy);
  q.x += sin(q.y * 0.7 + t * 0.35) * 0.28;
  vec2 c = floor(q);
  vec2 f = fract(q);
  float h = hash(c);
  if (h < 0.94) return 0.0;
  vec2 o = vec2(hash(c + 3.1), hash(c + 7.7)) * 0.6 + 0.2;
  float d = length(f - o);
  float twinkle = 0.72 + 0.28 * sin(t * 0.85 + h * 50.0);
  return (smoothstep(0.065, 0.0, d) * 0.65 + smoothstep(0.24, 0.0, d) * 0.16) * twinkle;
}

float bubblesLayer(vec2 px, float cell, float t, float gust) {
  vec2 q = px / cell + vec2(sin(t * 0.7 + px.y * 0.02) * 0.35 * (0.6 + gust), t * 0.42);
  vec2 c = floor(q);
  vec2 f = fract(q);
  float h = hash(c);
  if (h < 0.84) return 0.0;
  vec2 o = vec2(hash(c + 2.3), hash(c + 9.1)) * 0.55 + 0.22;
  float d = length(f - o);
  float rim = smoothstep(0.14, 0.095, d) * smoothstep(0.04, 0.085, d);
  float spec = smoothstep(0.055, 0.0, length(f - (o + vec2(-0.03, -0.03)))) * 0.7;
  return (rim * 0.85 + spec) * (0.65 + 0.35 * h);
}

float rainLayer(vec2 px, float t, float gust) {
  vec2 rot = vec2(px.x + px.y * (0.28 + 0.14 * gust), px.y);
  vec2 q = vec2(rot.x / 22.0, rot.y / 64.0 - t * 3.8);
  vec2 c = floor(q);
  vec2 f = fract(q);
  float h = hash(c);
  if (h < 0.74) return 0.0;
  float lineDist = abs(f.x - (0.2 + 0.6 * hash(c + 5.1)));
  float streak = smoothstep(0.06, 0.0, lineDist) * smoothstep(0.0, 0.35, f.y) * smoothstep(1.0, 0.65, f.y);
  return streak * 0.48;
}

float snowOrPetals(vec2 px, float cell, float t, float gust, bool petals) {
  vec2 q = vec2(px.x / cell - t * (0.18 + 0.45 * gust) - sin(t * 0.9 + px.y * 0.015) * 0.35, px.y / cell - t * (petals ? 0.36 : 0.48));
  vec2 c = floor(q);
  vec2 f = fract(q);
  float h = hash(c);
  if (h < 0.76) return 0.0;
  vec2 o = vec2(hash(c + 1.7), hash(c + 6.4)) * 0.55 + 0.22;
  vec2 delta = f - o;
  if (petals) delta.y *= 1.65;
  return smoothstep(0.11, 0.01, length(delta)) * (0.6 + 0.4 * h);
}

float stardustLayer(vec2 px, float cell, float t) {
  vec2 q = px / cell;
  vec2 c = floor(q);
  vec2 f = fract(q);
  float h = hash(c);
  if (h < 0.82) return 0.0;
  vec2 o = vec2(hash(c + 4.3), hash(c + 8.9)) * 0.6 + 0.2;
  float d = length(f - o);
  float pulse = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(t * 2.9 + h * 64.0), 3.0);
  float core = smoothstep(0.07, 0.0, d);
  float crossStar = smoothstep(0.025, 0.0, min(abs(f.x - o.x), abs(f.y - o.y))) * smoothstep(0.18, 0.0, d);
  return (core + crossStar * 0.75) * pulse;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  vec2 uv = (px - uRect.xy) / uRect.zw;
  float t = uTime;
  vec2 m = texture(uMask, uv).rg;
  float aspect = uRect.z / uRect.w;
  vec2 p = uv * vec2(aspect, 1.0);

  // Calm, mask-isolated motion: laminar water flow (m.r) and gentle bush sway (m.g); zero terrain wobble.
  float live = clamp(1.0 - uCalm, 0.0, 1.0);
  float waterMask = m.r;
  float leafMask = m.g * (1.0 - waterMask);
  vec2 waterFlow = vec2(
    sin(p.y * 22.0 - t * 0.75 + p.x * 8.0) * 0.00075,
    cos(p.x * 18.0 - t * 0.60) * 0.00045
  ) * waterMask * uStrength.x * live;
  vec2 bushRustle = vec2(
    sin(p.y * 12.0 + p.x * 7.5 + t * 0.62) * (0.00058 * uWindGust),
    sin(p.x * 10.0 + t * 0.46) * (0.00020 * uWindGust)
  ) * leafMask * uStrength.y * live;
  vec2 offset = waterFlow + bushRustle;

  // Interactive tap/animal shimmer rings + water-only ripple displacement.
  float ringCrest = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 rp = uRipples[i];
    if (rp.w <= 0.001 || rp.z < 0.0 || rp.z > 2.2) continue;
    vec2 dv = (uv - rp.xy) * vec2(aspect, 1.0);
    float dist = length(dv);
    float radius = rp.z * 0.24;
    float band = exp(-pow((dist - radius) * 32.0, 2.0));
    float fade = max(0.0, 1.0 - rp.z / 2.2) * rp.w * live;
    offset += normalize(dv + vec2(1e-4)) * band * fade * 0.0016 * waterMask;
    ringCrest += max(0.0, band * fade) * (0.10 + 0.40 * waterMask);
  }

  float habitatShadow = 0.0;
  for (int j = 0; j < 8; j++) {
    vec4 hb = uHabitats[j];
    if (hb.z <= 0.0001) continue;
    vec2 dv = (uv - hb.xy) * vec2(aspect, 1.0);
    float d = length(dv);
    float footAO = smoothstep(hb.z, hb.z * 0.15, d) * 0.14;
    habitatShadow += footAO;
    if (hb.w > 0.5) {
      float wavePhase = fract(t * 0.35 + float(j) * 0.21);
      float ringD = abs(d - hb.z * (0.7 + wavePhase * 1.4));
      ringCrest += smoothstep(0.012, 0.0, ringD) * (1.0 - wavePhase) * 0.18 * (0.4 + 0.6 * m.r);
    }
  }

  // Both uPaint and uMask use MIRRORED_REPEAT; outside [0, 1] feather smoothly into a soft-focus
  // mipmap bleed so margins never show clamped barcode stripes or sharp upside-down landmarks.
  offset *= 1.0 - 0.75 * uLoopOn; // where a real loop moves the water and leaves, the shader's ripple steps back
  vec2 sampleUv = uv + offset;
  vec2 outDist = max(vec2(0.0) - uv, uv - vec2(1.0));
  float outside = max(outDist.x, outDist.y);
  vec3 col = texture(uPaint, sampleUv).rgb;
  // The video loop, mirrored past the painting's edge like the painting itself, only where something may move.
  vec2 loopUv = 1.0 - abs(mod(uv, 2.0) - 1.0);
  col = mix(col, texture(uLoop, loopUv).rgb, clamp(max(m.r, m.g * 0.85), 0.0, 1.0) * uLoopOn);
  if (outside > 0.0) {
    float lod = clamp(outside * 36.0, 0.0, 5.0);
    vec3 soft = textureLod(uPaint, sampleUv, lod).rgb;
    float blend = smoothstep(0.0, 0.055, outside);
    col = mix(col, mix(soft, uLightTint * 0.4 + soft * 0.6, 0.22 * blend), blend);
  }
  col *= (1.0 - min(0.24, habitatShadow));

  // Calm water sunlight sheen (soft flow, non-flickering).
  float g = sin(p.x * 34.0 - t * 0.68) * sin(p.y * 46.0 - t * 0.52) + sin((p.x * 0.7 + p.y) * 24.0 + t * 0.45) * 0.5;
  col += uLightTint * smoothstep(1.05, 1.55, g) * m.r * 0.09 * uStrength.x * live;
  col += uParticleTint * min(0.24, ringCrest);

  // Raindrops dimpling water mask.
  if (uParticleKind == 3 && m.r > 0.2) {
    vec2 rg = p * 18.0;
    vec2 rc = floor(rg);
    vec2 rf = fract(rg);
    float phase = fract(t * 1.15 + hash(rc));
    float d = length(rf - vec2(0.5)) - phase * 0.42;
    float drop = smoothstep(0.055, 0.0, abs(d)) * (1.0 - phase) * m.r;
    col += uParticleTint * drop * 0.24 * (1.0 - uCalm * 0.7);
  }

  // Atmospheric weather pass keyed by biome.
  vec2 s = px / max(1.0, uView.y);
  vec2 su = px / max(vec2(1.0), uView);
  vec3 weatherLight = vec3(0.0);
  if (uWeatherKind == 0) {
    float across = s.x * 0.85 - s.y * 0.53;
    float rays = pow(0.5 + 0.5 * sin(across * 9.0 + t * 0.12 + sin(across * 2.7 + t * 0.07) * 2.0), 5.0);
    float reach = exp(-dot(s, vec2(0.53, 0.85)) * 1.25);
    float windRibbon = smoothstep(0.45, 0.96, sin(su.x * 7.5 - t * 0.45 + sin(su.y * 4.5 + t * 0.18) * 1.4)) * smoothstep(0.75, 0.12, su.y);
    weatherLight = uLightTint * rays * reach * (0.075 + 0.015 * sin(t * 0.35))
      + uLightTint * windRibbon * (0.028 * uWindGust);
  } else if (uWeatherKind == 1) {
    float c1 = sin(p.x * 26.0 + t * 0.9 + sin(p.y * 19.0 - t * 0.7));
    float c2 = cos(p.y * 23.0 - t * 0.8 + cos(p.x * 17.0 + t * 0.6));
    float caust = pow(0.5 + 0.5 * c1 * c2, 4.0) * smoothstep(0.95, 0.1, su.y);
    weatherLight = uLightTint * caust * 0.16;
  } else if (uWeatherKind == 2) {
    float band = sin(su.x * 8.0 + t * 0.25 + sin(su.x * 3.0 - t * 0.14) * 1.6);
    float curtain = smoothstep(0.55, 0.05, su.y) * smoothstep(-0.2, 0.95, band);
    weatherLight = uLightTint * curtain * 0.22;
  } else if (uWeatherKind == 3) {
    float neb = 0.5 + 0.5 * sin(p.x * 5.0 + t * 0.15) * cos(p.y * 4.0 - t * 0.12);
    weatherLight = uLightTint * pow(neb, 3.0) * 0.12;
  } else if (uWeatherKind == 4) {
    float sheen = pow(0.5 + 0.5 * sin((s.x * 0.6 - s.y * 0.8) * 5.0 + t * 0.18), 3.0);
    weatherLight = uLightTint * sheen * 0.08;
  } else {
    float wisp = pow(0.5 + 0.5 * sin(su.x * 11.0 - t * 0.36 + sin(su.y * 6.0) * 1.8), 4.0);
    weatherLight = uLightTint * wisp * smoothstep(0.85, 0.05, su.y) * (0.085 * uWindGust);
  }
  col = 1.0 - (1.0 - col) * (1.0 - weatherLight * (1.0 - uCalm * 0.55));

  // Biome particle pass.
  float part = 0.0;
  float hScale = max(1.0, uView.y);
  if (uParticleKind == 0) {
    part = motes(px, hScale * 0.095, 0.06, 0.12, t) * 0.20;
  } else if (uParticleKind == 1) {
    part = bubblesLayer(px, hScale * 0.07, t, uWindGust) * 0.55 + bubblesLayer(px + 41.0, hScale * 0.11, t * 0.8, uWindGust) * 0.4;
  } else if (uParticleKind == 2) {
    part = snowOrPetals(px, hScale * 0.065, t, uWindGust, false) * 0.5 + snowOrPetals(px + 29.0, hScale * 0.11, t * 0.85, uWindGust, false) * 0.38;
  } else if (uParticleKind == 3) {
    part = rainLayer(px, t, uWindGust) * 0.7 + rainLayer(px + vec2(17.0, 29.0), t * 1.25, uWindGust) * 0.45;
  } else if (uParticleKind == 4) {
    part = snowOrPetals(px, hScale * 0.09, t, uWindGust, true) * 0.55;
  } else if (uParticleKind == 5) {
    part = motes(px, hScale * 0.11, 0.24, 0.03, t) * 0.22;
  } else if (uParticleKind == 6) {
    part = stardustLayer(px, hScale * 0.085, t) * 0.65 + stardustLayer(px + 53.0, hScale * 0.14, t * 0.8) * 0.45;
  } else {
    float mist = 0.5 + 0.5 * sin(su.x * 7.0 - t * 0.3 + sin(su.y * 5.0));
    part = smoothstep(0.4, 0.95, su.y) * mist * 0.25;
  }
  col += uParticleTint * part * (1.0 - uCalm * 0.85);

  outColor = vec4(col, 1.0);
}`;
