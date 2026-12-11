"use client";

import { Suspense } from "react";
import { View } from "@react-three/drei";
import RoomLight from "./RoomLight";

/** The hero's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function HeroView() {
  return (
    <View id="hero-view" className="absolute inset-0">
      <Suspense fallback={null}>
        <RoomLight />
      </Suspense>
    </View>
  );
}
