"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { DONUT_SIZES, DONUT_START, SHAPES, type ShapeId } from "@/legacy/home-2026-12-21/content/made-to-size";
import { madeRuntime as rt } from "@/legacy/home-2026-12-21/lib/made-to-size-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { ProfileView } from "@/legacy/home-2026-12-21/components/canvas/Stage";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/**
 * Made to size (dark, 3D, not pinned): Aronix's customised profile lights,
 * shown hanging in a meeting room at night. Pick a formation and, for the
 * Donut ring, a catalogue diameter; the fitting resizes in the room and the
 * light on the table, floor and walls follows it.
 */
export function MadeToSize() {
  const root = useRef<HTMLElement>(null);
  const webgl = useLight((s) => s.webgl);
  const [shape, setShape] = useState<ShapeId>("ring");
  const [size, setSize] = useState(DONUT_START);

  useEffect(() => {
    rt.shape = shape;
  }, [shape]);
  useEffect(() => {
    rt.diameter = DONUT_SIZES[size][0];
  }, [size]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("made", self.isActive),
      });

      if (reducedMotion()) {
        rt.on = 1;
        gsap.set(".mts-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".mts-reveal", { autoAlpha: 1 });
        return () => {
          rt.on = 0;
        };
      }

      // plays once on arrival, on its own clock; scrolling is never held
      ScrollTrigger.create({
        trigger: section,
        start: "top 60%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".mts-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".mts-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.3 });
          const o = { v: 0 };
          gsap.to(o, {
            v: 1,
            duration: 1.8,
            delay: 0.5,
            ease: "power2.inOut",
            onUpdate: () => {
              rt.on = o.v;
            },
          });
        },
      });

      return () => {
        rt.on = 0;
      };
    },
    { scope: root },
  );

  // the pointer only leans the camera a little
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    rt.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    rt.pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    rt.pointer.inside = true;
  };
  const onPointerLeave = () => {
    rt.pointer.inside = false;
  };

  const current = SHAPES.find((s) => s.id === shape) ?? SHAPES[2];
  const [dia, watts] = DONUT_SIZES[size];
  const last = DONUT_SIZES.length - 1;

  return (
    <section ref={root} id="made-to-size" aria-labelledby="mts-title" className="mts">
      <div className="mts-stage">
        {webgl ? <ProfileView /> : null}
        {webgl ? <div className="mts-hit" onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} aria-hidden /> : null}
      </div>

      <div className="mts-copy">
        <div className="mts-intro">
          <h2 id="mts-title" className="display mts-title">
            <span className="ln"><span>Made to size,</span></span>
            <span className="ln"><span className="text-bone/55">for the room.</span></span>
          </h2>
          <p className="mts-reveal pre mts-lede">
            Customised profile lights in aluminium extrusion: rectangles, curves, rings and honeycomb clusters,
            recessed or suspended.
          </p>
        </div>

        <div className="mts-reveal pre mts-controls">
          <div className="mts-shapes" role="radiogroup" aria-label="Formation">
            {SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={s.id === shape}
                className="mts-shape"
                onClick={() => setShape(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          {shape === "ring" ? (
            <div className="mts-size">
              <div className="mts-size__head">
                <label htmlFor="mts-dia">Diameter</label>
                <output htmlFor="mts-dia">
                  Ø {dia} mm <span>·</span> {watts} W
                </output>
              </div>
              <div className="mts-range" style={{ "--p": size / last } as CSSProperties}>
                <input
                  id="mts-dia"
                  type="range"
                  min={0}
                  max={last}
                  step={1}
                  value={size}
                  aria-valuetext={`${dia} millimetres, ${watts} watts`}
                  onChange={(e) => setSize(Number(e.target.value))}
                />
                <div className="mts-ticks" aria-hidden>
                  {DONUT_SIZES.map(([d], i) => (
                    <span key={d} className={i <= size ? "is-on" : undefined} />
                  ))}
                </div>
              </div>
              <div className="mts-size__ends" aria-hidden>
                <span>300</span>
                <span>2400 mm</span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mts-reveal pre mts-card" aria-live="polite">
          <p className="mts-card__name">{current.product}</p>
          <p className="mts-card__line">{current.line}</p>
          <p className="mts-card__keys">{current.keys.join(" · ")}</p>
          <div className="mts-card__links">
            <a href={`/datasheets/${current.datasheet}.pdf`} className="link-arrow" target="_blank" rel="noopener">
              Datasheet
              <Arrow />
            </a>
            <span className="mts-card__pages">
              Indoor catalogue, {current.pages.includes("–") ? "pp." : "p."} {current.pages}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
