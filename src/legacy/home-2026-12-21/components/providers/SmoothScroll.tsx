"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/legacy/home-2026-12-21/lib/gsap";
import { setLenis } from "@/legacy/home-2026-12-21/lib/scroll";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";

/** Lenis on GSAP's ticker, so ScrollTrigger and smooth scroll share one clock. */
export function SmoothScroll() {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // anchors: in-page links (#range, #contact…) glide instead of jumping
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, syncTouch: false, anchors: { duration: 1.6 } });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // hold the page still until the loader has gone
    if (!useLight.getState().introDone) lenis.stop();
    const unsub = useLight.subscribe((s, prev) => {
      if (s.introDone && !prev.introDone) lenis.start();
    });

    return () => {
      unsub();
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
