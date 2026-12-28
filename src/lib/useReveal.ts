"use client";

import type { RefObject } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The business sections' entrance, once, when the section is 30% into view
 * (or at `start`):
 * heading lines (`.ln > span`) rise out of their masks, then `[data-reveal]`
 * items fade up in order. `[data-batch]` items (cards, rows) come in as each
 * scrolls into view. All of them start hidden with `.pre` (the heading spans
 * via `.ln`), and reduced motion just shows them.
 */
export function useReveal(root: RefObject<HTMLElement | null>, start = "top 70%") {
  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const lines = section.querySelectorAll(".ln > span");
      const items = section.querySelectorAll("[data-reveal]");
      const rows = section.querySelectorAll("[data-batch]");
      if (still()) {
        gsap.set(lines, { yPercent: 0, y: 0 });
        gsap.set([...items, ...rows], { autoAlpha: 1 });
        return;
      }
      ScrollTrigger.create({
        trigger: section,
        start,
        once: true,
        onEnter: () => {
          if (lines.length) gsap.fromTo(lines, { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: "expo.out" });
          if (items.length)
            gsap.fromTo(items, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out", delay: 0.2 });
        },
      });
      if (rows.length)
        ScrollTrigger.batch(rows, {
          start: "top 92%",
          once: true,
          onEnter: (batch) => gsap.fromTo(batch, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out" }),
        });
    },
    { scope: root },
  );
}
