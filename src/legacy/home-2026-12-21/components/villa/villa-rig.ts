import * as THREE from "three";
import { EVENING, FIXTURES } from "@/legacy/home-2026-12-21/content/villa";
import { villaRuntime as rt } from "@/legacy/home-2026-12-21/lib/villa-runtime";
import { kelvinToLinear } from "@/legacy/home-2026-12-21/lib/kelvin";

/**
 * Chapter 06's villa, seen from the garden from golden hour to night.
 *
 * The sun sets behind the house, so the façade is in its own shade and lit by
 * the sky until the fittings take over. Sky, sun and the fittings are all
 * analytic: one surface shader evaluates every lamp (beams, washes and line
 * sources), sun shadows come from ray tests against the house's boxes, the
 * rooms behind the glass are interior-mapped boxes, and the pool reflects the
 * sky and the house. Exposure follows the sky, like a camera would.
 * Units are metres; the façade is on z = 0, facing the garden (+z).
 */

const DEG = Math.PI / 180;
const MAXL = 28;
const SERIES = FIXTURES.map((f) => f.id);
const S = (id: (typeof SERIES)[number]) => SERIES.indexOf(id);

/** intensity of a beam from its wattage and half angle: lumens over the solid angle */
const beamI = (w: number, halfDeg: number) =>
  (w * 80 * 0.85) / (2 * Math.PI * (1 - Math.cos(Math.min(halfDeg * 1.25, 90) * DEG)));
const LAMP_SCALE = 0.0055;

// ------------------------------------------------------------------ the sky

type Key = { e: number; zen: number[]; hor: number[]; glow: number[]; sun: number[] };
/** keyed by the sun's elevation in degrees; radiance, linear */
const SKY: Key[] = [
  { e: 12, zen: [0.1, 0.24, 0.62], hor: [1.0, 0.8, 0.55], glow: [1.0, 0.7, 0.4], sun: [1.6, 1.25, 0.9] },
  { e: 5, zen: [0.09, 0.18, 0.48], hor: [1.0, 0.62, 0.34], glow: [1.0, 0.5, 0.2], sun: [1.1, 0.65, 0.33] },
  { e: 0, zen: [0.07, 0.11, 0.32], hor: [0.95, 0.42, 0.2], glow: [1.0, 0.34, 0.12], sun: [0.3, 0.11, 0.04] },
  { e: -3, zen: [0.045, 0.075, 0.24], hor: [0.55, 0.28, 0.27], glow: [0.6, 0.2, 0.1], sun: [0, 0, 0] },
  { e: -6, zen: [0.025, 0.05, 0.17], hor: [0.16, 0.15, 0.28], glow: [0.2, 0.07, 0.05], sun: [0, 0, 0] },
  { e: -9, zen: [0.012, 0.025, 0.09], hor: [0.05, 0.06, 0.13], glow: [0.04, 0.015, 0.01], sun: [0, 0, 0] },
  { e: -13, zen: [0.005, 0.009, 0.028], hor: [0.014, 0.017, 0.032], glow: [0, 0, 0], sun: [0, 0, 0] },
];

function skyAt(e: number, out: { zen: THREE.Vector3; hor: THREE.Vector3; glow: THREE.Vector3; sun: THREE.Vector3 }) {
  const k = Math.max(SKY[SKY.length - 1].e, Math.min(SKY[0].e, e));
  let i = 0;
  while (i < SKY.length - 2 && k < SKY[i + 1].e) i++;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = (a.e - k) / (a.e - b.e);
  const lerp = (v: THREE.Vector3, p: number[], q: number[]) =>
    v.set(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t);
  lerp(out.zen, a.zen, b.zen);
  lerp(out.hor, a.hor, b.hor);
  lerp(out.glow, a.glow, b.glow);
  lerp(out.sun, a.sun, b.sun);
}

// ------------------------------------------------------------------ shaders

const common = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uGlowDir;
  uniform float uExposure;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.07; a *= 0.5; }
    return s;
  }
  vec3 skyRad(vec3 d) {
    float h = d.y;
    vec3 c = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.42));
    vec3 fd = normalize(vec3(d.x, max(h, 0.0), d.z));
    float s = max(dot(fd, uGlowDir), 0.0);
    float band = exp(-max(h, 0.0) * 5.0);
    c += uGlow * (pow(s, 5.0) * 0.55 * band + pow(s, 900.0) * 5.0 * step(0.0, uGlowDir.y));
    if (h < 0.0) c = mix(uHorizon, uHorizon * 0.35, clamp(-h * 5.0, 0.0, 1.0));
    return c;
  }
  vec3 tonemap(vec3 r) { return pow(1.0 - exp(-max(r, 0.0) * uExposure), vec3(1.0 / 2.2)); }
`;

const lampChunk = /* glsl */ `
  #define MAXL ${MAXL}
  uniform int uCount;
  uniform vec4 uLP[MAXL]; // position, type: 0 beam · 1 wash · 2 vertical line
  uniform vec4 uLD[MAXL]; // direction, half angle (beam) or exponent (wash)
  uniform vec4 uLT[MAXL]; // half-length vector (line), intensity
  uniform vec3 uLCol;
  float lamps(vec3 P, vec3 N, float back) {
    float E = 0.0;
    for (int i = 0; i < MAXL; i++) {
      if (i >= uCount) break;
      float I = uLT[i].w;
      if (I <= 0.0) continue;
      int type = int(uLP[i].w + 0.5);
      float n = type == 2 ? 3.0 : 1.0;
      for (int j = 0; j < 3; j++) {
        if (float(j) >= n) break;
        vec3 lp = uLP[i].xyz + uLT[i].xyz * (n > 1.0 ? float(j) - 1.0 : 0.0);
        vec3 toL = lp - P;
        float d2 = max(dot(toL, toL), 0.0025);
        vec3 l = toL * inversesqrt(d2);
        float c = dot(-l, uLD[i].xyz);
        float prof = 1.0;
        if (type == 0) prof = exp(-0.693147 * pow(acos(clamp(c, -1.0, 1.0)) / uLD[i].w, 3.0));
        else if (type == 1) prof = pow(max(c, 0.0), uLD[i].w);
        float ndl = max(dot(N, l), 0.0) + back * max(dot(-N, l), 0.0);
        E += I / n * prof * ndl / d2;
      }
    }
    return E;
  }
`;

const surfaceVertex = /* glsl */ `
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const surfaceFragment = /* glsl */ `
  ${common}
  ${lampChunk}
  uniform vec3 uSun;
  uniform vec3 uSunL;
  uniform vec3 uAmbUp;
  uniform vec3 uAmbSide;
  uniform vec3 uAmbDown;
  uniform vec3 uBMin[4];
  uniform vec3 uBMax[4];
  uniform vec3 uAlbedo;
  uniform float uGrain;
  varying vec3 vW;
  varying vec3 vN;

  float sunVis(vec3 p) {
    if (uSunL.y <= 0.0) return 0.0;
    vec3 inv = 1.0 / uSunL;
    for (int i = 0; i < 4; i++) {
      vec3 t0 = (uBMin[i] - p) * inv;
      vec3 t1 = (uBMax[i] - p) * inv;
      vec3 tn = min(t0, t1);
      vec3 tf = max(t0, t1);
      float a = max(max(tn.x, tn.y), tn.z);
      float b = min(min(tf.x, tf.y), tf.z);
      if (b > max(a, 0.0)) return 0.0;
    }
    return 1.0;
  }

  void main() {
    vec3 N = normalize(vN);
    vec3 alb = uAlbedo;
    float back = 0.0;
    vec2 gp = abs(N.y) > 0.5 ? vW.xz : (abs(N.x) > 0.5 ? vW.zy : vW.xy);

    #ifdef STONE
      // ledgestone: courses of 11 cm, stones of random length, each a little proud or tilted
      float row = floor(vW.y / 0.11);
      float fy = fract(vW.y / 0.11);
      float u = (gp.x + hash(vec2(row, 3.1)) * 4.0) / (0.35 + 0.4 * hash(vec2(row, 7.7)));
      float id = floor(u);
      float fx = fract(u);
      float h1 = hash(vec2(id, row));
      float h2 = hash(vec2(row, id + 5.3));
      alb *= 0.7 + 0.6 * h1;
      alb *= 0.9 + 0.2 * fbm(gp * 14.0);
      vec3 T = abs(N.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
      N = normalize(N + vec3(0.0, (h2 - 0.5) * 0.5, 0.0) + T * (h1 - 0.5) * 0.35 + (fbm(gp * 30.0) - 0.5) * 0.35 * (T + vec3(0.0, 1.0, 0.0)));
      float joint = smoothstep(0.0, 0.09, fy) * smoothstep(1.0, 0.9, fy) * smoothstep(0.0, 0.04, fx) * smoothstep(1.0, 0.96, fx);
      alb *= mix(0.25, 1.0, joint);
    #endif
    #ifdef LAWN
      alb *= 0.75 + 0.5 * fbm(gp * 0.7) ;
      alb *= 0.85 + 0.3 * vnoise(gp * 40.0);
    #endif
    #ifdef PAVING
      vec2 q = gp / vec2(0.9, 0.45);
      q.x += floor(q.y) * 0.5;
      vec2 fq = fract(q);
      float j = smoothstep(0.0, 0.02, fq.x) * smoothstep(1.0, 0.98, fq.x) * smoothstep(0.0, 0.04, fq.y) * smoothstep(1.0, 0.96, fq.y);
      alb *= (0.88 + 0.24 * hash(floor(q))) * mix(0.55, 1.0, j);
    #endif
    #ifdef WOOD
      alb *= 0.8 + 0.35 * vnoise(vec2(gp.x * 60.0, gp.y * 1.5));
    #endif
    #ifdef CANOPY
      alb *= 0.65 + 0.7 * fbm(vW.xy * 3.0 + vW.z);
      back = 0.35;
    #endif
    alb *= 1.0 + uGrain * (fbm(gp * 3.0) - 0.5);

    vec3 sun = uSun * max(dot(N, uSunL), 0.0) * sunVis(vW + normalize(vN) * 0.04);
    #ifdef CANOPY
      sun += uSun * max(dot(-N, uSunL), 0.0) * 0.25;
    #endif
    vec3 amb = N.y >= 0.0 ? mix(uAmbSide, uAmbUp, N.y) : mix(uAmbSide, uAmbDown, -N.y);
    float E = lamps(vW, N, back);
    vec3 rad = alb * (sun + amb + uLCol * E);

    float dist = length(vW - cameraPosition);
    rad = mix(rad, uHorizon * 0.55, 1.0 - exp(-dist * 0.0045));
    vec3 col = tonemap(rad);
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const skyVertex = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const skyFragment = /* glsl */ `
  ${common}
  uniform float uStars;
  varying vec3 vW;
  void main() {
    vec3 d = normalize(vW - cameraPosition);
    vec3 c = skyRad(d);
    float az = atan(d.x, -d.z);
    // stars, high up, once the blue has gone
    vec2 sp = vec2(az * 220.0, asin(clamp(d.y, -1.0, 1.0)) * 220.0);
    vec2 cell = floor(sp);
    float st = step(0.9965, hash(cell)) * smoothstep(0.45, 0.0, length(fract(sp) - 0.5));
    c += vec3(0.9, 0.95, 1.0) * st * uStars * 0.05 * (0.5 + hash(cell + 3.0)) * smoothstep(0.08, 0.35, d.y);
    // a far treeline on the horizon
    float sil = 0.006 + 0.026 * fbm(vec2(az * 7.0, 0.5)) + 0.01 * fbm(vec2(az * 38.0, 2.0));
    if (d.y < sil) c = uHorizon * 0.07 + uZenith * 0.06;
    vec3 col = tonemap(c);
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** glass: a reflection of the sky over an interior-mapped room behind it */
const glassFragment = /* glsl */ `
  ${common}
  uniform vec3 uAmbSide;
  uniform vec3 uRoomMin;
  uniform vec3 uRoomMax;
  uniform vec3 uInt;
  uniform float uMull;
  uniform float uGrid;
  varying vec3 vW;
  varying vec3 vN;

  vec3 interior(vec3 ro, vec3 rd) {
    vec3 tA = (uRoomMin - ro) / rd;
    vec3 tB = (uRoomMax - ro) / rd;
    vec3 tF = max(tA, tB);
    float t = min(min(tF.x, tF.y), tF.z);
    vec3 h = ro + rd * t;
    vec3 albW = vec3(0.6, 0.56, 0.5);
    vec2 g = (h.xz - uRoomMin.xz) / uGrid;
    vec2 cell = (fract(g) - 0.5) * uGrid;
    float dl = length(cell);
    float hgt = (h.y - uRoomMin.y) / (uRoomMax.y - uRoomMin.y);
    vec3 c;
    if (t == tF.y) {
      if (rd.y < 0.0) c = vec3(0.3, 0.19, 0.11) * (0.25 + 1.5 * exp(-dl * dl / 0.3));
      else c = albW * 0.1 + vec3(7.0) * smoothstep(0.075, 0.05, dl);
    } else if (t == tF.z) {
      float u = (fract((h.x - uRoomMin.x) / uGrid) - 0.5) * uGrid;
      float sc = exp(-u * u / (0.01 + 0.45 * pow(max(0.95 - hgt, 0.0), 1.6))) * smoothstep(1.0, 0.86, hgt);
      c = albW * (0.2 + 1.2 * sc * (0.35 + hgt));
      if (hgt < 0.2) c = vec3(0.06, 0.05, 0.045) * (0.5 + 2.5 * hgt);
    } else {
      c = albW * (0.22 + 0.2 * hgt);
    }
    return c * uInt;
  }

  void main() {
    vec3 V = normalize(vW - cameraPosition);
    vec3 N = normalize(vN);
    float F = 0.04 + 0.96 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    vec3 rad = interior(vW - N * 0.002, V) * (1.0 - F) + skyRad(reflect(V, N)) * (F + 0.03);
    float mx = fract((vW.x - uRoomMin.x) / uMull) * uMull;
    if (mx < 0.05) rad = vec3(0.03) * uAmbSide * 3.0;
    vec3 col = tonemap(rad);
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** the pool: sky and house in the ripples, lit from its wall by the ACQUA lights */
const waterFragment = /* glsl */ `
  ${common}
  uniform vec3 uAmbUp;
  uniform vec3 uAmbSide;
  uniform vec3 uLCol;
  uniform vec3 uInt;
  uniform float uT;
  uniform float uWallZ;
  uniform vec4 uQ[3];
  varying vec3 vW;
  varying vec3 vN;

  float wave(vec2 p) {
    return 0.6 * sin(p.x * 2.3 + uT * 0.7) * sin(p.y * 1.7 - uT * 0.5) + 0.4 * sin(p.x * 4.1 - p.y * 3.3 + uT * 1.1) + 0.5 * vnoise(p * 3.0 + uT * 0.3);
  }

  vec3 houseRefl(vec3 P, vec3 R) {
    if (R.z >= -0.01) return skyRad(R);
    float t = (0.2 - P.z) / R.z;
    vec3 h = P + R * t;
    float top = h.x < -0.6 ? 6.2 : (h.x < 1.0 ? 6.6 : 3.6);
    if (h.x < -10.5 || h.x > 9.5 || h.y > top) return skyRad(R);
    vec3 plaster = vec3(0.6, 0.56, 0.5) * uAmbSide;
    if (h.y < 3.1 && h.x > -9.5 && h.x < -0.6) return plaster * 0.2 + uInt * 0.12;
    if (h.y > 4.0 && h.y < 5.5 && h.x > -9.4 && h.x < -2.2) return plaster * 0.2 + uInt * 0.09;
    return plaster;
  }

  void main() {
    vec2 p = vW.xz;
    float e = 0.04;
    float w0 = wave(p);
    vec3 N = normalize(vec3(-(wave(p + vec2(e, 0.0)) - w0) / e * 0.035, 1.0, -(wave(p + vec2(0.0, e)) - w0) / e * 0.035));
    vec3 V = normalize(vW - cameraPosition);
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    vec3 refl = houseRefl(vW, reflect(V, N));

    vec3 body = vec3(0.03, 0.13, 0.15) * (uAmbUp * 0.6 + uAmbSide * 0.4);
    float glow = 0.0;
    for (int i = 0; i < 3; i++) {
      float along = p.y - uWallZ;
      float across = p.x - uQ[i].x + N.x * 0.15;
      float beam = exp(-across * across / (0.06 + along * along * 0.18)) * exp(-along * 0.45);
      float lamp = exp(-(across * across + (along - 0.07) * (along - 0.07)) / 0.012);
      glow += uQ[i].w * (beam + lamp * 3.0);
    }
    body += mix(uLCol, vec3(0.35, 0.95, 1.0), 0.5) * glow;
    vec3 rad = mix(body, refl, F);
    vec3 col = tonemap(rad);
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const emitFragment = /* glsl */ `
  ${common}
  uniform vec3 uC;
  void main() {
    gl_FragColor = vec4(tonemap(uC), 1.0);
  }
`;

const glowVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uI;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = (exp(-d * d * 18.0) * 0.8 + exp(-d * 4.0) * 0.2) * (1.0 - smoothstep(0.8, 1.0, d));
    gl_FragColor = vec4(uColor * a * uI, 1.0);
  }
`;

// ------------------------------------------------------------------ the scene

type Lamp = {
  series: number;
  type: 0 | 1 | 2;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  /** half angle (rad) for a beam, exponent for a wash */
  spread: number;
  half: THREE.Vector3;
  I: number;
};

type Emitter = { series: number; mat: THREE.ShaderMaterial; k: number };
type Glow = { series: number; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; k: number; size: number };

export type LightInput = { power: boolean; dimmer: number; kelvin: number };

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** positions in the scene */
const PLACES = {
  solis: [1.3, 3.0],
  varco: [4.4, 5.9, 7.4, 8.9],
  altis: [
    [4.25, 7.4],
    [1.95, 9.4],
    [4.25, 11.4],
    [1.95, 13.4],
    [4.25, 15.4],
  ],
  spectra: [-0.25, 0.65],
  tree: [-10.4, 4.4],
  acqua: [-6.5, -4.0, -1.5],
  terra: [3.4, 7.4, 11.4],
  pool: { x0: -8.5, x1: 0.5, z0: 3.4, z1: 6.6 },
};

/** where each series' marker sits */
const ANCHORS = [
  // SERA: centred over the door, between its two lamps, so neither lamp wears the dot
  v3((PLACES.solis[0] + PLACES.solis[1]) / 2, 3.0, 0.1),
  // VARCO: under the row, on the pier between the middle two, so no one fitting wears the dot
  v3((PLACES.varco[1] + PLACES.varco[2]) / 2, 1.0, 0.12),
  v3(PLACES.altis[2][0], 0.78, PLACES.altis[2][1]),
  v3(0.2, 0.25, 0.7),
  v3(PLACES.tree[0], 0.2, PLACES.tree[1]),
  v3(PLACES.acqua[1], -0.2, PLACES.pool.z0 + 0.1),
  v3(9.9, 1.3, PLACES.terra[0]),
];

export class VillaRig {
  readonly object = new THREE.Group();
  private width = 1;
  private height = 1;
  private clock = 0;

  private shared = {
    uZenith: { value: new THREE.Vector3() },
    uHorizon: { value: new THREE.Vector3() },
    uGlow: { value: new THREE.Vector3() },
    uGlowDir: { value: new THREE.Vector3(0, 0, -1) },
    uExposure: { value: 1 },
    uSun: { value: new THREE.Vector3() },
    uSunL: { value: new THREE.Vector3(0, 1, 0) },
    uAmbUp: { value: new THREE.Vector3() },
    uAmbSide: { value: new THREE.Vector3() },
    uAmbDown: { value: new THREE.Vector3() },
    uBMin: { value: [v3(-9.5, 0, -5), v3(-10.5, 3.1, -5.5), v3(-0.6, 0, -5), v3(1.0, 0, -5)] },
    uBMax: { value: [v3(-0.6, 3.1, 0), v3(-0.6, 6.2, 1.4), v3(1.0, 6.6, 0.35), v3(9.5, 3.6, 0)] },
    uCount: { value: 0 },
    uLP: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) },
    uLD: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) },
    uLT: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) },
    uLCol: { value: new THREE.Vector3() },
    uInt: { value: new THREE.Vector3() },
  };
  private sky = { zen: new THREE.Vector3(), hor: new THREE.Vector3(), glow: new THREE.Vector3(), sun: new THREE.Vector3() };

  private lamps: Lamp[] = [];
  private emitters: Emitter[] = [];
  private glows: Glow[] = [];
  private skyMesh: THREE.Mesh;
  private water: THREE.ShaderMaterial;

  // eased state
  private on = SERIES.map(() => 0);
  private solo = SERIES.map(() => 1);
  private level = 0;
  private kelvin = 3000;
  private interior = 0;
  private focusX = -0.4;
  private lamp3000 = new THREE.Vector3(...kelvinToLinear(3000));
  private tmp = new THREE.Vector3();

  constructor() {
    const mat = (albedo: string, grain = 0.08, defines: Record<string, string> = {}) =>
      new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: surfaceFragment,
        defines,
        uniforms: { ...this.shared, uAlbedo: { value: new THREE.Color(albedo) }, uGrain: { value: grain } },
      });
    const M = {
      plaster: mat("#ddd6ca", 0.05),
      stone: mat("#9a8a76", 0.0, { STONE: "" }),
      lawn: mat("#3f5230", 0.2, { LAWN: "" }),
      paving: mat("#c6beb0", 0.06, { PAVING: "" }),
      coping: mat("#d9d1c3", 0.05),
      drive: mat("#77706a", 0.1, { PAVING: "" }),
      wood: mat("#5a3b25", 0.0, { WOOD: "" }),
      dark: mat("#2b2825", 0.0),
      soil: mat("#2a2219", 0.3),
      shrub: mat("#34452a", 0.0, { CANOPY: "" }),
      canopy: mat("#4a6238", 0.0, { CANOPY: "" }),
      bark: mat("#4a3c30", 0.2),
    };
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      this.object.add(mesh);
      return mesh;
    };

    // ---- ground
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 150).rotateX(-Math.PI / 2), M.lawn);
    ground.position.set(0, 0, -35);
    this.object.add(ground);
    const P = PLACES.pool;
    // terrace around the pool, a step proud of the lawn
    box(-11, 9.5, 0, 0.03, 0, P.z0 - 0.4, M.paving);
    box(-11, 9.5, 0, 0.03, P.z1 + 0.4, 8.0, M.paving);
    box(-11, P.x0 - 0.4, 0, 0.03, P.z0 - 0.4, P.z1 + 0.4, M.paving);
    box(P.x1 + 0.4, 9.5, 0, 0.03, P.z0 - 0.4, P.z1 + 0.4, M.paving);
    // the coping, a lip above the water (the lawn plane runs under it all)
    box(P.x0 - 0.4, P.x1 + 0.4, 0, 0.075, P.z0 - 0.4, P.z0, M.coping);
    box(P.x0 - 0.4, P.x1 + 0.4, 0, 0.075, P.z1, P.z1 + 0.4, M.coping);
    box(P.x0 - 0.4, P.x0, 0, 0.075, P.z0, P.z1, M.coping);
    box(P.x1, P.x1 + 0.4, 0, 0.075, P.z0, P.z1, M.coping);
    this.water = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: waterFragment,
      uniforms: {
        ...this.shared,
        uT: { value: 0 },
        uWallZ: { value: P.z0 },
        uQ: { value: PLACES.acqua.map((x) => new THREE.Vector4(x, -0.35, P.z0, 0)) },
      },
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0).rotateX(-Math.PI / 2), this.water);
    water.position.set((P.x0 + P.x1) / 2, 0.018, (P.z0 + P.z1) / 2);
    this.object.add(water);
    // stepping-stone path from the terrace through the lawn, and the drive
    for (let z = 8.35; z < 19; z += 1.05) box(2.45, 3.75, 0, 0.025, z, z + 0.7, M.paving);
    box(10.4, 14.6, 0, 0.012, -8, 34, M.drive);
    box(10.25, 10.4, 0, 0.06, -8, 34, M.coping);

    // ---- the house
    box(-9.5, -0.6, 0, 0.05, -5, 0, M.dark); // threshold
    box(-10.5, -0.6, 3.14, 6.2, -5.5, 1.4, M.plaster); // the cantilevered upper volume
    box(-10.5, -0.6, 3.08, 3.14, -5.5, 1.35, M.dark); // shadow gap
    box(-10.55, -0.6, 6.2, 6.28, -5.55, 1.45, M.plaster); // roof edge
    box(-0.6, 1.0, 0, 6.6, -5, 0.35, M.stone); // stone wall, through both floors
    box(1.0, 9.5, 0, 3.6, -5, 0, M.plaster); // the wing
    box(0.95, 9.8, 3.6, 3.75, -5, 0.3, M.plaster); // its roof slab
    box(-9.6, -0.6, 0, 3.1, -5.0, -4.9, M.plaster); // back of the living room (hidden)
    // the front door, with a pull
    box(1.55, 2.75, 0, 2.7, -0.02, 0.012, M.wood);
    box(2.55, 2.58, 0.9, 1.9, 0.012, 0.05, M.dark);
    // a planter along the wing, with low shrubs for the downlights to find
    box(3.7, 9.4, 0, 0.32, 0.05, 1.05, M.dark);
    box(3.72, 9.38, 0.32, 0.34, 0.07, 1.03, M.soil);
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38 + 0.12 * Math.sin(i * 2.3), 2), M.shrub);
      s.scale.set(1.25, 0.8, 0.95);
      s.position.set(4.0 + i * 0.66, 0.5, 0.55 + 0.1 * Math.sin(i * 1.7));
      this.object.add(s);
    }

    // glass: living room, the bedroom strip upstairs, slots in the wing
    const glass = (x0: number, x1: number, y0: number, y1: number, z: number, room: [THREE.Vector3, THREE.Vector3], mull: number, grid: number) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: glassFragment,
        uniforms: {
          ...this.shared,
          uRoomMin: { value: room[0] },
          uRoomMax: { value: room[1] },
          uMull: { value: mull },
          uGrid: { value: grid },
        },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m);
      mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
      this.object.add(mesh);
    };
    glass(-9.5, -0.6, 0.05, 3.08, 0, [v3(-9.5, 0.05, -4.6), v3(-0.6, 3.0, 0.01)], 1.78, 1.5);
    box(-9.4, -2.2, 4.0, 5.5, 1.3, 1.401, M.dark);
    glass(-9.4, -2.2, 4.0, 5.5, 1.405, [v3(-9.4, 3.4, -1.6), v3(-2.2, 6.0, 1.42)], 1.2, 1.8);
    for (const x of [5.15, 6.65, 8.15]) glass(x - 0.2, x + 0.2, 0.4, 2.95, 0.005, [v3(x - 1.2, 0.05, -3), v3(x + 1.2, 3.2, 0.02)], 9, 1.2);

    // ---- the tree
    const [tx, tz] = PLACES.tree;
    // a compact, spreading garden tree: the two uplights between them reach all of it
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 2.2, 10), M.bark);
    trunk.position.set(tx, 1.1, tz);
    trunk.rotation.z = 0.05;
    this.object.add(trunk);
    for (const [ang, len] of [[0.75, 1.2], [-0.85, 1.1], [0.15, 0.9]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, len, 6), M.bark);
      b.position.set(tx + Math.sin(ang) * len * 0.42, 1.95 + len * 0.36, tz);
      b.rotation.z = -ang;
      this.object.add(b);
    }
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39996;
      const r = 0.2 + 1.15 * Math.sqrt(((i * 7) % 15) / 15);
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + 0.25 * Math.abs(Math.sin(i * 1.3)), 2), M.canopy);
      blob.position.set(tx + Math.cos(a) * r * 1.2, 2.85 + Math.sin(i * 1.9) * 0.28 - r * 0.1, tz + Math.sin(a) * r * 0.85);
      blob.scale.set(1.15, 0.8, 1.05);
      this.object.add(blob);
    }

    // ---- fittings and their light
    const lamp3000 = new THREE.Color().setRGB(...kelvinToLinear(3000), THREE.LinearSRGBColorSpace);
    const emit = (series: number, geo: THREE.BufferGeometry, at: THREE.Vector3, k: number) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: emitFragment,
        uniforms: { ...this.shared, uC: { value: new THREE.Vector3() } },
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.copy(at);
      this.object.add(mesh);
      this.emitters.push({ series, mat: m, k });
      return mesh;
    };
    const glow = (series: number, at: THREE.Vector3, size: number, k: number) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: { uColor: { value: new THREE.Vector3(lamp3000.r, lamp3000.g, lamp3000.b) }, uI: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
      mesh.position.copy(at);
      mesh.renderOrder = 5;
      this.object.add(mesh);
      this.glows.push({ series, mesh, k, size });
    };
    const lamp = (l: Omit<Lamp, "half"> & { half?: THREE.Vector3 }) => this.lamps.push({ half: v3(0, 0, 0), ...l });

    // SERA · Solis wall lamps either side of the door
    for (const x of PLACES.solis) {
      box(x - 0.035, x + 0.035, 1.92, 2.215, 0, 0.062, M.dark);
      emit(S("sera"), new THREE.BoxGeometry(0.05, 0.004, 0.044), v3(x, 1.918, 0.034), 3);
      glow(S("sera"), v3(x, 1.9, 0.1), 0.5, 0.5);
      lamp({ series: S("sera"), type: 1, pos: v3(x, 1.9, 0.08), dir: v3(0, -1, 0.16).normalize(), spread: 1.6, I: beamI(20, 60) * 0.45 });
    }
    // VARCO · up-down cylinders on the wing
    for (const x of PLACES.varco) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.13, 20), M.dark);
      body.position.set(x, 1.85, 0.085);
      this.object.add(body);
      box(x - 0.02, x + 0.02, 1.82, 1.88, 0, 0.045, M.dark);
      for (const s of [1, -1]) {
        emit(S("varco"), new THREE.CircleGeometry(0.028, 16).rotateX((s * -Math.PI) / 2), v3(x, 1.85 + s * 0.0655, 0.085), 4);
        glow(S("varco"), v3(x, 1.85 + s * 0.07, 0.12), 0.32, 0.45);
        lamp({ series: S("varco"), type: 0, pos: v3(x, 1.85 + s * 0.07, 0.085), dir: v3(0, s, -0.04).normalize(), spread: 19 * DEG, I: beamI(6, 19) });
      }
    }
    // ORTO · Altis bollards along the path
    for (const [x, z] of PLACES.altis) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.66, 20), M.dark);
      pole.position.set(x, 0.33, z);
      this.object.add(pole);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.035, 20), M.dark);
      cap.position.set(x, 0.735, z);
      this.object.add(cap);
      emit(S("orto"), new THREE.CylinderGeometry(0.043, 0.043, 0.06, 20, 1, true), v3(x, 0.69, z), 2.2);
      glow(S("orto"), v3(x, 0.69, z + 0.05), 0.55, 0.55);
      lamp({ series: S("orto"), type: 1, pos: v3(x, 0.68, z), dir: v3(0, -1, 0), spread: 1.6, I: beamI(10, 60) });
    }
    // ACUTA · Spectra grazing the stone
    for (const x of PLACES.spectra) {
      box(x - 0.035, x + 0.035, 0, 0.05, 0.66, 0.74, M.dark);
      const head = box(x - 0.035, x + 0.035, 0.05, 0.14, 0.66, 0.74, M.dark);
      head.rotation.x = -0.12;
      glow(S("acuta"), v3(x, 0.16, 0.7), 0.22, 0.35);
      lamp({ series: S("acuta"), type: 0, pos: v3(x, 0.15, 0.7), dir: v3(0, 1, -0.075).normalize(), spread: 7.5 * DEG, I: beamI(7, 7.5) });
    }
    // PASSO · Torque in the lawn, up into the tree
    for (const [dx, dz, ax, az] of [[-0.55, 0.3, -0.13, 0.04], [0.55, -0.25, 0.13, -0.04]]) {
      const at = v3(tx + dx, 0.004, tz + dz);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 20), M.dark);
      ring.position.copy(at);
      this.object.add(ring);
      emit(S("passo"), new THREE.CircleGeometry(0.026, 16).rotateX(-Math.PI / 2), at.clone().setY(0.0102), 4);
      glow(S("passo"), at.clone().setY(0.05), 0.3, 0.5);
      lamp({ series: S("passo"), type: 0, pos: at.clone().setY(0.03), dir: v3(ax, 1, az).normalize(), spread: 12 * DEG, I: beamI(9, 12) });
    }
    // URBE · Terra posts along the drive (2 ft diffuser on a 2 ft pole)
    for (const z of PLACES.terra) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.61, 20), M.dark);
      pole.position.set(9.95, 0.305, z);
      this.object.add(pole);
      emit(S("urbe"), new THREE.CylinderGeometry(0.045, 0.045, 0.6, 20), v3(9.95, 0.91, z), 1.6);
      glow(S("urbe"), v3(9.95, 0.92, z + 0.06), 0.9, 0.35);
      lamp({ series: S("urbe"), type: 2, pos: v3(9.95, 0.91, z), dir: v3(0, 1, 0), spread: 0, half: v3(0, 0.25, 0), I: (30 * 80 * 0.85) / (4 * Math.PI) });
    }
    // light from the living room's glass onto the terrace
    for (const x of [-7.0, -3.0]) lamp({ series: -1, type: 1, pos: v3(x, 1.5, -0.4), dir: v3(0, -0.35, 1).normalize(), spread: 1.3, I: 0 });

    // ---- the sky, centred on the camera
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(300, 48, 24),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { ...this.shared, uStars: { value: 0 } },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    this.skyMesh.renderOrder = -1;
    this.object.add(this.skyMesh);
  }

  setSize(w: number, h: number) {
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
  }

  update(dt: number, camera: THREE.PerspectiveCamera, light: LightInput) {
    this.clock += dt;
    const u = this.shared;
    const time = rt.time;

    // ---- sky and sun
    const e = (EVENING.sunset - time) / 5; // degrees above the horizon
    skyAt(e, this.sky);
    u.uZenith.value.copy(this.sky.zen);
    u.uHorizon.value.copy(this.sky.hor);
    u.uGlow.value.copy(this.sky.glow);
    const az = 0.42;
    u.uGlowDir.value.set(az, Math.sin(Math.max(e, -1.5) * DEG), -1).normalize();
    u.uSunL.value.set(az, Math.sin(Math.max(e, 0.5) * DEG) * 1.05, -1).normalize();
    u.uSun.value.copy(this.sky.sun).multiplyScalar(1.5);
    const { zen, hor } = this.sky;
    u.uAmbUp.value.copy(zen).multiplyScalar(0.8).addScaledVector(hor, 0.22);
    u.uAmbSide.value.copy(zen).multiplyScalar(0.7).addScaledVector(hor, 0.24);
    u.uAmbDown.value.copy(zen).add(hor).multiplyScalar(0.12);
    const lum = (v: THREE.Vector3) => 0.2126 * v.x + 0.7152 * v.y + 0.0722 * v.z;
    const skyLum = lum(hor) * 0.6 + lum(zen) * 0.4;
    u.uExposure.value = 0.92 / (skyLum + 0.11);
    (this.skyMesh.material as THREE.ShaderMaterial).uniforms.uStars.value = THREE.MathUtils.smoothstep(-e, 6, 11);
    this.skyMesh.position.copy(camera.position);

    // ---- the fittings: power and dimmer from the room's switch, 3000 K as catalogued
    const kl = 1 - Math.exp(-dt * 5);
    this.level += ((light.power ? light.dimmer : 0) - this.level) * kl;
    this.kelvin += (light.kelvin - this.kelvin) * kl;
    u.uLCol.value.copy(this.lamp3000);
    const kOn = 1 - Math.exp(-dt * 3.2);
    const kSolo = 1 - Math.exp(-dt * 6);
    FIXTURES.forEach((f, i) => {
      this.on[i] += ((time >= f.on ? 1 : 0) - this.on[i]) * kOn;
      this.solo[i] += ((rt.solo < 0 || rt.solo === i ? 1 : 0.06) - this.solo[i]) * kSolo;
    });
    const weight = (series: number) => (series < 0 ? 1 : this.on[series] * this.solo[series]) * this.level;

    // the house's own lights are on all evening; dimmed while one series is shown alone
    this.interior += ((rt.solo < 0 ? 1 : 0.18) * this.level - this.interior) * kSolo;
    const [ir, ig, ib] = kelvinToLinear(this.kelvin);
    u.uInt.value.set(ir, ig, ib).multiplyScalar(this.interior * 0.075);

    let n = 0;
    for (const l of this.lamps) {
      if (n >= MAXL) break;
      const w = l.series < 0 ? this.interior * 0.35 : weight(l.series) * l.I * LAMP_SCALE;
      u.uLP.value[n].set(l.pos.x, l.pos.y, l.pos.z, l.type);
      u.uLD.value[n].set(l.dir.x, l.dir.y, l.dir.z, l.spread);
      u.uLT.value[n].set(l.half.x, l.half.y, l.half.z, w);
      n++;
    }
    u.uCount.value = n;

    const exposure = u.uExposure.value;
    for (const em of this.emitters) {
      const w = weight(em.series) * em.k;
      em.mat.uniforms.uC.value.copy(this.lamp3000).multiplyScalar(w);
    }
    for (const g of this.glows) {
      const w = weight(g.series);
      g.mesh.material.uniforms.uI.value = g.k * w * Math.min(1, exposure * 0.12);
      g.mesh.quaternion.copy(camera.quaternion);
      g.mesh.visible = w > 0.002;
    }
    const acqua = weight(S("acqua")) * 0.55;
    this.water.uniforms.uQ.value.forEach((q: THREE.Vector4) => (q.w = acqua));
    this.water.uniforms.uT.value = this.clock;

    this.frame(camera, dt);
    this.placeMarkers(camera);
  }

  /** wide screens see the whole garden; narrow ones lean toward the series in focus */
  private frame(camera: THREE.PerspectiveCamera, dt: number) {
    const aspect = this.width / this.height;
    const narrow = aspect < 1.25;
    const dist = 24;
    const tanH = 14.6 / dist;
    const fov = narrow ? 38 : THREE.MathUtils.clamp((2 * Math.atan(tanH / aspect)) / DEG, 28, 52);
    const want = narrow && rt.focus >= 0 ? THREE.MathUtils.clamp(ANCHORS[rt.focus].x * 0.8, -8, 7.5) : narrow ? -0.6 : -1.3;
    this.focusX += (want - this.focusX) * (1 - Math.exp(-dt * 1.6));
    camera.fov = fov;
    camera.aspect = aspect;
    // a little above the garden, as if from a raised lawn: the pool and path open up
    camera.position.set(this.focusX + 1.0, 3.3, dist);
    camera.lookAt(this.focusX, narrow ? 1.9 : 2.25, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  private placeMarkers(camera: THREE.PerspectiveCamera) {
    ANCHORS.forEach((a, i) => {
      const el = rt.markers[i];
      if (!el) return;
      this.tmp.copy(a).project(camera);
      const x = (this.tmp.x * 0.5 + 0.5) * this.width;
      const y = (-this.tmp.y * 0.5 + 0.5) * this.height;
      const inside = this.tmp.z < 1 && x > 12 && x < this.width - 12 && y > 12 && y < this.height - 12;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const state = !inside ? "out" : this.on[i] * this.level > 0.3 ? "on" : "off";
      if (el.dataset.state !== state) el.dataset.state = state;
    });
  }

  dispose() {
    this.object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      mats.forEach((m) => m.dispose());
    });
  }
}
