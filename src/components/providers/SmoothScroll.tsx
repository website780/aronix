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
    // loaded or reloaded, the homepage opens at its top, under its loader. An inner
    // page has none, and is left to the browser: a reload or Back keeps your place,
    // and so does a slow connection, where you may have scrolled before this runs.
    // (the address, not introDone: this runs before the page itself is ready)
    const atHome = () => window.location.pathname === "/";
    const home = atHome();
    if (home) {
      history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
    }
    // once the page is open, Back may put you where you were. Set through
    // ScrollTrigger, which writes the value it knows back at every refresh
    const remember = () => ScrollTrigger.clearScrollMemory("auto");
    const opened = () => {
      // from here on the header shows on every page (globals.css hides it until then)
      document.documentElement.dataset.open = "";
      remember();
      // an inner page that is not at its top: the browser went to the section by
      // itself, and you may have scrolled on from it
      if (home || window.scrollY === 0) toHash();
    };
    const leaving = () => {
      if (atHome()) history.scrollRestoration = "manual";
    };
    // back from another site, to the page as it was left
    const returning = (e: PageTransitionEvent) => {
      if (e.persisted) remember();
    };
    window.addEventListener("pagehide", leaving);
    window.addEventListener("pageshow", returning);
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
        window.removeEventListener("pageshow", returning);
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
      window.removeEventListener("pageshow", returning);
      document.removeEventListener("click", onAnchor);
      releasePage();
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
