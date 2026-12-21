"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { ROOM } from "@/legacy/home-2026-12-21/content/room";
import { heroRuntime } from "@/legacy/home-2026-12-21/lib/hero-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { kelvinTint, kelvinToLinear } from "@/legacy/home-2026-12-21/lib/kelvin";
import { roomFragment, roomVertex } from "./room-shader";

const flip = ([u, v]: readonly [number, number]) => new THREE.Vector2(u, 1 - v);

/** Full-screen quad that relights the hero room. Lives inside <View id="hero-view">. */
export default function RoomLight() {
  const src = useMemo(() => {
    if (typeof window === "undefined") return ROOM.src.sm;
    const px = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
    return px > 1500 ? ROOM.src.lg : ROOM.src.sm;
  }, []);

  const tex = useTexture(src, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
  });

  useEffect(() => {
    useLight.getState().setReady(true);
  }, [tex]);

  const material = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTex: { value: tex },
      uView: { value: new THREE.Vector2(1, 1) },
      uTexAspect: { value: ROOM.aspect },
      uFocus: { value: flip(ROOM.focus) },
      uZoom: { value: heroRuntime.zoom },
      uShift: { value: new THREE.Vector2() },
      uDown: { value: [0, 0, 0, 0, 0, 0] },
      uTrim: { value: ROOM.downlights.map((d) => flip(d.trim)) },
      uPool: {
        value: ROOM.downlights.map(
          (d) => new THREE.Vector4(d.pool[0], 1 - d.pool[1], d.pool[2], d.pool[3]),
        ),
      },
      // the shader takes up to two runs; unused slots are padded
      uPath: {
        value: Array.from({ length: 8 }, (_, i) => {
          const pt = ROOM.linear.paths[Math.floor(i / 4)]?.[i % 4];
          return pt ? flip(pt) : new THREE.Vector2(-9, -9);
        }),
      },
      uRuns: { value: Math.min(ROOM.linear.paths.length, 2) },
      uLinear: { value: 0 },
      uDraw: { value: 0 },
      uFill: { value: 0 },
      uTint: { value: new THREE.Vector3(1, 1, 1) },
      uGlow: { value: new THREE.Vector3(1, 0.85, 0.7) },
      uWin: {
        value: ROOM.windows.map(([x0, y0, x1, y1]) => new THREE.Vector4(x0, 1 - y1, x1, 1 - y0)),
      },
      uTime: { value: 0 },
      uGain: { value: 1.7 },
      uBounce: { value: ROOM.bounce },
    }),
    [tex],
  );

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
  const sm = useRef({ master: 0, dim: 0.74, k: 3000, linear: 1, left: 1, right: 1, sx: 0, sy: 0, tx: 0, ty: 0, t: 0 });
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      sm.current.tx = (e.clientX / window.innerWidth - 0.5) * 0.012;
      sm.current.ty = -(e.clientY / window.innerHeight - 0.5) * 0.008;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    if (!material.current) return;
    const u = material.current.uniforms;
    const dt = Math.min(delta, 0.1);
    const s = useLight.getState();
    const r = heroRuntime;
    const m = sm.current;
    const k = 1 - Math.exp(-dt * 5.5);

    m.master += ((s.power ? 1 : 0) - m.master) * k;
    m.dim += (s.dimmer * s.dimmer - m.dim) * k; // perceptual dimming curve
    m.k += (s.kelvin - m.k) * k;
    m.linear += (s.groups.linear - m.linear) * k;
    m.left += (s.groups.left - m.left) * k;
    m.right += (s.groups.right - m.right) * k;

    const base = m.master * m.dim;
    const ign = [r.d0, r.d1, r.d2, r.d3, r.d4, r.d5];
    const down = u.uDown.value;
    let sum = 0;
    for (let i = 0; i < 6; i++) {
      const g = ROOM.downlights[i].group === "left" ? m.left : m.right;
      down[i] = ign[i] * g * base;
      sum += down[i];
    }
    const lin = m.linear * base;
    u.uLinear.value = lin;
    u.uDraw.value = r.draw;
    u.uFill.value = (sum + lin * r.draw * 1.6) / 7.6;

    u.uTint.value.fromArray(kelvinTint(m.k));
    const g = kelvinToLinear(m.k);
    u.uGlow.value.set(g[0], g[1], g[2]);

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
