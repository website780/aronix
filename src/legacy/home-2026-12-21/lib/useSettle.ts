"use client";

import { useEffect, type RefObject } from "react";
import { getLenis } from "@/legacy/home-2026-12-21/lib/scroll";

/**
 * One screen: scroll towards a full-screen section, pause near it, and it glides the
 * last bit so it fills the viewport. It only pulls the way the visitor is already
 * going — leaving is never pulled back — and only where the section is exactly one
 * screen tall (`media`), with a mouse or trackpad; never with reduced motion.
 */
export function useSettle(root: RefObject<HTMLElement | null>, media: string) {
  useEffect(() => {
    const section = root.current;
    // two queries, so `media` may be a list (a comma would split the pointer test off)
    const size = window.matchMedia(media);
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const mq = {
      get matches() {
        return size.matches && mouse.matches;
      },
    };
    if (
      !section ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let raf = 0;
    let timer = 0;
    let off: (() => void) | null = null;
    const attach = () => {
      const lenis = getLenis();
      if (!lenis) {
        raf = requestAnimationFrame(attach); // the smooth scroller mounts alongside
        return;
      }
      let dir = 0;
      const settle = () => {
        if (!mq.matches) return;
        const top = section.getBoundingClientRect().top + window.scrollY;
        const d = lenis.targetScroll - top; // where the scroll is heading, against the section
        const towards = (d < 0 && dir > 0) || (d > 0 && dir < 0);
        if (
          towards &&
          Math.abs(d) > 1 &&
          Math.abs(d) < window.innerHeight * 0.4
        )
          lenis.scrollTo(top, {
            duration: 0.9,
            easing: (t) => 1 - Math.pow(1 - t, 3),
          });
      };
      off = lenis.on("virtual-scroll", ({ deltaY }) => {
        if (deltaY) dir = Math.sign(deltaY);
        window.clearTimeout(timer);
        timer = window.setTimeout(settle, 200);
      });
    };
    attach();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      off?.();
    };
  }, [root, media]);
}
