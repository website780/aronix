"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { getLenis, holdPage, releasePage, setLenis } from "@/lib/scroll";
import { useLight } from "@/lib/light-store";

/** a section named in the address (/#about, /landscape#…): straight there, once the page may scroll */
const toHash = () => {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const el = id ? document.getElementById(id) : null;
  if (!el) return;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { immediate: true, force: true });
  else el.scrollIntoView();
};

/**
 * In-page links (#range, #contact…) glide to their section. The address is
 * changed through pushState, which Next.js keeps its page on: an entry made by
 * the browser's own anchor has no page, and Back to it from another page would
 * change the address and nothing else.
 */
const onAnchor = (e: MouseEvent) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
  const id = link?.getAttribute("href")?.slice(1);
  const el = id ? document.getElementById(id) : null;
  if (!el) return;
  e.preventDefault();
  if (window.location.hash !== `#${id}`) window.history.pushState(null, "", `#${id}`);
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { duration: 1.6 });
  else el.scrollIntoView();
  // the keyboard goes on from there, as it does after a plain anchor
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
};

/** Lenis on GSAP's ticker, so ScrollTrigger and smooth scroll share one clock. */
export function SmoothScroll() {
  useEffect(() => {
    // a page that is loaded or reloaded starts at its top; once it is open, the
    // browser may put you back where you were when you press Back
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const opened = () => {
      // from here on the header shows on every page (globals.css hides it until then)
      document.documentElement.dataset.open = "";
      history.scrollRestoration = "auto";
      toHash();
    };
    const leaving = () => (history.scrollRestoration = "manual");
    window.addEventListener("pagehide", leaving);
    document.addEventListener("click", onAnchor);
    const onOpen = (release?: () => void) => {
      if (useLight.getState().introDone) opened();
      return useLight.subscribe((s, prev) => {
        if (!s.introDone || prev.introDone) return;
        release?.();
        opened();
      });
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const unsub = onOpen();
      return () => {
        unsub();
        window.removeEventListener("pagehide", leaving);
        document.removeEventListener("click", onAnchor);
      };
    }

    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, syncTouch: false, stopInertiaOnNavigate: true });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // hold the page still until the loader has gone
    if (!useLight.getState().introDone) holdPage();
    const unsub = onOpen(releasePage);

    return () => {
      unsub();
      window.removeEventListener("pagehide", leaving);
      document.removeEventListener("click", onAnchor);
      releasePage();
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
