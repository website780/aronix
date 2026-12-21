"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { BuildingRig } from "./building-rig";

/** Mounts the building section's imperative rig and drives it from the frame loop. */
export default function BuildingScene() {
  const [rig] = useState(() => new BuildingRig());

  useEffect(() => {
    const el = document.getElementById("building-view");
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
    rig.update(Math.min(delta, 0.1), state.camera as THREE.PerspectiveCamera, useLight.getState(), state.gl.getPixelRatio());
  });

  return (
    <>
      <PerspectiveCamera makeDefault fov={24} near={1} far={400} position={[24, 16, 90]} />
      <primitive object={rig.object} />
    </>
  );
}
