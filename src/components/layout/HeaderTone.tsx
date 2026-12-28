"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "@/lib/gsap";

/** Scrolled past this, the bar slims down and may hide. */
const TOP = 80;
/** Ignore scroll movements smaller than this, so the bar doesn't flicker. */
const STEP = 8;
/** After a navigation Next.js keeps the last page in the document, hidden: only the page on show counts. */
const onShow = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => el.getClientRects().length > 0);
/** Where a section counts as "under" the header: half the slim bar's height. */
const LINE = "32px";

/**
 * Everything the header does as the page scrolls:
 * - slims down once you leave the top, slides away while you scroll down and
 *   comes back as soon as you scroll up (or tab into it);
 * - turns light while a paper or white section sits under it, and back to
 *   night over the dark sections; past the hero the night header gets a dark
 *   glass backing.
 * Mounted after the page, so every section's own triggers exist before these
 * measure; it starts over on every page.
 */
export function HeaderTone() {
  const path = usePathname();
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;

    // ---- hide on the way down, show on the way up
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle("is-compact", y > TOP);
      if (y <= TOP) {
        header.classList.remove("is-hidden");
        last = y;
        return;
      }
      const moved = y - last;
      if (Math.abs(moved) < STEP) return;
      if (moved > 0 && !header.contains(document.activeElement)) header.classList.add("is-hidden");
      else if (moved < 0) header.classList.remove("is-hidden");
      last = y;
    };
    const show = () => header.classList.remove("is-hidden");
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", show);

    // ---- light over paper and white, dark glass past the hero
    const under = new Set<Element>();
    const triggers = onShow("main .surface-paper, main .surface-white").map((el) =>
      ScrollTrigger.create({
        trigger: el,
        start: `top ${LINE}`,
        end: `bottom ${LINE}`,
        onToggle: (self) => {
          if (self.isActive) under.add(el);
          else under.delete(el);
          header.classList.toggle("is-light", under.size > 0);
        },
      }),
    );
    // ---- oxblood glass over the brand sections (the enquiry and the footer)
    const onBrand = new Set<Element>();
    onShow(".surface-brand").forEach((el) =>
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: `top ${LINE}`,
          end: `bottom ${LINE}`,
          onToggle: (self) => {
            if (self.isActive) onBrand.add(el);
            else onBrand.delete(el);
            header.classList.toggle("is-brand", onBrand.size > 0);
          },
        }),
      ),
    );
    const hero = onShow("main > .hero, main > .pg-hero")[0];
    if (hero)
      triggers.push(
        ScrollTrigger.create({
          trigger: hero,
          start: `bottom ${LINE}`,
          onEnter: () => header.classList.add("is-solid"),
          onLeaveBack: () => header.classList.remove("is-solid"),
        }),
      );
    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener("scroll", onScroll);
      header.removeEventListener("focusin", show);
      triggers.forEach((t) => t.kill());
      header.classList.remove("is-light", "is-brand", "is-solid", "is-hidden", "is-compact");
    };
  }, [path]);
  return null;
}
