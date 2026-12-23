"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BEFORE, CURTAIN, FILM, SCENE_ASPECT, SCENES, cropFocus, keepCorners, sceneById, type Keep, type PhotoId } from "@/legacy/home-old/content/room";
import { heroRuntime } from "@/legacy/home-old/lib/hero-runtime";
import { useLight } from "@/legacy/home-old/lib/light-store";
import { wbShift } from "@/legacy/home-old/lib/kelvin";
import { roomFragment, roomVertex } from "./room-shader";

type Light = { gain: number; tint: [number, number, number] };
/** what a texture slot can show: a photo, or the frame of the opening film */
type Shown = PhotoId | "film";
const OFF: Keep = [-2, -2, -1.9, -1.9];
/** seconds for one scene to fade into the next */
const FADE = 0.9;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function photoOf(id: Shown) {
  // the film is shot from the dark bedroom's photo and framed like it
  if (id === "before" || id === "film") return { src: BEFORE.photo, focus: BEFORE.focus, ambient: BEFORE.ambient, keep: BEFORE.keep as Keep };
  const s = sceneById(id);
  return { src: s.photo, focus: s.focus, ambient: s.ambient, keep: s.keep ?? OFF };
}

/** the smallest copy that still covers the screen sharply (the canvas renders at up to 1.75×) */
function sizeSuffix() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const need = Math.max(window.innerWidth, window.innerHeight * SCENE_ASPECT) * dpr;
  const phone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.innerWidth, window.innerHeight) < 640;
  if (need <= 1400) return "-1280";
  if (need <= 2150 || phone) return "-1920";
  return "";
}

/** the opening film comes in 1280 and 1920 px */
function filmSuffix() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  return Math.max(window.innerWidth, window.innerHeight * SCENE_ASPECT) * dpr <= 1400 ? "-1280" : "-1920";
}

type Film = {
  video: HTMLVideoElement | null;
  tex: THREE.VideoTexture | null;
  ready: boolean;
  armed: boolean;
  /** frames in the clip */
  frames: number;
  /** the frame last asked for, and the playhead easing towards the scroll (in frames) */
  frame: number;
  head: number;
  /** the frame the scroll wants now: a finished seek goes straight on to it */
  want: number;
};

/** Full-screen quad that shows the hero's scene photos. Lives inside <View id="hero-view">. */
export default function RoomLight() {
  const gl = useThree((s) => s.gl);
  const material = useRef<THREE.ShaderMaterial>(null);
  const suffix = useMemo(() => (typeof window === "undefined" ? "-1280" : sizeSuffix()), []);
  /** phones keep only the photos in use on the GPU */
  const lean = useMemo(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches, []);

  const textures = useRef(new Map<PhotoId, THREE.Texture>());
  const loading = useRef(new Map<PhotoId, Promise<THREE.Texture>>());

  const load = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return (id: PhotoId) => {
      let p = loading.current.get(id);
      if (!p) {
        p = loader.loadAsync(`${photoOf(id).src}${suffix}.webp`).then((t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.generateMipmaps = false;
          t.minFilter = THREE.LinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.needsUpdate = true;
          textures.current.set(id, t);
          return t;
        });
        p.catch(() => loading.current.delete(id));
        loading.current.set(id, p);
      }
      return p;
    };
  }, [suffix]);

  const blank = useMemo(() => {
    const t = new THREE.DataTexture(new Uint8Array([11, 10, 9, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }, []);

  const uniforms = useMemo(
    () => ({
      uA: { value: blank as THREE.Texture },
      uB: { value: blank as THREE.Texture },
      uFocusA: { value: new THREE.Vector2(0.5, 0.5) },
      uFocusB: { value: new THREE.Vector2(0.5, 0.5) },
      uKeepA: { value: new THREE.Vector4() },
      uKeepA2: { value: new THREE.Vector4() },
      uKeepB: { value: new THREE.Vector4() },
      uKeepB2: { value: new THREE.Vector4() },
      uAmbA: { value: 0 },
      uAmbB: { value: 0 },
      uGainA: { value: 1 },
      uGainB: { value: 1 },
      uTintA: { value: new THREE.Vector3(1, 1, 1) },
      uTintB: { value: new THREE.Vector3(1, 1, 1) },
      uDecA: { value: 0 },
      uDecB: { value: 0 },
      uMix: { value: 0 },
      uCurtain: { value: 1 },
      uCurt: { value: new THREE.Vector4(CURTAIN.seam, CURTAIN.end, CURTAIN.left, CURTAIN.right) },
      uOn: { value: 0 },
      uView: { value: new THREE.Vector2(1, 1) },
      uTexAspect: { value: SCENE_ASPECT },
      uZoom: { value: heroRuntime.zoom },
      uShift: { value: new THREE.Vector2() },
      uTime: { value: 0 },
    }),
    [blank],
  );

  // the opening needs the dark bedroom and Morning; the page reveals once both are decoded
  useEffect(() => {
    let alive = true;
    Promise.all([load("before"), load("morning")]).then(
      () => alive && useLight.getState().setReady(true),
      () => alive && useLight.getState().setReady(true),
    );
    return () => {
      alive = false;
    };
  }, [load]);

  // the opening film: fetched whole once the photos are in (so scrubbing never waits on the network),
  // then used from the next time the page sits dark at the top; until then the photos part their curtains
  const film = useRef<Film>({ video: null, tex: null, ready: false, armed: false, frames: 0, frame: -1, head: 0, want: 0 });
  const ready = useLight((s) => s.ready);
  useEffect(() => {
    if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData) return;
    let alive = true;
    let url = "";
    let video: HTMLVideoElement | null = null;
    let tex: THREE.VideoTexture | null = null;
    fetch(`${FILM.src}${filmSuffix()}.mp4`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        const v = (video = document.createElement("video"));
        v.muted = true;
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        v.preload = "auto";
        v.addEventListener(
          "loadeddata",
          () => {
            if (!alive) return;
            v.pause();
            // three sizes a texture from width/height, which a video only has once set
            v.width = v.videoWidth;
            v.height = v.videoHeight;
            const t = (tex = new THREE.VideoTexture(v));
            t.colorSpace = THREE.SRGBColorSpace;
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
            t.magFilter = THREE.LinearFilter;
            // scrubbing seeks a paused video: show each frame it lands on
            v.addEventListener("seeked", () => {
              t.needsUpdate = true;
              // chain the next seek at once rather than waiting for the next frame to ask
              const fm = film.current;
              if (fm.want !== fm.frame) {
                fm.frame = fm.want;
                v.currentTime = (fm.want + 0.5) / FILM.fps;
              }
            });
            v.currentTime = 0;
            Object.assign(film.current, { video: v, tex: t, ready: true, frames: Math.round(v.duration * FILM.fps), frame: 0, head: 0, want: 0 });
          },
          { once: true },
        );
        v.src = url;
        v.load();
        // iOS decodes nothing until a (muted) play
        v.play().catch(() => {});
      })
      .catch(() => {
        /* the photos open the page instead */
      });
    return () => {
      alive = false;
      Object.assign(film.current, { video: null, tex: null, ready: false, armed: false });
      tex?.dispose();
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
      if (url) URL.revokeObjectURL(url);
    };
  }, [ready]);

  // desktops fetch and upload the other scenes while the visitor reads, so a scene change never waits
  useEffect(() => {
    if (lean) return;
    let alive = true;
    const id = window.setTimeout(async () => {
      for (const s of SCENES) {
        if (!alive) return;
        try {
          const t = await load(s.id);
          if (alive) gl.initTexture(t);
        } catch {
          /* fetched again when chosen */
        }
      }
    }, 1800);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [gl, lean, load]);

  useEffect(() => {
    const all = textures.current;
    return () => {
      all.forEach((t) => t.dispose());
      all.clear();
      blank.dispose();
    };
  }, [blank]);

  // view size from the tracking element (drei's View doesn't update size on resize)
  const view = useRef({ w: 1, h: 1 });
  useEffect(() => {
    const el = document.getElementById("hero-view");
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      view.current.w = entry.contentRect.width;
      view.current.h = entry.contentRect.height;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // smoothed light state + pointer parallax
  const sm = useRef({ power: 0, dim: 0.6, k: 4000, scene: "morning" as string, sx: 0, sy: 0, tx: 0, ty: 0, t: 0 });
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      sm.current.tx = (e.clientX / window.innerWidth - 0.5) * 0.012;
      sm.current.ty = -(e.clientY / window.innerHeight - 0.5) * 0.008;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  /** what is on screen: A, the photo coming in: B */
  const show = useRef({
    a: "before" as Shown,
    b: "morning" as Shown,
    mix: 0,
    curtain: true,
    fading: false,
    /** a photo whose scene is no longer chosen keeps the light it last had */
    heldA: { gain: 1, tint: [1, 1, 1] } as Light,
    lastB: { gain: 1, tint: [1, 1, 1] } as Light,
  });

  useFrame((_, delta) => {
    if (!material.current) return;
    const u = material.current.uniforms;
    const dt = Math.min(delta, 0.1);
    const s = useLight.getState();
    const r = heroRuntime;
    const m = sm.current;
    const x = show.current;
    const k = 1 - Math.exp(-dt * 6);

    m.power += ((s.power ? 1 : 0) - m.power) * k;
    // a new scene sets its own level at once; slider moves are eased
    if (m.scene !== s.scene) {
      m.scene = s.scene;
      m.dim = s.dimmer;
      m.k = s.kelvin;
    }
    m.dim += (s.dimmer - m.dim) * k;
    m.k += (s.kelvin - m.k) * k;

    const live = (id: Shown): Light => {
      if (id === "before" || id === "film") return { gain: 1, tint: [1, 1, 1] };
      const sc = sceneById(id);
      return {
        gain: Math.min(3, Math.pow(Math.max(m.dim, 0) / sc.dimmer, 1.4)),
        tint: wbShift(m.k, sc.kelvin),
      };
    };

    const fm = film.current;
    // the film takes over only while the screen is still dark, so the switch is never seen
    if (fm.ready && !fm.armed && r.on < 0.02 && r.curtain < 0.001) fm.armed = true;

    if (r.curtain < 0.999) {
      if (fm.armed && fm.video) {
        // the opening, scrubbed by scroll: the film plays to its end, then the Morning
        // photo (its last frame) takes over unseen. The playhead eases after the scroll
        // so a flick doesn't jump; each seek lands mid-frame (never on a boundary, where
        // the decoder may show either neighbour) and only when the frame changes.
        const last = fm.frames - 1;
        const target = Math.min(r.curtain / FILM.handoff, 1) * last;
        fm.head += (target - fm.head) * (1 - Math.exp(-dt * 18));
        if (Math.abs(target - fm.head) < 0.05) fm.head = target;
        fm.want = Math.min(last, Math.max(0, Math.round(fm.head)));
        if (fm.want !== fm.frame && !fm.video.seeking) {
          fm.frame = fm.want;
          fm.video.currentTime = (fm.want + 0.5) / FILM.fps;
        }
        Object.assign(x, { a: "film", b: "morning", mix: smooth(FILM.handoff, 0.99, r.curtain), curtain: true, fading: false });
      } else {
        // without the film: the dark bedroom's curtains part into Morning
        Object.assign(x, { a: "before", b: "morning", mix: r.curtain, curtain: true, fading: false });
      }
    } else {
      if (x.curtain) Object.assign(x, { a: "morning", b: "morning", mix: 0, curtain: false, fading: false });
      const target = x.fading ? x.b : x.a;
      if (s.scene !== target && target !== "film" && target !== "before") {
        if (textures.current.has(s.scene)) {
          // past halfway, the photo coming in is the one to fade from
          if (x.fading && x.mix > 0.5) {
            x.a = x.b;
            x.heldA = x.lastB;
          }
          Object.assign(x, { b: s.scene, mix: 0, fading: true });
        } else {
          load(s.scene).catch(() => {});
        }
      }
      if (x.fading) {
        x.mix = Math.min(1, x.mix + dt / FADE);
        if (x.mix >= 1) {
          Object.assign(x, { a: x.b, mix: 0, fading: false });
          if (lean) {
            // phones: drop the scenes no longer on screen (the opening's two stay)
            textures.current.forEach((t, id) => {
              if (id !== "before" && id !== "morning" && id !== x.a) {
                t.dispose();
                textures.current.delete(id);
                loading.current.delete(id);
              }
            });
          }
        }
      }
    }

    const ownA = x.curtain || (x.a === s.scene && !x.fading);
    const lightA = ownA ? live(x.a) : x.heldA;
    if (ownA) x.heldA = lightA;
    const lightB = live(x.b);
    if (x.b === s.scene) x.lastB = lightB;

    const bind = (slot: "A" | "B", id: Shown, light: Light) => {
      const p = photoOf(id);
      u[`u${slot}`].value = (id === "film" ? fm.tex : textures.current.get(id)) ?? blank;
      u[`uDec${slot}`].value = id === "film" ? 1 : 0;
      const f = cropFocus(p.focus, view.current.w, view.current.h);
      u[`uFocus${slot}`].value.set(f[0], 1 - f[1]);
      // corners in the shader's space (y up)
      const [tl, tr, br, bl] = keepCorners(p.keep);
      u[`uKeep${slot}`].value.set(tl[0], 1 - tl[1], tr[0], 1 - tr[1]);
      u[`uKeep${slot}2`].value.set(br[0], 1 - br[1], bl[0], 1 - bl[1]);
      u[`uAmb${slot}`].value = p.ambient;
      u[`uGain${slot}`].value = light.gain;
      u[`uTint${slot}`].value.fromArray(light.tint);
    };
    bind("A", x.a, lightA);
    bind("B", x.b, lightB);

    u.uMix.value = x.curtain ? x.mix : x.fading ? ease(x.mix) : 0;
    // the film needs no curtain wipe: it crossfades into the photo
    u.uCurtain.value = x.curtain && x.a !== "film" ? 1 : 0;
    u.uOn.value = m.power * r.on;

    const kp = 1 - Math.exp(-dt * 3);
    m.sx += (m.tx - m.sx) * kp;
    m.sy += (m.ty - m.sy) * kp;
    u.uShift.value.set(m.sx, m.sy);
    u.uZoom.value = r.zoom;
    u.uView.value.set(view.current.w, view.current.h);
    m.t += dt;
    u.uTime.value = m.t;
  });

  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={roomVertex}
        fragmentShader={roomFragment}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
