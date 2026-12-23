"use client";

import { View } from "@react-three/drei";
import BeamScene from "./BeamScene";

/** Chapter 03's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function BeamView() {
  return (
    <View id="beam-view" className="absolute inset-0">
      <color attach="background" args={["#0b0a09"]} />
      <BeamScene />
    </View>
  );
}
