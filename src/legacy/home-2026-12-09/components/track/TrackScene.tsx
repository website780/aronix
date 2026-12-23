"use client";

import { useEffect, useState } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { useLight } from "@/legacy/home-2026-12-09/lib/light-store";
import { TrackRig } from "./track-rig";

/** Mounts chapter 05's imperative rig and drives it from the frame loop. */
export default function TrackScene() {
  const [rig] = useState(() => new TrackRig());

  useEffect(() => {
    const el = document.getElementById("track-view");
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
      <PerspectiveCamera makeDefault fov={52} near={0.03} far={60} position={[0, 1.25, 7]} />
      <primitive object={rig.object} />
    </>
  );
}
