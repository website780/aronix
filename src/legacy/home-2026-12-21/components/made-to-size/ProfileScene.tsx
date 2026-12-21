"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { ProfileRig } from "./profile-rig";

/** Mounts the "Made to size" rig and drives it from the frame loop. */
export default function ProfileScene() {
  const [rig] = useState(() => new ProfileRig());

  useEffect(() => {
    const el = document.getElementById("made-view");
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
      <PerspectiveCamera makeDefault fov={34} near={0.1} far={40} position={[0.35, 1.42, 8]} />
      <primitive object={rig.object} />
    </>
  );
}
