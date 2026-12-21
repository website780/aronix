"use client";

import { View } from "@react-three/drei";
import VillaScene from "./VillaScene";

/** Chapter 06's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function VillaView() {
  // 2 px past its section on every side: the view is drawn in whole pixels, and a
  // section that ends on a half pixel would otherwise show a hairline of the canvas
  return (
    <View id="villa-view" className="absolute -inset-[2px]">
      <color attach="background" args={["#0b0a09"]} />
      <VillaScene />
    </View>
  );
}
