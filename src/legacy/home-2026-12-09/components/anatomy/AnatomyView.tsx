"use client";

import { View } from "@react-three/drei";
import Downlight from "./Downlight";

/** Chapter 02's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function AnatomyView() {
  return (
    <View id="anatomy-view" className="absolute inset-0">
      <color attach="background" args={["#0b0a09"]} />
      <Downlight />
    </View>
  );
}
