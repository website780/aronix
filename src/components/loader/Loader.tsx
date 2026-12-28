"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useLight } from "@/lib/light-store";
import { STACKED_MARK, STACKED_VIEWBOX, STACKED_WORD } from "@/components/brand/Logo";

/**
 * The monogram is drawn like a laser line while the counter warms from
 * 1800K to 3000K. It waits for the hero texture, but never longer than 9s.
 */
export function Loader() {
  const ref = useRef<HTMLDivElement>(null);
  // it opens the site once: coming back from another page, the homepage is simply there
  const [gone, setGone] = useState(() => useLight.getState().introDone);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const kEl = root.querySelector<HTMLElement>(".ld-k");
      const paths = root.querySelectorAll(".ld-mark path");
      const counter = { k: 1800 };
      const paint = () => {
        if (kEl) kEl.textContent = `${Math.round(counter.k / 10) * 10}K`;
      };

      gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1, fillOpacity: 0 });
      gsap
        .timeline()
        .to(paths, { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut", stagger: 0.18 })
        .to(paths, { fillOpacity: 1, duration: 0.6, ease: "power1.out" }, "-=0.25")
        .to(".ld-word", { opacity: 1, duration: 0.9, ease: "power2.out" }, "-=0.5");
      gsap.to(counter, { k: 2900, duration: 1.9, ease: "power1.inOut", onUpdate: paint });

      const minTime = new Promise((r) => setTimeout(r, reduce ? 0 : 2000));
      const ready = new Promise<void>((resolve) => {
        if (useLight.getState().ready) return resolve();
        const unsub = useLight.subscribe((s) => {
          if (s.ready) {
            unsub();
            resolve();
          }
        });
        setTimeout(resolve, 9000);
      });

      Promise.all([minTime, ready, document.fonts?.ready]).then(() => {
        gsap.to(counter, { k: 3000, duration: 0.35, onUpdate: paint });
        gsap
          .timeline({
            onComplete: () => {
              useLight.getState().setIntroDone(true);
              setGone(true);
            },
          })
          .to(".ld-inner", { opacity: 0, y: -14, duration: 0.5, ease: "power2.in" }, 0.35)
          .to(root, { clipPath: "inset(0% 0% 100% 0%)", duration: reduce ? 0.01 : 1.05, ease: "expo.inOut" }, 0.65);
      });
    },
    { scope: ref },
  );

  if (gone) return null;

  return (
    <div
      ref={ref}
      aria-hidden
      className="fixed inset-0 z-[100] grid place-items-center bg-maroon pr-[var(--sb,0px)]"
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
    >
      <div className="ld-inner flex flex-col items-center">
        <svg className="h-auto w-[132px] text-limestone" viewBox={STACKED_VIEWBOX} fill="currentColor">
          <g className="ld-mark" stroke="currentColor" strokeWidth={5}>
            {STACKED_MARK.map((p) => (
              <path key={p.d} {...p} pathLength={1} />
            ))}
          </g>
          <g className="ld-word opacity-0">
            {STACKED_WORD.map((p) => (
              <path key={p.d} {...p} fillRule="evenodd" />
            ))}
          </g>
        </svg>
        <p className="ld-k mt-9 text-[13px] tabular-nums tracking-[0.14em] text-limestone/70">1800K</p>
      </div>
    </div>
  );
}
