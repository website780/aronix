import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildingRuntime as rt } from "@/legacy/home-2026-12-21/lib/building-runtime";
import { kelvinToLinear } from "@/legacy/home-2026-12-21/lib/kelvin";

/**
 * The building in section: an illustrative hotel cut through and lit only with
 * the range, at night.
 *
 * Units are metres. The section plane is z = 0: everything in front of it is
 * cut away, so the camera looks into the rooms from +z. x runs from the
 * gallery's end wall (0) to the façade (20) and on through the garden; y is up
 * from the ground floor.
 *
 * Lighting is analytic, like the villa's: one surface shader evaluates every
 * luminaire (beams, cosine washes and line sources). Light stays in its room:
 * each lamp belongs to a region box and a surface only takes light from the
 * lamps of the region it faces, plus a little bounce. Cut faces are drawn as
 * poché and the ground is hatched, as in a section drawing.
 */

const DEG = Math.PI / 180;
const MAXL = 64;
const NR = 8;
const NS = 8;
/** most lamps one region may hold (the shader's loop bound) */
const PER_REGION = 24;
const LAMP_SCALE = 0.011;
const BOUNCE = 0.003;

/** spaces, in the order of SPACES in src/content/building.ts */
const SP = { approach: 0, facade: 1, lobby: 2, gallery: 3, restaurant: 4, corridor: 5, suite: 6, rooftop: 7 } as const;
/** light regions: a lamp only lights the surfaces that face into its region */
const RG = { gallery: 0, lobby: 1, restaurant: 2, corridor: 3, suite: 4, pool: 5, roof: 6, outside: 7 } as const;
/** surface kinds, for the shader's patterns */
const K = { card: 0, stone: 1, earth: 2, canopy: 3, lawn: 4, paving: 5, wood: 6, tile: 7, metal: 8 } as const;

type V3 = [number, number, number];
type Box = [V3, V3];

/** first match wins, so the pool comes before the roof around it */
const REGIONS: Box[] = [
  [[0.25, 0, -9.75], [7.75, 4.6, 0.5]],
  [[8, 0, -9.75], [19.75, 4.6, 0.5]],
  [[0.25, 5, -9.75], [19.75, 8.6, 0.5]],
  [[0.25, 9, -9.75], [5.75, 12.4, 0.5]],
  [[6, 9, -9.75], [19.75, 12.4, 0.5]],
  [[8.25, 13, -8.5], [17.75, 15, 0.5]],
  [[-1, 12.8, -12], [20, 40, 2]],
  [[20, -2, -12], [45, 40, 2]],
];

/** what the pointer picks, per space */
const HIT: Box[] = [
  [[20.6, -0.4, -10], [30.6, 6.5, 0]],
  [[19.75, -0.4, -10], [20.6, 13.9, 0]],
  [[8, 0, -9.75], [19.75, 4.6, 0]],
  [[0.25, 0, -9.75], [7.75, 4.6, 0]],
  [[0.25, 5, -9.75], [19.75, 8.6, 0]],
  [[0.25, 9, -9.75], [5.75, 12.4, 0]],
  [[6, 9, -9.75], [19.75, 12.4, 0]],
  [[0, 12.8, -10], [20, 16.2, 0]],
];

/** where each space's name is written: the top left of the room, on the cut */
const LABELS: V3[] = [
  [22.1, 5.6, -1],
  [20.45, 13.6, 0],
  [8.45, 4.25, 0],
  [0.7, 4.25, 0],
  [8.45, 8.25, 0],
  [0.7, 12.05, 0],
  [6.45, 12.05, 0],
  [4.7, 15.4, 0],
];

const FRAME_ALL: Box = [[-0.6, -1.8, -10], [30.6, 16.2, 0]];
const FRAME_BUILDING: Box = [[-0.6, -1.8, -10], [21.2, 16.2, 0]];

const C = {
  card: "#d3cdc3",
  figure: "#e6e1d8",
  wood: "#9a7d62",
  stone: "#a59886",
  metal: "#2e2b28",
  earth: "#1b1815",
  lawn: "#3a4530",
  paving: "#8b847b",
  tile: "#8fc1c2",
  fabric: "#7e7063",
  rug: "#8c786a",
  canopy: "#4d5c3d",
  bark: "#4b4036",
  counter: "#3b332c",
};

// ------------------------------------------------------------------ lamps

type Lamp = {
  space: number;
  region: number;
  /** 0 beam · 1 cosine wash (exponent 0: omni) · 2 line */
  type: 0 | 1 | 2;
  pos: V3;
  dir: V3;
  /** half angle (rad) for a beam, exponent for a wash or line */
  spread: number;
  /** half-length vector of a line source */
  half: V3;
  /** intensity (per metre for a line) */
  I: number;
  /** lumens, for the room's bounce */
  lm: number;
};

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const toward = (a: V3, b: V3): V3 => norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
const LMW = 80 * 0.85;

function beam(space: number, region: number, pos: V3, dir: V3, beamDeg: number, watts: number): Lamp {
  const half = (beamDeg / 2) * DEG;
  const lm = watts * LMW;
  const I = lm / (2 * Math.PI * (1 - Math.cos(Math.min(half * 1.25, Math.PI / 2))));
  return { space, region, type: 0, pos, dir: norm(dir), spread: half, half: [0, 0, 0], I, lm };
}
function wash(space: number, region: number, pos: V3, dir: V3, exponent: number, watts: number): Lamp {
  const lm = watts * LMW;
  const I = exponent < 0.01 ? lm / (4 * Math.PI) : (lm * (exponent + 1)) / (2 * Math.PI);
  return { space, region, type: 1, pos, dir: norm(dir), spread: exponent, half: [0, 0, 0], I, lm };
}
function line(space: number, region: number, centre: V3, half: V3, dir: V3, exponent: number, wattsPerM: number): Lamp {
  const len = 2 * Math.hypot(half[0], half[1], half[2]);
  const I = (wattsPerM * LMW * (exponent + 1)) / (2 * Math.PI);
  return { space, region, type: 2, pos: centre, dir: norm(dir), spread: exponent, half, I, lm: wattsPerM * len * LMW };
}

function makeLamps(): Lamp[] {
  const L: Lamp[] = [];
  // lobby: recessed COBs over the floor, a washer on the stone wall
  for (const x of [10.3, 13.3, 16.3]) for (const z of [-2.6, -5.6]) L.push(beam(SP.lobby, RG.lobby, [x, 4.55, z], [0, -1, 0], 30, 12));
  L.push(line(SP.lobby, RG.lobby, [13.875, 4.5, -9.15], [5.6, 0, 0], [0, -0.82, -0.57], 1.5, 10));
  // gallery: track spots on the work, one on the piece in the middle
  for (const x of [1.7, 3.9, 6.1]) {
    const p: V3 = [x, 4.38, -4.6];
    L.push(beam(SP.gallery, RG.gallery, p, toward(p, [x, 1.85, -9.7]), 22, 9));
  }
  L.push(beam(SP.gallery, RG.gallery, [3.0, 4.38, -4.6], toward([3.0, 4.38, -4.6], [3.8, 1.34, -4.8]), 16, 7));
  // restaurant and bar
  for (const x of [2.0, 3.6, 5.2, 6.8]) L.push(beam(SP.restaurant, RG.restaurant, [x, 8.42, -6.2], [0, -1, 0.04], 24, 7));
  L.push(line(SP.restaurant, RG.restaurant, [4.3, 8.46, -8.9], [2.9, 0, 0], [0, -0.85, -0.53], 2, 8));
  L.push(line(SP.restaurant, RG.restaurant, [4.2, 5.98, -5.6], [3.0, 0, 0], [0, -0.6, 0.8], 1, 5));
  L.push(line(SP.restaurant, RG.restaurant, [14.3, 6.99, -5.0], [4.2, 0, 0], [0, -1, 0], 2, 12));
  L.push(line(SP.restaurant, RG.restaurant, [14.3, 7.12, -5.0], [4.2, 0, 0], [0, 1, 0], 1, 3));
  // corridor: surface cylinders
  for (const z of [-1.6, -4.6, -7.6]) L.push(beam(SP.corridor, RG.corridor, [3.0, 12.15, z], [0, -1, 0], 40, 10));
  // suite: a cove behind the headboard, a multi-head laser on the bed wall
  L.push(line(SP.suite, RG.suite, [11.0, 10.55, -9.66], [1.95, 0, 0], [0, 1, -0.12], 2, 6));
  for (const x of [9.95, 10.65, 11.35, 12.05]) {
    const p: V3 = [x, 12.34, -8.6];
    L.push(beam(SP.suite, RG.suite, p, toward(p, [x, 11.0, -9.75]), 10, 3));
  }
  // rooftop: pool lights, up-down wall lights on the stair core
  L.push(beam(SP.rooftop, RG.pool, [8.3, 13.55, -2.6], [1, 0, 0], 60, 18));
  L.push(beam(SP.rooftop, RG.pool, [8.3, 13.55, -6.0], [1, 0, 0], 60, 18));
  L.push(beam(SP.rooftop, RG.pool, [17.7, 13.55, -4.3], [-1, 0, 0], 60, 18));
  for (const x of [1.0, 2.4]) {
    L.push(beam(SP.rooftop, RG.roof, [x, 14.78, -2.88], [0, 1, -0.06], 18, 5));
    L.push(beam(SP.rooftop, RG.roof, [x, 14.42, -2.88], [0, -1, -0.06], 18, 5));
  }
  // façade: projectors grazing up from the ground, up-down lights at the door
  for (const z of [-0.7, -9.3]) L.push(beam(SP.facade, RG.outside, [20.3, 0.22, z], [-0.04, 1, 0], 12, 24));
  for (const z of [-6.55, -1.95]) {
    L.push(beam(SP.facade, RG.outside, [20.2, 2.72, z], [-0.05, 1, 0], 14, 6));
    L.push(beam(SP.facade, RG.outside, [20.2, 2.28, z], [-0.05, -1, 0], 14, 6));
  }
  // approach: in-ground markers, bollards, a spike on the tree, post-tops
  for (const x of [22.8, 24.9, 27.0]) for (const z of [-5.38, -3.12]) L.push(wash(SP.approach, RG.outside, [x, 0.1, z], [0, 1, 0], 0, 0.4));
  for (const x of [23.6, 25.7, 27.8]) L.push(wash(SP.approach, RG.outside, [x, 0.62, -6.0], [0, -1, 0], 1.2, 4));
  L.push(beam(SP.approach, RG.outside, [27.75, 0.18, -7.6], [0.42, 1, 0], 32, 10));
  for (const x of [24.0, 29.9]) L.push(wash(SP.approach, RG.outside, [x, 3.97, -1.2], [0, -1, 0], 3, 30));
  // stable sort: each region's lamps sit together for the shader
  return L.map((l, i) => [l, i] as const)
    .sort((a, b) => a[0].region - b[0].region || a[1] - b[1])
    .map(([l]) => l);
}

// ------------------------------------------------------------------ shaders

const noise = /* glsl */ `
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
`;

const surfaceVertex = /* glsl */ `
  attribute float aKind;
  varying vec3 vW;
  varying vec3 vN;
  varying vec3 vCol;
  varying float vKind;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vCol = color;
    vKind = aKind;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const surfaceFragment = /* glsl */ `
  #define NR ${NR}
  #define PER_REGION ${PER_REGION}
  uniform sampler2D uLamps;
  uniform vec3 uRMin[NR];
  uniform vec3 uRMax[NR];
  uniform vec2 uRange[NR];
  uniform vec3 uBounce[NR];
  uniform vec3 uLCol;
  uniform vec3 uAmb;
  uniform vec3 uPoche;
  uniform vec3 uEarth;
  uniform float uExposure;
  varying vec3 vW;
  varying vec3 vN;
  varying vec3 vCol;
  varying float vKind;
  ${noise}

  int regionOf(vec3 p) {
    for (int i = 0; i < NR; i++) {
      if (all(greaterThanEqual(p, uRMin[i])) && all(lessThanEqual(p, uRMax[i]))) return i;
    }
    return -1;
  }

  // every lamp of region r: beams, washes and line sources (integrated along the line)
  float lampsAt(vec3 P, vec3 N, int r, float back) {
    float E = 0.0;
    int s = int(uRange[r].x + 0.5);
    int n = int(uRange[r].y + 0.5);
    for (int k = 0; k < PER_REGION; k++) {
      if (k >= n) break;
      int i = s + k;
      vec4 A = texelFetch(uLamps, ivec2(0, i), 0);
      vec4 B = texelFetch(uLamps, ivec2(1, i), 0);
      vec4 Cc = texelFetch(uLamps, ivec2(2, i), 0);
      float I = Cc.w;
      if (I <= 0.0) continue;
      int type = int(A.w + 0.5);
      vec3 lp = A.xyz;
      float geo;
      if (type == 2) {
        float L = length(Cc.xyz);
        vec3 u = Cc.xyz / L;
        vec3 rel = P - lp;
        float t = dot(rel, u);
        float dp = max(length(rel - u * t), 0.05);
        lp += u * clamp(t, -L, L);
        geo = (atan((L - t) / dp) + atan((L + t) / dp)) / dp;
      }
      vec3 toL = lp - P;
      float d2 = max(dot(toL, toL), 0.0025);
      vec3 l = toL * inversesqrt(d2);
      float c = dot(-l, B.xyz);
      float prof;
      if (type == 0) prof = exp(-0.693147 * pow(acos(clamp(c, -1.0, 1.0)) / B.w, 3.0));
      else prof = B.w < 0.01 ? 1.0 : pow(max(c, 0.0), B.w);
      if (type != 2) geo = 1.0 / d2;
      float ndl = max(dot(N, l), 0.0) + back * max(dot(-N, l), 0.0);
      E += I * prof * ndl * geo;
    }
    return E;
  }

  vec3 tonemap(vec3 r) { return pow(1.0 - exp(-max(r, 0.0) * uExposure), vec3(1.0 / 2.2)); }

  void main() {
    vec3 N = normalize(vN);
    int kind = int(vKind + 0.5);

    // the section cut: poché, with the ground hatched
    if (N.z > 0.5 && vW.z > -0.015) {
      vec3 c = uPoche;
      if (kind == 2 || kind == 4 || kind == 5) {
        float s = (vW.x + vW.y) * 2.4;
        float aa = fwidth(s);
        float d = min(fract(s), 1.0 - fract(s));
        c = mix(uEarth, uPoche, (1.0 - smoothstep(aa * 0.5, aa * 1.5, d)) * 0.75);
      }
      gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
      return;
    }

    vec3 alb = vCol;
    float back = 0.0;
    vec2 gp = abs(N.y) > 0.5 ? vW.xz : (abs(N.x) > 0.5 ? vW.zy : vW.xy);
    if (kind == 1) {
      // stone: courses of 30 cm, blocks of random length
      float row = floor(vW.y / 0.3);
      float fy = fract(vW.y / 0.3);
      float u = (gp.x + hash(vec2(row, 3.1)) * 3.0) / (0.6 + 0.5 * hash(vec2(row, 7.7)));
      float fx = fract(u);
      alb *= 0.78 + 0.4 * hash(vec2(floor(u), row));
      alb *= 0.88 + 0.24 * fbm(gp * 9.0);
      float joint = smoothstep(0.0, 0.04, fy) * smoothstep(1.0, 0.96, fy) * smoothstep(0.0, 0.015, fx) * smoothstep(1.0, 0.985, fx);
      alb *= mix(0.45, 1.0, joint);
    } else if (kind == 3) {
      alb *= 0.6 + 0.8 * fbm(vW.xy * 2.2 + vW.z * 0.7);
      back = 0.45;
    } else if (kind == 4) {
      alb *= (0.7 + 0.6 * fbm(gp * 0.8)) * (0.85 + 0.3 * vnoise(gp * 30.0));
    } else if (kind == 5) {
      vec2 q = gp / 0.6;
      vec2 f = fract(q);
      float j = smoothstep(0.0, 0.03, f.x) * smoothstep(1.0, 0.97, f.x) * smoothstep(0.0, 0.03, f.y) * smoothstep(1.0, 0.97, f.y);
      alb *= (0.9 + 0.2 * hash(floor(q))) * mix(0.6, 1.0, j);
    } else if (kind == 6) {
      float plank = floor(gp.y / 0.19);
      alb *= 0.82 + 0.3 * vnoise(vec2(gp.x * 1.4 + plank * 13.1, plank));
      alb *= mix(0.7, 1.0, smoothstep(0.0, 0.04, fract(gp.y / 0.19)));
    } else if (kind == 7) {
      vec2 f = fract(gp / 0.25);
      float j = smoothstep(0.0, 0.05, f.x) * smoothstep(1.0, 0.95, f.x) * smoothstep(0.0, 0.05, f.y) * smoothstep(1.0, 0.95, f.y);
      alb *= mix(0.7, 1.0, j);
    }

    int r = regionOf(vW + N * 0.03);
    float E = 0.0;
    vec3 bounce = vec3(0.0);
    if (r >= 0) {
      E = lampsAt(vW, N, r, back);
      bounce = uBounce[r];
    }
    // moonlight outdoors, very little indoors
    float open = (r < 0 || r >= 6) ? 1.0 : 0.3;
    vec3 amb = uAmb * (0.5 + 0.5 * max(N.y, 0.0)) * open;
    vec3 col = tonemap(alb * (uLCol * E + bounce + amb));
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const emitVertex = /* glsl */ `
  attribute float aSpace;
  varying vec3 vCol;
  varying float vSpace;
  void main() {
    vCol = color;
    vSpace = aSpace;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const emitFragment = /* glsl */ `
  uniform float uLevel[${NS}];
  uniform vec3 uLCol;
  uniform float uExposure;
  varying vec3 vCol;
  varying float vSpace;
  void main() {
    vec3 rad = uLCol * vCol * uLevel[int(vSpace + 0.5)];
    vec3 col = pow(1.0 - exp(-rad * uExposure), vec3(1.0 / 2.2));
    gl_FragColor = vec4(max(col, vec3(0.09, 0.085, 0.08)), 1.0);
  }
`;

const glowVertex = /* glsl */ `
  attribute float aSize;
  attribute float aSpace;
  uniform float uLevel[${NS}];
  uniform float uScale;
  varying vec3 vCol;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vA = uLevel[int(aSpace + 0.5)];
    vCol = color;
    gl_PointSize = aSize * uScale / -mv.z;
  }
`;
const glowFragment = /* glsl */ `
  uniform vec3 uLCol;
  varying vec3 vCol;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = (exp(-d * d * 7.0) * 0.85 + exp(-d * 3.0) * 0.15) * (1.0 - smoothstep(0.8, 1.0, d));
    gl_FragColor = vec4(uLCol * vCol * a * vA, 1.0);
  }
`;

const waterVertex = /* glsl */ `
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const waterFragment = /* glsl */ `
  ${noise}
  uniform vec4 uPool[3];
  uniform vec3 uLCol;
  uniform float uExposure;
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    float g = 0.0;
    for (int i = 0; i < 3; i++) {
      float d = length(vW - uPool[i].xyz);
      g += uPool[i].w * (0.35 + 1.4 * exp(-d * 0.5) + 2.5 * exp(-d * 2.2));
    }
    vec3 rad = vec3(0.0004, 0.003, 0.005) + mix(uLCol, vec3(0.1, 0.7, 0.85), 0.85) * g * 0.22;
    float a = 0.75;
    if (vN.y > 0.5) {
      // seen from above: the light coming up through a rippled surface
      rad *= 0.75 + 0.5 * vnoise(vW.xz * 3.0 + vec2(vnoise(vW.zx * 1.3) * 2.0));
      a = 0.92;
    }
    gl_FragColor = vec4(pow(1.0 - exp(-rad * uExposure), vec3(1.0 / 2.2)), a);
  }
`;

// ------------------------------------------------------------------ the rig

export type LightInput = { power: boolean; dimmer: number; kelvin: number };

type Fit = { c: THREE.Vector3; d: number };

export class BuildingRig {
  readonly object = new THREE.Group();
  private width = 1;
  private height = 1;

  private lamps: Lamp[];
  private lampData: Float32Array;
  private lampTex: THREE.DataTexture;
  private regionArea: number[];
  private poolLamps: Lamp[];

  private shared = {
    uLCol: { value: new THREE.Vector3(1, 1, 1) },
    uExposure: { value: 1 },
    uLevel: { value: new Array<number>(NS).fill(0) },
  };
  private surface: THREE.ShaderMaterial;
  private emitMat: THREE.ShaderMaterial;
  private glowMat: THREE.ShaderMaterial;
  private waterMat: THREE.ShaderMaterial;
  private geometries: THREE.BufferGeometry[] = [];

  // eased state
  private level = new Array<number>(NS).fill(0);
  private solo = new Array<number>(NS).fill(1);
  private master = 0;
  private kelvin = 3000;
  private px = 0;
  private py = 0;
  private focus = 0;
  private focusBox: Box = HIT[SP.lobby];
  private active = -1;
  private hover = -1;

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private hitBoxes = HIT.map(([a, b]) => new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b)));
  private tmp = new THREE.Vector3();
  private eye = new THREE.Vector3();
  private look = new THREE.Vector3();
  private fitA: Fit = { c: new THREE.Vector3(), d: 1 };
  private fitB: Fit = { c: new THREE.Vector3(), d: 1 };

  constructor() {
    this.lamps = makeLamps();
    if (this.lamps.length > MAXL) throw new Error("building-rig: too many lamps");
    this.poolLamps = this.lamps.filter((l) => l.region === RG.pool);

    // lamp table: three texels a lamp (position + type, direction + spread, half-length + intensity)
    this.lampData = new Float32Array(MAXL * 3 * 4);
    this.lamps.forEach((l, i) => {
      this.lampData.set([...l.pos, l.type], (i * 3) * 4);
      this.lampData.set([...l.dir, l.spread], (i * 3 + 1) * 4);
      this.lampData.set([...l.half, 0], (i * 3 + 2) * 4);
    });
    this.lampTex = new THREE.DataTexture(this.lampData, 3, MAXL, THREE.RGBAFormat, THREE.FloatType);
    this.lampTex.minFilter = THREE.NearestFilter;
    this.lampTex.magFilter = THREE.NearestFilter;
    this.lampTex.needsUpdate = true;

    const ranges = REGIONS.map((_, r) => {
      const start = this.lamps.findIndex((l) => l.region === r);
      const count = this.lamps.filter((l) => l.region === r).length;
      if (count > PER_REGION) throw new Error("building-rig: too many lamps in one region");
      return new THREE.Vector2(Math.max(start, 0), count);
    });
    // surface area of the rooms, for the bounce; open air gets none
    this.regionArea = REGIONS.map(([a, b], r) => {
      if (r >= RG.pool) return Infinity;
      const w = b[0] - a[0];
      const h = b[1] - a[1];
      const d = -a[2];
      return 2 * (w * d + w * h + d * h);
    });

    this.surface = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      vertexColors: true,
      uniforms: {
        ...this.shared,
        uLamps: { value: this.lampTex },
        uRMin: { value: REGIONS.map(([a]) => new THREE.Vector3(...a)) },
        uRMax: { value: REGIONS.map(([, b]) => new THREE.Vector3(...b)) },
        uRange: { value: ranges },
        uBounce: { value: REGIONS.map(() => new THREE.Vector3()) },
        uAmb: { value: new THREE.Vector3(0.011, 0.014, 0.024) },
        uPoche: { value: new THREE.Color("#36312c") },
        uEarth: { value: new THREE.Color("#1e1b18") },
      },
    });
    this.emitMat = new THREE.ShaderMaterial({
      vertexShader: emitVertex,
      fragmentShader: emitFragment,
      vertexColors: true,
      uniforms: { ...this.shared },
    });
    this.glowMat = new THREE.ShaderMaterial({
      vertexShader: glowVertex,
      fragmentShader: glowFragment,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...this.shared, uScale: { value: 1 } },
    });
    this.waterMat = new THREE.ShaderMaterial({
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...this.shared,
        uPool: { value: [0, 1, 2].map(() => new THREE.Vector4()) },
      },
    });

    this.build();
  }

  private build() {
    const solid: THREE.BufferGeometry[] = [];
    const emit: THREE.BufferGeometry[] = [];
    const glow = { p: [] as number[], size: [] as number[], space: [] as number[], tint: [] as number[] };

    const flat = (g: THREE.BufferGeometry) => {
      const out = g.index ? g.toNonIndexed() : g;
      if (out !== g) g.dispose();
      out.deleteAttribute("uv");
      return out;
    };
    const fill = (n: number, v: number[]) => {
      const a = new Float32Array(n * v.length);
      for (let i = 0; i < n; i++) a.set(v, i * v.length);
      return a;
    };
    const add = (g: THREE.BufferGeometry, hex: string, kind: number) => {
      const geo = flat(g);
      const n = geo.attributes.position.count;
      const c = new THREE.Color(hex);
      geo.setAttribute("color", new THREE.BufferAttribute(fill(n, [c.r, c.g, c.b]), 3));
      geo.setAttribute("aKind", new THREE.BufferAttribute(fill(n, [kind]), 1));
      solid.push(geo);
    };
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex = C.card, kind: number = K.card) =>
      add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, kind);
    const cyl = (x: number, y0: number, y1: number, z: number, r: number, hex: string, kind: number = K.card) =>
      add(new THREE.CylinderGeometry(r, r, y1 - y0, 14).translate(x, (y0 + y1) / 2, z), hex, kind);
    const ball = (x: number, y: number, z: number, r: number, hex: string, kind: number = K.card) =>
      add(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), hex, kind);
    /** an architect's scale figure: 1.65 m standing, 1.25 m seated */
    const figure = (x: number, y: number, z: number, seated = false) => {
      const b0 = y + (seated ? 0.45 : 0);
      const b1 = y + (seated ? 1.12 : 1.39);
      add(new THREE.CapsuleGeometry(0.16, b1 - b0 - 0.32, 3, 10).translate(x, (b0 + b1) / 2, z), C.figure, K.card);
      add(new THREE.SphereGeometry(0.12, 12, 8).translate(x, b1 + 0.14, z), C.figure, K.card);
    };

    const emitAdd = (g: THREE.BufferGeometry, space: number, gain: number, tint: V3 = [1, 0.97, 0.92]) => {
      const geo = flat(g);
      const n = geo.attributes.position.count;
      geo.setAttribute("color", new THREE.BufferAttribute(fill(n, tint.map((t) => t * gain)), 3));
      geo.setAttribute("aSpace", new THREE.BufferAttribute(fill(n, [space]), 1));
      emit.push(geo);
    };
    const emitBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, space: number, gain: number) =>
      emitAdd(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), space, gain);
    const disc = (p: V3, r: number, face: "up" | "+x" | "-x", space: number, gain: number, tint?: V3) => {
      const g = new THREE.CircleGeometry(r, 16);
      if (face === "up") g.rotateX(-Math.PI / 2);
      else g.rotateY(face === "+x" ? Math.PI / 2 : -Math.PI / 2);
      emitAdd(g.translate(...p), space, gain, tint);
    };
    const halo = (p: V3, size: number, space: number, tint: V3 = [1, 1, 1]) => {
      glow.p.push(...p);
      glow.size.push(size);
      glow.space.push(space);
      glow.tint.push(...tint);
    };

    // ---- the ground: earth below, the garden's paving and lawn on top
    box(-0.6, 30.6, -1.8, -0.4, -10, 0, C.earth, K.earth);
    box(-0.6, 0, -0.4, 0, -10, 0, C.paving, K.paving);
    box(0, 20, -0.4, 0, -10, 0);
    box(20, 21.6, -0.4, 0, -10, 0, C.paving, K.paving);
    box(21.6, 30.6, -0.4, 0, -10, -5.25, C.lawn, K.lawn);
    box(21.6, 30.6, -0.4, 0, -5.25, -3.25, C.paving, K.paving);
    box(21.6, 30.6, -0.4, 0, -3.25, 0, C.lawn, K.lawn);

    // ---- the frame: slabs, the back wall, the end wall, the façade with its openings
    for (const y of [4.6, 8.6, 12.4]) box(0, 20, y, y + 0.4, -10, 0);
    box(0, 20, 0, 12.4, -10, -9.75);
    box(0, 0.25, 0, 12.4, -9.75, 0);
    const facade = (y0: number, y1: number, hole?: [number, number, number, number]) => {
      if (!hole) return box(19.75, 20, y0, y1, -10, 0);
      const [z0, z1, h0, h1] = hole;
      box(19.75, 20, y0, y1, -10, z0);
      box(19.75, 20, y0, y1, z1, 0);
      if (h0 > y0) box(19.75, 20, y0, h0, z0, z1);
      if (h1 < y1) box(19.75, 20, h1, y1, z0, z1);
    };
    facade(0, 4.6, [-6, -2.5, 0, 3.2]);
    facade(5, 8.6, [-8.5, -1.5, 5.6, 8.0]);
    facade(9, 12.4, [-7.5, -2.0, 9.8, 11.9]);
    facade(12.8, 13.9);
    /** a partition across the depth, with a doorway */
    const partition = (x0: number, x1: number, y0: number, y1: number, door: [number, number, number]) => {
      box(x0, x1, y0, y1, -9.75, door[0]);
      box(x0, x1, y0, y1, door[1], 0);
      box(x0, x1, door[2], y1, door[0], door[1]);
    };
    partition(7.75, 8, 0, 4.6, [-7.2, -5.4, 2.7]);
    partition(5.75, 6, 9, 12.4, [-5.2, -4.1, 11.2]);

    // ---- lobby
    box(8, 19.75, 0, 4.6, -9.75, -9.68, C.stone, K.stone);
    box(14.6, 18.2, 0, 1.08, -7.5, -6.7, C.counter);
    box(14.5, 18.3, 1.08, 1.14, -7.6, -6.6, C.figure);
    box(9.4, 12.0, 0, 0.42, -5.0, -4.1, C.fabric);
    box(9.4, 12.0, 0.42, 0.85, -5.0, -4.78, C.fabric);
    box(10.1, 11.3, 0, 0.36, -3.6, -2.9);
    cyl(19.0, 0, 0.55, -8.9, 0.28, C.counter);
    ball(19.0, 1.15, -8.9, 0.6, C.canopy, K.canopy);
    figure(12.6, 0, -6.4);
    figure(16.4, 0, -5.6);
    figure(13.4, 0, -3.0);

    // ---- gallery
    box(1.0, 2.4, 1.3, 2.4, -9.75, -9.71, "#8c4a32");
    box(3.2, 4.6, 1.3, 2.4, -9.75, -9.71, "#2f3d52");
    box(5.4, 6.8, 1.3, 2.4, -9.75, -9.71, "#b08a3e");
    box(3.4, 4.2, 0, 1.0, -5.2, -4.4, C.figure);
    ball(3.8, 1.34, -4.8, 0.32, "#b9b2a6");
    box(2.6, 5.0, 0, 0.42, -2.4, -1.9, C.fabric);
    box(0.8, 7.2, 4.52, 4.6, -4.66, -4.54, C.metal, K.metal);
    for (const x of [1.7, 3.0, 3.9, 6.1]) box(x - 0.06, x + 0.06, 4.32, 4.52, -4.66, -4.54, C.metal, K.metal);
    figure(5.9, 0, -6.6);

    // ---- restaurant and bar
    box(0.25, 19.75, 5.0, 5.02, -9.75, 0, C.wood, K.wood);
    box(1.2, 7.2, 5.02, 6.05, -6.6, -5.8, C.counter);
    box(1.1, 7.3, 6.05, 6.13, -6.7, -5.6, C.figure);
    emitBox(1.2, 7.2, 5.99, 6.03, -5.63, -5.59, SP.restaurant, 4);
    for (const x of [1.8, 3.3, 4.8, 6.3]) halo([x, 5.98, -5.55], 0.9, SP.restaurant);
    // the back bar: shelves and bottles
    const tones = ["#5a3b24", "#2f4a3a", "#d8cfc0", "#7a5a2a", "#40302a"];
    for (const y of [6.2, 6.8, 7.4]) {
      box(1.0, 7.5, y - 0.04, y, -9.75, -9.35, C.counter);
      let t = Math.round(y * 10);
      for (let x = 1.15; x < 7.3; x += 0.21) {
        t = (t * 7 + 3) % 11;
        box(x, x + 0.08, y, y + 0.22 + (t % 3) * 0.04, -9.62, -9.54, tones[t % tones.length]);
      }
    }
    for (const x of [2.0, 3.5, 5.0, 6.5]) cyl(x, 5.02, 5.77, -5.25, 0.17, C.counter);
    for (const c of [11.3, 14.3, 17.3]) {
      box(c - 0.6, c + 0.6, 5.74, 5.78, -5.5, -4.5, C.figure);
      box(c - 0.06, c + 0.06, 5.02, 5.74, -5.06, -4.94, C.counter);
      box(c - 0.25, c + 0.25, 5.02, 5.47, -6.1, -5.6, C.fabric);
      box(c - 0.25, c + 0.25, 5.47, 5.95, -6.1, -6.04, C.fabric);
      box(c - 0.25, c + 0.25, 5.02, 5.47, -4.4, -3.9, C.fabric);
      box(c - 0.25, c + 0.25, 5.47, 5.95, -3.96, -3.9, C.fabric);
    }
    // magnetic track over the bar, a linear module over the back bar, the suspended profile
    box(1.2, 7.4, 8.56, 8.6, -6.26, -6.14, C.metal, K.metal);
    for (const x of [2.0, 3.6, 5.2, 6.8]) cyl(x, 8.38, 8.56, -6.2, 0.05, C.metal, K.metal);
    box(1.4, 7.2, 8.5, 8.6, -8.95, -8.85, C.metal, K.metal);
    box(10.1, 18.5, 7.01, 7.11, -5.05, -4.95, C.metal, K.metal);
    box(10.4, 10.415, 7.11, 8.6, -5.0075, -4.9925, C.metal, K.metal);
    box(18.185, 18.2, 7.11, 8.6, -5.0075, -4.9925, C.metal, K.metal);
    emitBox(10.15, 18.45, 7.002, 7.01, -5.03, -4.97, SP.restaurant, 5);
    for (let x = 10.6; x < 18.3; x += 1.25) halo([x, 6.99, -5.0], 0.8, SP.restaurant);
    figure(3.0, 5.02, -4.6);
    figure(11.3, 5.02, -5.85, true);
    figure(14.3, 5.02, -4.15, true);
    figure(17.3, 5.02, -5.85, true);

    // ---- corridor
    box(1.9, 3.7, 9.0, 11.2, -9.75, -9.71, "#6c665f");
    for (const z of [-2.9, -6.9]) box(0.25, 0.29, 9.0, 11.1, z - 0.5, z + 0.5, "#8b7a68");
    for (const z of [-1.6, -4.6, -7.6]) {
      cyl(3.0, 12.16, 12.4, z, 0.09, C.metal, K.metal);
      emitAdd(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 14).translate(3.0, 12.155, z), SP.corridor, 6);
    }
    figure(2.4, 9.0, -6.0);

    // ---- suite
    box(6, 19.75, 9.0, 9.02, -9.75, 0, C.wood, K.wood);
    box(9.0, 13.0, 9.02, 9.035, -7.2, -4.8, C.rug);
    box(9.0, 13.0, 9.02, 10.5, -9.75, -9.56, "#6b5847");
    box(9.4, 12.6, 9.02, 9.6, -9.56, -7.3, C.figure);
    box(9.4, 12.6, 9.6, 9.63, -8.2, -7.3, C.fabric);
    box(9.7, 10.9, 9.6, 9.78, -9.5, -9.1, C.figure);
    box(11.1, 12.3, 9.6, 9.78, -9.5, -9.1, C.figure);
    box(8.4, 8.95, 9.02, 9.55, -9.72, -9.25, C.counter);
    box(13.05, 13.6, 9.02, 9.55, -9.72, -9.25, C.counter);
    box(17.0, 18.2, 9.02, 9.45, -5.6, -4.6, C.fabric);
    box(18.0, 18.2, 9.45, 9.95, -5.6, -4.6, C.fabric);
    box(9.7, 12.3, 12.36, 12.4, -8.66, -8.54, C.metal, K.metal);
    emitBox(9.05, 12.95, 10.5, 10.53, -9.72, -9.64, SP.suite, 4);
    halo([11.0, 10.55, -9.6], 1.2, SP.suite);

    // ---- rooftop: the stair core, the pool, loungers
    box(0, 4.2, 12.8, 16.0, -10, -3);
    box(3.0, 3.9, 12.8, 14.9, -3.0, -2.96, "#4d4740");
    for (const x of [1.0, 2.4]) {
      box(x - 0.08, x + 0.08, 14.44, 14.76, -3.0, -2.86, C.metal, K.metal);
      emitBox(x - 0.06, x + 0.06, 14.76, 14.77, -2.98, -2.88, SP.rooftop, 6);
      emitBox(x - 0.06, x + 0.06, 14.43, 14.44, -2.98, -2.88, SP.rooftop, 6);
      halo([x, 14.8, -2.86], 0.7, SP.rooftop);
      halo([x, 14.4, -2.86], 0.7, SP.rooftop);
    }
    box(8, 18, 12.8, 13.0, -8.75, 0, C.tile, K.tile);
    box(8, 18, 13.0, 14.4, -8.75, -8.5, C.tile, K.tile);
    box(8, 8.25, 13.0, 14.4, -8.5, 0, C.tile, K.tile);
    box(17.75, 18, 13.0, 14.4, -8.5, 0, C.tile, K.tile);
    const aqua: V3 = [0.75, 1.0, 1.05];
    disc([8.26, 13.55, -2.6], 0.1, "+x", SP.rooftop, 6, aqua);
    disc([8.26, 13.55, -6.0], 0.1, "+x", SP.rooftop, 6, aqua);
    disc([17.74, 13.55, -4.3], 0.1, "-x", SP.rooftop, 6, aqua);
    for (const l of this.poolLamps) halo(l.pos, 1.6, SP.rooftop, aqua);
    for (const z of [-6.5, -4.7]) {
      box(5.0, 6.9, 12.8, 13.15, z, z + 0.7, C.figure);
      box(5.0, 5.4, 13.15, 13.55, z, z + 0.7, C.figure);
    }
    box(18.3, 19.6, 12.8, 13.35, -9.6, -8.4, "#5c544b");
    ball(18.95, 13.8, -9.0, 0.55, C.canopy, K.canopy);
    figure(7.0, 12.8, -7.6);

    // ---- outside: the façade's lights, the approach
    for (const z of [-0.7, -9.3]) {
      box(20.2, 20.42, 0, 0.18, z - 0.1, z + 0.1, C.metal, K.metal);
      halo([20.3, 0.24, z], 0.6, SP.facade);
    }
    for (const z of [-6.55, -1.95]) {
      box(20, 20.16, 2.3, 2.7, z - 0.07, z + 0.07, C.metal, K.metal);
      emitBox(20.02, 20.14, 2.7, 2.71, z - 0.05, z + 0.05, SP.facade, 6);
      emitBox(20.02, 20.14, 2.29, 2.3, z - 0.05, z + 0.05, SP.facade, 6);
      halo([20.15, 2.74, z], 0.7, SP.facade);
      halo([20.15, 2.26, z], 0.7, SP.facade);
    }
    for (const x of [22.8, 24.9, 27.0])
      for (const z of [-5.38, -3.12]) {
        disc([x, 0.004, z], 0.07, "up", SP.approach, 5);
        halo([x, 0.06, z], 0.45, SP.approach);
      }
    for (const x of [23.6, 25.7, 27.8]) {
      cyl(x, 0, 0.62, -6.0, 0.08, C.metal, K.metal);
      cyl(x, 0.72, 0.8, -6.0, 0.08, C.metal, K.metal);
      emitAdd(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 14).translate(x, 0.67, -6.0), SP.approach, 4);
      halo([x, 0.67, -6.0], 0.6, SP.approach);
    }
    box(27.65, 27.85, 0, 0.16, -7.7, -7.5, C.metal, K.metal);
    for (const x of [24.0, 29.9]) {
      cyl(x, 0, 4.0, -1.2, 0.06, C.metal, K.metal);
      box(x - 0.28, x + 0.28, 4.0, 4.12, -1.45, -0.95, C.metal, K.metal);
      emitBox(x - 0.22, x + 0.22, 3.99, 4.0, -1.4, -1.0, SP.approach, 6);
      halo([x, 3.97, -1.2], 1.1, SP.approach);
    }
    cyl(28.6, 0, 3.0, -7.6, 0.14, C.bark);
    ball(28.6, 4.3, -7.6, 1.8, C.canopy, K.canopy);
    cyl(23.9, 0, 2.4, -8.6, 0.11, C.bark);
    ball(23.9, 3.3, -8.6, 1.25, C.canopy, K.canopy);
    for (const z of [-8.3, -7.3]) ball(20.9, 0.38, z, 0.45, C.canopy, K.canopy);
    figure(25.0, 0, -4.4);

    // ---- meshes
    const solidGeo = mergeGeometries(solid);
    const emitGeo = mergeGeometries(emit);
    if (!solidGeo || !emitGeo) throw new Error("building-rig: merge failed");
    solid.forEach((g) => g.dispose());
    emit.forEach((g) => g.dispose());
    this.object.add(new THREE.Mesh(solidGeo, this.surface));
    this.object.add(new THREE.Mesh(emitGeo, this.emitMat));

    const water = new THREE.BoxGeometry(9.48, 1.24, 8.49).translate(13, 13.63, -4.245);
    const waterMesh = new THREE.Mesh(water, this.waterMat);
    waterMesh.renderOrder = 1;
    this.object.add(waterMesh);

    const glowGeo = new THREE.BufferGeometry();
    glowGeo.setAttribute("position", new THREE.Float32BufferAttribute(glow.p, 3));
    glowGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(glow.size, 1));
    glowGeo.setAttribute("aSpace", new THREE.Float32BufferAttribute(glow.space, 1));
    glowGeo.setAttribute("color", new THREE.Float32BufferAttribute(glow.tint, 3));
    const points = new THREE.Points(glowGeo, this.glowMat);
    points.renderOrder = 2;
    points.frustumCulled = false;
    this.object.add(points);

    this.geometries.push(solidGeo, emitGeo, water, glowGeo);
  }

  setSize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  /** camera distance and target that put a box inside a region of the view */
  private fit(out: Fit, [a, b]: Box, fw: number, fh: number, yaw: number, pitch: number, aspect: number, t2: number) {
    const W = b[0] - a[0];
    const H = b[1] - a[1];
    const D = b[2] - a[2];
    const wEff = W * Math.cos(yaw) + D * Math.sin(yaw);
    const hEff = H * Math.cos(pitch) + D * Math.sin(pitch);
    out.d = Math.max(wEff / (fw * t2 * aspect), hEff / (fh * t2)) + D * 0.4;
    out.c.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2] - D * 0.35);
  }

  update(dt: number, camera: THREE.PerspectiveCamera, light: LightInput, dpr: number) {
    const k = (rate: number) => 1 - Math.exp(-dt * rate);
    const aspect = this.width / this.height;
    const wide = this.width >= 1024 && aspect > 1.1;
    const phone = this.width < 640;

    // ---- camera: a three-quarter elevation, the façade turned a little toward us
    const p = rt.pointer;
    this.px += ((p.inside && wide ? p.x : 0) - this.px) * k(2);
    this.py += ((p.inside && wide ? p.y : 0) - this.py) * k(2);
    const yaw = 0.28 + this.px * 0.05;
    const pitch = 0.12 - this.py * 0.03;
    const t2 = 2 * Math.tan((camera.fov * DEG) / 2);

    // phones and tablets move in on the chosen space; desktop keeps the whole building
    if (this.active >= 0) this.focusBox = HIT[this.active];
    this.focus += ((!wide && this.active >= 0 ? 1 : 0) - this.focus) * k(3);
    const f = this.focus * this.focus * (3 - 2 * this.focus);

    const cx = wide ? 0.665 : 0.5;
    const cy = wide ? 0.53 : 0.5;
    this.fit(this.fitA, phone ? FRAME_BUILDING : FRAME_ALL, wide ? 0.65 : 0.94, wide ? 0.8 : 0.86, yaw, pitch, aspect, t2);
    if (f > 0.001) {
      const [a, b] = this.focusBox;
      const m = 1.2;
      // a phone may crop the sides of a wide space to show it larger
      this.fit(this.fitB, [[a[0] - m, a[1] - m, a[2]], [b[0] + m, b[1] + m, b[2]]], phone ? 1.15 : 0.9, 0.82, yaw, pitch, aspect, t2);
      this.fitA.c.lerp(this.fitB.c, f);
      this.fitA.d += (this.fitB.d - this.fitA.d) * f;
    }
    const d = this.fitA.d;
    const visH = t2 * d;
    const sx = (cx + (0.5 - cx) * f - 0.5) * visH * aspect;
    const sy = (cy + (0.5 - cy) * f - 0.5) * visH;
    const cp = Math.cos(pitch);
    const dir = this.tmp.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
    // right = (cos yaw, 0, -sin yaw); up = right × forward
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const ux = -Math.sin(pitch) * Math.sin(yaw);
    const uy = cp;
    const uz = -Math.sin(pitch) * Math.cos(yaw);
    this.look.set(
      this.fitA.c.x - rx * sx + ux * sy,
      this.fitA.c.y + uy * sy,
      this.fitA.c.z - rz * sx + uz * sy,
    );
    this.eye.copy(this.look).addScaledVector(dir, d);
    camera.position.copy(this.eye);
    camera.lookAt(this.look);
    camera.updateMatrixWorld();

    // ---- what the pointer is over
    let hover = -1;
    if (p.inside) {
      this.ndc.set(p.x, p.y);
      this.raycaster.setFromCamera(this.ndc, camera);
      let best = Infinity;
      this.hitBoxes.forEach((b, i) => {
        const hit = this.raycaster.ray.intersectBox(b, this.tmp);
        if (!hit) return;
        const dist = hit.distanceTo(this.raycaster.ray.origin);
        if (dist < best - 0.01) {
          best = dist;
          hover = i;
        }
      });
    }
    if (hover !== this.hover) {
      this.hover = hover;
      if (rt.cursorEl) rt.cursorEl.style.cursor = hover >= 0 ? "pointer" : "";
    }
    if (rt.tap) {
      rt.tap = false;
      rt.onTap?.(hover);
      if (p.touch) p.inside = false;
    }
    const active = rt.listHover >= 0 ? rt.listHover : hover >= 0 ? hover : rt.pinned;
    if (active !== this.active) {
      this.active = active;
      rt.onActive?.(active);
      rt.labelEls.forEach((el, i) => el?.classList.toggle("is-active", i === active));
    }

    // ---- light: the header's switch, dimmer and colour; the chosen space stays up
    this.master += ((light.power ? light.dimmer : 0) - this.master) * k(6);
    this.kelvin += (light.kelvin - this.kelvin) * k(6);
    for (let s = 0; s < NS; s++) {
      const want = active < 0 || active === s ? 1 : 0.06;
      this.solo[s] += (want - this.solo[s]) * k(5);
      this.level[s] = this.master * (rt.on[s] ?? 0) * this.solo[s];
      this.shared.uLevel.value[s] = this.level[s];
    }
    const [lr, lg, lb] = kelvinToLinear(this.kelvin);
    const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    this.shared.uLCol.value.set(lr / lum, lg / lum, lb / lum);

    const lm = new Array<number>(NR).fill(0);
    this.lamps.forEach((l, i) => {
      const lv = this.level[l.space];
      this.lampData[(i * 3 + 2) * 4 + 3] = l.I * LAMP_SCALE * lv;
      lm[l.region] += l.lm * lv;
    });
    this.lampTex.needsUpdate = true;
    const bounce = this.surface.uniforms.uBounce.value as THREE.Vector3[];
    bounce.forEach((v, r) => v.copy(this.shared.uLCol.value).multiplyScalar((lm[r] * BOUNCE) / this.regionArea[r]));
    const pool = this.waterMat.uniforms.uPool.value as THREE.Vector4[];
    this.poolLamps.forEach((l, i) => pool[i].set(l.pos[0], l.pos[1], l.pos[2], this.level[SP.rooftop]));
    this.glowMat.uniforms.uScale.value = (this.height * dpr) / t2;

    // ---- the room names, written on the section
    for (let i = 0; i < NS; i++) {
      const el = rt.labelEls[i];
      if (!el) continue;
      this.tmp.set(...LABELS[i]).project(camera);
      const x = ((this.tmp.x + 1) / 2) * this.width;
      const y = ((1 - this.tmp.y) / 2) * this.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const a = (rt.on[i] ?? 0) * (active < 0 ? 0.62 : active === i ? 1 : 0.32);
      el.style.opacity = a.toFixed(3);
    }
  }

  dispose() {
    this.geometries.forEach((g) => g.dispose());
    this.surface.dispose();
    this.emitMat.dispose();
    this.glowMat.dispose();
    this.waterMat.dispose();
    this.lampTex.dispose();
  }
}
