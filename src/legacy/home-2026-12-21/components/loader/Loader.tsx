"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { MARK_PATHS } from "@/legacy/home-2026-12-21/components/brand/Logo";

/**
 * The monogram is drawn like a laser line while the counter warms from
 * 1800K to 3000K. It waits for the hero texture, but never longer than 9s.
 */
export function Loader() {
  const ref = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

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
        .fromTo(
          ".ld-word",
          { opacity: 0, letterSpacing: "0.95em" },
          { opacity: 1, letterSpacing: "0.55em", duration: 1.1, ease: "power2.out" },
          "-=0.7",
        );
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
      className="fixed inset-0 z-[100] grid place-items-center bg-oxblood"
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
    >
      <div className="ld-inner flex flex-col items-center">
        <svg
          className="ld-mark h-14 w-14 text-bone"
          viewBox="83.7432 417.5775 231.44 231.44"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth={4}
        >
          {MARK_PATHS.map((p) => (
            <path key={p.d} {...p} pathLength={1} />
          ))}
        </svg>
        <p className="ld-word mt-8 pl-[0.55em] text-[11px] font-medium uppercase tracking-[0.55em] text-bone opacity-0">
          Aronix
        </p>
        <p className="ld-k mt-3 text-[10px] tabular-nums tracking-[0.3em] text-bone/45">1800K</p>
      </div>
    </div>
  );
}
