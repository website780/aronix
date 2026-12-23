"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { usePrewarm } from "@/legacy/home-old/lib/usePrewarm";
import { anatomyRuntime } from "@/legacy/home-old/lib/anatomy-runtime";
import { DownlightRig } from "./downlight-rig";

/** after drei's <View>, which draws at priority 1 */
const AFTER_VIEW = 2;

/**
 * Copies the view out of the shared canvas into the stage's own one. The shared
 * canvas sits behind the page, so anything scrolling under a pinned stage would
 * cover the model; the copy is solid and sits above it. Must run in the same
 * frame as the draw: the WebGL buffer is cleared afterwards.
 */
function mirror(source: HTMLCanvasElement) {
  const el = anatomyRuntime.mirrorEl;
  if (!el || !anatomyRuntime.stacked) return;
  const from = source.getBoundingClientRect();
  const to = el.getBoundingClientRect();
  if (!to.width || !from.width || to.bottom <= from.top || to.top >= from.bottom) return;
  const k = source.width / from.width;
  const w = Math.round(to.width * k);
  const h = Math.round(to.height * k);
  if (el.width !== w) el.width = w;
  if (el.height !== h) el.height = h;
  el.getContext("2d", { alpha: true })?.drawImage(source, (to.left - from.left) * k, (to.top - from.top) * k, w, h, 0, 0, w, h);
}

/** Mounts the imperative downlight rig and drives it from the frame loop. */
export default function Downlight() {
  const gl = useThree((s) => s.gl);
  const [rig] = useState(() => new DownlightRig());
  // compile its shaders before the section scrolls in, so its first frame doesn't hitch
  usePrewarm();

  useEffect(() => {
    rig.setEnvironment(gl);
    let alive = true;
    document.fonts?.ready.then(() => alive && rig.drawLabel());

    const el = document.getElementById("anatomy-view");
    let ro: ResizeObserver | null = null;
    if (el) {
      rig.setSize(el.clientWidth, el.clientHeight);
      ro = new ResizeObserver(([entry]) => rig.setSize(entry.contentRect.width, entry.contentRect.height));
      ro.observe(el);
    }
    return () => {
      alive = false;
      ro?.disconnect();
      rig.dispose();
    };
  }, [gl, rig]);

  useFrame((state, delta) => {
    rig.update(Math.min(delta, 0.1), state.camera as THREE.PerspectiveCamera);
  });

  useFrame((state) => mirror(state.gl.domElement), AFTER_VIEW);

  return (
    <>
      <PerspectiveCamera makeDefault fov={28} near={0.1} far={90} position={[0, 0, 10]} />
      <fog attach="fog" args={["#cdcbc7", 6.5, 17]} />
      <primitive object={rig.object} />
    </>
  );
}
