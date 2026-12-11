"use client";

import { View } from "@react-three/drei";
import ProfileScene from "./ProfileScene";

/** The "Made to size" slot in the shared canvas. Loaded client-side with the 3D chunk. */
export default function ProfileView() {
  return (
    <View id="made-view" className="absolute inset-0">
      <color attach="background" args={["#0b0a09"]} />
      <ProfileScene />
    </View>
  );
}
