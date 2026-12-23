"use client";

import { View } from "@react-three/drei";
import TrackScene from "./TrackScene";

/** Chapter 05's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function TrackView() {
  return (
    <View id="track-view" className="absolute inset-0">
      <color attach="background" args={["#0b0a09"]} />
      <TrackScene />
    </View>
  );
}
