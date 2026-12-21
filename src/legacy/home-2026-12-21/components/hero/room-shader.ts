/**
 * "Light engine" for the hero photo.
 *
 * The photo is the fully-lit room. Each fixture gets a soft influence mask; the
 * shader mixes between a night version of the room and the lit photo by the
 * sum of those masks, re-white-balanced to the chosen Kelvin. Emissive trims,
 * the travelling spark on the linear profile, vignette and grain sit on top.
 *
 * Final build: swap the masks for real per-fixture light passes rendered in
 * Blender — the uniforms (uDown / uLinear / uTint) stay the same.
 */

export const roomVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const roomFragment = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uView;
uniform float uTexAspect;
uniform vec2 uFocus;
uniform float uZoom;
uniform vec2 uShift;
uniform float uDown[6];
uniform vec2 uTrim[6];
uniform vec4 uPool[6];
uniform vec2 uPath[8]; // up to two linear runs, four points each
uniform float uRuns;
uniform float uLinear;
uniform float uDraw;
uniform float uFill;
uniform vec3 uTint;
uniform vec3 uGlow;
uniform vec4 uWin[2];
uniform float uTime;
uniform float uGain;
uniform float uBounce;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}

// object-fit: cover around a focus point, with zoom and a little parallax
vec2 coverUv(vec2 uv) {
  float va = uView.x / uView.y;
  vec2 s = va > uTexAspect ? vec2(1.0, uTexAspect / va) : vec2(va / uTexAspect, 1.0);
  s /= uZoom;
  vec2 o = clamp(uFocus - s * 0.5, vec2(0.0), vec2(1.0) - s);
  return o + uv * s + uShift * s;
}

float ellipse(vec2 p, vec4 e) {
  vec2 q = (p - e.xy) / e.zw;
  return exp(-dot(q, q) * 1.7);
}

// distance to segment (x) and position along it (y)
vec2 seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}

// One segment of a linear run, s0..s1 being its share of the run's length.
// Each segment is masked by the draw on its own and the results are max-ed,
// so the glow stays smooth where two segments meet (no hard Voronoi edges).
void segLight(vec2 pA, vec2 a, vec2 b, float s0, float s1, inout vec3 m) {
  vec2 d = seg(pA, a, b);
  float s = mix(s0, s1, d.y);
  float drawn = 1.0 - smoothstep(uDraw - 0.012, uDraw, s);
  m.x = max(m.x, drawn * exp(-d.x / 0.0035));                                // core
  m.y = max(m.y, drawn * exp(-d.x / 0.06));                                  // halo
  m.z = max(m.z, exp(-abs(s - uDraw) * 70.0) * exp(-d.x / 0.012));           // spark
}

float box(vec2 p, vec4 r, float soft) {
  vec2 a = smoothstep(r.xy - soft, r.xy + soft, p);
  vec2 b = 1.0 - smoothstep(r.zw - soft, r.zw + soft, p);
  return a.x * a.y * b.x * b.y;
}

void main() {
  vec2 p = coverUv(vUv);
  vec3 photo = texture2D(uTex, p).rgb;          // linear light
  float lum = dot(photo, vec3(0.2126, 0.7152, 0.0722));
  vec2 A = vec2(uTexAspect, 1.0);

  float light = 0.0;
  vec3 emit = vec3(0.0);

  // ---- recessed downlights -------------------------------------------
  for (int i = 0; i < 6; i++) {
    float k = uDown[i];
    light += k * ellipse(p, uPool[i]);
    vec2 dq = (p - uTrim[i]) * A;
    float r2 = dot(dq, dq);
    emit += uGlow * k * (exp(-r2 / 0.000022) * 1.3 + exp(-sqrt(r2) / 0.02) * 0.09);
  }

  // ---- linear profiles (each drawn along its run) ----------------------
  vec2 pA = p * A;
  float started = step(0.0005, uDraw);
  float drawing = started * (1.0 - step(0.9995, uDraw));
  vec3 m = vec3(0.0);
  for (int r = 0; r < 2; r++) {
    if (float(r) >= uRuns) break;
    vec2 a0 = uPath[r * 4] * A;
    vec2 a1 = uPath[r * 4 + 1] * A;
    vec2 a2 = uPath[r * 4 + 2] * A;
    vec2 a3 = uPath[r * 4 + 3] * A;
    float l0 = length(a1 - a0);
    float l1 = length(a2 - a1);
    float total = l0 + l1 + length(a3 - a2);
    segLight(pA, a0, a1, 0.0, l0 / total, m);
    segLight(pA, a1, a2, l0 / total, (l0 + l1) / total, m);
    segLight(pA, a2, a3, (l0 + l1) / total, 1.0, m);
  }
  light += uLinear * started * (m.x * 1.5 + m.y * 0.9);
  emit += uGlow * uLinear * started * (m.x * 0.5 + m.y * 0.04);
  emit += uGlow * m.z * drawing * 2.4;
  light += uLinear * uDraw * ellipse(p, vec4(0.5, 0.5, 0.52, 0.62)) * 0.55;

  // ---- bounce light ----------------------------------------------------
  light += pow(uFill, 1.1) * uBounce;
  float f = 1.0 - exp(-light * uGain);

  // ---- the room at night, lights off -----------------------------------
  float win = max(box(p, uWin[0], 0.006), box(p, uWin[1], 0.006));
  vec3 off = photo * 0.008 * vec3(0.55, 0.68, 1.0);
  off += photo * win * smoothstep(0.22, 0.75, lum) * 0.75;      // city lights only
  off += photo * win * 0.018 * vec3(0.6, 0.75, 1.0);            // faint night sky

  vec3 lit = mix(photo * uTint, photo, win * 0.7);
  vec3 col = mix(off, lit, f) + emit;

  vec2 vq = vUv - 0.5;
  col *= 1.0 - dot(vq, vq) * 0.55;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>

  float n = hash(vUv * uView + fract(uTime * 7.13) * 91.7) - 0.5;
  gl_FragColor.rgb += n * 0.026;
}
`;
