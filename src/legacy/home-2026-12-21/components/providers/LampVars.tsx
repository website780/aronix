"use client";

import { useEffect } from "react";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { kelvinCss } from "@/legacy/home-2026-12-21/lib/kelvin";

/**
 * The UI is lit by the same lamp as the room: --lamp follows the Kelvin
 * slider and --lamp-on follows the switch and dimmer.
 */
export function LampVars() {
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const s = useLight.getState();
      const on = s.power && s.ignited ? s.dimmer : 0;
      root.style.setProperty("--lamp", kelvinCss(s.kelvin));
      root.style.setProperty("--lamp-on", on.toFixed(3));
      root.dataset.lights = s.power && s.ignited ? "on" : "off";
    };
    apply();
    return useLight.subscribe(apply);
  }, []);
  return null;
}
