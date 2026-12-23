/**
 * "Light engine" for the hero photographs.
 *
 * Each Smart Control scene is its own photograph, shot with the scene's
 * light. Two photos are on the GPU at once: A on screen and B coming in, so a
 * new scene crossfades in, and Morning opens from the dark bedroom by parting
 * its curtains. Each photo is relit against its own scene setting: the dimmer
 * scales the fittings' light (highlights first when it goes above the
 * scene's level), the Kelvin slider shifts its white balance, and light that
 * isn't the fittings' (daylight, a screen, a city) stays as shot.
 */

export const roomVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const roomFragment = /* glsl */ `
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uFocusA;
uniform vec2 uFocusB;
uniform vec4 uKeepA;     // the part that keeps its own light, a four-cornered shape:
uniform vec4 uKeepA2;    // top-left, top-right (uKeep), bottom-right, bottom-left (uKeep2)
uniform vec4 uKeepB;
uniform vec4 uKeepB2;
uniform float uAmbA;
uniform float uAmbB;
uniform float uGainA;
uniform float uGainB;
uniform vec3 uTintA;
uniform vec3 uTintB;
uniform float uDecA;     // 1: the slot holds video, which three hands over still sRGB-encoded
uniform float uDecB;
uniform float uMix;      // 0 → A, 1 → B
uniform float uCurtain;  // 1: A → B is the curtains parting, else a crossfade
uniform vec4 uCurt;      // seam, end, left gather, right gather (photo x)
uniform float uOn;       // 0..1 the fittings come up, brightest first
uniform vec2 uView;
uniform float uTexAspect;
uniform float uZoom;
uniform vec2 uShift;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}

// object-fit: cover around a focus point, with zoom and a little parallax
vec2 coverUv(vec2 uv, vec2 focus) {
  float va = uView.x / uView.y;
  vec2 s = va > uTexAspect ? vec2(1.0, uTexAspect / va) : vec2(va / uTexAspect, 1.0);
  s /= uZoom;
  vec2 o = clamp(focus - s * 0.5, vec2(0.0), vec2(1.0) - s);
  return o + uv * s + uShift * s;
}

vec3 srgbDecode(vec3 c) {
  return mix(c * 0.0773993808, pow(c * 0.9478672986 + 0.0521327014, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 texel(sampler2D t, vec2 p, float dec) {
  vec3 c = texture2D(t, p).rgb;
  return dec > 0.5 ? srgbDecode(c) : c;
}

// signed distance from the edge a→b (negative on the inside of a shape wound like the keep)
float edge(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  return (e.x * (p.y - a.y) - e.y * (p.x - a.x)) / max(length(e), 1e-5);
}
float quad(vec2 p, vec4 q1, vec4 q2, float soft) {
  float d = max(max(edge(p, q1.xy, q1.zw), edge(p, q1.zw, q2.xy)), max(edge(p, q2.xy, q2.zw), edge(p, q2.zw, q1.xy)));
  return 1.0 - smoothstep(-soft, soft, d);
}

// one photo, relit: ambient stays, the fittings' share follows on / dimmer / Kelvin
vec3 relight(vec3 photo, vec2 p, vec4 keep, vec4 keep2, float amb, float gain, vec3 tint) {
  float l = sqrt(dot(photo, vec3(0.2126, 0.7152, 0.0722)));
  float on = clamp((uOn * 1.35 - (1.0 - l)) / 0.35, 0.0, 1.0);
  float g = gain * on;
  vec3 c = photo * tint;
  if (g <= 1.0) {
    c *= g;
  } else {
    // above the scene's level the lit surfaces lead and highlights roll off
    float gw = 1.0 + (g - 1.0) * (0.45 + 0.55 * smoothstep(0.02, 0.5, l));
    c = c * gw / (1.0 + c * (gw - 1.0) * 0.8);
  }
  float a = max(amb, quad(p, keep, keep2, 0.004));
  vec3 night = mix(vec3(0.62, 0.74, 1.0), vec3(1.0), smoothstep(0.08, 0.4, a));
  return photo * a * night + c * (1.0 - a);
}

void main() {
  vec2 pA = coverUv(vUv, uFocusA);
  vec2 pB = coverUv(vUv, uFocusB);
  float m = uMix;
  float edge = 0.0;

  if (uCurtain > 0.5) {
    // the curtains gather to each side of the seam; the window shows through the gap
    float s = uCurt.x;
    float e = uCurt.y;
    float L = uMix * uCurt.z;
    float R = uMix * uCurt.w;
    float x = pA.x;
    if (x < s - L) pA.x = x * s / max(s - L, 1e-3);
    else if (x > s + R && x < e) pA.x = s + (x - s - R) * (e - s) / max(e - s - R, 1e-3);
    float soft = 0.003;
    float gap = smoothstep(s - L - soft, s - L + soft, x) * (1.0 - smoothstep(s + R - soft, s + R + soft, x));
    float room = smoothstep(0.35, 1.0, uMix);
    float started = step(0.002, uMix);
    m = max(gap * started, room);
    edge = (exp(-abs(x - (s - L)) / 0.005) + exp(-abs(x - (s + R)) / 0.005)) * started * (1.0 - room);
  }

  vec3 a = relight(texel(uA, pA, uDecA), pA, uKeepA, uKeepA2, uAmbA, uGainA, uTintA);
  vec3 b = relight(texel(uB, pB, uDecB), pB, uKeepB, uKeepB2, uAmbB, uGainB, uTintB);
  vec3 col = mix(a, b, m);
  col += vec3(1.0, 0.95, 0.86) * edge * 0.22;

  vec2 vq = vUv - 0.5;
  col *= 1.0 - dot(vq, vq) * 0.45;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>

  float n = hash(vUv * uView + fract(uTime * 7.13) * 91.7) - 0.5;
  gl_FragColor.rgb += n * 0.022;
}
`;
