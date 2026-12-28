"use client";

import { useLayoutEffect } from "react";
import { useLight } from "@/lib/light-store";

/**
 * First on every inner page. The homepage's opening is what lets the page
 * scroll, and its hero is what the 3D canvas draws first; here there is
 * neither, so the page starts at once and the canvas rests until a 3D section
 * of this page asks for it.
 */
export function PageStart() {
  useLayoutEffect(() => {
    const s = useLight.getState();
    Object.keys(s.views).forEach((id) => s.setViewVisible(id, false));
    s.setIntroDone(true);
  }, []);
  return null;
}
