"use client";

import { View } from "@react-three/drei";
import BuildingScene from "./BuildingScene";

/** The building section's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function BuildingView() {
  return (
    <View id="building-view" className="absolute inset-0">
      <color attach="background" args={["#0b0a09"]} />
      <BuildingScene />
    </View>
  );
}
