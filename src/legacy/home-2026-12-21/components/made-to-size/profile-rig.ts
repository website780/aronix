import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kelvinToLinear } from "@/legacy/home-2026-12-21/lib/kelvin";
import { madeRuntime as rt } from "@/legacy/home-2026-12-21/lib/made-to-size-runtime";

/**
 * "Made to size": a meeting room at night under one Aronix profile light.
 *
 * Everything is in metres: x across, y up, z toward the camera, the table at
 * the origin. The fitting is a chain of straight segments (a ring is 48 of
 * them), and each segment is also a light: its opal underside throws light
 * down and its inner face throws it across, both with a cosine falloff. One
 * surface shader lights the room from those segments analytically; the table
 * top shadows the floor, and the window glass mirrors the fitting.
 */

const DEG = Math.PI / 180;

const ROOM = { x0: -4.6, x1: 4.6, z0: -3.4, z1: 12, h: 3.4 };
const TABLE = { hx: 1.7, hz: 0.6, top: 0.77, t: 0.05 };
/** Donut / profile section: 50 wide × 75 tall (mm) */
const PROFILE = { w: 0.05, h: 0.075 };
/** underside of the fitting: a large ring hung high in a tall room, 1.5 m over the table */
const HANG = 2.28;
const MAXS = 64;
const RING_SEGS = 48;

/** light per metre of profile, and how much the room hands back */
const LAMP = 2.7;
const INNER = 0.8;
const BOUNCE = 0.0011;
/** radiance of the opal diffuser */
const LEM = 4.2;

const K = { concrete: 0, floor: 1, ceiling: 2, oak: 3, fabric: 4, metal: 5, walnut: 6, ceramic: 7, night: 8 } as const;

const C = {
  concrete: "#686664",
  floor: "#615e5a",
  ceiling: "#272523",
  oak: "#4a3b30",
  walnut: "#3e2c21",
  fabric: "#6a625a",
  metal: "#141414",
  ceramic: "#c4bcb1",
};

// ---------------------------------------------------------------------------
// geometry helpers

function tag(g: THREE.BufferGeometry, hex: string, kind: number) {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  out.deleteAttribute("uv");
  const col = new THREE.Color(hex);
  const n = out.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
  out.setAttribute("color", new THREE.BufferAttribute(c, 3));
  out.setAttribute("aKind", new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1));
  return out;
}

function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex: string, kind: number) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return tag(g, hex, kind);
}

function cyl(x: number, y0: number, y1: number, z: number, rBottom: number, rTop: number, hex: string, kind: number) {
  const g = new THREE.CylinderGeometry(rTop, rBottom, y1 - y0, 40);
  g.translate(x, (y0 + y1) / 2, z);
  return tag(g, hex, kind);
}

/** a dining chair facing -z (toward the table), then turned and placed */
function chair(x: number, z: number, turn: number) {
  const parts = [
    box(-0.23, 0.23, 0.41, 0.48, -0.23, 0.23, C.fabric, K.fabric),
    box(-0.23, 0.23, 0.48, 0.86, 0.18, 0.24, C.fabric, K.fabric),
  ];
  for (const sx of [-0.19, 0.19]) for (const sz of [-0.19, 0.19]) parts.push(box(sx - 0.012, sx + 0.012, 0, 0.41, sz - 0.012, sz + 0.012, C.metal, K.metal));
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  g.rotateY(turn);
  g.translate(x, 0, z);
  return g;
}

function buildRoom() {
  const { x0, x1, z0, z1, h } = ROOM;
  const win = 1.3; // the glazing runs from here to the right-hand wall
  const g: THREE.BufferGeometry[] = [
    box(x0, x1, -0.1, 0, z0, z1, C.floor, K.floor),
    box(x0, x1, h, h + 0.1, z0, z1, C.ceiling, K.ceiling),
    box(x0 - 0.1, x0, 0, h, z0, z1, C.concrete, K.concrete),
    box(x1, x1 + 0.1, 0, h, z0, z1, C.concrete, K.concrete),
    box(x0, win, 0, h, z0 - 0.1, z0, C.concrete, K.concrete),
    // the night beyond the glass, set back in a slim black frame
    box(win, x1, 0, h, z0 - 0.2, z0 - 0.06, C.metal, K.night),
    box(win, win + 0.06, 0, h, z0 - 0.08, z0 + 0.02, C.metal, K.metal),
    box(2.95, 3.0, 0, h, z0 - 0.08, z0 - 0.02, C.metal, K.metal),
    box(x1 - 0.05, x1, 0, h, z0 - 0.08, z0 + 0.02, C.metal, K.metal),
    box(win, x1, h - 0.07, h, z0 - 0.08, z0 + 0.02, C.metal, K.metal),
    box(win, x1, 0, 0.05, z0 - 0.08, z0 + 0.02, C.metal, K.metal),

    // table for eight: smoked oak on two slab legs, a ceramic bowl
    box(-TABLE.hx, TABLE.hx, TABLE.top - TABLE.t, TABLE.top, -TABLE.hz, TABLE.hz, C.oak, K.oak),
    box(-1.29, -1.21, 0, TABLE.top - TABLE.t, -0.42, 0.42, C.oak, K.oak),
    box(1.21, 1.29, 0, TABLE.top - TABLE.t, -0.42, 0.42, C.oak, K.oak),
    cyl(0.32, TABLE.top, TABLE.top + 0.07, -0.08, 0.12, 0.19, C.ceramic, K.ceramic),

    // a low walnut credenza against the concrete
    box(-3.95, -1.25, 0.12, 0.7, z0, z0 + 0.45, C.walnut, K.walnut),
    box(-3.9, -1.3, 0, 0.12, z0 + 0.04, z0 + 0.4, C.metal, K.metal),
    cyl(-3.35, 0.7, 1.14, z0 + 0.22, 0.1, 0.06, C.ceramic, K.ceramic),
    cyl(-2.95, 0.7, 0.86, z0 + 0.24, 0.07, 0.08, C.ceramic, K.ceramic),
    box(-1.95, -1.55, 0.7, 0.76, z0 + 0.1, z0 + 0.36, C.walnut, K.walnut),
  ];
  // the chairs on our side are left out, as in a staged photograph
  for (const x of [-1.1, 0, 1.1]) g.push(chair(x, -0.86, Math.PI));
  g.push(chair(-2.12, 0, -Math.PI / 2));
  g.push(chair(2.12, 0, Math.PI / 2));
  const merged = mergeGeometries(g)!;
  g.forEach((p) => p.dispose());
  return merged;
}

// ---------------------------------------------------------------------------
// the fitting: a chain of segments in plan (x, z), each with its inward normal

type Seg = { a: [number, number]; b: [number, number]; n: [number, number]; inner: number };

function ringSegs(diameterMm: number): Seg[] {
  const r = diameterMm / 2000 - PROFILE.w / 2;
  const segs: Seg[] = [];
  for (let i = 0; i < RING_SEGS; i++) {
    const t0 = (i / RING_SEGS) * Math.PI * 2;
    const t1 = ((i + 1) / RING_SEGS) * Math.PI * 2;
    const tm = (t0 + t1) / 2;
    segs.push({
      a: [Math.cos(t0) * r, Math.sin(t0) * r],
      b: [Math.cos(t1) * r, Math.sin(t1) * r],
      n: [-Math.cos(tm), -Math.sin(tm)],
      inner: 1,
    });
  }
  return segs;
}

type Arrays = { pos: number[]; nor: number[]; col: number[]; kind: number[] };
const arrays = (): Arrays => ({ pos: [], nor: [], col: [], kind: [] });

function quad(o: Arrays, p: number[][], n: number[], col: number[], kind: number) {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    o.pos.push(...p[i]);
    o.nor.push(...n);
    o.col.push(...col);
    o.kind.push(kind);
  }
}

function toGeometry(o: Arrays, withSurface: boolean) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(o.nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(o.col, 3));
  if (withSurface) g.setAttribute("aKind", new THREE.Float32BufferAttribute(o.kind, 1));
  return g;
}

/** black aluminium body, opal faces and the suspension, from the segments */
function buildFitting(segs: Seg[]) {
  const body = arrays();
  const opal = arrays();
  const metal = new THREE.Color(C.metal);
  const m = [metal.r, metal.g, metal.b];
  const hw = PROFILE.w / 2;
  const y0 = HANG;
  const y1 = HANG + PROFILE.h;
  for (const s of segs) {
    const dx = s.b[0] - s.a[0];
    const dz = s.b[1] - s.a[1];
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    // a little overlap closes the joints
    const ax = s.a[0] - ux * 0.003;
    const az = s.a[1] - uz * 0.003;
    const bx = s.b[0] + ux * 0.003;
    const bz = s.b[1] + uz * 0.003;
    const [nx, nz] = s.n;
    const ai = [ax + nx * hw, az + nz * hw];
    const ao = [ax - nx * hw, az - nz * hw];
    const bi = [bx + nx * hw, bz + nz * hw];
    const bo = [bx - nx * hw, bz - nz * hw];
    quad(body, [[ao[0], y0, ao[1]], [bo[0], y0, bo[1]], [bo[0], y1, bo[1]], [ao[0], y1, ao[1]]], [-nx, 0, -nz], m, K.metal);
    quad(body, [[ai[0], y1, ai[1]], [ao[0], y1, ao[1]], [bo[0], y1, bo[1]], [bi[0], y1, bi[1]]], [0, 1, 0], m, K.metal);
    // opal: the underside, and the inner face (col.r carries how bright the face is)
    quad(opal, [[ai[0], y0, ai[1]], [bi[0], y0, bi[1]], [bo[0], y0, bo[1]], [ao[0], y0, ao[1]]], [0, -1, 0], [1, 0, 0], 0);
    const face = s.inner ? [0.9, 0, 0] : m;
    quad(s.inner ? opal : body, [[ai[0], y0, ai[1]], [bi[0], y0, bi[1]], [bi[0], y1, bi[1]], [ai[0], y1, ai[1]]], [nx, 0, nz], face, K.metal);
  }
  // three suspension wires to small ceiling canopies
  const wires = [0, 1, 2].map((i) => segs[Math.floor(((i + 0.25) / 3) * segs.length) % segs.length].a);
  for (const [x, z] of wires) {
    const w = 0.0028;
    const yTop = ROOM.h;
    for (const [n, p] of [
      [[1, 0, 0], [[x + w, y1, z - w], [x + w, y1, z + w], [x + w, yTop, z + w], [x + w, yTop, z - w]]],
      [[-1, 0, 0], [[x - w, y1, z + w], [x - w, y1, z - w], [x - w, yTop, z - w], [x - w, yTop, z + w]]],
      [[0, 0, 1], [[x - w, y1, z + w], [x + w, y1, z + w], [x + w, yTop, z + w], [x - w, yTop, z + w]]],
      [[0, 0, -1], [[x + w, y1, z - w], [x - w, y1, z - w], [x - w, yTop, z - w], [x + w, yTop, z - w]]],
    ] as [number[], number[][]][])
      quad(body, p, n, m, K.metal);
    const c = 0.035;
    const yc = yTop - 0.018;
    quad(body, [[x - c, yc, z - c], [x + c, yc, z - c], [x + c, yc, z + c], [x - c, yc, z + c]], [0, -1, 0], m, K.metal);
    quad(body, [[x - c, yc, z + c], [x + c, yc, z + c], [x + c, yTop, z + c], [x - c, yTop, z + c]], [0, 0, 1], m, K.metal);
    quad(body, [[x - c, yc, z - c], [x - c, yc, z + c], [x - c, yTop, z + c], [x - c, yTop, z - c]], [-1, 0, 0], m, K.metal);
    quad(body, [[x + c, yc, z + c], [x + c, yc, z - c], [x + c, yTop, z - c], [x + c, yTop, z + c]], [1, 0, 0], m, K.metal);
  }
  return { body: toGeometry(body, true), opal: toGeometry(opal, false) };
}

/** camera-facing ribbons along the opal edge, for the glow */
function buildGlow(segs: Seg[]) {
  const A: number[] = [];
  const B: number[] = [];
  const Cn: number[] = [];
  const hw = PROFILE.w / 2;
  for (const s of segs) {
    const a = [s.a[0] + s.n[0] * hw * 0.6, HANG + 0.02, s.a[1] + s.n[1] * hw * 0.6];
    const b = [s.b[0] + s.n[0] * hw * 0.6, HANG + 0.02, s.b[1] + s.n[1] * hw * 0.6];
    for (const [t, side] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
      A.push(...a);
      B.push(...b);
      Cn.push(t, side);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(A, 3));
  g.setAttribute("aA", new THREE.Float32BufferAttribute(A, 3));
  g.setAttribute("aB", new THREE.Float32BufferAttribute(B, 3));
  g.setAttribute("aC", new THREE.Float32BufferAttribute(Cn, 2));
  return g;
}

// ---------------------------------------------------------------------------
// shaders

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

const tonemap = /* glsl */ `
  uniform float uExposure;
  vec3 tonemap(vec3 r) { return pow(1.0 - exp(-max(r, 0.0) * uExposure), vec3(1.0 / 2.2)); }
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
  #define MAXS ${MAXS}
  uniform sampler2D uSegs;
  uniform int uN;
  uniform float uHang;
  uniform float uHalfW;
  uniform vec3 uLCol;
  uniform float uLevel;
  uniform float uLamp;
  uniform float uLem;
  uniform vec3 uBounce;
  uniform vec3 uAmb;
  uniform vec4 uTable;
  uniform vec4 uRoom;
  varying vec3 vW;
  varying vec3 vN;
  varying vec3 vCol;
  varying float vKind;
  ${noise}
  ${tonemap}

  // how much the table top stands between P and a point L above it
  float tableBlock(vec3 P, vec3 L) {
    if (P.y > uTable.z - 0.01 || L.y <= uTable.z) return 0.0;
    float s = (uTable.z - P.y) / (L.y - P.y);
    vec2 q = abs(P.xz + (L.xz - P.xz) * s) - uTable.xy;
    return 1.0 - smoothstep(-0.03, 0.03, max(q.x, q.y));
  }

  // every segment of the fitting: opal underside (down) and inner face (across)
  float lampsAt(vec3 P, vec3 N) {
    float E = 0.0;
    for (int i = 0; i < MAXS; i++) {
      if (i >= uN) break;
      vec4 a = texelFetch(uSegs, ivec2(0, i), 0);
      vec4 b = texelFetch(uSegs, ivec2(1, i), 0);
      vec3 toL = a.xyz - P;
      float d2 = max(dot(toL, toL), 0.0009);
      vec3 l = toL * inversesqrt(d2);
      float ndl = max(dot(N, l), 0.0);
      float emit = max(l.y, 0.0) + b.w * max(dot(-l, b.xyz), 0.0);
      if (ndl * emit <= 0.0) continue;
      E += a.w * emit * ndl * (1.0 - tableBlock(P, a.xyz)) / d2;
    }
    return E;
  }

  // the opal underside seen in a glossy surface
  vec3 mirror(vec3 P, vec3 N, float rough) {
    vec3 V = normalize(cameraPosition - P);
    vec3 R = reflect(-V, N);
    if (R.y < 0.002) return vec3(0.0);
    float t = (uHang - P.y) / R.y;
    if (t <= 0.0) return vec3(0.0);
    vec3 H = P + R * t;
    if (tableBlock(P, H) > 0.5) return vec3(0.0);
    float dmin = 1e3;
    for (int i = 0; i < MAXS; i++) {
      if (i >= uN) break;
      vec4 c = texelFetch(uSegs, ivec2(2, i), 0);
      vec2 pa = H.xz - c.xy;
      vec2 ba = c.zw - c.xy;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
      dmin = min(dmin, length(pa - ba * h));
    }
    float blur = max(rough * t, 0.003);
    float cov = (1.0 - smoothstep(uHalfW - blur, uHalfW + blur, dmin)) * min(1.0, uHalfW / blur);
    float F = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    return uLCol * (uLevel * uLem * cov * F);
  }

  // corners and the floor under the table get less of the room's bounce
  float ao(vec3 P, vec3 N) {
    float dx = min(P.x - uRoom.x, uRoom.y - P.x);
    float dz = P.z - uRoom.z;
    float dy = min(P.y, uRoom.w - P.y);
    float d = abs(N.y) > 0.5 ? min(dx, dz) : (abs(N.z) > 0.5 ? min(dx, dy) : min(dz, dy));
    float a = 0.5 + 0.5 * smoothstep(0.0, 0.7, d);
    if (P.y < uTable.z) {
      vec2 q = abs(P.xz) - uTable.xy;
      a *= mix(0.45, 1.0, smoothstep(-0.25, 0.35, max(q.x, q.y)));
    }
    return a;
  }

  void main() {
    vec3 N = normalize(vN);
    if (!gl_FrontFacing) N = -N;
    int kind = int(vKind + 0.5);
    vec3 alb = vCol;
    vec2 gp = abs(N.y) > 0.5 ? vW.xz : (abs(N.x) > 0.5 ? vW.zy : vW.xy);
    float rough = -1.0;

    if (kind == ${K.concrete}) {
      // board-formed concrete: 1200 × 600 panels, pour marks, pores, tie holes
      vec2 pc = gp / vec2(1.2, 0.6);
      vec2 cell = floor(pc);
      vec2 f = fract(pc);
      alb *= 0.84 + 0.24 * hash(cell);
      alb *= 0.8 + 0.34 * fbm(gp * vec2(2.2, 4.5) + cell * 7.3);
      alb *= 0.92 + 0.14 * vnoise(gp * 70.0);
      vec2 fw = fwidth(pc) * 1.5;
      vec2 j = smoothstep(vec2(0.0), fw, f) * smoothstep(vec2(1.0), 1.0 - fw, f);
      alb *= mix(0.55, 1.0, j.x * j.y);
      vec2 lp = (f - 0.5) * vec2(1.2, 0.6);
      float hole = 1.0 - smoothstep(0.011, 0.016, length(vec2(abs(lp.x) - 0.4, lp.y)));
      alb *= mix(1.0, 0.3, hole);
    } else if (kind == ${K.floor}) {
      alb *= (0.84 + 0.26 * fbm(vW.xz * 0.6)) * (0.95 + 0.08 * vnoise(vW.xz * 22.0));
      rough = 0.07;
    } else if (kind == ${K.ceiling}) {
      alb *= 0.92 + 0.12 * fbm(vW.xz * 1.3);
    } else if (kind == ${K.oak} || kind == ${K.walnut}) {
      // grain runs along x on the table and the credenza
      float g = fbm(vec2(vW.x * 1.1, (vW.z + vW.y) * 34.0));
      alb *= 0.72 + 0.5 * g;
      rough = 0.05;
    } else if (kind == ${K.fabric}) {
      alb *= 0.9 + 0.16 * vnoise(gp * 160.0);
    } else if (kind == ${K.night}) {
      // through the glass: a night sky over distant, out-of-focus city lights
      float y = clamp(vW.y / uRoom.w, 0.0, 1.0);
      vec3 rad = mix(vec3(0.012, 0.017, 0.03), vec3(0.003, 0.005, 0.011), y);
      vec2 g = vW.xy * vec2(7.0, 9.0);
      vec2 cell = floor(g);
      float h = hash(cell);
      float dot1 = 1.0 - smoothstep(0.05, 0.42, length(fract(g) - 0.5));
      float band = smoothstep(0.15, 0.4, vW.y) * smoothstep(1.35, 0.75, vW.y);
      vec3 tint = mix(vec3(1.0, 0.62, 0.3), vec3(0.7, 0.8, 1.0), step(0.93, h));
      rad += tint * step(0.84, h) * dot1 * band * (0.03 + 0.05 * hash(cell + 3.1));
      rad += mirror(vW, N, 0.002);
      vec3 col = tonemap(rad);
      gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
      return;
    }

    float E = uLamp * uLevel * lampsAt(vW, N);
    vec3 amb = uAmb * (0.6 + 0.4 * max(-N.z, 0.0));
    vec3 rad = alb * (uLCol * E + (uBounce + amb) * ao(vW, N));
    if (rough > 0.0) rad += mirror(vW, N, rough) * 0.6;
    vec3 col = tonemap(rad);
    gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
  }
`;

const opalVertex = /* glsl */ `
  varying float vF;
  void main() {
    vF = color.r;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const opalFragment = /* glsl */ `
  uniform vec3 uLCol;
  uniform float uLevel;
  uniform float uLem;
  varying float vF;
  ${tonemap}
  void main() {
    vec3 rad = uLCol * (uLevel * uLem * vF) + vec3(0.02, 0.02, 0.019);
    gl_FragColor = vec4(tonemap(rad), 1.0);
  }
`;

const glowVertex = /* glsl */ `
  attribute vec3 aA;
  attribute vec3 aB;
  attribute vec2 aC;
  uniform float uGW;
  varying float vS;
  void main() {
    vec3 a = (viewMatrix * vec4(aA, 1.0)).xyz;
    vec3 b = (viewMatrix * vec4(aB, 1.0)).xyz;
    vec3 p = mix(a, b, aC.x);
    vec3 side = normalize(cross(normalize(b - a), normalize(-p)));
    p += side * aC.y * uGW;
    vS = aC.y;
    gl_Position = projectionMatrix * vec4(p, 1.0);
  }
`;

const glowFragment = /* glsl */ `
  uniform vec3 uLCol;
  uniform float uLevel;
  uniform float uGlow;
  varying float vS;
  void main() {
    float g = exp(-vS * vS * 4.0) - exp(-4.0);
    gl_FragColor = vec4(uLCol * (uLevel * uGlow * g), 1.0);
  }
`;

// ---------------------------------------------------------------------------

export type LightInput = { power: boolean; dimmer: number; kelvin: number };

export class ProfileRig {
  readonly object = new THREE.Group();
  private width = 1;
  private height = 1;

  private shared = {
    uLCol: { value: new THREE.Vector3(1, 1, 1) },
    uLevel: { value: 0 },
    uExposure: { value: 1 },
    uLem: { value: LEM },
  };
  private segData = new Float32Array(MAXS * 3 * 4);
  private segTex: THREE.DataTexture;
  private surface: THREE.ShaderMaterial;
  private opalMat: THREE.ShaderMaterial;
  private glowMat: THREE.ShaderMaterial;
  private room: THREE.BufferGeometry;
  private body: THREE.Mesh;
  private opal: THREE.Mesh;
  private glow: THREE.Mesh;

  private dia = rt.diameter;
  private built = -1;
  private flux = 0;
  private master = 0;
  private kelvin = 3000;
  private px = 0;
  private py = 0;

  constructor() {
    this.segTex = new THREE.DataTexture(this.segData, 3, MAXS, THREE.RGBAFormat, THREE.FloatType);
    this.segTex.minFilter = THREE.NearestFilter;
    this.segTex.magFilter = THREE.NearestFilter;

    this.surface = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      vertexColors: true,
      side: THREE.DoubleSide,
      uniforms: {
        ...this.shared,
        uSegs: { value: this.segTex },
        uN: { value: 0 },
        uHang: { value: HANG },
        uHalfW: { value: PROFILE.w / 2 },
        uLamp: { value: LAMP },
        uBounce: { value: new THREE.Vector3() },
        uAmb: { value: new THREE.Vector3(0.004, 0.0055, 0.009) },
        uTable: { value: new THREE.Vector4(TABLE.hx, TABLE.hz, TABLE.top - TABLE.t, 0) },
        uRoom: { value: new THREE.Vector4(ROOM.x0, ROOM.x1, ROOM.z0, ROOM.h) },
      },
    });
    this.opalMat = new THREE.ShaderMaterial({
      vertexShader: opalVertex,
      fragmentShader: opalFragment,
      vertexColors: true,
      side: THREE.DoubleSide,
      uniforms: { ...this.shared },
    });
    this.glowMat = new THREE.ShaderMaterial({
      vertexShader: glowVertex,
      fragmentShader: glowFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...this.shared, uGW: { value: 0.04 }, uGlow: { value: 0.16 } },
    });

    this.room = buildRoom();
    this.object.add(new THREE.Mesh(this.room, this.surface));
    this.body = new THREE.Mesh(new THREE.BufferGeometry(), this.surface);
    this.opal = new THREE.Mesh(new THREE.BufferGeometry(), this.opalMat);
    this.glow = new THREE.Mesh(new THREE.BufferGeometry(), this.glowMat);
    this.glow.frustumCulled = false;
    this.glow.renderOrder = 2;
    this.object.add(this.body, this.opal, this.glow);
    this.rebuild();
  }

  /** the fitting at the current size: geometry, and the segment table the shader lights from */
  private rebuild() {
    const segs = ringSegs(this.dia);
    const { body, opal } = buildFitting(segs);
    this.body.geometry.dispose();
    this.opal.geometry.dispose();
    this.glow.geometry.dispose();
    this.body.geometry = body;
    this.opal.geometry = opal;
    this.glow.geometry = buildGlow(segs);

    const hw = PROFILE.w / 2;
    this.flux = 0;
    this.segData.fill(0);
    segs.forEach((s, i) => {
      const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      const mx = (s.a[0] + s.b[0]) / 2 + s.n[0] * hw * 0.5;
      const mz = (s.a[1] + s.b[1]) / 2 + s.n[1] * hw * 0.5;
      this.segData.set([mx, HANG + 0.01, mz, len], i * 12);
      this.segData.set([s.n[0], 0, s.n[1], s.inner * INNER], i * 12 + 4);
      this.segData.set([s.a[0], s.a[1], s.b[0], s.b[1]], i * 12 + 8);
      this.flux += len * (1 + s.inner * INNER);
    });
    this.segTex.needsUpdate = true;
    this.surface.uniforms.uN.value = segs.length;
    this.built = this.dia;
  }

  setSize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  update(dt: number, camera: THREE.PerspectiveCamera, light: LightInput) {
    const k = (rate: number) => 1 - Math.exp(-dt * rate);
    const aspect = this.width / this.height;
    const wide = this.width >= 1024 && aspect > 1.1;
    const phone = this.width < 640;

    // ---- the size, eased so the ring grows and shrinks rather than jumps
    this.dia += (rt.diameter - this.dia) * k(6);
    if (Math.abs(this.dia - this.built) > 0.4) this.rebuild();

    // ---- camera: eye height, square to the back wall so verticals stay vertical;
    // the lens shifts to place the table in its part of the screen
    const p = rt.pointer;
    this.px += ((p.inside && wide ? p.x : 0) - this.px) * k(2);
    this.py += ((p.inside && wide ? p.y : 0) - this.py) * k(2);
    const fov = 40;
    const t2 = 2 * Math.tan((fov / 2) * DEG);
    // what must show: the ring (as it opens, at Ø 1800) and the table top under it
    const W = phone ? 2.6 : 2.9;
    const H = 2.3;
    const fw = wide ? 0.6 : 0.96;
    const fh = wide ? 0.8 : 0.9;
    const D = Math.max(W / (fw * t2 * aspect), H / (fh * t2));
    const ex = 0.3 + this.px * 0.25;
    const ey = 1.5 + this.py * 0.06;
    camera.fov = fov;
    camera.aspect = aspect;
    camera.near = 0.1;
    camera.far = 40;
    camera.position.set(ex, ey, D);
    camera.lookAt(ex, ey, D - 1);
    const visH = t2 * D;
    const visW = visH * aspect;
    const cx = wide ? 0.665 : 0.5;
    const cy = 0.5;
    const sx = (0.5 + (0 - ex) / visW) * this.width;
    const sy = (0.5 - (1.66 - ey) / visH) * this.height;
    camera.setViewOffset(this.width, this.height, sx - cx * this.width, sy - cy * this.height, this.width, this.height);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ---- light: the header's switch, dimmer and colour, times the section's own switch-on
    this.master += ((light.power ? light.dimmer : 0) - this.master) * k(6);
    this.kelvin += (light.kelvin - this.kelvin) * k(6);
    const [lr, lg, lb] = kelvinToLinear(this.kelvin);
    const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    this.shared.uLCol.value.set(lr / lum, lg / lum, lb / lum);
    const level = this.master * rt.on;
    this.shared.uLevel.value = level;
    (this.surface.uniforms.uBounce.value as THREE.Vector3)
      .copy(this.shared.uLCol.value)
      .multiplyScalar(level * LAMP * this.flux * BOUNCE);
  }

  dispose() {
    this.room.dispose();
    this.body.geometry.dispose();
    this.opal.geometry.dispose();
    this.glow.geometry.dispose();
    this.surface.dispose();
    this.opalMat.dispose();
    this.glowMat.dispose();
    this.segTex.dispose();
  }
}
