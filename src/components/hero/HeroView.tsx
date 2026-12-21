"use client";

import { Suspense } from "react";
import { View } from "@react-three/drei";
import RoomLight from "./RoomLight";

/** The hero's slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function HeroView() {
  // 2 px past its section on every side: the view is drawn in whole pixels, and a
  // section that ends on a half pixel would otherwise show a hairline of the canvas
  return (
    <View id="hero-view" className="absolute -inset-[2px]">
      <Suspense fallback={null}>
        <RoomLight />
      </Suspense>
    </View>
  );
}
