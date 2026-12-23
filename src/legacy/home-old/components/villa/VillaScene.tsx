"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useLight } from "@/legacy/home-old/lib/light-store";
import { usePrewarm } from "@/legacy/home-old/lib/usePrewarm";
import { VillaRig } from "./villa-rig";

/** Mounts chapter 06's imperative rig and drives it from the frame loop. */
export default function VillaScene() {
  const [rig] = useState(() => new VillaRig());
  // compile its shaders before the section scrolls in, so its first frame doesn't hitch
  usePrewarm();

  useEffect(() => {
    const el = document.getElementById("villa-view");
    let ro: ResizeObserver | null = null;
    if (el) {
      rig.setSize(el.clientWidth, el.clientHeight);
      ro = new ResizeObserver(([entry]) => rig.setSize(entry.contentRect.width, entry.contentRect.height));
      ro.observe(el);
    }
    return () => {
      ro?.disconnect();
      rig.dispose();
    };
  }, [rig]);

  useFrame((state, delta) => {
    rig.update(Math.min(delta, 0.1), state.camera as THREE.PerspectiveCamera, useLight.getState());
  });

  return (
    <>
      <PerspectiveCamera makeDefault fov={40} near={0.1} far={600} position={[0, 1.7, 21.5]} />
      <primitive object={rig.object} />
    </>
  );
}
