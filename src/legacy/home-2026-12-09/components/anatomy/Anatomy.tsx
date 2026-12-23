"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/legacy/home-2026-12-09/lib/gsap";
import {
  BODY_FINISHES,
  PARTS,
  PRODUCT,
  REFLECTOR_FINISHES,
  type BodyFinish,
  type ReflectorFinish,
} from "@/legacy/home-2026-12-09/content/anatomy";
import { anatomyRuntime } from "@/legacy/home-2026-12-09/lib/anatomy-runtime";
import { useLight } from "@/legacy/home-2026-12-09/lib/light-store";
import { AnatomyView } from "@/legacy/home-2026-12-09/components/canvas/Stage";

type Mode = "exploded" | "installed";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Chapter 02 — Anatomy. A normal-height section (no pinning): the Pinnacle COB
 * comes apart once as it enters, then the visitor explores it — hover or tap a
 * marker or a part for its card, drag to turn, switch to "Installed" to see it
 * disappear into a ceiling and light up with the room's settings.
 */
export function Anatomy() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const markers = useRef<(HTMLButtonElement | null)[]>([]);
  const card = useRef<HTMLDivElement>(null);
  const lead = useRef<SVGLineElement>(null);
  const modeTl = useRef<gsap.core.Timeline | null>(null);
  const drag = useRef<{ x: number; x0: number; t: number; id: number } | null>(null);

  const webgl = useLight((s) => s.webgl);
  const [active, setActive] = useState(-1);
  const [shown, setShown] = useState(0);
  const [mode, setMode] = useState<Mode>("exploded");
  const [body, setBody] = useState<BodyFinish>("white");
  const [reflector, setReflector] = useState<ReflectorFinish>("chrome");

  // hand the DOM the frame loop positions, and listen for the part it reports
  useEffect(() => {
    const rt = anatomyRuntime;
    rt.markerEls = markers.current;
    rt.cardEl = card.current;
    rt.leadEl = lead.current;
    rt.onActive = (i) => {
      setActive(i);
      if (i >= 0) setShown(i);
    };
    return () => {
      rt.onActive = null;
      rt.cardEl = null;
      rt.leadEl = null;
    };
  }, []);
  useEffect(() => {
    anatomyRuntime.body = body;
    anatomyRuntime.reflector = reflector;
  }, [body, reflector]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const rt = anatomyRuntime;

      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => useLight.getState().setViewVisible("anatomy", self.isActive),
      });

      if (reducedMotion()) {
        Object.assign(rt, { explode: 1, markers: 1 });
        gsap.set(".a-intro .ln > span", { yPercent: 0, y: 0 });
        gsap.set(".a-reveal", { autoAlpha: 1 });
        return;
      }

      // plays once, on its own clock — scrolling is never held
      ScrollTrigger.create({
        trigger: section,
        start: "top 62%",
        once: true,
        onEnter: () => {
          gsap.fromTo(".a-intro .ln > span", { yPercent: 110, y: 0 }, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" });
          gsap.fromTo(".a-reveal", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.35 });
          gsap.to(rt, { explode: 1, duration: 1.9, ease: "power3.inOut", delay: 0.25, overwrite: "auto" });
          gsap.to(rt, { markers: 1, duration: 0.6, delay: 1.8, overwrite: "auto" });
        },
      });

      return () => Object.assign(rt, { explode: 0, install: 0, ceiling: 0, ignite: 0, markers: 0, pinned: -1 });
    },
    { scope: root },
  );

  const show = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    const rt = anatomyRuntime;
    rt.pinned = -1;
    rt.markerHover = -1;
    modeTl.current?.kill();
    const tl = gsap.timeline({ defaults: { ease: "power2.inOut", overwrite: "auto" } });
    if (next === "installed") {
      tl.to(rt, { markers: 0, duration: 0.3 }, 0)
        .to(rt, { explode: 0, duration: 1.1 }, 0)
        .to(rt, { install: 1, duration: 1.3 }, 0.25)
        .to(rt, { ceiling: 1, duration: 0.9, ease: "power2.in" }, 0.85)
        .to(rt, { ignite: 1, duration: 0.9, ease: "power2.out" }, 1.45);
    } else {
      tl.to(rt, { ignite: 0, duration: 0.35 }, 0)
        .to(rt, { ceiling: 0, duration: 0.6 }, 0.1)
        .to(rt, { install: 0, duration: 1.1 }, 0.4)
        .to(rt, { explode: 1, duration: 1.2 }, 0.75)
        .to(rt, { markers: 1, duration: 0.5 }, 1.7);
    }
    if (reducedMotion()) tl.progress(1);
    modeTl.current = tl;
  };

  // pointer over the stage: hover picking, drag to turn, tap to pin
  const toNdc = (e: PointerEvent) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    const p = anatomyRuntime.pointer;
    p.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    p.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    p.inside = true;
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    toNdc(e);
    drag.current = { x: e.clientX, x0: e.clientX, t: performance.now(), id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") toNdc(e);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(8, now - d.t) / 1000;
    anatomyRuntime.dragVelocity = Math.max(-14, Math.min(14, ((e.clientX - d.x) * 0.012) / dt));
    d.x = e.clientX;
    d.t = now;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d && Math.abs(e.clientX - d.x0) < 6) anatomyRuntime.tap = true;
    drag.current = null;
    if (e.pointerType !== "mouse") anatomyRuntime.pointer.inside = false;
  };
  const onPointerLeave = () => {
    anatomyRuntime.pointer.inside = false;
  };

  const part = PARTS[shown];

  return (
    <section ref={root} id="anatomy" aria-labelledby="anatomy-title" className="anatomy relative">
      <div className="a-seam" aria-hidden />

      {/* 3D stage */}
      <div ref={stage} className="a-stage">
        {webgl ? <AnatomyView /> : null}

        {webgl ? (
          <div
            className="a-drag absolute inset-0 md:left-auto md:w-[64%]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerLeave}
            aria-hidden
          />
        ) : null}

        <div className="pointer-events-none absolute inset-0">
          <svg className={`a-lead${active >= 0 ? " is-open" : ""}`} aria-hidden>
            <line ref={lead} />
          </svg>

          {PARTS.map((p, i) => (
            <button
              key={p.id}
              type="button"
              ref={(el) => {
                markers.current[i] = el;
              }}
              className="a-marker"
              aria-label={`${p.name} — show details`}
              aria-controls="a-card"
              aria-expanded={active === i}
              onPointerEnter={() => (anatomyRuntime.markerHover = i)}
              onPointerLeave={() => (anatomyRuntime.markerHover = -1)}
              onFocus={() => (anatomyRuntime.markerHover = i)}
              onBlur={() => (anatomyRuntime.markerHover = -1)}
              onClick={() => (anatomyRuntime.pinned = anatomyRuntime.pinned === i ? -1 : i)}
            >
              <span className="a-marker__pulse" />
              <span className="a-marker__ring" />
              <span className="a-marker__core" />
            </button>
          ))}

          <div ref={card} id="a-card" className={`a-card${active >= 0 ? " is-open" : ""}`} aria-live="polite">
            <div className="a-card__in">
              <p className="eyebrow !text-[9.5px]">
                {PRODUCT.name} · {part.n} <span className="text-bone/30">/ 0{PARTS.length}</span>
              </p>
              <h3 className="mt-2 text-[22px] font-light tracking-[-0.01em] text-bone">{part.name}</h3>
              <p className="mt-2 text-[13px] font-light leading-relaxed text-bone/70">{part.body}</p>
              <dl className="a-specs">
                {part.specs.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        <p
          className={`a-reveal a-hint pre pointer-events-none hidden text-[10px] uppercase tracking-[0.32em] text-bone/45 md:block${active >= 0 ? " is-hidden" : ""}`}
        >
          {mode === "exploded" ? "Hover a part · drag to turn" : "Drag to turn"}
        </p>
      </div>

      {/* copy + controls */}
      <div className="a-copy">
        <div className="a-intro">
          <h2 id="anatomy-title" className="display text-[clamp(2.3rem,4.4vw,4.2rem)]">
            <span className="ln"><span>Every millimetre,</span></span>
            <span className="ln"><span className="text-bone/55">accounted for.</span></span>
          </h2>
        </div>

        <p className="a-reveal pre mt-6 max-w-sm text-[15px] font-light leading-relaxed text-bone/70">
          {mode === "exploded" ? (
            <>
              {PRODUCT.name}, {PRODUCT.series}. Six parts, each with one job.{" "}
              <span className="hint-hover">Hover a marker or a part to see what it does.</span>
              <span className="hint-touch">Tap a marker or a part to see what it does.</span>
            </>
          ) : (
            <>Installed, it disappears into the ceiling until only the light is left — in the colour and level you set in the room above.</>
          )}
        </p>

        <div role="radiogroup" aria-label="View" className="a-reveal pre seg mt-7">
          <button type="button" role="radio" aria-checked={mode === "exploded"} onClick={() => show("exploded")}>
            Exploded
          </button>
          <button type="button" role="radio" aria-checked={mode === "installed"} onClick={() => show("installed")}>
            Installed
          </button>
        </div>

        <div className="a-reveal pre mt-7">
          <p className="eyebrow !text-[10px]">Body</p>
          <div role="radiogroup" aria-label="Body finish" className="mt-3 flex flex-wrap gap-2">
            {BODY_FINISHES.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={body === f.id}
                className="swatch"
                style={{ "--chip": f.swatch } as CSSProperties}
                onClick={() => setBody(f.id)}
              >
                <span className="swatch__chip" />
                {f.label}
              </button>
            ))}
          </div>
          <p className="eyebrow mt-5 !text-[10px]">Reflector</p>
          <div role="radiogroup" aria-label="Reflector finish" className="mt-3 flex flex-wrap gap-2">
            {REFLECTOR_FINISHES.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={reflector === f.id}
                className="swatch"
                style={{ "--chip": f.swatch } as CSSProperties}
                onClick={() => setReflector(f.id)}
              >
                <span className="swatch__chip" />
                {f.label}
              </button>
            ))}
          </div>
          <p className="mt-6 max-w-[21rem] text-[11px] uppercase leading-relaxed tracking-[0.22em] text-bone/40">
            {PRODUCT.name} · {PRODUCT.line}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {/* prototype: links go live with the product pages */}
            <a href="#" className="btn-ghost inline-flex">
              Datasheet
            </a>
            <a href="#" className="btn-ghost inline-flex">
              Enquire for a project
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
