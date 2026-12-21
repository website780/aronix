"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { BeamRig } from "./beam-rig";

/** Mounts chapter 03's imperative rig and drives it from the frame loop. */
export default function BeamScene() {
  const [rig] = useState(() => new BeamRig());

  useEffect(() => {
    const el = document.getElementById("beam-view");
    let ro: ResizeObserver | null = null;
    if (el) {
      rig.setSize(el.clientWidth, el.clientHeight);
      ro = new ResizeObserver(([entry]) => rig.setSize(entry.contentRect.width, entry.contentRect.height));
      ro.observe(el);
    }
    // paint the artwork off the critical path
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    idle(() => rig.paint());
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
      <PerspectiveCamera makeDefault fov={38} near={0.05} far={60} position={[0, 1.5, 7]} />
      <primitive object={rig.object} />
    </>
  );
}
