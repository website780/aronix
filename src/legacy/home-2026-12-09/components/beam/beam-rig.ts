import * as THREE from "three";
import { ROOM, beamGeometry } from "@/legacy/home-2026-12-09/content/beam";
import { beamRuntime as rt } from "@/legacy/home-2026-12-09/lib/beam-runtime";
import { kelvinToLinear } from "@/legacy/home-2026-12-09/lib/kelvin";
import { paintArtwork } from "./painting";

/**
 * Chapter 03's gallery corner: a wall, a floor, a ceiling at an adjustable
 * height, one painting and one recessed Pinnacle COB tilted 30° at it.
 *
 * Every lit surface shares one shader that evaluates the spot analytically —
 * a beam profile whose half-intensity angle is the catalogue beam angle,
 * inverse-square falloff and Lambert's cosine — so the pool on the wall is the
 * real shape for that beam, throw and tilt. Units are metres.
 */

const DEG = Math.PI / 180;
const ART_D = 0.045; // stretcher depth

// ------------------------------------------------------------------ shaders

const surfaceVertex = /* glsl */ `
  varying vec3 vW;
  varying vec3 vN;
  varying vec2 vUv;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const surfaceFragment = /* glsl */ `
  uniform vec3 uLPos;
  uniform vec3 uLDir;
  uniform vec3 uLCol;
  uniform vec3 uAmb;
  uniform float uHalf;
  uniform float uI0;
  uniform float uExposure;
  uniform vec3 uArt; // w, h, depth
  uniform float uAim;
  uniform vec3 uAlbedo;
  uniform float uGrain;
  #ifdef USE_ART
    uniform sampler2D uMap;
  #endif
  varying vec3 vW;
  varying vec3 vN;
  varying vec2 vUv;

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
    vec3 toL = uLPos - vW;
    float d2 = max(dot(toL, toL), 1e-4);
    vec3 l = toL * inversesqrt(d2);
    float ang = acos(clamp(dot(-l, uLDir), -1.0, 1.0));
    // beam profile: 50% at the beam angle's half, a soft reflector edge beyond
    float prof = exp(-0.693147 * pow(ang / uHalf, 3.4));
    float E = uI0 * prof * max(dot(N, l), 0.0) / d2;

    #ifdef FRAME_SHADOW
      // the canvas stands proud of the wall: where the ray to the lamp passes
      // through it, the wall is in its shadow
      float t = uArt.z / max(uLPos.z - vW.z, 1e-3);
      vec2 q = vW.xy + (uLPos.xy - vW.xy) * t;
      float inside = smoothstep(0.0, 0.01, uArt.x * 0.5 - abs(q.x)) * smoothstep(0.0, 0.01, uArt.y * 0.5 - abs(q.y - uAim));
      E *= 1.0 - inside * step(vW.z, 0.01);
    #endif

    vec3 alb = uAlbedo;
    #ifdef USE_ART
      alb = texture2D(uMap, vUv).rgb;
    #endif
    vec2 gp = abs(N.y) > 0.5 ? vW.xz : vW.xy;
    alb *= 1.0 + uGrain * (fbm(gp * 4.0) - 0.5);

    vec3 radiance = alb * (uLCol * E + uAmb);
    vec3 c = 1.0 - exp(-radiance * uExposure);
    c = pow(c, vec3(1.0 / 2.2));
    c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }
`;

const hazeVertex = /* glsl */ `
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const hazeFragment = /* glsl */ `
  uniform vec3 uLCol;
  uniform vec3 uLPos;
  uniform float uI;
  varying vec3 vW;
  varying vec3 vN;
  void main() {
    // the cone's shell faces the camera most along the beam's centre line, so
    // facing² reads as a soft, round shaft of light in the air
    float dist = length(vW - uLPos);
    float facing = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
    float a = facing * facing * smoothstep(0.0, 0.5, dist) / (0.6 + dist * 0.8) * uI;
    gl_FragColor = vec4(uLCol * a, 1.0);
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
    float a = (exp(-d * d * 30.0) * 0.9 + exp(-d * 4.0) * 0.12) * (1.0 - smoothstep(0.85, 1.0, d));
    gl_FragColor = vec4(uColor * a * uI, 1.0);
  }
`;

// ------------------------------------------------------------------ the rig

export type LightInput = { power: boolean; dimmer: number; kelvin: number };

export class BeamRig {
  readonly object = new THREE.Group();

  /** shared by every lit surface — one update moves them all */
  private shared = {
    uLPos: { value: new THREE.Vector3() },
    uLDir: { value: new THREE.Vector3(0, -1, 0) },
    uLCol: { value: new THREE.Vector3() },
    uAmb: { value: new THREE.Vector3() },
    uHalf: { value: 12 * DEG },
    uI0: { value: 0 },
    uExposure: { value: 1 },
    uArt: { value: new THREE.Vector3(ROOM.art.w, ROOM.art.h, ART_D) },
    uAim: { value: ROOM.aim },
  };

  private artTex: THREE.CanvasTexture | null = null;
  private artMat: THREE.ShaderMaterial;
  private ceiling: THREE.Mesh;
  private fixture = new THREE.Group();
  private lens: THREE.MeshBasicMaterial;
  private haze: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>;
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  private beam: number = rt.beam;
  private h: number = rt.ceiling;
  private lit = 0;
  private kelvin = 3000;
  private lampLin = new THREE.Vector3();
  private width = 1;
  private height = 1;
  private target = new THREE.Vector3();
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();
  private down = new THREE.Vector3(0, -1, 0);
  private dimText = "";

  constructor() {
    const surface = (albedo: string, grain: number, defines: Record<string, string> = {}) =>
      new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: surfaceFragment,
        defines,
        uniforms: {
          ...this.shared,
          uAlbedo: { value: new THREE.Color(albedo) },
          uGrain: { value: grain },
          uMap: { value: null },
        },
      });

    // wall, floor, ceiling
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), surface("#8a8680", 0.16, { FRAME_SHADOW: "" }));
    wall.position.set(0, 4.5, 0);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14).rotateX(-Math.PI / 2), surface("#3b3631", 0.3));
    floor.position.set(0, 0, 7);
    this.ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 14).rotateX(Math.PI / 2), surface("#c7c1b8", 0.08));
    this.ceiling.position.set(0, this.h, 7);
    // skirting shadow line where the wall meets the floor
    const skirting = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.015), surface("#2a2622", 0));
    skirting.position.set(0, 0.04, 0.0075);

    // the painting: a canvas on a stretcher, textured on the front
    const side = surface("#d8cdb9", 0.05);
    this.artMat = surface("#c9b48f", 0, { USE_ART: "" });
    const art = new THREE.Mesh(new THREE.BoxGeometry(ROOM.art.w, ROOM.art.h, ART_D), [side, side, side, side, this.artMat, side]);
    art.position.set(0, ROOM.aim, ART_D / 2);

    // the fitting, recessed in the ceiling: trim, dark throat, lit lens
    const trim = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.0425, 48).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#d9d4cc" }),
    );
    const throat = new THREE.Mesh(
      new THREE.CircleGeometry(0.03, 40).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#0d0c0b" }),
    );
    throat.position.y = -0.0004;
    this.lens = new THREE.MeshBasicMaterial({ color: "#000000" });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.016, 32).rotateX(Math.PI / 2), this.lens);
    lens.position.set(0, -0.0007, -0.006); // offset toward the wall it's aimed at
    trim.position.y = -0.001;
    this.fixture.add(trim, throat, lens);

    // haze along the beam
    const cone = new THREE.ConeGeometry(1, 1, 72, 1, true).translate(0, -0.5, 0);
    this.haze = new THREE.Mesh(
      cone,
      new THREE.ShaderMaterial({
        vertexShader: hazeVertex,
        fragmentShader: hazeFragment,
        uniforms: {
          uLPos: this.shared.uLPos,
          uLCol: this.shared.uLCol,
          uI: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.haze.frustumCulled = false;

    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.glow.renderOrder = 5;

    this.object.add(wall, floor, this.ceiling, skirting, art, this.fixture, this.haze, this.glow);
  }

  /** Paint the artwork (a few tens of ms) once the scene is mounted. */
  paint() {
    if (this.artTex) return;
    const tex = new THREE.CanvasTexture(paintArtwork(1200, 900));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.artTex = tex;
    this.artMat.uniforms.uMap.value = tex;
  }

  setSize(w: number, h: number) {
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
  }

  update(dt: number, camera: THREE.PerspectiveCamera, light: LightInput) {
    const k = 1 - Math.exp(-dt * 7);
    this.beam += (rt.beam - this.beam) * k;
    this.h += (rt.ceiling - this.h) * k;
    const h = this.h;
    const { throwD, offset, diameter } = beamGeometry(h, this.beam);
    const half = (this.beam / 2) * DEG;

    // ---- geometry: ceiling and fitting follow the height
    this.ceiling.position.y = h;
    this.fixture.position.set(0, h, offset);
    const u = this.shared;
    u.uLPos.value.set(0, h - 0.025, offset);
    this.target.set(0, ROOM.aim, ART_D);
    u.uLDir.value.subVectors(this.target, u.uLPos.value).normalize();
    u.uHalf.value = half;

    // ---- the same lumens in every beam: narrower is brighter on the wall
    const fluxNorm = Math.pow((1 - Math.cos(27.5 * DEG)) / (1 - Math.cos(half)), 0.55);
    const I0 = 2.6 * fluxNorm;
    u.uI0.value = I0;
    // a little auto-exposure, like a camera, so a 15° spot at 2.4 m doesn't clip
    const centre = I0 / (throwD * throwD);
    u.uExposure.value = 1.15 * Math.pow(0.95 / centre, 0.4);

    // ---- light follows the room's switch, dimmer and Kelvin
    const want = Math.min(1, Math.max(0, rt.ignite)) * (light.power ? light.dimmer : 0);
    const kl = 1 - Math.exp(-dt * 5);
    this.lit += (want - this.lit) * kl;
    this.kelvin += (light.kelvin - this.kelvin) * kl;
    const [lr, lg, lb] = kelvinToLinear(this.kelvin);
    this.lampLin.set(lr, lg, lb);
    const L = this.lit;
    u.uLCol.value.copy(this.lampLin).multiplyScalar(L);
    u.uAmb.value.copy(this.lampLin).multiplyScalar(0.014 * L).addScalar(0.003);

    this.lens.color.setRGB(lr * L * 1.4, lg * L * 1.4, lb * L * 1.4, THREE.LinearSRGBColorSpace);
    this.haze.visible = L > 0.002;
    this.haze.material.uniforms.uI.value = L * 0.1 * Math.pow(fluxNorm, 0.3);
    const coneHalf = half * 1.25;
    const len = throwD * 1.6;
    this.haze.position.copy(u.uLPos.value);
    this.haze.scale.set(Math.tan(coneHalf) * len, len, Math.tan(coneHalf) * len);
    this.haze.quaternion.setFromUnitVectors(this.down, u.uLDir.value);
    this.glow.visible = L > 0.002;
    this.glow.position.set(0, h - 0.03, offset);
    this.glow.quaternion.copy(camera.quaternion);
    this.glow.material.uniforms.uColor.value.setRGB(lr, lg, lb, THREE.LinearSRGBColorSpace);
    this.glow.material.uniforms.uI.value = L * 0.55;

    // ---- camera: straight at the wall, framed with a shift (like an architectural
    // shift lens) so verticals stay vertical. Solve the distance so the fitting
    // lands just under the header and the floor line near the bottom, whatever
    // the ceiling height; on desktop the painting sits right of the copy.
    const mobile = this.width < 768;
    const W = this.width;
    const H = this.height;
    camera.aspect = W / H;
    const top = mobile ? 0.2 : 0.17;
    const bottom = mobile ? 0.97 : 0.95;
    const eye = 1.5;
    const t = Math.tan((camera.fov * DEG) / 2);
    const span = 2 * (bottom - top);
    const fit = (D: number) => (h - eye) / ((D - offset) * t) + eye / (D * t) - span;
    let lo = offset + 0.2;
    let hi = 80;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (fit(mid) > 0) lo = mid;
      else hi = mid;
    }
    const dist = (lo + hi) / 2;
    const shiftNdc = -eye / (dist * t) - (1 - 2 * bottom);
    camera.position.set(mobile ? 0 : 0.35, eye, dist);
    camera.rotation.set(0, mobile ? 0 : 0.035, 0);
    camera.setViewOffset(W, H, mobile ? 0 : -0.17 * W, (-shiftNdc * H) / 2, W, H);
    camera.updateMatrixWorld();
    this.updateDimension(camera, diameter, L);
  }

  /** The Ø dimension under the painting, drawn like a drawing's dimension line. */
  private updateDimension(camera: THREE.PerspectiveCamera, diameter: number, L: number) {
    const g = rt.dimLine;
    const label = rt.dimLabel;
    if (!g || !label) return;
    const show = L > 0.25 ? "1" : "0";
    if (g.style.opacity !== show) {
      g.style.opacity = show;
      label.style.opacity = show;
    }
    const r = diameter / 2;
    const yTop = ROOM.aim;
    const yDim = ROOM.aim - ROOM.art.h / 2 - 0.16;
    const z = ART_D + 0.002;
    const p = (x: number, y: number) => {
      this.tmpA.set(x, y, z).project(camera);
      return [((this.tmpA.x + 1) / 2) * this.width, ((1 - this.tmpA.y) / 2) * this.height] as const;
    };
    const [a1x, a1y] = p(-r, yTop);
    const [a2x, a2y] = p(-r, yDim - 0.04);
    const [b1x, b1y] = p(r, yTop);
    const [b2x, b2y] = p(r, yDim - 0.04);
    const [d1x, d1y] = p(-r, yDim);
    const [d2x, d2y] = p(r, yDim);
    const f = (n: number) => n.toFixed(1);
    const tick = 5;
    const lines = g.children;
    (lines[0] as SVGPathElement).setAttribute(
      "d",
      `M${f(a1x)} ${f(a1y)}L${f(a2x)} ${f(a2y)}M${f(b1x)} ${f(b1y)}L${f(b2x)} ${f(b2y)}`,
    );
    (lines[1] as SVGPathElement).setAttribute(
      "d",
      `M${f(d1x)} ${f(d1y)}L${f(d2x)} ${f(d2y)}M${f(d1x - tick)} ${f(d1y + tick)}L${f(d1x + tick)} ${f(d1y - tick)}M${f(d2x - tick)} ${f(d2y + tick)}L${f(d2x + tick)} ${f(d2y - tick)}`,
    );
    this.tmpB.set((d1x + d2x) / 2, (d1y + d2y) / 2, 0);
    label.style.transform = `translate3d(${f(Math.min(Math.max(this.tmpB.x, 60), this.width - 60))}px, ${f(this.tmpB.y + 10)}px, 0)`;
    const text = `Ø ${diameter.toFixed(2)} m`;
    if (text !== this.dimText) {
      this.dimText = text;
      label.textContent = text;
    }
  }

  dispose() {
    this.object.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => mat.dispose());
    });
    this.artTex?.dispose();
  }
}
