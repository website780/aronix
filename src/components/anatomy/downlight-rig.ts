import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { anatomyRuntime as rt } from "@/lib/anatomy-runtime";
import { kelvinToSrgb } from "@/lib/kelvin";
import type { BodyFinish, PartId, ReflectorFinish } from "@/content/anatomy";

/**
 * The client's own COB downlight (Origin.glb and its exploded twin, 2026-12-28),
 * slimmed for the web into public/models/downlight.glb: a mesh per finish, all on
 * the product's axis, the ceiling's face at y = 0 and the flange 0.944 in radius.
 * Plain three.js so the per-frame work stays out of React.
 *
 * root ─ roll (screen-plane angle) ─ tilt (towards camera) ─ spin (own axis) ─ stack (parts)
 *                                                         └ still (driver and cable, label to the front)
 */

const lerp = THREE.MathUtils.lerp;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// ---------------------------------------------------------------- the model

export type DownlightModel = { scene: THREE.Group; label: THREE.Texture };

async function load(): Promise<DownlightModel> {
  const [gltf, label] = await Promise.all([
    new GLTFLoader().loadAsync("/models/downlight.glb"),
    new THREE.TextureLoader().loadAsync("/models/driver-label.webp"),
  ]);
  label.colorSpace = THREE.SRGBColorSpace;
  label.anisotropy = 8;
  return { scene: gltf.scene, label };
}

let loaded: Promise<DownlightModel> | null = null;

/** Loaded once and kept: the section mounts again when the visitor comes back to the page. */
export function loadDownlight(): Promise<DownlightModel> {
  loaded ??= load().catch((e) => {
    loaded = null; // try again next time
    throw e;
  });
  return loaded;
}

// ---------------------------------------------------------------- materials

const BODY: Record<BodyFinish, { color: string; rough: number }> = {
  white: { color: "#e6e4df", rough: 0.42 },
  black: { color: "#141414", rough: 0.46 },
};
const REFLECTOR: Record<
  ReflectorFinish,
  { color: string; rough: number; metal: number; clear: number }
> = {
  chrome: { color: "#f4f4f4", rough: 0.06, metal: 1, clear: 0 },
  black: { color: "#1c1c1e", rough: 0.1, metal: 1, clear: 0.6 },
  "matte-white": { color: "#eeece7", rough: 0.78, metal: 0, clear: 0 },
  "matte-black": { color: "#191919", rough: 0.82, metal: 0, clear: 0 },
};

function makeStudioEnvironment(gl: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const disposables: { dispose(): void }[] = [];
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(14, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0x3b3936, side: THREE.BackSide }),
  );
  scene.add(room);
  disposables.push(room.geometry, room.material);
  const panel = (
    w: number,
    h: number,
    power: number,
    color: string,
    pos: [number, number, number],
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
    disposables.push(m.geometry, m.material);
  };
  panel(8, 3, 3.2, "#fff3e4", [0, 6, 1.5]); // overhead softbox
  panel(1.4, 8, 4.2, "#ffffff", [-6, 0.6, 2.5]); // key strip
  panel(1, 8, 2.2, "#e9efff", [6, 1, -1.5]); // rim strip
  panel(6, 2.4, 1.0, "#ffffff", [0, -1.2, 6]); // front fill
  panel(7, 7, 0.75, "#ffd7ad", [0, -6, 0]); // warm floor bounce
  const pmrem = new THREE.PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  disposables.forEach((d) => d.dispose());
  return target.texture;
}

const backdropVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const backdropFragment = /* glsl */ `
  uniform vec2 uCenter;
  uniform float uAspect;
  uniform vec3 uLamp;
  uniform float uGlow;
  varying vec2 vUv;
  void main() {
    vec2 d = vUv - uCenter;
    d.x *= uAspect;
    float g = smoothstep(1.05, 0.0, length(d));
    // a paper stage, a little brighter behind the product
    vec3 edge = vec3(0.80, 0.79, 0.77);
    vec3 centre = vec3(0.93, 0.925, 0.915);
    vec3 col = mix(edge, centre, g * g) + uLamp * uGlow * pow(g, 3.0) * 0.12;
    gl_FragColor = vec4(col, 1.0);
  }
`;
const glowVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const glowFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uI;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r2 = dot(p, p);
    float a = exp(-r2 * 12.0) + exp(-r2 * 3.0) * 0.2;
    gl_FragColor = vec4(uColor * a * uI, 1.0);
  }
`;
const beamVertex = /* glsl */ `
  varying float vV;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vV = uv.y;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;
const beamFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uI;
  varying float vV;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    float facing = pow(abs(dot(normalize(vN), normalize(vView))), 1.6);
    float a = facing * pow(vV, 1.8) * uI;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

// ---------------------------------------------------------------- the rig

type PartRig = {
  id: PartId;
  group: THREE.Group;
  /** assembled y and explode travel, along the product axis */
  y0: number;
  travel: number;
  /** marker anchor on the part's camera-facing surface (non-spinning frame) */
  anchor: THREE.Vector3;
  scale: number;
};

const CENTER_ASSEMBLED = 1.95;
const CENTER_EXPLODED = 1.05;
/** where the cable leaves the heat sink, and the driver beside it: its axis, and its output end from its centre */
const HEATSINK_TOP = 3.86;
const DRIVER_X = 1.9;
const DRIVER_ENTRY = new THREE.Vector3(-0.13, 0.96, -0.13);
const BEAM_ANGLE = 38;
const CEILING_R = 14;
/** the ceiling stops under the flange; trimless, it runs up to the opening */
const CEILING_HOLE = 0.93;
const OPENING = 0.772;

export class DownlightRig {
  readonly object = new THREE.Group();
  private root = new THREE.Group();
  private roll = new THREE.Group();
  private tilt = new THREE.Group();
  private spinGroup = new THREE.Group();
  private stack = new THREE.Group();
  private still = new THREE.Group();
  private parts: PartRig[] = [];

  private bodyMat = new THREE.MeshPhysicalMaterial({
    color: BODY.white.color,
    side: THREE.DoubleSide,
    roughness: BODY.white.rough,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    envMapIntensity: 1.35,
  });
  private reflectorMat = new THREE.MeshPhysicalMaterial({
    color: REFLECTOR.chrome.color,
    side: THREE.DoubleSide,
    roughness: 0.06,
    metalness: 1,
  });
  private glassMat = new THREE.MeshPhysicalMaterial({
    color: "#e8eef6",
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  private ceramicMat = new THREE.MeshStandardMaterial({
    color: "#efece4",
    roughness: 0.55,
  });
  private phosphorMat = new THREE.MeshStandardMaterial({
    color: "#e2b74a",
    roughness: 0.6,
    emissive: "#ffcf87",
    emissiveIntensity: 0.05,
  });
  private copperMat = new THREE.MeshStandardMaterial({
    color: "#b06a2c",
    metalness: 1,
    roughness: 0.3,
  });
  /** black anodised aluminium */
  private heatsinkMat = new THREE.MeshStandardMaterial({
    color: "#3a3a3a",
    side: THREE.DoubleSide,
    metalness: 0.6,
    roughness: 0.5,
    envMapIntensity: 1.5,
  });
  private steelMat = new THREE.MeshStandardMaterial({
    color: "#cfd1d4",
    side: THREE.DoubleSide,
    metalness: 1,
    roughness: 0.42,
  });
  private driverMat = new THREE.MeshStandardMaterial({
    color: "#e1ded5",
    roughness: 0.5,
  });
  private cableMat = new THREE.MeshStandardMaterial({
    color: "#161616",
    roughness: 0.45,
  });
  private liveMat = new THREE.MeshStandardMaterial({
    color: "#c8481a",
    roughness: 0.5,
  });
  private neutralMat = new THREE.MeshStandardMaterial({
    color: "#2434b8",
    roughness: 0.5,
  });
  private ceilingMat = new THREE.MeshStandardMaterial({
    color: "#f1eee9",
    roughness: 0.96,
    envMapIntensity: 0.75,
    transparent: true,
    opacity: 0,
  });

  private ceilingTex = DownlightRig.makeFalloffTexture();
  private labelMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });

  private backdrop: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private glow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private beam: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>;
  private ceiling: THREE.Mesh;
  private cable: THREE.Mesh;
  private cableKey = "";
  private lamp = new THREE.PointLight("#ffd29a", 0, 3, 2);
  private env: THREE.Texture | null = null;

  private width = 1;
  private height = 1;
  private spin = 0.6;
  private lit = 0;
  private kelvin = 3000;
  private beamSpread = Math.tan(THREE.MathUtils.degToRad(BEAM_ANGLE / 2));
  private active = -1;
  private meshHover = -1;
  /** the hovered part, held briefly through gaps (fins, the hollow trim, the cable) so the card doesn't flicker */
  private hoverPart = -1;
  private hoverHold = 0;
  private dock = "";
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private tmpV = new THREE.Vector3();
  private tmpQ = new THREE.Quaternion();
  private lampColor = new THREE.Color();
  private bodyTarget = new THREE.Color(BODY.white.color);
  private reflTarget = new THREE.Color(REFLECTOR.chrome.color);

  constructor(model: DownlightModel) {
    this.object.add(this.root);
    this.root.add(this.roll);
    this.roll.add(this.tilt);
    this.tilt.add(this.spinGroup);
    this.spinGroup.add(this.stack);
    this.tilt.add(this.still);

    // backdrop — a full-view gradient drawn first
    this.backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: backdropVertex,
        fragmentShader: backdropFragment,
        uniforms: {
          uCenter: { value: new THREE.Vector2(0.6, 0.5) },
          uAspect: { value: 1.6 },
          uLamp: { value: new THREE.Color() },
          uGlow: { value: 0 },
        },
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.backdrop.frustumCulled = false;
    this.backdrop.renderOrder = -10;
    this.object.add(this.backdrop);

    // the model's meshes, each in its part's own frame
    const part = (y0: number, meshes: Record<string, THREE.Material>) => {
      const group = new THREE.Group();
      for (const [name, material] of Object.entries(meshes)) {
        const from = model.scene.getObjectByName(name) as THREE.Mesh | undefined;
        if (!from) continue;
        const mesh = new THREE.Mesh(from.geometry, material);
        mesh.position.copy(from.position);
        mesh.position.y -= y0;
        mesh.scale.copy(from.scale);
        group.add(mesh);
      }
      return group;
    };

    // 01 trim + spring clips
    const trim = part(0, { trim: this.bodyMat, clips: this.steelMat });
    this.addPart("trim", trim, 0, -2.45, [0, 0.03, 0.95]);

    // 02 reflector, seated a hair above the trim's lip
    const reflector = part(0, { reflector: this.reflectorMat });
    this.addPart("reflector", reflector, 0.012, -1.03, [0, 0.2, 0.6]);

    // 03 optic: the lens, its rim tucked behind the reflector's neck
    const optic = part(0.36, { optic: this.glassMat });
    optic.children.forEach((m) => m.scale.multiplyScalar(1.04));
    this.addPart("optic", optic, 0.39, -0.55, [0, 0.1, 0.3]);

    // 04 COB: board, solder pads and the chip under it
    const cob = part(0.62, {
      board: this.ceramicMat,
      pads: this.copperMat,
      phosphor: this.phosphorMat,
    });
    this.lamp.position.y = -0.34; // mid-reflector, so the board is not blown out
    cob.add(this.lamp);
    this.addPart("cob", cob, 0.62, 0.05, [0, -0.03, 0.1]);

    // 05 heatsink with its collar
    const heatsink = part(1.04, {
      heatsink: this.heatsinkMat,
      screws: this.steelMat,
    });
    this.addPart("heatsink", heatsink, 1.04, 0.4, [0, 1.4, 0.74]);

    // 06 driver, with the client's print on it
    const driver = part(0, {
      driver: this.driverMat,
      lead: this.cableMat,
      live: this.liveMat,
      neutral: this.neutralMat,
    });
    this.labelMat.map = model.label;
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.938, 0.726),
      this.labelMat,
    );
    label.position.set(0.002, 0, 0.2155);
    driver.add(label);
    this.addPart("driver", driver, 2.5, 0.75, [0, 0, 0.24]);
    driver.position.x = DRIVER_X;
    driver.rotation.z = Math.PI / 2; // along the fitting, its output end up
    this.still.add(driver);

    // cable from the heatsink to the driver
    this.cable = new THREE.Mesh(new THREE.BufferGeometry(), this.cableMat);
    this.still.add(this.cable);

    // ceiling that closes around the trim at the end
    this.ceilingMat.map = this.ceilingTex;
    this.ceilingMat.emissiveMap = this.ceilingTex;
    this.ceiling = new THREE.Mesh(
      new THREE.RingGeometry(CEILING_HOLE, CEILING_R, 160, 1).rotateX(Math.PI / 2),
      this.ceilingMat,
    );
    this.ceiling.position.y = 0.056;
    this.ceiling.visible = false;
    this.stack.add(this.ceiling);

    // light: beam cone and a bloom-like glow at the mouth
    const beamLen = 5;
    const beamR = Math.tan(THREE.MathUtils.degToRad(BEAM_ANGLE / 2)) * beamLen;
    this.beam = new THREE.Mesh(
      new THREE.ConeGeometry(beamR, beamLen, 64, 1, true),
      new THREE.ShaderMaterial({
        vertexShader: beamVertex,
        fragmentShader: beamFragment,
        uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    this.beam.position.y = 0.62 - beamLen / 2;
    this.beam.visible = false;
    this.stack.add(this.beam);

    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 0 } },
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.glow.position.y = 0.03;
    this.glow.renderOrder = 10;
    this.glow.visible = false;
    this.stack.add(this.glow);

    this.applyFinishInstantly();

    // only the ceiling fades into the dark; the product stays crisp at any distance
    this.object.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m instanceof THREE.MeshStandardMaterial && m !== this.ceilingMat)
        m.fog = false;
    });
  }

  /** Radial falloff for the ceiling: lit around the fitting, grey by ~5 units out (ring UVs span ±CEILING_R). */
  private static makeFalloffTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d");
    if (g) {
      const r = g.createRadialGradient(256, 256, 0, 256, 256, 256);
      // a lit ceiling: bright around the fitting, settling to the stage's grey
      r.addColorStop(0, "#ffffff");
      r.addColorStop(0.1, "#f2f2f2");
      r.addColorStop(0.25, "#d4d4d4");
      r.addColorStop(0.5, "#c4c4c4");
      g.fillStyle = r;
      g.fillRect(0, 0, 512, 512);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private addPart(
    id: PartId,
    group: THREE.Group,
    y0: number,
    travel: number,
    anchor: [number, number, number],
  ) {
    group.position.y = y0;
    this.stack.add(group);
    this.parts.push({
      id,
      group,
      y0,
      travel,
      anchor: new THREE.Vector3(...anchor),
      scale: 1,
    });
  }

  /** Studio reflections, generated on the GPU once (no HDR download). */
  setEnvironment(gl: THREE.WebGLRenderer) {
    this.env?.dispose();
    this.env = makeStudioEnvironment(gl);
    this.object.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m instanceof THREE.MeshStandardMaterial) m.envMap = this.env;
    });
  }

  setSize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  private applyFinishInstantly() {
    this.bodyTarget.set(BODY[rt.body].color);
    this.reflTarget.set(REFLECTOR[rt.reflector].color);
    this.bodyMat.color.copy(this.bodyTarget);
    this.reflectorMat.color.copy(this.reflTarget);
    const r = REFLECTOR[rt.reflector];
    this.reflectorMat.roughness = r.rough;
    this.reflectorMat.metalness = r.metal;
    this.reflectorMat.clearcoat = r.clear;
  }

  update(dt: number, camera: THREE.PerspectiveCamera) {
    const e = clamp01(rt.explode);
    const inst = clamp01(rt.install);
    const aspect = this.width / this.height;
    const mobile = rt.stacked || aspect < 0.9;

    // ---- pose and framing
    // slow right down while a part is being read
    const idle = this.active >= 0 ? 0.04 : 0.22;
    this.spin += dt * idle * (1 - inst) + rt.dragVelocity * dt;
    rt.dragVelocity *= Math.exp(-dt * 2.4);
    this.spinGroup.rotation.y = this.spin;
    // the driver sways instead of turning, so its label stays readable
    this.still.rotation.y = 0.3 * Math.sin(this.spin);
    this.roll.rotation.z = lerp(mobile ? -0.2 : -0.82, 0, inst);
    this.tilt.rotation.x = lerp(-0.42, -0.78, inst);

    const center = lerp(lerp(CENTER_ASSEMBLED, CENTER_EXPLODED, e), 0.03, inst);
    this.stack.position.y = this.still.position.y = -center;

    const dists = mobile ? [11.6, 15.6, 8.2] : [10.8, 15.2, 7.4];
    // beside the copy, the model has to fit the free width: on squarer screens
    // (a 1024 x 768 tablet, a small laptop) step back until it clears the text.
    // 0.93 is the free width x aspect of the 1440 x 900 layout it was framed on.
    const room = mobile
      ? 1
      : Math.max(1, Math.min(1.45, 0.93 / Math.max(0.3, aspect * rt.frameFit)));
    const d = lerp(lerp(dists[0], dists[1], e), dists[2], inst) * room;
    camera.position.set(0, 0, d);
    const visH = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * aspect;
    // stacked: apart, it stands left of centre, clear of the view switch in the corner
    const aside = rt.stacked && rt.centred ? -0.15 * visW * e * (1 - inst) : 0;
    this.root.position.set(mobile || rt.centred ? aside : 0.16 * visW, 0, 0);

    // ---- explode
    const ks = 1 - Math.exp(-dt * 10);
    this.parts.forEach((p, i) => {
      p.scale += ((i === this.active ? 1.07 : 1) - p.scale) * ks;
      p.group.scale.setScalar(p.scale);
      p.group.position.y = p.y0 + p.travel * e;
    });
    this.updateCable(e);

    // ---- ceiling
    const ceil = clamp01(rt.ceiling);
    this.ceiling.visible = ceil > 0.001;
    this.ceilingMat.opacity = ceil;
    // trimless: plastered in, the ceiling closes over the flange to the opening
    const flush = rt.trimless ? 1 : 0;
    this.ceiling.position.y = lerp(0.056, -0.01, flush);
    this.ceiling.scale.setScalar(lerp(1, OPENING / CEILING_HOLE, flush));
    this.ceilingMat.depthWrite = ceil > 0.98;

    // ---- finishes (eased)
    const k = 1 - Math.exp(-dt * 6);
    this.bodyTarget.set(BODY[rt.body].color);
    this.reflTarget.set(REFLECTOR[rt.reflector].color);
    this.bodyMat.color.lerp(this.bodyTarget, k);
    this.bodyMat.roughness = lerp(
      this.bodyMat.roughness,
      BODY[rt.body].rough,
      k,
    );
    const r = REFLECTOR[rt.reflector];
    this.reflectorMat.color.lerp(this.reflTarget, k);
    this.reflectorMat.roughness = lerp(this.reflectorMat.roughness, r.rough, k);
    this.reflectorMat.metalness = lerp(this.reflectorMat.metalness, r.metal, k);
    this.reflectorMat.clearcoat = lerp(this.reflectorMat.clearcoat, r.clear, k);

    // up in a ceiling there is no studio around it: the finish shows by the fitting's own
    // light instead, and the flange takes the ceiling's daylight
    this.reflectorMat.envMapIntensity = lerp(1, 0.3, inst);
    this.bodyMat.emissive.copy(this.bodyMat.color);
    this.bodyMat.emissiveIntensity = 0.24 * inst;

    // ---- light — the configured wattage, Kelvin and beam
    const target = clamp01(rt.ignite) * (0.55 + 0.45 * clamp01((rt.watt - 7) / 17));
    const kl = 1 - Math.exp(-dt * 5);
    this.lit += (target - this.lit) * kl;
    this.kelvin += (rt.cct - this.kelvin) * kl;
    this.beamSpread += (Math.tan(THREE.MathUtils.degToRad(rt.beam / 2)) - this.beamSpread) * kl;
    const spread = this.beamSpread / Math.tan(THREE.MathUtils.degToRad(BEAM_ANGLE / 2));
    this.beam.scale.set(spread, 1, spread);
    const [cr, cg, cb] = kelvinToSrgb(this.kelvin);
    this.lampColor.setRGB(cr, cg, cb, THREE.SRGBColorSpace);
    const L = this.lit;
    this.phosphorMat.emissive.copy(this.lampColor);
    this.phosphorMat.emissiveIntensity = 0.05 + L * 5;
    this.glassMat.emissive.copy(this.lampColor);
    this.glassMat.emissiveIntensity = L * 0.9;
    const on = clamp01(L * 1.6);
    this.glassMat.opacity = 0.5 + 0.42 * on;
    // the clear coat swallows the glow at grazing angles and would draw a dark line round the
    // lit lens (never quite 0, which would compile another shader)
    this.glassMat.clearcoat = 1 - 0.96 * on;
    // mostly the finish's own colour, or chrome turns to copper under a warm white
    this.reflectorMat.emissive
      .setRGB(1, 1, 1)
      .lerp(this.lampColor, 0.3)
      .multiply(this.reflectorMat.color);
    this.reflectorMat.emissiveIntensity = L * 0.42;
    this.lamp.color.copy(this.lampColor);
    this.lamp.intensity = L * 2.4;
    this.glow.visible = L > 0.002;
    this.glow.material.uniforms.uColor.value.copy(this.lampColor);
    this.glow.material.uniforms.uI.value = L * 1.15;
    this.beam.visible = L > 0.002;
    this.beam.material.uniforms.uColor.value.copy(this.lampColor);
    this.beam.material.uniforms.uI.value = L * 0.16;
    // a daylit white ceiling, warmed a little by the fitting's own light
    this.ceilingMat.emissive.setRGB(1, 1, 1).lerp(this.lampColor, 0.3);
    this.ceilingMat.emissiveIntensity = 0.42 + L * 0.12;

    // glow faces the camera
    this.stack.updateWorldMatrix(true, false);
    this.stack.getWorldQuaternion(this.tmpQ).invert();
    this.glow.quaternion.copy(this.tmpQ).multiply(camera.quaternion);

    // ---- backdrop follows the product
    this.object.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    this.tilt.getWorldPosition(this.tmpV).project(camera);
    const bu = this.backdrop.material.uniforms;
    bu.uCenter.value.set((this.tmpV.x + 1) / 2, (this.tmpV.y + 1) / 2);
    bu.uAspect.value = aspect;
    bu.uLamp.value.copy(this.lampColor);
    bu.uGlow.value = L;

    this.updateActive(camera, inst, dt);
    this.updateMarkers(camera, inst);
  }

  private updateCable(e: number) {
    const from = this.parts[4].travel * e + HEATSINK_TOP;
    const driver = this.parts[5];
    const to = driver.y0 + driver.travel * e + DRIVER_ENTRY.y;
    const key = `${from.toFixed(3)}|${to.toFixed(3)}`;
    if (key === this.cableKey) return;
    this.cableKey = key;
    const a = new THREE.Vector3(0, from, 0);
    const b = new THREE.Vector3(DRIVER_X + DRIVER_ENTRY.x, to, DRIVER_ENTRY.z);
    const top = Math.max(from, to) + 0.55;
    const curve = new THREE.CatmullRomCurve3([
      a,
      a.clone().add(new THREE.Vector3(0.02, 0.2, 0)),
      new THREE.Vector3(0.55, top, 0),
      new THREE.Vector3(1.3, top - 0.08, -0.08),
      b.clone().add(new THREE.Vector3(0, 0.18, 0)),
      b,
    ]);
    this.cable.geometry.dispose();
    this.cable.geometry = new THREE.TubeGeometry(curve, 64, 0.035, 10, false);
  }

  /** Which part the visitor is looking at: hovered marker, then hovered mesh, then a pinned one. */
  private updateActive(
    camera: THREE.PerspectiveCamera,
    inst: number,
    dt: number,
  ) {
    const interactive = inst < 0.05 && rt.markers > 0.5;
    this.meshHover = interactive && rt.pointer.inside ? this.pick(camera) : -1;
    if (rt.tap) {
      rt.tap = false;
      if (interactive)
        rt.pinned = this.meshHover === rt.pinned ? -1 : this.meshHover;
    }
    if (!interactive) rt.pinned = -1;
    const raw = rt.markerHover >= 0 ? rt.markerHover : this.meshHover;
    if (!interactive) {
      this.hoverPart = -1;
      this.hoverHold = 0;
    } else if (raw >= 0) {
      this.hoverPart = raw;
      this.hoverHold = 0.28;
    } else if (this.hoverHold > 0) {
      // capped per frame, so a slow frame can't drop the hold in one step
      this.hoverHold -= Math.min(dt, 0.07);
      if (this.hoverHold <= 0) this.hoverPart = -1;
    }
    const next = !interactive
      ? -1
      : this.hoverPart >= 0
        ? this.hoverPart
        : rt.pinned;
    if (next !== this.active) {
      this.active = next;
      rt.markerEls.forEach((el, i) =>
        el?.classList.toggle("is-active", i === next),
      );
      rt.onActive?.(next);
    }
  }

  private pick(camera: THREE.PerspectiveCamera): number {
    this.ndc.set(rt.pointer.x, rt.pointer.y);
    this.raycaster.setFromCamera(this.ndc, camera);
    const hits = this.raycaster.intersectObjects(
      this.parts.map((p) => p.group),
      true,
    );
    let first = -1;
    for (const h of hits) {
      for (let o: THREE.Object3D | null = h.object; o; o = o.parent) {
        const i = this.parts.findIndex((p) => p.group === o);
        if (i < 0) continue;
        // sticky: while the pointer is still anywhere on the hovered part, keep it. The
        // hovered part grows a little, and where two parts overlap on screen that growth
        // would otherwise hand the hover back and forth every frame.
        if (i === this.hoverPart) return i;
        if (first < 0) first = i;
        break;
      }
    }
    return first;
  }

  /** Markers sit on each part's camera-facing surface; they don't spin with it. */
  private updateMarkers(camera: THREE.PerspectiveCamera, inst: number) {
    const alpha = clamp01(rt.markers) * (1 - clamp01(inst * 4));
    const hit = alpha > 0.5 ? "auto" : "none";
    let ax = 0;
    let ay = 0;
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      // the hover growth (p.scale) is left out on purpose: if the marker moved with it, it
      // would slide out from under a still pointer, the part would shrink back, the marker
      // would slide back under the pointer, and the card would blink on and off
      const base = p.group.position;
      this.tmpV.set(
        base.x + p.anchor.x,
        base.y + p.anchor.y + this.stack.position.y,
        p.anchor.z,
      );
      this.tilt.localToWorld(this.tmpV);
      this.tmpV.project(camera);
      const x = ((this.tmpV.x + 1) / 2) * this.width;
      const y = ((1 - this.tmpV.y) / 2) * this.height;
      if (i === this.active) {
        ax = x;
        ay = y;
      }
      const el = rt.markerEls[i];
      if (!el) continue;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = alpha.toFixed(3);
      if (el.style.pointerEvents !== hit) el.style.pointerEvents = hit;
    }

    // callout line from the active marker to the nearest edge of the docked card
    const lead = rt.leadEl;
    const card = rt.cardEl;
    if (!lead || !card || this.active < 0) return;
    // phones: the card docks at whichever end of the stage the part isn't
    const dock = this.width < 768 && ay > this.height * 0.5 ? "top" : "bottom";
    if (dock !== this.dock) {
      this.dock = dock;
      card.dataset.dock = dock;
    }
    const l = card.offsetLeft;
    const t = card.offsetTop;
    const tx = Math.min(Math.max(ax, l), l + card.offsetWidth);
    const ty = Math.min(Math.max(ay, t), t + card.offsetHeight);
    const dx = tx - ax;
    const dy = ty - ay;
    const len = Math.hypot(dx, dy);
    const k = len > 1 ? 16 / len : 0; // start outside the marker ring
    lead.setAttribute("x1", (ax + dx * k).toFixed(1));
    lead.setAttribute("y1", (ay + dy * k).toFixed(1));
    lead.setAttribute("x2", tx.toFixed(1));
    lead.setAttribute("y2", ty.toFixed(1));
    lead.style.opacity = len > 28 ? "" : "0";
  }

  dispose() {
    this.object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const m = mesh.material;
      if (Array.isArray(m)) m.forEach((x) => x.dispose());
      else if (m) m.dispose();
    });
    this.labelMat.map?.dispose();
    this.ceilingTex.dispose();
    this.env?.dispose();
  }
}
