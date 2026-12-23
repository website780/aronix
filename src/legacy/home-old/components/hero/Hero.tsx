"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-old/lib/gsap";
import { HERO_TIMELINE as T, sceneById } from "@/legacy/home-old/content/room";
import { heroApi, heroRuntime } from "@/legacy/home-old/lib/hero-runtime";
import { useLight } from "@/legacy/home-old/lib/light-store";
import { evenThrough, scrollToY } from "@/legacy/home-old/lib/scroll";
import { HeroView } from "@/legacy/home-old/components/canvas/Stage";
import { LightSwitch } from "@/legacy/home-old/components/ui/LightSwitch";
import { ControlDock } from "@/legacy/home-old/components/ui/ControlDock";
import { SceneHotspots } from "./SceneHotspots";

/**
 * "Lights on". A sticky stage over the Smart Control scenes, one photograph
 * each. It opens on Morning's dark bedroom: scroll (or the switch) brings its
 * light up and plays the film of her morning (she taps the panel, the lights
 * come up, the curtains open) into the bright Morning photo, Morning names its
 * two fittings, then the panel hands the room to the visitor: each scene
 * fades in its own photo, and the dimmer and Kelvin sliders relight it.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const webgl = useLight((s) => s.webgl);
  const scene = useLight((s) => s.scene);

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
            Object.assign(heroRuntime, { on: 1, curtain: 1, zoom: 1 });
            useLight.getState().setIgnited(true);
            gsap.set(".h-intro, .h-switch", { autoAlpha: 0 });
            gsap.set(".h-dock, .hs-layer", { autoAlpha: 1 });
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
                const s = useLight.getState();
                const lit = self.progress >= T.litAt;
                if (lit !== s.ignited) s.setIgnited(lit);
                // back above the panel, the story is Morning again
                if (self.progress < T.dock - 0.02 && s.scene !== "morning") s.applyScene("morning");
              },
            },
          });

          // an empty tween pins the timeline length to exactly 1
          tl.to({}, { duration: 1 }, 0);

          tl.to(heroRuntime, { zoom: 1, duration: T.zoom[1] - T.zoom[0], ease: "power1.out" }, T.zoom[0]);
          tl.fromTo(".h-intro", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -18, duration: 0.06, immediateRender: false }, T.hintOut);
          tl.fromTo(".h-hint", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.04, immediateRender: false }, T.hintOut);

          // the bedroom's light comes up, then the curtains part into Morning
          tl.to(heroRuntime, { on: 1, duration: T.on[1] - T.on[0], ease: "power1.inOut" }, T.on[0]);
          tl.fromTo(".h-switch", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 24, duration: 0.05, immediateRender: false }, T.on[0] + 0.05);
          // linear: the film keeps its own pace, so each bit of scroll moves it the same amount
          tl.to(heroRuntime, { curtain: 1, duration: T.curtain[1] - T.curtain[0], ease: "none" }, T.curtain[0]);

          // Morning's fittings show their points (labels on hover or tap)
          tl.fromTo(".hs-layer", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, T.tags);

          // the visitor takes control
          tl.fromTo(".h-dock", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: "power3.out" }, T.dock);

          heroApi.goLit = () => {
            const st = tl.scrollTrigger;
            if (!st) return;
            // land on Morning with its fittings' points and the Smart Control panel in
            const at = (p: number) => st.start + (st.end - st.start) * p;
            const end = at(T.dock + 0.1);
            const from = at(T.curtain[0]);
            const to = at(T.curtain[1]);
            if (window.scrollY > from - 4) {
              scrollToY(end, 1.6);
              return;
            }
            // the light comes up, the film plays at about its own pace, the panel settles in
            const { duration, easing } = evenThrough(window.scrollY, from, to, end, [1.8, 4.6, 1.4]);
            scrollToY(end, duration, easing);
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
          <img
            src={`${sceneById(scene).photo}-1280.webp`}
            alt=""
            className="hero-fallback absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: `${sceneById(scene).focus[0] * 100}% 50%` }}
          />
        )}

        <div className="hero-shade pointer-events-none absolute inset-0" aria-hidden />

        <SceneHotspots />

        {/* the page's heading, for screen readers and search; the hero shows no words once the room is lit */}
        <h1 className="sr-only">Aronix: architectural LED luminaires, designed and made in Mumbai</h1>

        {/* copy */}
        <div className="copy-stack absolute inset-x-5 top-[15svh] md:inset-x-auto md:bottom-[12svh] md:left-24 md:top-auto md:max-w-[min(56vw,820px)]">
          <div className="h-intro">
            <p className="h-intro-in display !font-thin text-[length:var(--t-display)] text-white/90">
              <span className="ln"><span>Light is not what we see.</span></span>
              <span className="ln"><span>It is what we feel before we understand.</span></span>
            </p>
          </div>
        </div>

        {/* the switch */}
        <div className="h-switch absolute bottom-[12svh] right-1/2 translate-x-1/2 md:right-[8vw] md:translate-x-0">
          <div className="h-switch-in pre flex flex-col items-center gap-5">
            <LightSwitch size="lg" label="Turn on the light" />
            <p className="text-[13px] uppercase tracking-[0.14em] text-white/70">Turn on the light</p>
          </div>
        </div>

        <div className="h-hint pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2" aria-hidden>
          <div className="h-hint-in pre flex flex-col items-center gap-3">
            <span className="text-[13px] uppercase tracking-[0.14em] text-white/45">or scroll</span>
            <span className="scroll-line" />
          </div>
        </div>

        {/* Smart Control */}
        <div className="h-dock pre absolute inset-x-3 bottom-3 md:inset-x-0 md:bottom-6 md:mx-auto md:w-[min(680px,calc(100%-3rem))] lg:inset-x-auto lg:bottom-[8svh] lg:left-[4vw] lg:mx-0 lg:w-[380px]">
          <ControlDock />
        </div>
      </div>
    </section>
  );
}
