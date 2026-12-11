"use client";

import { View } from "@react-three/drei";
import VillaScene from "./VillaScene";

/** Chapter 06's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function VillaView() {
  return (
    <View id="villa-view" className="absolute inset-0">
      <color attach="background" args={["#0b0a09"]} />
      <VillaScene />
    </View>
  );
}
