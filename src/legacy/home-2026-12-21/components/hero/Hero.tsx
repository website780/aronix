"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { HERO_TIMELINE as T, ROOM } from "@/legacy/home-2026-12-21/content/room";
import { heroApi, heroRuntime } from "@/legacy/home-2026-12-21/lib/hero-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { scrollToY } from "@/legacy/home-2026-12-21/lib/scroll";
import { HeroView } from "@/legacy/home-2026-12-21/components/canvas/Stage";
import { LightSwitch } from "@/legacy/home-2026-12-21/components/ui/LightSwitch";
import { ControlDock } from "@/legacy/home-2026-12-21/components/ui/ControlDock";
import { FixtureTags } from "./FixtureTags";

/**
 * Chapter 01 — "Lights on".
 * A pinned (sticky) stage. Scroll draws the linear profile, ignites the
 * downlights back to front, names the fittings, then hands the room to the
 * visitor. After the opening line the room carries it without words.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const webgl = useLight((s) => s.webgl);

  // ---- scroll timeline ---------------------------------------------------
  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("hero", self.isActive),
      });

      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          if (ctx.conditions?.reduce) {
            Object.assign(heroRuntime, { draw: 1, d0: 1, d1: 1, d2: 1, d3: 1, d4: 1, d5: 1, zoom: 1 });
            useLight.getState().setIgnited(true);
            gsap.set(".h-intro, .h-switch", { autoAlpha: 0 });
            gsap.set(".h-dock", { autoAlpha: 1 });
            heroApi.goLit = () => useLight.getState().setPower(true);
            return;
          }

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.6,
              onUpdate: (self) => {
                const lit = self.progress >= T.litAt;
                if (lit !== useLight.getState().ignited) useLight.getState().setIgnited(lit);
              },
            },
          });

          // an empty tween pins the timeline length to exactly 1
          tl.to({}, { duration: 1 }, 0);

          tl.to(heroRuntime, { zoom: 1, duration: T.zoom[1] - T.zoom[0], ease: "power1.out" }, T.zoom[0]);
          tl.fromTo(".h-intro", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -18, duration: 0.06, immediateRender: false }, T.hintOut);
          tl.fromTo(".h-hint", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.04, immediateRender: false }, T.hintOut);

          // the profile draws itself, then the downlights come on in pairs
          tl.to(heroRuntime, { draw: 1, duration: T.linearDraw[1] - T.linearDraw[0], ease: "power1.inOut" }, T.linearDraw[0]);
          for (const step of T.ignite) {
            const props: Record<string, number> = {};
            for (const i of step.ids) props[`d${i}`] = 1;
            tl.to(heroRuntime, { ...props, duration: T.igniteDur, ease: "power2.out" }, step.at);
          }
          tl.fromTo(".h-switch", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 24, duration: 0.05, immediateRender: false }, T.linearDraw[0] + 0.05);

          // the lit room holds on its own, then the product callouts
          tl.fromTo(".tag", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04, stagger: 0.012 }, T.tags[0]);
          tl.to(".tag", { autoAlpha: 0, duration: 0.04 }, T.tags[1]);

          // the visitor takes control
          tl.fromTo(".h-dock", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: "power3.out" }, T.dock);

          heroApi.goLit = () => {
            const st = tl.scrollTrigger;
            if (!st) return;
            scrollToY(st.start + (st.end - st.start) * (T.litAt + 0.04), 2.8);
          };
          return () => {
            heroApi.goLit = null;
          };
        },
      );
    },
    { scope: root },
  );

  // ---- intro after the loader --------------------------------------------
  useEffect(() => {
    const play = () => {
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".h-intro-in .ln > span"), { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.4, stagger: 0.1, ease: "expo.out", delay: 0.15 });
      gsap.fromTo(q(".h-switch-in, .h-hint-in"), { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.12, ease: "expo.out", delay: 0.55 });
      gsap.fromTo(".site-header", { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out", delay: 0.4 });
    };
    if (useLight.getState().introDone) {
      play();
      return;
    }
    return useLight.subscribe((s, prev) => {
      if (s.introDone && !prev.introDone) play();
    });
  }, []);

  return (
    <section ref={root} id="lights-on" aria-label="Lights on" className="hero relative">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {webgl ? (
          <HeroView />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ROOM.src.sm} alt="" className="hero-fallback absolute inset-0 h-full w-full object-cover" />
        )}

        <div className="hero-shade pointer-events-none absolute inset-0" aria-hidden />

        <FixtureTags />

        {/* the page's heading, for screen readers and search; the hero shows no words once the room is lit */}
        <h1 className="sr-only">Aronix: architectural LED luminaires, designed and made in Mumbai</h1>

        {/* copy */}
        <div className="copy-stack absolute inset-x-5 top-[15svh] md:inset-x-auto md:bottom-[12svh] md:left-24 md:top-auto md:max-w-[min(56vw,820px)]">
          <div className="h-intro">
            <p className="h-intro-in display text-[clamp(1.9rem,4.4vw,4.1rem)] text-bone/90">
              <span className="ln"><span>Light is not what we see.</span></span>
              <span className="ln"><span>It is what we feel before we understand.</span></span>
            </p>
          </div>
        </div>

        {/* the switch */}
        <div className="h-switch absolute bottom-[12svh] right-1/2 translate-x-1/2 md:right-[8vw] md:translate-x-0">
          <div className="h-switch-in pre flex flex-col items-center gap-5">
            <LightSwitch size="lg" label="Turn on the light" />
            <p className="text-[11px] uppercase tracking-[0.32em] text-bone/70">Turn on the light</p>
          </div>
        </div>

        <div className="h-hint pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2" aria-hidden>
          <div className="h-hint-in pre flex flex-col items-center gap-3">
            <span className="text-[10px] uppercase tracking-[0.32em] text-bone/45">or scroll</span>
            <span className="scroll-line" />
          </div>
        </div>

        {/* Smart Control */}
        <div className="h-dock pre absolute inset-x-4 bottom-4 md:inset-x-auto md:bottom-[9svh] md:right-[5vw] md:w-[400px]">
          <ControlDock />
        </div>
      </div>
    </section>
  );
}
