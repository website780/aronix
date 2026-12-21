import * as THREE from "three";
import { ARC_R, MODULES, layoutOf, type Finish, type ModuleType } from "@/legacy/home-2026-12-21/content/track";
import { trackRuntime as rt, type RuntimeModule } from "@/legacy/home-2026-12-21/lib/track-runtime";
import { kelvinToLinear } from "@/legacy/home-2026-12-21/lib/kelvin";

/**
 * Chapter 05's room: a fluted wall, a floor and a ceiling carrying the 48 V
 * magnetic track. The track is swept along a turtle path (run, turn, run, …),
 * so Straight, Corner and Loop are the same path with different numbers, and
 * one bends into the next. Modules click on from below and light the room.
 *
 * Every lit surface evaluates all the modules analytically in one shader:
 * spots and lasers as beams, linear profiles as Lambertian line sources,
 * wallwashers as line sources tipped toward the wall. Units are metres.
 */

const DEG = Math.PI / 180;
const H = 2.8; // ceiling height
const Z0 = 0.55; // the first run's distance from the wall
const MAXL = 14; // lights the shader evaluates
const PATH_SAMPLES = 260;
const MORPH = 1.7; // seconds for one layout to bend into the next

// ------------------------------------------------------------------ shaders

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
  #define MAXL ${MAXL}
  uniform int uCount;
  uniform vec4 uP[MAXL]; // position, type
  uniform vec4 uD[MAXL]; // direction, half angle (beams) or exponent (washes)
  uniform vec4 uT[MAXL]; // half the source's length along the track, intensity
  uniform vec3 uLCol;
  uniform vec3 uAmb;
  uniform float uExposure;
  uniform vec3 uAlbedo;
  uniform float uGrain;
  varying vec3 vW;
  varying vec3 vN;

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

  void main() {
    vec3 N = normalize(vN);
    vec3 alb = uAlbedo;

    #ifdef FLUTES
      // vertical half-round flutes every 5 cm: light from the side picks them out
      float ph = vW.x / 0.05 * 6.2831853;
      N = normalize(vec3(sin(ph) * 0.55, 0.0, 1.0));
      alb *= 0.93 + 0.07 * cos(ph);
    #endif

    vec2 gp = abs(N.y) > 0.5 ? vW.xz : vW.xy;
    alb *= 1.0 + uGrain * (fbm(gp * 4.0) - 0.5);

    float E = 0.0;
    for (int i = 0; i < MAXL; i++) {
      if (i >= uCount) break;
      int type = int(uP[i].w + 0.5);
      float n = type == 0 ? 1.0 : type == 2 ? 5.0 : 3.0;
      float I = uT[i].w / n;
      for (int j = 0; j < 5; j++) {
        if (float(j) >= n) break;
        float f = n > 1.0 ? float(j) / (n - 1.0) * 2.0 - 1.0 : 0.0;
        vec3 lp = uP[i].xyz + uT[i].xyz * f;
        vec3 toL = lp - vW;
        float d2 = max(dot(toL, toL), 1e-3);
        vec3 l = toL * inversesqrt(d2);
        float c = dot(-l, uD[i].xyz);
        float prof;
        if (type <= 1) {
          float ang = acos(clamp(c, -1.0, 1.0));
          prof = exp(-0.693147 * pow(ang / uD[i].w, 3.2));
        } else {
          prof = pow(max(c, 0.0), uD[i].w);
        }
        E += I * prof * max(dot(N, l), 0.0) / d2;
      }
    }

    vec3 radiance = alb * (uLCol * E + uAmb);
    vec3 col = 1.0 - exp(-radiance * uExposure);
    col = pow(col, vec3(1.0 / 2.2));
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const ribbonVertex = /* glsl */ `
  attribute vec2 aUv;
  varying vec2 vUv;
  void main() {
    vUv = aUv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** opal diffuser: bright, a touch softer at the long edges */
const diffuserFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uI;
  uniform vec3 uOff;
  varying vec2 vUv;
  void main() {
    float edge = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
    // a lit opal burns toward warm white, like the camera sees it
    vec3 hot = pow(1.0 - exp(-uColor * uI * (2.2 + 1.6 * edge)), vec3(1.0 / 2.2));
    vec3 c = mix(uOff, hot, clamp(uI * 4.0, 0.0, 1.0));
    gl_FragColor = vec4(c, 1.0);
  }
`;

/** a row of deep-recessed cells: dark throat, warm reflector ring, bright source */
const cellsFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uI;
  uniform vec3 uBody;
  uniform float uPitch;
  uniform float uWidth;
  uniform float uLen;
  varying vec2 vUv;
  void main() {
    float n = max(1.0, floor(uLen / uPitch));
    float pitch = uLen / n;
    float x = (fract(vUv.x / pitch) - 0.5) * pitch;
    float y = (vUv.y - 0.5) * uWidth;
    float d = length(vec2(x, y)) / (uWidth * 0.36);
    vec3 c = uBody;
    vec3 ring = vec3(0.16, 0.11, 0.06) * (0.35 + uI * 1.6);
    c = mix(c, ring, smoothstep(1.0, 0.86, d));
    c = mix(c, vec3(0.012), smoothstep(0.72, 0.6, d));
    c = mix(c, pow(1.0 - exp(-uColor * uI * 4.0), vec3(1.0 / 2.2)), smoothstep(0.34, 0.18, d) * clamp(uI * 4.0, 0.0, 1.0));
    gl_FragColor = vec4(c, 1.0);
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
    float a = (exp(-d * d * 26.0) * 0.9 + exp(-d * 4.5) * 0.1) * (1.0 - smoothstep(0.85, 1.0, d));
    gl_FragColor = vec4(uColor * a * uI, 1.0);
  }
`;

// ------------------------------------------------------------------ path

type Frame = { x: number; z: number; tx: number; tz: number };
type Seg = { arc: boolean; s0: number; len: number; x: number; z: number; h: number; turn: number };

/** The turtle path in the ceiling plane: x along the wall, z out into the room. */
class TrackPath {
  segs: Seg[] = [];
  total = 0;
  ox = 0;
  closed = false;

  build(runs: number[], turns: number[]) {
    this.segs = [];
    let x = 0;
    let z = Z0;
    let h = 0;
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const L = Math.max(0, runs[i]);
      if (L > 1e-5) {
        this.segs.push({ arc: false, s0: s, len: L, x, z, h, turn: 0 });
        x += Math.cos(h) * L;
        z += Math.sin(h) * L;
        s += L;
      }
      const a = turns[i] * DEG;
      if (a > 1e-5) {
        const len = a * ARC_R;
        this.segs.push({ arc: true, s0: s, len, x, z, h, turn: a });
        const cx = x - Math.sin(h) * ARC_R;
        const cz = z + Math.cos(h) * ARC_R;
        h += a;
        x = cx + Math.sin(h) * ARC_R;
        z = cz - Math.cos(h) * ARC_R;
        s += len;
      }
    }
    this.total = Math.max(s, 1e-4);
    this.closed = Math.hypot(x - 0, z - Z0) < 0.01 && Math.abs(((h / (2 * Math.PI)) % 1) - 0) < 0.01;
    // centre the drawing on x = 0
    let lo = Infinity;
    let hi = -Infinity;
    const f: Frame = { x: 0, z: 0, tx: 1, tz: 0 };
    this.ox = 0;
    for (let i = 0; i <= 64; i++) {
      this.at((i / 64) * this.total, f);
      lo = Math.min(lo, f.x);
      hi = Math.max(hi, f.x);
    }
    this.ox = -(lo + hi) / 2;
  }

  at(sIn: number, out: Frame) {
    const s = Math.min(Math.max(sIn, 0), this.total);
    let seg = this.segs[this.segs.length - 1];
    for (const g of this.segs) {
      if (s <= g.s0 + g.len) {
        seg = g;
        break;
      }
    }
    if (!seg) {
      out.x = this.ox;
      out.z = Z0;
      out.tx = 1;
      out.tz = 0;
      return out;
    }
    const u = Math.min(Math.max(s - seg.s0, 0), seg.len);
    if (!seg.arc) {
      out.tx = Math.cos(seg.h);
      out.tz = Math.sin(seg.h);
      out.x = seg.x + out.tx * u + this.ox;
      out.z = seg.z + out.tz * u;
    } else {
      const cx = seg.x - Math.sin(seg.h) * ARC_R;
      const cz = seg.z + Math.cos(seg.h) * ARC_R;
      const h = seg.h + u / ARC_R;
      out.x = cx + Math.sin(h) * ARC_R + this.ox;
      out.z = cz - Math.cos(h) * ARC_R;
      out.tx = Math.cos(h);
      out.tz = Math.sin(h);
    }
    return out;
  }
}

// ------------------------------------------------------------------ sweeps

type Edge = { a: [number, number]; b: [number, number]; col: number };

/**
 * A cross-section swept along the path. Each edge of the section has its own
 * vertices, so every face keeps a flat colour (vertex colours, no lighting).
 * (u: across the track, + to the right of travel · v: up from the track's
 * bottom face)
 */
class Sweep {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private pos: Float32Array;
  private rings: number;

  constructor(
    private edges: Edge[],
    segs: number,
    material: THREE.MeshBasicMaterial,
  ) {
    this.rings = segs + 1;
    const nv = this.rings * edges.length * 2;
    this.pos = new Float32Array(nv * 3);
    const col = new Float32Array(nv * 3);
    const idx: number[] = [];
    const E = edges.length;
    for (let r = 0; r < this.rings; r++) {
      for (let e = 0; e < E; e++) {
        const c = edges[e].col;
        for (let k = 0; k < 2; k++) {
          const o = ((r * E + e) * 2 + k) * 3;
          col[o] = c;
          col[o + 1] = c * 0.97;
          col[o + 2] = c * 0.93;
        }
        if (r < segs) {
          const a = (r * E + e) * 2;
          const b = ((r + 1) * E + e) * 2;
          idx.push(a, a + 1, b + 1, a, b + 1, b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  update(path: TrackPath, s0: number, s1: number, y: number, f: Frame) {
    const E = this.edges.length;
    const p = this.pos;
    for (let r = 0; r < this.rings; r++) {
      path.at(s0 + ((s1 - s0) * r) / (this.rings - 1), f);
      // right of travel, in plan
      const nx = -f.tz;
      const nz = f.tx;
      for (let e = 0; e < E; e++) {
        const ed = this.edges[e];
        for (let k = 0; k < 2; k++) {
          const [u, v] = k ? ed.b : ed.a;
          const o = ((r * E + e) * 2 + k) * 3;
          p[o] = f.x + nx * u;
          p[o + 1] = y + v;
          p[o + 2] = f.z + nz * u;
        }
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

/** a flat strip under a module (diffuser or cells), with along/across UVs */
class Ribbon {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private pos: Float32Array;
  private uv: Float32Array;
  private rings: number;

  constructor(
    private width: number,
    segs: number,
    material: THREE.ShaderMaterial,
  ) {
    this.rings = segs + 1;
    this.pos = new Float32Array(this.rings * 2 * 3);
    this.uv = new Float32Array(this.rings * 2 * 2);
    const idx: number[] = [];
    for (let r = 0; r < segs; r++) {
      const a = r * 2;
      // wound to face down: the strip is seen from below
      idx.push(a, a + 3, a + 1, a, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("aUv", new THREE.BufferAttribute(this.uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  update(path: TrackPath, s0: number, s1: number, y: number, f: Frame, shift = 0) {
    const p = this.pos;
    const w = this.width / 2;
    for (let r = 0; r < this.rings; r++) {
      const t = r / (this.rings - 1);
      path.at(s0 + (s1 - s0) * t, f);
      const nx = -f.tz;
      const nz = f.tx;
      for (let k = 0; k < 2; k++) {
        const u = (k ? w : -w) + shift;
        const o = (r * 2 + k) * 3;
        p[o] = f.x + nx * u;
        p[o + 1] = y;
        p[o + 2] = f.z + nz * u;
        const q = (r * 2 + k) * 2;
        this.uv[q] = (s1 - s0) * t;
        this.uv[q + 1] = k;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.aUv.needsUpdate = true;
  }
}

/** a box section u ∈ [-w/2, w/2], v ∈ [v0, v1], open at the top */
function boxEdges(w: number, v0: number, v1: number, side: number, bottom: number): Edge[] {
  const a = -w / 2;
  const b = w / 2;
  return [
    { a: [a, v1], b: [a, v0], col: side },
    { a: [a, v0], b: [b, v0], col: bottom },
    { a: [b, v0], b: [b, v1], col: side },
  ];
}

// ------------------------------------------------------------------ modules

const FINISH: Record<Finish, { side: number; bottom: number; groove: number; cap: number }> = {
  black: { side: 0.045, bottom: 0.03, groove: 0.008, cap: 0.035 },
  white: { side: 0.24, bottom: 0.28, groove: 0.03, cap: 0.26 },
};

type ModuleView = {
  id: number;
  type: ModuleType;
  size: number;
  s: number;
  /** 0 → 1 while it clicks on */
  appear: number;
  /** light 0 → 1 */
  lit: number;
  leaving: number;
  group: THREE.Group;
  body: THREE.MeshBasicMaterial;
  /** the finish its vertex colours were built in */
  finish: Finish;
  sweeps: Sweep[];
  ribbon: Ribbon | null;
  ribbonMat: THREE.ShaderMaterial | null;
  /** spot parts */
  spot: { pivot: THREE.Group; lens: THREE.MeshBasicMaterial; glow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; len: number } | null;
  hit: THREE.Mesh;
  aim: THREE.Vector3;
  lensPos: THREE.Vector3;
};

export type LightInput = { power: boolean; dimmer: number; kelvin: number };

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t: number) => {
  const c1 = 2.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export class TrackRig {
  readonly object = new THREE.Group();

  private shared = {
    uCount: { value: 0 },
    uP: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) },
    uD: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) },
    uT: { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) },
    uLCol: { value: new THREE.Vector3() },
    uAmb: { value: new THREE.Vector3() },
    uExposure: { value: 1 },
  };

  private path = new TrackPath();
  // start from whatever layout the controls already hold (a remount mid-session)
  private params = { runs: [...layoutOf(rt.layout).runs], turns: [...layoutOf(rt.layout).turns] };
  private morph = { from: [0], to: [0], t: 1 };
  private layoutId = rt.layout;
  private dirty = true;

  private trackMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  private capMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  private track: Sweep;
  private caps: THREE.Mesh[] = [];
  private yBottom = rt.mounting === "concealed" ? H - 0.0006 : H - 0.03;
  private finishK = rt.finish === "white" ? 1 : 0; // 0 black → 1 white
  private finish: Finish = rt.finish;

  private mods = new Map<number, ModuleView>();
  private hitGroup = new THREE.Group();
  private select: THREE.LineSegments<THREE.EdgesGeometry, THREE.LineBasicMaterial>;
  private selectI = 0;
  private selectId = -1;

  private lit = 0;
  private kelvin = 3000;
  private lampLin = new THREE.Vector3();
  private width = 1;
  private height = 1;
  private f: Frame = { x: 0, z: 0, tx: 1, tz: 0 };
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private down = new THREE.Vector3(0, -1, 0);
  private yAxis = new THREE.Vector3(0, 1, 0);
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private labelText = "";

  constructor() {
    const surface = (albedo: string, grain: number, defines: Record<string, string> = {}) =>
      new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: surfaceFragment,
        defines,
        uniforms: { ...this.shared, uAlbedo: { value: new THREE.Color(albedo) }, uGrain: { value: grain } },
      });

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), surface("#8c867e", 0.12, { FLUTES: "" }));
    wall.position.set(0, 3, 0);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14).rotateX(-Math.PI / 2), surface("#3a342e", 0.3));
    floor.position.set(0, 0, 7);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 14).rotateX(Math.PI / 2), surface("#c9c3ba", 0.06));
    ceiling.position.set(0, H, 7);
    const skirting = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.015), surface("#2a2622", 0));
    skirting.position.set(0, 0.04, 0.0075);

    // the track: a U channel, its slot facing down
    const F = FINISH.black;
    const w = 0.025;
    const lip = 0.0035;
    this.track = new Sweep(
      [
        { a: [-w / 2, 0.03], b: [-w / 2, 0], col: F.side },
        { a: [-w / 2, 0], b: [-w / 2 + lip, 0], col: F.bottom },
        { a: [-w / 2 + lip, 0], b: [-w / 2 + lip, 0.006], col: F.groove },
        { a: [-w / 2 + lip, 0.006], b: [w / 2 - lip, 0.006], col: F.groove },
        { a: [w / 2 - lip, 0.006], b: [w / 2 - lip, 0], col: F.groove },
        { a: [w / 2 - lip, 0], b: [w / 2, 0], col: F.bottom },
        { a: [w / 2, 0], b: [w / 2, 0.03], col: F.side },
      ],
      PATH_SAMPLES,
      this.trackMat,
    );
    for (let i = 0; i < 2; i++) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.026).translate(0, 0.015, 0), this.capMat);
      this.caps.push(cap);
    }

    this.select = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false }),
    );
    this.select.renderOrder = 10;
    this.select.visible = false;

    this.object.add(wall, floor, ceiling, skirting, this.track.mesh, ...this.caps, this.select);
  }

  setSize(w: number, h: number) {
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
  }

  // ---------------------------------------------------------------- modules

  private makeModule(m: RuntimeModule): ModuleView {
    const spec = MODULES[m.type];
    const size = spec.sizes[m.size];
    const group = new THREE.Group();
    const body = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 1 });
    const F = FINISH[this.finish];
    const segs = Math.max(2, Math.ceil(size.len / 0.04));
    const sweeps: Sweep[] = [];
    let ribbon: Ribbon | null = null;
    let ribbonMat: THREE.ShaderMaterial | null = null;
    let spot: ModuleView["spot"] = null;

    if (m.type === "linear" || m.type === "laser") {
      sweeps.push(new Sweep(boxEdges(0.022, -0.005, 0.006, F.side, F.bottom), segs, body));
      ribbonMat =
        m.type === "linear"
          ? new THREE.ShaderMaterial({
              vertexShader: ribbonVertex,
              fragmentShader: diffuserFragment,
              uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 0 }, uOff: { value: new THREE.Color(0.1, 0.1, 0.1) } },
            })
          : new THREE.ShaderMaterial({
              vertexShader: ribbonVertex,
              fragmentShader: cellsFragment,
              uniforms: {
                uColor: { value: new THREE.Color() },
                uI: { value: 0 },
                uBody: { value: new THREE.Color(F.bottom, F.bottom, F.bottom) },
                uPitch: { value: 0.036 },
                uWidth: { value: 0.018 },
                uLen: { value: size.len },
              },
            });
      ribbon = new Ribbon(0.018, segs, ribbonMat);
      group.add(sweeps[0].mesh, ribbon.mesh);
    } else if (m.type === "wallwasher") {
      sweeps.push(new Sweep(boxEdges(0.022, -0.085, 0.006, F.side, F.bottom), segs, body));
      ribbonMat = new THREE.ShaderMaterial({
        vertexShader: ribbonVertex,
        fragmentShader: cellsFragment,
        uniforms: {
          uColor: { value: new THREE.Color() },
          uI: { value: 0 },
          uBody: { value: new THREE.Color(F.bottom, F.bottom, F.bottom) },
          uPitch: { value: 0.03 },
          uWidth: { value: 0.016 },
          uLen: { value: size.len },
        },
      });
      ribbon = new Ribbon(0.016, segs, ribbonMat);
      group.add(sweeps[0].mesh, ribbon.mesh);
    } else {
      // track light: adapter in the channel, a stem, and an aimable cylinder
      const r = Number.parseFloat(size.dims.slice(1)) / 2000;
      const len = Number.parseFloat(size.dims.split("×")[1]) / 1000;
      const shade = (g: THREE.BufferGeometry, base: number) => {
        const n = g.attributes.normal;
        const c = new Float32Array(n.count * 3);
        for (let i = 0; i < n.count; i++) {
          const k = base * (0.55 + 0.45 * Math.max(0, n.getY(i) * -0.5 + n.getZ(i) * 0.7 + n.getX(i) * 0.2));
          c[i * 3] = k;
          c[i * 3 + 1] = k * 0.97;
          c[i * 3 + 2] = k * 0.93;
        }
        g.setAttribute("color", new THREE.BufferAttribute(c, 3));
        return g;
      };
      const adapter = new THREE.Mesh(shade(new THREE.BoxGeometry(0.05, 0.014, 0.02), F.side), body);
      adapter.position.y = -0.002;
      const stem = new THREE.Mesh(shade(new THREE.CylinderGeometry(0.004, 0.004, 0.034, 10), F.side), body);
      stem.position.y = -0.026;
      const pivot = new THREE.Group();
      pivot.position.y = -0.045;
      const cyl = new THREE.Mesh(
        shade(new THREE.CylinderGeometry(r, r, len, 28, 1, false).translate(0, len / 2 - 0.018, 0), F.side * 1.1),
        body,
      );
      // lens and dark throat on the front face, facing out along the beam
      const lens = new THREE.MeshBasicMaterial({ color: 0x000000 });
      const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(r * 0.62, 24).rotateX(-Math.PI / 2), lens);
      lensMesh.position.y = len - 0.018 + 0.0008;
      const throat = new THREE.Mesh(
        new THREE.RingGeometry(r * 0.62, r * 0.92, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x050505 }),
      );
      throat.position.y = len - 0.018 + 0.0005;
      pivot.add(cyl, lensMesh, throat);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.3, 0.3),
        new THREE.ShaderMaterial({
          vertexShader: glowVertex,
          fragmentShader: glowFragment,
          uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 0 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.renderOrder = 5;
      group.add(adapter, stem, pivot);
      this.object.add(glow);
      spot = { pivot, lens, glow, len };
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    hit.userData.id = m.id;
    this.hitGroup.add(hit);
    this.object.add(group);

    return {
      id: m.id,
      type: m.type,
      size: m.size,
      s: m.s,
      appear: 0,
      lit: 0,
      leaving: 0,
      group,
      body,
      finish: this.finish,
      sweeps,
      ribbon,
      ribbonMat,
      spot,
      hit,
      aim: new THREE.Vector3(0, -1, 0),
      lensPos: new THREE.Vector3(),
    };
  }

  private disposeModule(v: ModuleView) {
    v.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      mats.forEach((mat) => mat.dispose());
    });
    v.ribbonMat?.dispose();
    if (v.spot) {
      v.spot.lens.dispose();
      v.spot.glow.geometry.dispose();
      v.spot.glow.material.dispose();
      this.object.remove(v.spot.glow);
    }
    v.hit.geometry.dispose();
    (v.hit.material as THREE.Material).dispose();
    this.hitGroup.remove(v.hit);
    this.object.remove(v.group);
  }

  /** match the module views to the runtime's list */
  private syncModules() {
    const want = new Map(rt.modules.map((m) => [m.id, m]));
    for (const v of this.mods.values()) {
      const m = want.get(v.id);
      if (!m) {
        if (!v.leaving) v.leaving = 0.0001;
        continue;
      }
      if (m.size !== v.size) {
        // a new size: rebuild in place and let it settle with a small snap
        const keep = { s: v.s, lit: v.lit };
        this.disposeModule(v);
        const nv = this.makeModule(m);
        nv.s = keep.s;
        nv.lit = keep.lit;
        nv.appear = 0.55;
        this.mods.set(m.id, nv);
      }
    }
    for (const m of rt.modules) {
      if (!this.mods.has(m.id)) this.mods.set(m.id, this.makeModule(m));
    }
  }

  // ---------------------------------------------------------------- frame

  update(dt: number, camera: THREE.PerspectiveCamera, light: LightInput) {
    // ---- layout: bend from the current numbers to the next layout's
    if (rt.layout !== this.layoutId) {
      this.layoutId = rt.layout;
      const l = layoutOf(rt.layout);
      this.morph.from = [...this.params.runs, ...this.params.turns];
      this.morph.to = [...l.runs, ...l.turns];
      this.morph.t = 0;
    }
    if (this.morph.t < 1) {
      this.morph.t = Math.min(1, this.morph.t + dt / MORPH);
      const e = easeInOut(this.morph.t);
      const v = this.morph.from.map((a, i) => a + (this.morph.to[i] - a) * e);
      this.params.runs = v.slice(0, 4);
      this.params.turns = v.slice(4);
      this.dirty = true;
    }

    // ---- mounting: surface hangs the channel below the ceiling, concealed sets it flush
    const yWant = rt.mounting === "concealed" ? H - 0.0006 : H - 0.03;
    if (Math.abs(yWant - this.yBottom) > 1e-5) {
      this.yBottom += (yWant - this.yBottom) * (1 - Math.exp(-dt * 6));
      this.dirty = true;
    }

    // ---- finish: black or white anodised
    const fk = rt.finish === "white" ? 1 : 0;
    if (Math.abs(fk - this.finishK) > 1e-4) {
      this.finishK += (fk - this.finishK) * (1 - Math.exp(-dt * 6));
      if (Math.abs(fk - this.finishK) < 0.002) {
        this.finishK = fk;
      }
    }
    if (rt.finish !== this.finish && Math.abs(fk - this.finishK) < 0.5) {
      // modules are rebuilt in the new finish once the track is half-way there
      this.finish = rt.finish;
      for (const v of [...this.mods.values()]) {
        if (v.leaving) continue;
        const m = rt.modules.find((x) => x.id === v.id);
        if (!m) continue;
        const keep = { s: v.s, lit: v.lit, appear: v.appear };
        this.disposeModule(v);
        const nv = this.makeModule(m);
        Object.assign(nv, keep);
        this.mods.set(m.id, nv);
      }
    }

    if (this.dirty) {
      this.path.build(this.params.runs, this.params.turns);
    }
    const path = this.path;
    const f = this.f;
    const yB = this.yBottom;

    // the channel body sinks into the ceiling when concealed: only its slot shows
    if (this.dirty) {
      this.track.update(path, 0, path.total, yB, f);
      const open = !path.closed;
      this.caps.forEach((cap, i) => {
        cap.visible = open;
        path.at(i ? path.total : 0, f);
        cap.position.set(f.x + f.tx * (i ? 0.003 : -0.003), yB, f.z + f.tz * (i ? 0.003 : -0.003));
        cap.rotation.set(0, -Math.atan2(f.tz, f.tx), 0);
      });
      this.dirty = false;
    }
    // ---- lamp: follows the room's switch, dimmer and Kelvin
    const want = light.power ? light.dimmer : 0;
    const kl = 1 - Math.exp(-dt * 5);
    this.lit += (want - this.lit) * kl;
    this.kelvin += (light.kelvin - this.kelvin) * kl;
    const [lr, lg, lb] = kelvinToLinear(this.kelvin);
    this.lampLin.set(lr, lg, lb);
    const L = this.lit;

    // ---- the fittings are unlit materials: shade them by the room's light,
    // so they don't glow when the room goes dark
    const room = 0.3 + 0.7 * Math.min(1, L * 1.4);
    const side = THREE.MathUtils.lerp(FINISH.black.side, FINISH.white.side, this.finishK);
    this.trackMat.color.setScalar((side / FINISH.black.side) * room);
    const capC = THREE.MathUtils.lerp(FINISH.black.cap, FINISH.white.cap, this.finishK) * room;
    this.capMat.color.setRGB(capC, capC * 0.97, capC * 0.93);

    // ---- modules
    this.syncModules();
    const targets = new Map(rt.modules.map((m) => [m.id, m]));
    const ks = 1 - Math.exp(-dt * 3.2);
    const u = this.shared;
    let n = 0;
    let flux = 0;
    for (const v of [...this.mods.values()]) {
      const spec = MODULES[v.type];
      const size = spec.sizes[v.size];
      const half = size.len / 2;
      const target = targets.get(v.id);

      if (v.leaving) {
        v.leaving += dt / 0.55;
        v.lit = Math.max(0, v.lit - dt * 6);
        if (v.leaving >= 1) {
          this.disposeModule(v);
          this.mods.delete(v.id);
          continue;
        }
      } else {
        if (target) v.s += (target.s - v.s) * ks;
        v.appear = Math.min(1, v.appear + dt / 0.5);
        if (v.appear > 0.7) v.lit = Math.min(1, v.lit + dt / 0.35);
      }
      const sMid = Math.min(Math.max(v.s, half), Math.max(half, path.total - half));

      // clicks up from below, overshooting a hair; leaves by dropping away
      const drop = v.leaving
        ? -0.22 * Math.pow(v.leaving, 2)
        : -0.13 * (1 - Math.min(1.08, easeOutBack(v.appear)));
      const yM = yB + drop;
      const fade = v.leaving ? 1 - v.leaving : Math.min(1, v.appear * 3);
      v.body.opacity = fade;
      v.body.transparent = fade < 0.999;
      const hl = v.id === rt.selected || v.id === rt.hover || v.id === rt.hit ? 1 : 0;
      const bodyTint = (side / FINISH[v.finish].side) * room * (1 + hl * 0.9);
      v.body.color.setRGB(bodyTint, bodyTint, bodyTint);

      path.at(sMid, f);
      const cx = f.x;
      const cz = f.z;
      const tx = f.tx;
      const tz = f.tz;

      if (v.spot) {
        v.group.position.set(cx, yM, cz);
        v.group.rotation.set(0, -Math.atan2(tz, tx), 0);
        v.group.updateMatrixWorld(true);
        // aim at the wall, a little to the side of the fitting, at 1.3 m
        v.spot.pivot.getWorldPosition(this.tmp);
        this.tmp2.set(cx * 0.92, 1.3, 0);
        v.aim.subVectors(this.tmp2, this.tmp).normalize();
        // the pivot's local +y is the beam: rotate it from "up" in the group's frame
        this.q.copy(v.group.quaternion).invert();
        this.tmp2.copy(v.aim).applyQuaternion(this.q);
        v.spot.pivot.quaternion.setFromUnitVectors(this.yAxis, this.tmp2);
        v.lensPos.copy(this.tmp).addScaledVector(v.aim, v.spot.len - 0.018);
        const g = v.spot.glow;
        g.position.copy(v.lensPos).addScaledVector(v.aim, 0.004);
        g.quaternion.copy(camera.quaternion);
        const ls = v.lit * L;
        v.spot.lens.color.setRGB(lr * ls * 1.5, lg * ls * 1.5, lb * ls * 1.5, THREE.LinearSRGBColorSpace);
        g.material.uniforms.uColor.value.setRGB(lr, lg, lb, THREE.LinearSRGBColorSpace);
        g.material.uniforms.uI.value = ls * 0.5 * fade;
        g.visible = ls > 0.002;
        v.hit.position.set(cx, yM - 0.06, cz);
        v.hit.scale.set(0.09, 0.14, 0.09);
        v.hit.rotation.set(0, 0, 0);
      } else {
        const s0 = sMid - half;
        const s1 = sMid + half;
        for (const sw of v.sweeps) sw.update(path, s0, s1, yM, f);
        const deep = v.type === "wallwasher";
        // wallwasher cells sit on its bottom, shifted toward the wall side
        v.ribbon?.update(path, s0 + 0.006, s1 - 0.006, yM + (deep ? -0.0855 : -0.0055), f);
        path.at(sMid, f);
        v.hit.position.set(cx, yM - (deep ? 0.04 : 0.002), cz);
        v.hit.scale.set(size.len + 0.02, deep ? 0.1 : 0.05, 0.06);
        v.hit.rotation.set(0, -Math.atan2(tz, tx), 0);
      }

      // ---- the module's light, for the shader
      const ls = v.lit * L;
      if (v.ribbonMat) {
        v.ribbonMat.uniforms.uColor.value.setRGB(lr, lg, lb, THREE.LinearSRGBColorSpace);
        v.ribbonMat.uniforms.uI.value = ls * (v.type === "linear" ? 1.25 : 1);
        if (v.type !== "linear") {
          const b = THREE.MathUtils.lerp(FINISH.black.bottom, FINISH.white.bottom, this.finishK) * room * (1 + hl * 0.9);
          v.ribbonMat.uniforms.uBody.value.setRGB(b, b, b);
        }
      }
      if (n < MAXL && ls > 0.001) {
        const W = size.w;
        const P = u.uP.value[n];
        const D = u.uD.value[n];
        const T = u.uT.value[n];
        if (v.spot) {
          P.set(v.lensPos.x, v.lensPos.y, v.lensPos.z, 0);
          D.set(v.aim.x, v.aim.y, v.aim.z, 13 * DEG);
          T.set(0, 0, 0, W * 0.2 * ls);
        } else if (v.type === "laser") {
          P.set(cx, yM - 0.008, cz, 1);
          D.set(0, -1, 0, 9 * DEG);
          T.set(tx * (half - 0.02), 0, tz * (half - 0.02), W * 0.17 * ls);
        } else if (v.type === "linear") {
          P.set(cx, yM - 0.008, cz, 2);
          D.set(0, -1, 0, 1.2);
          T.set(tx * half * 0.9, 0, tz * half * 0.9, W * 0.032 * ls);
        } else {
          // tip the wash toward the back wall, across the track
          let nx = -tz;
          let nz = tx;
          if (nz > 0) {
            nx = -nx;
            nz = -nz;
          }
          this.tmp.set(nx * Math.sin(38 * DEG), -Math.cos(38 * DEG), nz * Math.sin(38 * DEG)).normalize();
          P.set(cx, yM - 0.09, cz, 3);
          D.set(this.tmp.x, this.tmp.y, this.tmp.z, 2.4);
          T.set(tx * (half - 0.02), 0, tz * (half - 0.02), W * 0.09 * ls);
        }
        n++;
      }
      flux += size.w * v.lit;
    }
    u.uCount.value = n;
    u.uLCol.value.copy(this.lampLin);
    // light bouncing round the room lifts the ceiling and the shadows
    u.uAmb.value.copy(this.lampLin).multiplyScalar((0.0016 + flux * 0.00014) * L).addScalar(0.0025);
    u.uExposure.value = 1.05;

    this.updateSelection(dt);
    this.frame(camera);
    this.pick(camera);
    this.updateLabel(camera);
  }

  /** a thin lamp-coloured box drawn round the module that's picked or pointed at */
  private updateSelection(dt: number) {
    const id = rt.hit >= 0 ? rt.hit : rt.hover >= 0 ? rt.hover : rt.selected;
    const v = this.mods.get(id);
    if (v && !v.leaving) this.selectId = id;
    const target = v && !v.leaving ? 1 : 0;
    this.selectI += (target - this.selectI) * (1 - Math.exp(-dt * 10));
    const cur = this.mods.get(this.selectId);
    this.select.visible = this.selectI > 0.01 && !!cur;
    if (!cur) return;
    this.select.position.copy(cur.hit.position);
    this.select.rotation.copy(cur.hit.rotation);
    this.select.scale.copy(cur.hit.scale).multiplyScalar(1.12);
    this.select.material.color.setRGB(this.lampLin.x, this.lampLin.y, this.lampLin.z, THREE.LinearSRGBColorSpace);
    this.select.material.opacity = this.selectI * 0.85;
  }

  /**
   * Camera: from a little below eye height, looking up at the ceiling at about
   * 25–40°, so the plan of the track (its ARC turns) reads, with the wall and
   * its light below. Desktop keeps the left of the frame for the copy column.
   */
  private frame(camera: THREE.PerspectiveCamera) {
    const W = this.width;
    const Hh = this.height;
    const stacked = window.innerWidth < 1024; // matches the CSS: stage above the composer
    const off = stacked ? 0 : W < 1280 ? 0.25 : 0.2;
    const fov = 52;
    camera.fov = fov;
    camera.aspect = W / Hh;
    const tanH = Math.tan((fov * DEG) / 2) * ((W * (1 - 2 * off)) / Hh);
    // stand back until the track's span fits across the view
    const span = stacked ? 3.45 : 3.85;
    // …but never so close that the near run leaves the top of a wide, short frame
    const reach = Math.max(4, span / 2 / tanH);
    const eye = 1.15;
    const rise = H - eye;
    const back = Math.sqrt(Math.max(reach * reach - rise * rise, 1));
    camera.position.set(0, eye, 1.35 + back);
    camera.lookAt(0, 2.2, 1.0);
    camera.setViewOffset(W, Hh, -off * W, 0, W, Hh);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  private pick(camera: THREE.PerspectiveCamera) {
    let hit = -1;
    if (rt.pointer.inside && this.hitGroup.children.length) {
      this.hitGroup.updateMatrixWorld(true);
      this.ndc.set(rt.pointer.x, rt.pointer.y);
      this.raycaster.setFromCamera(this.ndc, camera);
      const hits = this.raycaster.intersectObjects(this.hitGroup.children, false);
      for (const h of hits) {
        const id = h.object.userData.id as number;
        const v = this.mods.get(id);
        if (v && !v.leaving) {
          hit = id;
          break;
        }
      }
    }
    rt.hit = hit;
    const cursor = hit >= 0 ? "pointer" : "";
    if (rt.stage && rt.stage.style.cursor !== cursor) rt.stage.style.cursor = cursor;
  }

  /** "Track light · 12 W" under the module that's picked or pointed at */
  private updateLabel(camera: THREE.PerspectiveCamera) {
    const el = rt.label;
    if (!el) return;
    const id = rt.hit >= 0 ? rt.hit : rt.hover >= 0 ? rt.hover : rt.selected;
    const v = this.mods.get(id);
    const show = v && !v.leaving && v.appear > 0.6 ? "1" : "0";
    if (el.style.opacity !== show) el.style.opacity = show;
    if (!v || show === "0") return;
    const spec = MODULES[v.type];
    const text = `${spec.name} · ${spec.sizes[v.size].w} W`;
    if (text !== this.labelText) {
      this.labelText = text;
      el.textContent = text;
    }
    this.tmp.copy(v.hit.position);
    this.tmp.y -= v.hit.scale.y / 2 + 0.03;
    this.tmp.project(camera);
    const x = ((this.tmp.x + 1) / 2) * this.width;
    const y = ((1 - this.tmp.y) / 2) * this.height;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 0)`;
  }

  dispose() {
    for (const v of this.mods.values()) this.disposeModule(v);
    this.mods.clear();
    this.object.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => mat.dispose());
    });
  }
}
