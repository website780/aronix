"use client";

import { useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { View } from "@react-three/drei";
import { selectAnyView, useLight } from "@/lib/light-store";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/** Render only while a 3D chapter is on screen — the loop idles otherwise. */
function FrameGate() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const visible = useLight(selectAnyView);
  useEffect(() => {
    setFrameloop(visible ? "always" : "never");
  }, [visible, setFrameloop]);
  return null;
}

/**
 * One persistent, fixed canvas for the whole site. Each 3D chapter renders into
 * it through a drei <View> that tracks its section.
 */
export default function StageCanvas() {
  const [ok] = useState(hasWebGL);
  const visible = useLight(selectAnyView);

  useEffect(() => {
    if (!ok) {
      useLight.getState().setWebgl(false);
      useLight.getState().setReady(true);
    }
  }, [ok]);

  if (!ok) return null;

  return (
    <Canvas
      aria-hidden
      flat
      dpr={[1, 1.75]}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      style={{
        position: "fixed",
        inset: 0,
        width: "calc(100% - var(--sb, 0px))", // keeps its size behind a popup
        zIndex: 0,
        pointerEvents: "none",
        opacity: visible ? 1 : 0,
        transition: "opacity .35s linear",
      }}
    >
      <color attach="background" args={["#0b0a09"]} />
      <FrameGate />
      <View.Port />
    </Canvas>
  );
}
