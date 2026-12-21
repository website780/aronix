"use client";

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-21/lib/gsap";
import { SPACES, family, shortName } from "@/legacy/home-2026-12-21/content/building";
import { buildingRuntime as rt } from "@/legacy/home-2026-12-21/lib/building-runtime";
import { useLight } from "@/legacy/home-2026-12-21/lib/light-store";
import { BuildingView } from "@/legacy/home-2026-12-21/components/canvas/Stage";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

/**
 * The building in section (dark, 3D, not pinned): an illustrative hotel cut
 * through and lit only with the range. It switches on space by space as it
 * arrives; hover or tap a space (in the drawing or the list) and the rest
 * dims, so you see what lights it and which families those are.
 */
export function Building() {
  const root = useRef<HTMLElement>(null);
  const hit = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);

  const webgl = useLight((s) => s.webgl);
  /** what the 3D reports (list hover, stage hover or the pinned space) */
  const [active, setActive] = useState(-1);
  const [pinned, setPinned] = useState(-1);
  /** list hover, for when there is no 3D to report it */
  const [listHover, setListHover] = useState(-1);

  useEffect(() => {
    rt.labelEls = labels.current;
    rt.cursorEl = hit.current;
    rt.onActive = setActive;
    rt.onTap = (i) => setPinned((p) => (i < 0 || p === i ? -1 : i));
    return () => {
      rt.onActive = null;
      rt.onTap = null;
      rt.cursorEl = null;
    };
  }, []);
  useEffect(() => {
    rt.pinned = pinned;
  }, [pinned]);
  useEffect(() => {
    rt.listHover = listHover;
  }, [listHover]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("building", self.isActive),
      });

      if (reducedMotion()) {
        rt.on.fill(1);
        gsap.set(".bd-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".bd-reveal", { autoAlpha: 1 });
        return () => rt.on.fill(0);
      }

      // plays once on arrival, on its own clock; scrolling is never held
      ScrollTrigger.create({
        trigger: section,
        start: "top 60%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".bd-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".bd-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.3 });
          // from the gate to the roof, one space at a time
          rt.on.forEach((_, i) => {
            const o = { v: 0 };
            gsap.to(o, {
              v: 1,
              duration: 0.9,
              delay: 0.35 + i * 0.24,
              ease: "power2.out",
              onUpdate: () => {
                rt.on[i] = o.v;
              },
            });
          });
        },
      });

      return () => {
        rt.on.fill(0);
        rt.pinned = -1;
        rt.listHover = -1;
      };
    },
    { scope: root },
  );

  // pointer over the stage: hover picking in the frame loop, tap to pin
  const down = useRef<{ x: number; y: number } | null>(null);
  const toNdc = (e: PointerEvent<HTMLDivElement>) => {
    // measured against the whole stage (the 3D view), not the pointer layer, which
    // leaves the copy column out on desktop
    const r = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect();
    const p = rt.pointer;
    p.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    p.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    p.inside = true;
    p.touch = e.pointerType !== "mouse";
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    toNdc(e);
    down.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") toNdc(e);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = down.current;
    down.current = null;
    // a tap, not a scroll: the frame loop picks the space under it
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) rt.tap = true;
    else if (e.pointerType !== "mouse") rt.pointer.inside = false;
  };
  const onPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") rt.pointer.inside = false;
  };
  const onPointerCancel = () => {
    down.current = null;
    rt.pointer.inside = false;
  };

  // the list: mouse hover and keyboard focus preview a space, a click pins it
  const preview = (i: number) => setListHover(i);
  const listEnter = (i: number) => (e: PointerEvent) => {
    if (e.pointerType === "mouse") preview(i);
  };
  const listLeave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") preview(-1);
  };
  const listFocus = (i: number) => (e: FocusEvent<HTMLButtonElement>) => {
    if (e.currentTarget.matches(":focus-visible")) preview(i);
  };

  const shown = webgl ? active : listHover >= 0 ? listHover : pinned;
  const space = shown >= 0 ? SPACES[shown] : null;

  return (
    <section ref={root} id="building" aria-labelledby="building-title" className="building">
      {/* 3D stage */}
      <div className="bd-stage">
        {webgl ? <BuildingView /> : null}
        {webgl ? (
          <div
            ref={hit}
            className="bd-hit"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerLeave}
            onPointerCancel={onPointerCancel}
            aria-hidden
          />
        ) : null}
        <div className="bd-labels" aria-hidden>
          {SPACES.map((s, i) => (
            <span
              key={s.id}
              ref={(el) => {
                labels.current[i] = el;
              }}
              className="bd-label"
            >
              {s.tag}
            </span>
          ))}
        </div>
      </div>

      {/* copy, the spaces, what lights the chosen one */}
      <div className="bd-copy">
        <div className="bd-intro">
          <h2 id="building-title" className="display bd-title">
            <span className="ln"><span>From the gate</span></span>
            <span className="ln"><span className="text-bone/55">to the rooftop.</span></span>
          </h2>
          <p className="bd-reveal pre bd-lede">
            An illustrative hotel, cut through and lit only with Aronix: all eight indoor families and seven outdoor
            series, each where it belongs.{" "}
            <span className="hint-hover">Hover a space to see what lights it.</span>
            <span className="hint-touch">Tap a space to see what lights it.</span>
          </p>
        </div>

        <ol className="bd-reveal pre bd-list" aria-label="Spaces">
          {SPACES.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={`bd-row${shown === i ? " is-active" : ""}`}
                aria-pressed={pinned === i}
                aria-controls="bd-card"
                onPointerEnter={listEnter(i)}
                onPointerLeave={listLeave}
                onFocus={listFocus(i)}
                onBlur={() => preview(-1)}
                onClick={() => setPinned((p) => (p === i ? -1 : i))}
              >
                <span className="bd-row__name">{s.name}</span>
                <span className="bd-row__fam">{s.families.map(shortName).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ol>

        <div id="bd-card" className="bd-reveal pre bd-card" aria-live="polite">
          {space ? (
            <>
              <p className="bd-card__name">{space.name}</p>
              <p className="bd-card__line">{space.line}</p>
              <ul className="bd-fams">
                {space.families.map((id) => {
                  const f = family(id);
                  return (
                    <li key={id}>
                      <a href={f.href} className="bd-fam">
                        <span className="bd-fam__name">{f.name}</span>
                        <span className="bd-fam__kind">{f.kind}</span>
                        <Arrow />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <>
              <p className="bd-card__line">
                Every luminaire in the drawing is from the 2026 catalogues. Choose a space to see which, or go straight to
                the range.
              </p>
              <a href="#range" className="link-arrow bd-card__link">
                See the range
                <Arrow />
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
