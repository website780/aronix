"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { usePrewarm } from "@/lib/usePrewarm";
import { DownlightRig } from "./downlight-rig";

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

  return (
    <>
      <PerspectiveCamera makeDefault fov={28} near={0.1} far={90} position={[0, 0, 10]} />
      <fog attach="fog" args={["#cdcbc7", 6.5, 17]} />
      <primitive object={rig.object} />
    </>
  );
}
